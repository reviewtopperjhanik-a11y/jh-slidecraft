import { useState, useMemo } from 'react';
import { useI18n } from '@/i18n/useI18n';
import { Button } from '@/components/ui/Button';
import { SlideCanvas } from '../SlideCanvas';
import { listTemplates } from '@/config/themes';
import { createSampleDeck } from '@/lib/template-preview';

export function TemplatePreviewPage({
  templateId,
  onClose,
  onUseWithAI,
  onEditManually,
}: {
  templateId: string;
  onClose: () => void;
  onUseWithAI: (templateId: string) => void;
  onEditManually: (templateId: string) => void;
}) {
  const { t } = useI18n();
  const templates = useMemo(() => listTemplates(), []);
  const template = useMemo(() => templates.find((tmpl) => tmpl.id === templateId), [templates, templateId]);

  const deck = useMemo(() => {
    if (!template) return null;
    return createSampleDeck(template);
  }, [template]);

  const [activeIndex, setActiveIndex] = useState(0);
  const currentSlide = deck?.slides[activeIndex] ?? null;

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <header className="glass-header sticky top-0 z-40" style={{ paddingTop: 'var(--safe-top)' }}>
        <div className="mx-auto flex h-[58px] w-full max-w-6xl items-center gap-2 px-3 sm:h-[64px] sm:px-6">
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.back}
            className="flex size-11 items-center justify-center rounded-2xl text-ink-soft transition-colors hover:bg-white/70 hover:text-ink"
          >
            <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
          <h1 className="flex-1 text-[1.1rem] font-semibold tracking-[-0.03em] text-ink">
            {template?.name ?? 'Template Preview'}
          </h1>
          {deck ? (
            <span className="text-[11px] text-muted">{activeIndex + 1} / {deck.slides.length}</span>
          ) : null}
        </div>
      </header>

      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-4 sm:px-6">
        {deck && currentSlide ? (
          <>
            <div className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="relative aspect-[16/9] w-full bg-slate-50">
                <SlideCanvas slide={currentSlide} deck={deck} />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-center gap-2">
              {deck.slides.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  className={[
                    'size-2.5 rounded-full transition-colors',
                    index === activeIndex ? 'bg-iris' : 'bg-slate-300 hover:bg-slate-400',
                  ].join(' ')}
                  aria-label={`Slide ${index + 1}`}
                />
              ))}
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                onClick={() => onUseWithAI(templateId)}
              >
                Use Template with AI
              </Button>
              <Button
                variant="secondary"
                size="lg"
                fullWidth
                onClick={() => onEditManually(templateId)}
              >
                Edit Template Manually
              </Button>
            </div>
          </>
        ) : (
          <p className="text-[12px] text-muted">Template not found.</p>
        )}
      </div>
    </div>
  );
}