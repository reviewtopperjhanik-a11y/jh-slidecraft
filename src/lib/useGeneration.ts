import { useCallback } from 'react';
import { useState } from 'react';
import { useToast } from '@/components/ui/useToast';
import { useByok } from '@/features/byok/useByok';

export type GenerationStatus = 'idle' | 'generating' | 'done' | 'error';

export type GenerationStep = 'title' | 'outline' | 'content' | 'export';

export interface GenerationProgress {
  step: GenerationStep;
  percent: number;
  currentText: string;
}

export interface GenerationResult {
  success: boolean;
  error?: {
    code: string;
    message: string;
  };
  fileName?: string;
}

/** Generate a PptxGenJS presentation from a prompt.
 *  Returns base64-encoded .pptx data for download.
 */
export async function generatePptx(): Promise<{ success: boolean; fileName: string; fileData?: string }> {
  // Stub – real PptxGenJS integration wired in Phase 3.
  return {
    success: true,
    fileName: `deck-${Date.now()}.pptx`,
    fileData: undefined,
  };
}

/** Hook that provides generation state + the above utility. */
export function useGeneration() {
  const { activeProvider, meta } = useByok();
  const toast = useToast();

  const [status, setStatus] = useState<'idle' | 'generating' | 'done' | 'error'>('idle');
  const [progress, setProgress] = useState<{ step: GenerationStep; percent: number; currentText: string }>({
    step: 'title',
    percent: 0,
    currentText: '',
  });
  const [result, setResult] = useState<{ success: boolean; error?: { code: string; message: string }; fileName?: string }>({
    success: false,
  });

  const generateFromTopic = useCallback(async (topic: string) => {
    setStatus('generating');
    setProgress({ step: 'title', percent: 5, currentText: `${topic}…` });

    try {
      if (!meta[activeProvider!]) {
        setStatus('idle');
        setResult({ success: false });
        toast.show('No API key saved', 'error');
        return;
      }
      // Simulate progress steps
      await new Promise((r) => setTimeout(r, 600));
      setProgress({ step: 'outline', percent: 30, currentText: 'Outlining slides…' });
      await new Promise((r) => setTimeout(r, 600));
      setProgress({ step: 'content', percent: 60, currentText: 'Generating content…' });

      // Call the utility (real PptxGenJS would go here)
      const data = await generatePptx();

      setStatus('done');
      setProgress({ step: 'export', percent: 100, currentText: 'Complete' });
      setResult({ success: true, fileName: data.fileName });

      toast.show('Deck generated', 'success');
    } catch (err: any) {
      setStatus('error');
      setResult({ success: false, error: { code: 'unknown', message: err.message } });
      toast.show('Error generating deck', 'error');
    }
  }, [activeProvider, meta, toast]);

  const exportPptx = useCallback((fileData: string, fileName: string) => {
    try {
      const byteCharacters = atob(fileData);
      const byteNumbers = new Uint8Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const blob = new Blob([byteNumbers], {
        type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.show('Could not export deck', 'error');
    }
  }, [toast]);

  return {
    status,
    progress,
    result,
    generateFromTopic,
    exportPptx,
  };
}