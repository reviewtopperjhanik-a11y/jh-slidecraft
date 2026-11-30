import { useState } from 'react';
import { EngineCard } from '@/components/home/EngineCard';
import { FeatureGrid } from '@/components/home/FeatureGrid';
import { Hero } from '@/components/home/Hero';
import { DeckOutline, type DeckOutlineSlide } from '@/components/home/DeckOutline';
import { useI18n } from '@/i18n/useI18n';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/useToast';
import { compressImage } from '@/lib/image-compression';

export function HomeWorkspace({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { t } = useI18n();
  const toast = useToast();

  const defaultSlides: DeckOutlineSlide[] = [
    { id: 1, title: 'Title Slide', type: 'title' },
    { id: 2, title: 'Agenda', type: 'section', bulletCount: 3 },
    { id: 3, title: 'Key Priority 1', type: 'content', bulletCount: 3 },
    { id: 4, title: 'Key Priority 2', type: 'content', bulletCount: 3 },
    { id: 5, title: 'Key Priority 3', type: 'content', bulletCount: 3 },
    { id: 6, title: 'Conclusion', type: 'conclusion' },
  ];

  const [slides, setSlides] = useState<DeckOutlineSlide[]>(defaultSlides);

  // --- Bengali Font Mode (Editable Text vs Safe PNG Mode) ---
  const [bengaliFontMode, setBengaliFontMode] = useState<'editable' | 'png'>(
    'editable'
  );

  // --- PDF Import ---
  const handlePdfImport = async (file: File) => {
    // Compress to max 1280px dimension at 80% JPEG quality.
    await compressImage(file, 1280, 0.8);
    toast.show('PDF imported and compressed', 'success');
  };

  // --- Bengali Font Mode Toggle ---
  const toggleFontMode = () => {
    setBengaliFontMode((prev) => (prev === 'editable' ? 'png' : 'editable'));
  };

  // --- Slide reorder handler ---
  const handleReorder = (fromIndex: number, toIndex: number) => {
    const newSlides = [...slides];
    const [moved] = newSlides.splice(fromIndex, 1);
    newSlides.splice(toIndex, 0, moved);
    setSlides(newSlides);
  };

  // --- Delete slide handler ---
  const handleDeleteSlide = (slideId: number) => {
    setSlides(slides.filter((s) => s.id !== slideId));
    toast.show('Slide removed', 'info');
  };

  // --- PDF Import UI ---
  const handlePdfUpload = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.pdf';
    input.className = 'hidden';
    input.onchange = async (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;
      await handlePdfImport(file);
    };
    document.body.appendChild(input);
    input.click();
    document.body.removeChild(input);
  };

  return (
    <main className="app-content">
      <Hero onOpenSettings={onOpenSettings} />
      <EngineCard onOpenSettings={onOpenSettings} />
      <FeatureGrid />
      <DeckOutline
        slides={slides}
        onReorder={handleReorder}
        onDelete={handleDeleteSlide}
      />

      {/* Generation Section */}
      <section className="mx-auto w-full max-w-5xl px-5 pt-14 sm:px-6 sm:pt-20">
        <div className="max-w-2xl">
          <p className="eyebrow">{t.home.features.kicker}</p>
          <h2 className="mt-2 text-[1.85rem] font-semibold leading-[1.1] tracking-[-0.04em] text-ink sm:text-[2.25rem]">
            {t.home.features.title}
          </h2>
        </div>

        <div className="mt-6 space-y-4">
          {/* Bengali Font Mode Toggle */}
          <div className="rounded-2xl border border-slate-900/8 bg-white/55 p-3.5">
            <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-slate-400">
              {t.home.features.bengaliFontMode} {bengaliFontMode === 'editable' ? '(Editable Text)' : '(Safe PNG Mode)'}
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={toggleFontMode}
            >
              {bengaliFontMode === 'editable' ? 'Switch to PNG Mode' : 'Switch to Editable Text'}
            </Button>
          </div>

          {/* PDF Import */}
          <div className="mt-3 p-4 rounded-2xl border border-slate-900/8 bg-white/55 text-[11px]">
            <p className="font-semibold text-ink">Import PDF</p>
            <p className="text-muted small">
              Upload a PDF (will be compressed to max 1280px at 80% JPEG quality before processing).
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={handlePdfUpload}
            >
              Select PDF
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}