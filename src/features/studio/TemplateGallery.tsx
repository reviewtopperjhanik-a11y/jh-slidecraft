import { Check, ChevronDown, CloudDownload, Palette, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import {
  TEMPLATE_CATEGORY_ORDER,
  type DeckTheme,
  type TemplateDefinition,
  type ThemeCategory,
} from '@/config/themes';
import type { Dictionary } from '@/i18n/en';
import { cn } from '@/lib/cn';

type TemplateFilter = 'all' | ThemeCategory | 'synced';

export interface TemplateSyncNote {
  tone: 'ok' | 'error';
  text: string;
}

function MiniSlide({ palette }: { palette: DeckTheme }) {
  return (
    <span
      className="relative block h-16 w-full overflow-hidden rounded-lg border border-black/5"
      style={{ backgroundColor: `#${palette.background}` }}
      aria-hidden="true"
    >
      <span
        className="absolute inset-y-0 left-0 block w-1"
        style={{ backgroundColor: `#${palette.accent}` }}
      />
      <span
        className="absolute left-2.5 top-2.5 block w-10 rounded-full"
        style={{ backgroundColor: `#${palette.accent}`, height: 3 }}
      />
      <span className="absolute left-2.5 right-2.5 top-6 block space-y-1">
        <span
          className="block h-1.5 w-[72%] rounded-full"
          style={{ backgroundColor: `#${palette.text}`, opacity: 0.78 }}
        />
        <span
          className="block h-1.5 w-[54%] rounded-full"
          style={{ backgroundColor: `#${palette.muted}`, opacity: 0.6 }}
        />
      </span>
      <span
        className="absolute bottom-2 left-2.5 right-2.5 block rounded-md"
        style={{ backgroundColor: `#${palette.surface}`, height: 14 }}
      />
      <span
        className="absolute bottom-2.5 right-3 block rounded-full"
        style={{ backgroundColor: `#${palette.accentSoft}`, height: 6, width: 18 }}
      />
    </span>
  );
}

export function TemplateTrigger({
  t,
  templates,
  value,
  open,
  onToggle,
}: {
  t: Dictionary;
  templates: TemplateDefinition[];
  value: string;
  open: boolean;
  onToggle: () => void;
}) {
  const selected = useMemo(
    () => templates.find((item) => item.id === value) ?? templates[0],
    [templates, value],
  );
  const palette = selected?.palette;

  return (
    <div className="w-full">
      <span className="mb-2 block text-[13px] font-semibold text-ink">{t.studio.controls.theme}</span>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="template-library"
        onClick={onToggle}
        className={cn(
          'flex h-[52px] w-full items-center gap-2.5 rounded-2xl border bg-white/80 px-3.5 text-left outline-none transition-[border-color,box-shadow] duration-150',
          open
            ? 'border-iris/70 ring-4 ring-iris/10'
            : 'border-slate-300/80 hover:border-slate-400/70',
        )}
      >
        <span
          className="relative block size-7 shrink-0 overflow-hidden rounded-md border border-black/10"
          style={{ backgroundColor: palette ? `#${palette.background}` : '#F8FAFC' }}
          aria-hidden="true"
        >
          <span
            className="absolute inset-y-0 left-0 block w-1.5"
            style={{ backgroundColor: palette ? `#${palette.accent}` : '#4F46E5' }}
          />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-semibold text-ink">
            {selected?.name ?? value}
          </span>
          <span className="block truncate text-[10.5px] text-muted">
            {selected
              ? t.studio.controls.templateCategories[selected.category]
              : t.studio.controls.templateLibrary}
          </span>
        </span>
        <ChevronDown
          className={cn('size-4 shrink-0 text-slate-500 transition-transform', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>
      <p className="mt-2 text-[13px] leading-relaxed text-muted">
        {t.studio.controls.templateHintShort.replace('{count}', String(templates.length))}
      </p>
    </div>
  );
}

export function TemplateGallery({
  t,
  templates,
  value,
  syncing,
  sync,
  onSelect,
  onSync,
  onClearRemote,
  onClose,
}: {
  t: Dictionary;
  templates: TemplateDefinition[];
  value: string;
  syncing: boolean;
  sync: TemplateSyncNote | null;
  onSelect: (id: string) => void;
  onSync: () => void;
  onClearRemote: () => void;
  onClose: () => void;
}) {
  const [filter, setFilter] = useState<TemplateFilter>('all');
  const remoteCount = templates.filter((item) => item.remote).length;

  const filters = useMemo<Array<{ id: TemplateFilter; label: string }>>(() => {
    const chips: Array<{ id: TemplateFilter; label: string }> = [
      { id: 'all', label: t.studio.controls.templateCategories.all },
      ...TEMPLATE_CATEGORY_ORDER.map((category) => ({
        id: category as TemplateFilter,
        label: t.studio.controls.templateCategories[category],
      })),
    ];
    if (remoteCount > 0) {
      chips.push({ id: 'synced', label: `${t.studio.controls.templateCategories.synced} · ${remoteCount}` });
    }
    return chips;
  }, [remoteCount, t]);

  const visible = useMemo(() => {
    if (filter === 'all') return templates;
    if (filter === 'synced') return templates.filter((item) => item.remote);
    return templates.filter((item) => item.category === filter);
  }, [filter, templates]);

  return (
    <div
      id="template-library"
      className="mt-4 rounded-2xl border border-slate-200 bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">
            <Palette className="size-3.5 text-iris" aria-hidden="true" />
            {t.studio.controls.templateLibrary} · {templates.length}
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
            {t.studio.controls.templateLibraryHint}
          </p>
        </div>
        <IconButton
          label={t.common.close}
          variant="ghost"
          className="shrink-0"
          onClick={onClose}
        >
          <X className="size-3.5" />
        </IconButton>
      </div>

      <div className="no-scrollbar mt-2.5 flex gap-1 overflow-x-auto pb-1">
        {filters.map((chip) => {
          const selected = filter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setFilter(chip.id)}
              className={cn(
                'min-h-10 shrink-0 rounded-full border px-2.5 text-[11px] font-semibold transition-colors',
                selected
                  ? 'border-iris bg-iris text-white'
                  : 'border-slate-200 bg-white text-muted hover:border-slate-300 hover:text-ink',
              )}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      <div className="mt-2 grid max-h-64 grid-cols-2 gap-1.5 overflow-y-auto overscroll-contain pr-1 sm:grid-cols-3 lg:grid-cols-4">
        {visible.map((template) => {
          const selected = template.id === value;
          return (
            <button
              key={template.id}
              type="button"
              aria-pressed={selected}
              title={template.name}
              onClick={() => onSelect(template.id)}
              className={cn(
                'rounded-xl border p-1.5 text-left transition-[border-color,box-shadow]',
                selected
                  ? 'border-iris shadow-[0_0_0_2px_rgba(79,70,229,0.16)]'
                  : 'border-slate-200 hover:border-slate-300',
              )}
            >
              <MiniSlide palette={template.palette} />
              <span className="mt-1.5 flex items-center gap-1">
                <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-ink">
                  {template.name}
                </span>
                {selected ? <Check className="size-3.5 shrink-0 text-iris" /> : null}
              </span>
              <span className="block truncate text-[9.5px] text-muted">
                {template.remote
                  ? `${t.studio.controls.templateCategories.synced} · ${t.studio.controls.templateCategories[template.category]}`
                  : t.studio.controls.templateCategories[template.category]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-col gap-2 border-t border-slate-200 pt-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            leadingIcon={<CloudDownload className="size-3.5" />}
            loading={syncing}
            loadingLabel={t.studio.controls.syncingTemplates}
            onClick={onSync}
          >
            {t.studio.controls.syncTemplates}
          </Button>
          {remoteCount > 0 ? (
            <Button variant="ghost" size="sm" onClick={onClearRemote}>
              {t.studio.controls.removeSynced}
            </Button>
          ) : null}
        </div>
        {sync ? (
          <p
            className={cn(
              'text-[11px] font-medium',
              sync.tone === 'error' ? 'text-danger' : 'text-emerald-600',
            )}
            role="status"
          >
            {sync.text}
          </p>
        ) : null}
      </div>
    </div>
  );
}
