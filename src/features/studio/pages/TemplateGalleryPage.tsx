import { useState, useMemo } from 'react';
import { useI18n } from '@/i18n/useI18n';
import { hydrateRemoteTemplates } from '@/lib/template-sync';
import { listTemplates, type ThemeCategory } from '@/config/themes';
import { SlideCanvas } from '../SlideCanvas';
import { createSampleDeck } from '@/lib/template-preview';

const CATEGORIES: ThemeCategory[] = ['academic', 'business', 'engineering', 'medical', 'pitch', 'minimal'];

export function TemplateGalleryPage({
  onSelectTemplate,
  onClose,
}: {
  onSelectTemplate: (templateId: string) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [filter, setFilter] = useState<'all' | ThemeCategory | 'synced'>('all');

  const templates = useMemo(() => {
    void hydrateRemoteTemplates();
    return listTemplates();
  }, []);

  const visibleTemplates = useMemo(() => {
    if (filter === 'all') return templates;
    if (filter === 'synced') return templates.filter((item: any) => item.remote);
    return templates.filter((item: any) => item.category === filter);
  }, [templates, filter]);

  const previewDecks = useMemo(() => {
    const decks: Record<string, ReturnType<typeof createSampleDeck>> = {};
    for (const template of templates) {
      decks[template.id] = createSampleDeck(template);
    }
    return decks;
  }, [templates]);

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
            {t.studio.controls.templateLibrary}
          </h1>
          <span className="text-[11px] text-muted">{templates.length} templates</span>
        </div>
      </header>

      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-4 sm:px-6">
        <div className="mb-4 flex flex-wrap items-center gap-1.5">
          {['all', ...CATEGORIES, 'synced'].map((chip) => {
            const selected = filter === chip;
            return (
              <button
                key={chip}
                type="button"
                onClick={() => setFilter(chip as any)}
                className={[
                  'rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors',
                  selected ? 'bg-iris text-white' : 'bg-white text-muted hover:bg-white/70 hover:text-ink',
                ].join(' ')}
              >
                {chip === 'all'
                  ? t.studio.controls.templateCategories.all
                  : t.studio.controls.templateCategories[chip as keyof typeof t.studio.controls.templateCategories]}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {visibleTemplates.map((template: any) => {
            const deck = previewDecks[template.id];
            const firstSlide = deck?.slides[0];
            return (
              <button
                key={template.id}
                type="button"
                onClick={() => onSelectTemplate(template.id)}
                className="group rounded-xl border border-slate-200/80 bg-white/55 p-2 text-left shadow-[0_1px_0_rgba(255,255,255,0.9)_inset] transition-transform duration-150 hover:-translate-y-0.5 hover:border-slate-300 active:scale-[0.985]"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                  {firstSlide && deck ? (
                    <div className="pointer-events-none absolute inset-0 scale-[0.25] origin-top-left" style={{ width: '400%', height: '400%' }}>
                      <SlideCanvas slide={firstSlide} deck={deck} />
                    </div>
                  ) : null}
                </div>
                <span className="mt-2 block truncate text-[12px] font-semibold text-ink">{template.name}</span>
                <span className="block truncate text-[10px] text-muted">
                  {template.remote
                    ? `${t.studio.controls.templateCategories.synced} · ${t.studio.controls.templateCategories[template.category as keyof typeof t.studio.controls.templateCategories]}`
                    : t.studio.controls.templateCategories[template.category as keyof typeof t.studio.controls.templateCategories]}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}