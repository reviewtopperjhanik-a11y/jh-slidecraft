import {
  FileText,
  ImagePlus,
  Settings2,
  Share2,
  Sparkles,
  Upload,
  WandSparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { SelectField } from '@/components/ui/SelectField';
import { StatusPill } from '@/components/ui/StatusPill';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/useToast';
import { DECK_LANGUAGES, type DeckLanguageId } from '@/config/languages';
import { PROVIDERS } from '@/config/providers';
import { DECK_THEMES, THEME_IDS, type ThemeId } from '@/config/themes';
import { useByok } from '@/features/byok/useByok';
import { useSettings } from '@/features/settings/useSettings';
import { useI18n } from '@/i18n/useI18n';
import { blobToBase64, compressImage } from '@/lib/image-compression';
import { extractPhotoNote } from '@/lib/ai-generation';
import { extractPdfText } from '@/lib/pdf-import';
import { useGeneration, type GenerationStep } from '@/lib/useGeneration';
import { DeckPreview } from './DeckPreview';
import type {
  GeneratedDeck,
  GeneratedSlide,
  GenerationInput,
  ReferenceImage,
  SlideLayout,
  StudioImage,
  StudioInputMode,
} from './types';

const LAYOUTS: SlideLayout[] = ['title', 'section', 'content', 'arrow_flow', 'pyramid', 'table', 'chart', 'code', 'conclusion'];
const MAX_ATTACHMENTS = 3;

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function computeHumanTouchScore(slides: GeneratedSlide[]): number {
  if (!slides.length) return 0;
  let score = 50;
  const layoutCounts: Record<string, number> = {};
  slides.forEach((s) => {
    layoutCounts[s.layout] = (layoutCounts[s.layout] || 0) + 1;
  });
  const uniqueLayouts = Object.keys(layoutCounts).length;
  score += Math.min(uniqueLayouts * 5, 25);
  const hasImages = slides.some((s) => s.image);
  if (hasImages) score += 10;
  const hasNotes = slides.some((s) => s.notes && s.notes.length > 20);
  if (hasNotes) score += 10;
  const hasAdvancedLayouts = slides.some((s) => ['arrow_flow', 'pyramid', 'table', 'chart', 'code'].includes(s.layout));
  if (hasAdvancedLayouts) score += 5;
  return Math.min(score, 100);
}

export function DeckStudio({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const { activeProvider, meta, models, getKey } = useByok();
  const { deckLanguage, customDeckLanguage } = useSettings();
  const generation = useGeneration();

  const [mode, setMode] = useState<StudioInputMode>('topic');
  const [topic, setTopic] = useState('');
  const [content, setContent] = useState('');
  const [pdfLabel, setPdfLabel] = useState<string | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [images, setImages] = useState<StudioImage[]>([]);
  const [referenceImage, setReferenceImage] = useState<ReferenceImage | null>(null);
  const [language, setLanguage] = useState<DeckLanguageId>(deckLanguage);
  const [slideCount, setSlideCount] = useState(10);
  const [theme, setTheme] = useState<ThemeId>('editorial');
  const [activeIndex, setActiveIndex] = useState(0);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<GeneratedSlide | null>(null);
  const [history, setHistory] = useState<GeneratedDeck[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [projectorMode, setProjectorMode] = useState(false);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const referenceInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const connected = Boolean(meta[activeProvider]);
  const provider = PROVIDERS[activeProvider];

  useEffect(() => {
    setLanguage(deckLanguage);
  }, [deckLanguage]);

  // Reset history only when a brand-new deck finishes generating. Local edits,
  // reorders and recreates keep their own history entries.
  useEffect(() => {
    if (generation.status === 'done' && generation.deck) {
      setHistory([generation.deck]);
      setHistoryIndex(0);
      setActiveIndex(0);
    }
  }, [generation.status]);

  const outputLanguage = useMemo(() => {
    if (language === 'custom') return customDeckLanguage.trim();
    return language;
  }, [customDeckLanguage, language]);

  const languageOptions = useMemo(
    () =>
      DECK_LANGUAGES.map((option) => ({
        value: option.id,
        label: t.settings.language.deckOptions[option.id],
      })),
    [t],
  );

  const themeOptions = useMemo(
    () => THEME_IDS.map((id) => ({ value: id, label: t.studio.controls.themes[id] })),
    [t],
  );

  const progressLabels: Record<GenerationStep, string> = {
    outline: t.studio.progress.outline,
    content: t.studio.progress.content,
    polish: t.studio.progress.polish,
    export: t.studio.progress.exporting,
  };

  const humanTouchScore = useMemo(() => {
    return generation.deck ? computeHumanTouchScore(generation.deck.slides) : 0;
  }, [generation.deck]);

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  function commitDeck(nextDeck: GeneratedDeck, trackHistory = true) {
    void generation.applyDeck(nextDeck);
    if (!trackHistory) return;
    setHistory((prev) => {
      const trimmed = prev.slice(0, historyIndex + 1);
      trimmed.push(nextDeck);
      return trimmed.slice(-20);
    });
    setHistoryIndex((prev) => Math.min(prev + 1, 19));
  }

  function handleUndo() {
    if (!canUndo || !generation.deck) return;
    const prevDeck = history[historyIndex - 1];
    commitDeck(prevDeck, false);
    setHistoryIndex((prev) => prev - 1);
    setActiveIndex(Math.min(activeIndex, prevDeck.slides.length - 1));
    toast.show(t.studio.preview.undo, 'info');
  }

  function handleRedo() {
    if (!canRedo || !generation.deck) return;
    const nextDeck = history[historyIndex + 1];
    commitDeck(nextDeck, false);
    setHistoryIndex((prev) => prev + 1);
    setActiveIndex(Math.min(activeIndex, nextDeck.slides.length - 1));
    toast.show(t.studio.preview.redo, 'info');
  }

  function handleMoveUp(index: number) {
    if (index === 0 || !generation.deck) return;
    const nextSlides = [...generation.deck.slides];
    [nextSlides[index - 1], nextSlides[index]] = [nextSlides[index], nextSlides[index - 1]];
    nextSlides.forEach((slide, i) => { slide.id = i + 1; });
    commitDeck({ ...generation.deck, slides: nextSlides });
    setActiveIndex(index - 1);
  }

  function handleMoveDown(index: number) {
    if (!generation.deck || index === generation.deck.slides.length - 1) return;
    const nextSlides = [...generation.deck.slides];
    [nextSlides[index], nextSlides[index + 1]] = [nextSlides[index + 1], nextSlides[index]];
    nextSlides.forEach((slide, i) => { slide.id = i + 1; });
    commitDeck({ ...generation.deck, slides: nextSlides });
    setActiveIndex(index + 1);
  }

  function handleAddSlide(index: number) {
    if (!generation.deck) return;
    const newSlide: GeneratedSlide = {
      id: 0,
      title: t.studio.preview.newSlideTitle,
      bullets: [t.studio.preview.newSlideBullet],
      notes: '',
      layout: 'content',
    };
    const nextSlides = [...generation.deck.slides];
    nextSlides.splice(index + 1, 0, newSlide);
    nextSlides.forEach((slide, i) => { slide.id = i + 1; });
    commitDeck({ ...generation.deck, slides: nextSlides });
    setActiveIndex(index + 1);
  }

  function handleDeleteSlide(index: number) {
    if (!generation.deck || generation.deck.slides.length <= 1) return;
    const nextSlides = generation.deck.slides.filter((_, i) => i !== index);
    nextSlides.forEach((slide, i) => { slide.id = i + 1; });
    commitDeck({ ...generation.deck, slides: nextSlides });
    setActiveIndex(Math.min(index, nextSlides.length - 1));
  }

  async function handleVoiceInput() {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast.show(t.studio.errors.noSpeechSupport, 'error');
      return;
    }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = language === 'bn' || language === 'bilingual' ? 'bn-BD' : 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    toast.show(t.studio.toast.listening, 'info');

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      if (mode === 'topic') {
        setTopic((prev) => prev + (prev ? ' ' : '') + transcript);
      } else {
        setContent((prev) => prev + (prev ? '\n\n' : '') + transcript);
      }
      toast.show(t.studio.toast.voiceAdded, 'success');
    };
    recognition.onerror = () => {
      toast.show(t.studio.errors.voiceError, 'error');
    };
    recognition.start();
  }

  async function handlePhotoNote() {
    if (!connected) {
      toast.show(t.studio.errors.noKey, 'error');
      return;
    }
    photoInputRef.current?.click();
  }

  async function handlePhotoFile(file: File | undefined) {
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const compressed = await compressImage(file, 1280, 0.8);
      const dataUrl = await blobToBase64(compressed);
      const key = await getKey(activeProvider);
      const extracted = await extractPhotoNote(
        { provider: activeProvider, key, model: models[activeProvider] },
        dataUrl,
        file.name,
      );
      const extractedText = extracted || `[DIAGRAM: content]\n${file.name}`;
      setMode('content');
      setContent((prev) => (prev.trim() ? `${prev.trim()}\n\n${extractedText}` : extractedText));
      toast.show(t.studio.toast.photoNoteAdded, 'success');
    } catch {
      toast.show(t.studio.errors.photoNoteError, 'error');
    }
  }

  function handleStudentHandout() {
    if (!generation.deck) return;
    // Generate printable handout
    const handoutContent = generateHandoutHTML(generation.deck);
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(handoutContent);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => printWindow.print(), 500);
    }
  }

  function generateHandoutHTML(deck: GeneratedDeck): string {
    const theme = DECK_THEMES[deck.theme];
    const font = deck.language === 'bn' || deck.language === 'bilingual' ? 'Noto Sans Bengali Variable' : 'Manrope';
    const escapeHtml = (value: string): string =>
      value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${deck.title} - Student Handout</title>
  <style>
    body { font-family: ${font}, sans-serif; margin: 20px; color: #${theme.text}; background: #${theme.background}; }
    .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #${theme.accent}; padding-bottom: 10px; }
    .slide { page-break-inside: avoid; margin-bottom: 25px; }
    .slide-title { font-size: 18px; font-weight: bold; color: #${theme.accent}; margin-bottom: 8px; }
    .slide-bullets { font-size: 13px; line-height: 1.6; }
    .slide-notes { font-size: 11px; color: #${theme.muted}; margin-top: 8px; font-style: italic; }
    .two-col { column-count: 2; column-gap: 30px; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="header">
    <h1>${escapeHtml(deck.title)}</h1>
    <p>Student Handout / Cheat Sheet • ${deck.slides.length} slides</p>
  </div>
  <div class="two-col">
    ${deck.slides.map((slide: GeneratedSlide) => `
      <div class="slide">
        <div class="slide-title">${String(slide.id).padStart(2, '0')}. ${escapeHtml(slide.title)}</div>
        <ul class="slide-bullets">
          ${slide.bullets.map((bullet: string) => `<li>${escapeHtml(bullet)}</li>`).join('')}
        </ul>
        ${slide.notes ? `<div class="slide-notes">💬 ${escapeHtml(slide.notes)}</div>` : ''}
      </div>
    `).join('')}
  </div>
</body>
</html>`;
  }

  async function handleImages(files: FileList | null) {
    if (!files || files.length === 0) return;
    const available = MAX_ATTACHMENTS - images.length;
    if (available <= 0) {
      toast.show(t.studio.errors.tooManyImages, 'info');
      return;
    }
    const accepted: StudioImage[] = [];
    for (const file of Array.from(files).slice(0, available)) {
      if (!file.type.startsWith('image/')) continue;
      const compressed = await compressImage(file, 1280, 0.8);
      const dataUrl = await blobToBase64(compressed);
      accepted.push({
        id: newId(),
        name: file.name,
        tags: file.name
          .replace(/\.[^.]+$/, '')
          .split(/[-_\s]+/)
          .filter(Boolean)
          .slice(0, 3),
        dataUrl,
      });
    }
    if (accepted.length === 0) return;
    setImages((current) => [...current, ...accepted].slice(0, MAX_ATTACHMENTS));
    toast.show(t.studio.toast.imagesAdded, 'success');
  }

  async function handleReference(file: File | undefined) {
    if (!file || !file.type.startsWith('image/')) return;
    const compressed = await compressImage(file, 960, 0.78);
    const dataUrl = await blobToBase64(compressed);
    setReferenceImage({ name: file.name, dataUrl });
    toast.show(t.studio.toast.referenceAdded, 'success');
  }

  async function handlePdf(file: File | undefined) {
    if (!file) return;
    setPdfBusy(true);
    try {
      const result = await extractPdfText(file);
      setContent((current) => (current.trim() ? `${current.trim()}\n\n${result.text}` : result.text));
      setPdfLabel(t.studio.input.pdfLoaded(file.name, result.pages));
      setMode('content');
      toast.show(t.studio.toast.pdfImported, 'success');
    } catch {
      toast.show(t.studio.input.pdfError, 'error');
    } finally {
      setPdfBusy(false);
    }
  }

  function updateTags(id: string, value: string) {
    const tags = value
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean)
      .slice(0, 4);
    setImages((current) => current.map((image) => (image.id === id ? { ...image, tags } : image)));
  }

  function openEdit(index: number) {
    const slide = generation.deck?.slides[index];
    if (!slide) return;
    setEditIndex(index);
    setEditDraft({ ...slide, bullets: [...slide.bullets] });
  }

  function saveEdit() {
    if (editIndex === null || !editDraft || !generation.deck) return;
    const updated: GeneratedSlide = {
      ...editDraft,
      title: editDraft.title.trim() || `Slide ${editIndex + 1}`,
      bullets: editDraft.bullets.map((bullet) => bullet.trim()).filter(Boolean),
      notes: editDraft.notes.trim(),
    };
    const slides = generation.deck.slides.map((slide, index) => (index === editIndex ? updated : slide));
    commitDeck({ ...generation.deck, slides });
    setEditIndex(null);
    setEditDraft(null);
  }

  const hasSource = mode === 'topic' ? topic.trim().length > 0 : content.trim().length > 0;
  const canGenerate = connected && hasSource && Boolean(outputLanguage) && generation.status !== 'generating';

  async function handleGenerate() {
    if (!connected) {
      toast.show(t.studio.errors.noKey, 'error');
      return;
    }
    if (!hasSource) {
      toast.show(t.studio.errors.noSource, 'error');
      return;
    }
    if (!outputLanguage) {
      toast.show(t.studio.errors.missingLanguage, 'error');
      return;
    }
    const input: GenerationInput = {
      mode,
      topic: topic.trim(),
      content: content.trim(),
      slideCount,
      language: outputLanguage,
      theme,
      images,
      referenceImage: referenceImage ?? undefined,
    };
    await generation.generate(input);
  }

  function handleAutoPolish() {
    if (!generation.deck) return;
    // Auto-polish: improve wording, add transitions, vary layouts
    const polishedSlides = generation.deck.slides.map((slide, i) => ({
      ...slide,
      notes: slide.notes || `Present ${slide.title}.`,
      layout: slide.layout === 'content' && i > 0
        ? (['arrow_flow', 'pyramid', 'table', 'chart', 'code'][i % 5] as SlideLayout)
        : slide.layout,
    }));
    const polishedDeck = { ...generation.deck, slides: polishedSlides };
    commitDeck(polishedDeck);
    toast.show(t.studio.toast.autoPolished, 'success');
  }

  return (
    <main className="app-content mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-9">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">
            <Sparkles className="size-3.5 text-iris" aria-hidden="true" />
            {t.studio.kicker}
          </p>
          <h1 className="mt-2 text-[2rem] font-semibold leading-[1.08] tracking-[-0.045em] text-ink sm:text-[2.65rem]">
            {t.studio.title}
          </h1>
          <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-muted">
            {t.studio.subtitle}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusPill tone={connected ? 'mint' : 'neutral'}>
            <span
              className={`size-1.5 rounded-full ${connected ? 'bg-emerald-500' : 'bg-slate-400'}`}
              aria-hidden="true"
            />
            {connected ? `${provider.name} · ${models[activeProvider]}` : t.studio.engine.notConnected}
          </StatusPill>
          <Button
            variant="secondary"
            size="sm"
            leadingIcon={<Settings2 className="size-3.5" />}
            onClick={onOpenSettings}
          >
            {t.common.settings}
          </Button>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="glass rounded-[26px] p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1" role="tablist">
            {(
              [
                { id: 'topic' as const, label: t.studio.input.topicTab, icon: WandSparkles },
                { id: 'content' as const, label: t.studio.input.contentTab, icon: FileText },
              ]
            ).map((tab) => {
              const Icon = tab.icon;
              const selected = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setMode(tab.id)}
                  className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-[12.5px] font-semibold transition-colors ${
                    selected ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'
                  }`}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {mode === 'topic' ? (
            <div className="mt-4">
              <label htmlFor="deck-topic" className="mb-2 block text-[13px] font-semibold text-ink">
                {t.studio.input.topicLabel}
              </label>
              <textarea
                id="deck-topic"
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
                placeholder={t.studio.input.topicPlaceholder}
                rows={6}
                className="w-full resize-y rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-[14px] leading-relaxed text-ink outline-none placeholder:text-slate-400 focus:border-iris/50"
              />
              <p className="mt-1 text-[11px] text-muted">{topic.trim().length} / 4,000</p>
            </div>
          ) : (
            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <label htmlFor="deck-content" className="text-[13px] font-semibold text-ink">
                  {t.studio.input.contentLabel}
                </label>
                <Button
                  variant="secondary"
                  size="sm"
                  leadingIcon={<Upload className="size-3.5" />}
                  loading={pdfBusy}
                  loadingLabel={t.studio.input.pdfBusy}
                  onClick={() => pdfInputRef.current?.click()}
                >
                  {t.studio.input.pdfButton}
                </Button>
              </div>
              <textarea
                id="deck-content"
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder={t.studio.input.contentPlaceholder}
                rows={9}
                dir="auto"
                className="w-full resize-y rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-[13.5px] leading-relaxed text-ink outline-none placeholder:text-slate-400 focus:border-iris/50"
              />
              <p className="mt-1 truncate text-[11px] text-muted">
                {pdfLabel ?? `${content.trim().length} / 20,000`}
              </p>
            </div>
          )}
        </section>

        <section className="glass rounded-[26px] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[14px] font-semibold text-ink">{t.studio.images.title}</h2>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">{t.studio.images.hint}</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={<ImagePlus className="size-3.5" />}
              disabled={images.length >= MAX_ATTACHMENTS}
              onClick={() => imageInputRef.current?.click()}
            >
              {t.studio.images.add}
            </Button>
          </div>

          <div className="mt-3 space-y-2">
            {images.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-center text-[12px] text-muted">
                {t.studio.images.hint}
              </div>
            ) : null}
            {images.map((image) => (
              <div key={image.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-2.5">
                <img src={image.dataUrl} alt="" className="size-12 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11.5px] font-semibold text-ink">{image.name}</p>
                  <input
                    value={image.tags.join(', ')}
                    onChange={(event) => updateTags(image.id, event.target.value)}
                    placeholder={t.studio.images.tagsPlaceholder}
                    aria-label={`${t.studio.images.tagsLabel} ${image.name}`}
                    className="mt-0.5 w-full border-none bg-transparent p-0 text-[11px] text-muted outline-none placeholder:text-slate-400"
                  />
                </div>
                <button
                  type="button"
                  aria-label={`${t.studio.images.remove} ${image.name}`}
                  onClick={() => setImages((current) => current.filter((item) => item.id !== image.id))}
                  className="rounded-full p-1.5 text-muted hover:bg-rose-50 hover:text-danger"
                >
                  <X className="size-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[12.5px] font-semibold text-ink">{t.studio.images.referenceTitle}</p>
                <p className="text-[11px] text-muted">{t.studio.images.referenceHint}</p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => referenceInputRef.current?.click()}
              >
                {t.studio.images.addReference}
              </Button>
            </div>
            {referenceImage ? (
              <div className="mt-2 flex items-center gap-2">
                <img src={referenceImage.dataUrl} alt="" className="size-10 rounded-lg object-cover" />
                <p className="min-w-0 flex-1 truncate text-[11px] text-ink-soft">{referenceImage.name}</p>
                <button
                  type="button"
                  aria-label={t.studio.images.remove}
                  onClick={() => setReferenceImage(null)}
                  className="rounded-full p-1.5 text-muted hover:bg-rose-50 hover:text-danger"
                >
                  <X className="size-4" />
                </button>
              </div>
            ) : null}
          </div>
        </section>
      </div>

      <section className="glass mt-4 rounded-[26px] p-4 sm:p-5">
        <div className="grid gap-4 md:grid-cols-3">
          <SelectField
            label={t.studio.controls.language}
            value={language}
            onChange={(event) => setLanguage(event.target.value as DeckLanguageId)}
            options={languageOptions}
          />
          {language === 'custom' ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-[13px] font-semibold text-ink">
                {customDeckLanguage || t.studio.controls.customLanguage}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">
                {t.studio.controls.customHint}
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-[13px] font-semibold text-ink">{t.studio.controls.slides}</p>
              <div className="mt-2 flex items-center gap-3">
                <input
                  type="range"
                  min={5}
                  max={30}
                  value={slideCount}
                  onChange={(event) => setSlideCount(Number(event.target.value))}
                  aria-label={t.studio.controls.slides}
                  className="h-2 w-full accent-iris"
                />
                <span className="w-8 shrink-0 text-right text-[14px] font-bold text-ink">
                  {slideCount}
                </span>
              </div>
            </div>
          )}
          <SelectField
            label={t.studio.controls.theme}
            value={theme}
            onChange={(event) => setTheme(event.target.value as ThemeId)}
            options={themeOptions}
          />
        </div>
        {language === 'custom' ? (
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
            <p className="text-[13px] font-semibold text-ink">{t.studio.controls.slides}</p>
            <input
              type="range"
              min={5}
              max={30}
              value={slideCount}
              onChange={(event) => setSlideCount(Number(event.target.value))}
              aria-label={t.studio.controls.slides}
              className="h-2 w-full accent-iris"
            />
            <span className="w-8 shrink-0 text-right text-[14px] font-bold text-ink">
              {slideCount}
            </span>
          </div>
        ) : null}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
          <p className="text-[11.5px] text-muted">{t.studio.controls.themeHint}</p>
          <Button
            size="lg"
            leadingIcon={<WandSparkles className="size-4" />}
            disabled={!canGenerate}
            loading={generation.status === 'generating'}
            loadingLabel={t.studio.generate.busy}
            onClick={() => void handleGenerate()}
          >
            {connected ? t.studio.generate.button : t.studio.generate.noKey}
          </Button>
        </div>
      </section>

      {generation.status === 'generating' ? (
        <div className="glass mt-4 rounded-2xl p-4" role="status" aria-live="polite">
          <div className="flex items-center justify-between gap-3 text-[12px] font-semibold text-ink">
            <span>{progressLabels[generation.progress.step]}</span>
            <span>{generation.progress.percent}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-iris transition-[width] duration-300"
              style={{ width: `${generation.progress.percent}%` }}
            />
          </div>
        </div>
      ) : null}

      {generation.status === 'error' && generation.result.error ? (
        <div
          role="alert"
          className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12.5px] leading-relaxed text-rose-800"
        >
          {generation.result.error.message}
        </div>
      ) : null}

      {generation.deck ? (
        <section className="mt-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[18px] font-semibold tracking-[-0.03em] text-ink">
                {t.studio.preview.kicker}
              </h2>
              <p className="mt-0.5 text-[11.5px] text-muted">
                {generation.result.fileName ?? `${generation.deck.slides.length} slides`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                leadingIcon={<Share2 className="size-3.5" />}
                onClick={() => void generation.shareDeck()}
              >
                {t.studio.preview.share}
              </Button>
              <Button
                size="sm"
                leadingIcon={<FileText className="size-3.5" />}
                onClick={() => void generation.exportDeck()}
              >
                {t.studio.preview.export}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                leadingIcon={<ImagePlus className="size-3.5" />}
                onClick={() => void generation.exportSafePng()}
              >
                {t.studio.preview.safePng}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                leadingIcon={<Share2 className="size-3.5" />}
                onClick={() => void generation.shareSafePng()}
              >
                {t.studio.preview.sharePng}
              </Button>
              <Button variant="ghost" size="sm" onClick={generation.clearDeck}>
                {t.studio.preview.regenerate}
              </Button>
            </div>
          </div>
          <DeckPreview
            deck={generation.deck}
            activeIndex={activeIndex}
            onSelect={setActiveIndex}
            onEdit={openEdit}
            onRecreate={(index) => void generation.recreate(index, {
              mode,
              topic: topic.trim(),
              content: content.trim(),
              slideCount,
              language: outputLanguage,
              theme,
              images,
              referenceImage: referenceImage ?? undefined,
            })}
            onMoveUp={handleMoveUp}
            onMoveDown={handleMoveDown}
            onAddSlide={handleAddSlide}
            onDeleteSlide={handleDeleteSlide}
            onUndo={handleUndo}
            onRedo={handleRedo}
            canUndo={canUndo}
            canRedo={canRedo}
            onAutoPolish={handleAutoPolish}
            humanTouchScore={humanTouchScore}
            projectorMode={projectorMode}
            onToggleProjector={() => setProjectorMode((p) => !p)}
            slideBusy={generation.slideBusy}
            onVoiceInput={handleVoiceInput}
            onPhotoNote={handlePhotoNote}
            onStudentHandout={handleStudentHandout}
          />
        </section>
      ) : generation.status !== 'generating' ? (
        <div className="glass mt-8 rounded-[26px] p-8 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-iris">
            <Sparkles className="size-5" aria-hidden="true" />
          </div>
          <p className="mt-3 text-[13px] leading-relaxed text-muted">{t.studio.preview.empty}</p>
        </div>
      ) : null}

      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(event) => {
          void handleImages(event.target.files);
          event.target.value = '';
        }}
      />
      <input
        ref={referenceInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          void handleReference(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      <input
        ref={pdfInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(event) => {
          void handlePdf(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          void handlePhotoFile(event.target.files?.[0]);
          event.target.value = '';
        }}
      />

      <Modal
        open={editIndex !== null && editDraft !== null}
        onClose={() => {
          setEditIndex(null);
          setEditDraft(null);
        }}
        title={t.studio.edit.title}
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                setEditIndex(null);
                setEditDraft(null);
              }}
            >
              {t.common.cancel}
            </Button>
            <Button onClick={saveEdit}>{t.common.save}</Button>
          </div>
        }
      >
        {editDraft ? (
          <div className="space-y-4">
            <TextField
              label={t.studio.edit.slideTitle}
              value={editDraft.title}
              onChange={(event) =>
                setEditDraft({ ...editDraft, title: event.target.value })
              }
            />
            <div>
              <label htmlFor="edit-bullets" className="mb-2 block text-[13px] font-semibold text-ink">
                {t.studio.edit.bullets}
              </label>
              <textarea
                id="edit-bullets"
                value={editDraft.bullets.join('\n')}
                onChange={(event) =>
                  setEditDraft({
                    ...editDraft,
                    bullets: event.target.value.split('\n'),
                  })
                }
                rows={6}
                className="w-full resize-y rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-[13px] leading-relaxed text-ink outline-none focus:border-iris/50"
              />
            </div>
            <div>
              <label htmlFor="edit-notes" className="mb-2 block text-[13px] font-semibold text-ink">
                {t.studio.edit.notes}
              </label>
              <textarea
                id="edit-notes"
                value={editDraft.notes}
                onChange={(event) => setEditDraft({ ...editDraft, notes: event.target.value })}
                rows={4}
                className="w-full resize-y rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-[13px] leading-relaxed text-ink outline-none focus:border-iris/50"
              />
            </div>
            <SelectField
              label={t.studio.edit.layout}
              value={editDraft.layout}
              onChange={(event) =>
                setEditDraft({ ...editDraft, layout: event.target.value as SlideLayout })
              }
              options={LAYOUTS.map((layout) => ({
                value: layout,
                label: t.studio.edit.layouts[layout],
              }))}
            />
          </div>
        ) : null}
      </Modal>
    </main>
  );
}