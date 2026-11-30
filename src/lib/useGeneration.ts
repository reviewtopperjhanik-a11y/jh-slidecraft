import { useCallback, useRef, useState } from 'react';
import { useToast } from '@/components/ui/useToast';
import { useByok } from '@/features/byok/useByok';
import type { GeneratedDeck, GeneratedSlide, GenerationInput } from '@/features/studio/types';
import { useI18n } from '@/i18n/useI18n';
import {
  AiGenerationError,
  generateDeck,
  regenerateSlide,
  type AiCredentials,
  type GenerationStep,
  type ProgressUpdate,
} from './ai-generation';
import { buildPptx, downloadPptx, sharePptx, type PptxResult } from './pptx-export';
import { buildSafePngZip, downloadSafePngZip, shareSafePngZip } from './png-export';

export type GenerationStatus = 'idle' | 'generating' | 'done' | 'error';

export interface GenerationResult {
  success: boolean;
  error?: { code: string; message: string };
  fileName?: string;
}

const INITIAL_PROGRESS: ProgressUpdate = {
  step: 'outline',
  percent: 0,
  currentText: '',
};

function messageOf(error: unknown): { code: string; message: string } {
  if (error instanceof AiGenerationError) return { code: error.code, message: error.message };
  if (error instanceof Error) return { code: 'unknown', message: error.message };
  return { code: 'unknown', message: 'Something went wrong.' };
}

export function useGeneration() {
  const { activeProvider, meta, models, getKey } = useByok();
  const toast = useToast();
  const { t } = useI18n();

  const [status, setStatus] = useState<GenerationStatus>('idle');
  const [progress, setProgress] = useState<ProgressUpdate>(INITIAL_PROGRESS);
  const [result, setResult] = useState<GenerationResult>({ success: false });
  const [deck, setDeckState] = useState<GeneratedDeck | null>(null);
  const [pptx, setPptx] = useState<PptxResult | null>(null);
  const [slideBusy, setSlideBusy] = useState<number | null>(null);
  const deckRef = useRef<GeneratedDeck | null>(null);

  const credentials = useCallback(async (): Promise<AiCredentials> => {
    if (!meta[activeProvider]) {
      throw new AiGenerationError('no_key', t.studio.errors.noKey);
    }
    const key = await getKey(activeProvider);
    return { provider: activeProvider, key, model: models[activeProvider] };
  }, [activeProvider, getKey, meta, models, t]);

  const commitDeck = useCallback(async (nextDeck: GeneratedDeck) => {
    deckRef.current = nextDeck;
    setDeckState(nextDeck);
    const exported = await buildPptx(nextDeck);
    setPptx(exported);
    return exported;
  }, []);

  const applyDeck = useCallback(
    async (nextDeck: GeneratedDeck) => {
      await commitDeck(nextDeck);
    },
    [commitDeck],
  );

  const generate = useCallback(
    async (input: GenerationInput) => {
      setStatus('generating');
      setResult({ success: false });
      setDeckState(null);
      deckRef.current = null;
      setPptx(null);
      setProgress({ step: 'outline', percent: 4, currentText: t.studio.progress.preparing });

      try {
        const auth = await credentials();
        const generated = await generateDeck(input, auth, setProgress);
        setProgress({ step: 'export', percent: 96, currentText: t.studio.progress.exporting });
        const exported = await commitDeck(generated);
        setStatus('done');
        setProgress({ step: 'export', percent: 100, currentText: t.studio.progress.complete });
        setResult({ success: true, fileName: exported.fileName });
        toast.show(t.studio.toast.generated, 'success');
      } catch (error) {
        const failure = messageOf(error);
        setStatus('error');
        setResult({ success: false, error: failure });
        toast.show(failure.message, 'error');
      }
    },
    [commitDeck, credentials, t, toast],
  );

  const exportDeck = useCallback(async () => {
    try {
      const current = pptx ?? (deckRef.current ? await buildPptx(deckRef.current) : null);
      if (!current) throw new AiGenerationError('no_deck', t.studio.errors.noDeck);
      if (!pptx) setPptx(current);
      downloadPptx(current.base64, current.fileName);
      toast.show(t.studio.toast.exported, 'success');
    } catch (error) {
      toast.show(messageOf(error).message, 'error');
    }
  }, [pptx, t, toast]);

  const shareDeck = useCallback(async () => {
    try {
      const current = pptx ?? (deckRef.current ? await buildPptx(deckRef.current) : null);
      if (!current) throw new AiGenerationError('no_deck', t.studio.errors.noDeck);
      if (!pptx) setPptx(current);
      const outcome = await sharePptx(current.base64, current.fileName);
      toast.show(outcome === 'shared' ? t.studio.toast.shared : t.studio.toast.exported, 'success');
    } catch (error) {
      toast.show(messageOf(error).message, 'error');
    }
  }, [pptx, t, toast]);

  const exportSafePng = useCallback(async () => {
    try {
      const current = deckRef.current;
      if (!current) throw new AiGenerationError('no_deck', t.studio.errors.noDeck);
      const exported = await buildSafePngZip(current);
      downloadSafePngZip(exported.base64, exported.fileName);
      toast.show(t.studio.toast.safePngExported, 'success');
    } catch (error) {
      toast.show(messageOf(error).message, 'error');
    }
  }, [t, toast]);

  const shareSafePng = useCallback(async () => {
    try {
      const current = deckRef.current;
      if (!current) throw new AiGenerationError('no_deck', t.studio.errors.noDeck);
      const exported = await buildSafePngZip(current);
      const outcome = await shareSafePngZip(exported.base64, exported.fileName);
      toast.show(outcome === 'shared' ? t.studio.toast.shared : t.studio.toast.safePngExported, 'success');
    } catch (error) {
      toast.show(messageOf(error).message, 'error');
    }
  }, [t, toast]);

  const recreate = useCallback(
    async (index: number, input: GenerationInput) => {
      const current = deckRef.current;
      if (!current || slideBusy !== null) return;
      setSlideBusy(index);
      try {
        const auth = await credentials();
        const recreated = await regenerateSlide(current, index, input, auth, setProgress);
        const nextDeck: GeneratedDeck = {
          ...current,
          slides: current.slides.map((slide, slideIndex) =>
            slideIndex === index ? recreated : slide,
          ),
        };
        await commitDeck(nextDeck);
        toast.show(t.studio.toast.slideRecreated, 'success');
      } catch (error) {
        toast.show(messageOf(error).message, 'error');
      } finally {
        setSlideBusy(null);
      }
    },
    [commitDeck, credentials, slideBusy, t, toast],
  );

  const replaceSlide = useCallback(
    async (index: number, slide: GeneratedSlide) => {
      const current = deckRef.current;
      if (!current) return;
      const nextDeck: GeneratedDeck = {
        ...current,
        slides: current.slides.map((item, slideIndex) => (slideIndex === index ? slide : item)),
      };
      try {
        await commitDeck(nextDeck);
        toast.show(t.studio.toast.slideSaved, 'success');
      } catch (error) {
        toast.show(messageOf(error).message, 'error');
      }
    },
    [commitDeck, t, toast],
  );

  const clearDeck = useCallback(() => {
    deckRef.current = null;
    setDeckState(null);
    setPptx(null);
    setStatus('idle');
    setResult({ success: false });
    setProgress(INITIAL_PROGRESS);
  }, []);

  return {
    status,
    progress,
    result,
    deck,
    pptx,
    slideBusy,
    generate,
    applyDeck,
    exportDeck,
    shareDeck,
    exportSafePng,
    shareSafePng,
    recreate,
    replaceSlide,
    clearDeck,
  };
}

export type { GenerationStep, ProgressUpdate };
