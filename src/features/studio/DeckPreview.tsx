import { ChevronLeft, ChevronRight, Pencil, RefreshCw, StickyNote } from 'lucide-react';
import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { DECK_THEMES } from '@/config/themes';
import { useI18n } from '@/i18n/useI18n';
import type { GeneratedDeck, GeneratedSlide } from './types';

function SlideCanvas({
  slide,
  deck,
  compact = false,
}: {
  slide: GeneratedSlide;
  deck: GeneratedDeck;
  compact?: boolean;
}) {
  const theme = DECK_THEMES[deck.theme];
  const bengali = deck.language === 'bn' || deck.language === 'bilingual';
  const rtl = deck.language === 'ar';
  const font = bengali ? '"Noto Sans Bengali Variable", sans-serif' : `${theme.font}, sans-serif`;
  const padding = compact ? '5%' : '6%';
  const titleSize = compact ? 'clamp(7px, 2.1vw, 15px)' : 'clamp(19px, 3.2vw, 38px)';
  const bodySize = compact ? 'clamp(5px, 1.25vw, 9px)' : 'clamp(11px, 1.55vw, 18px)';

  return (
    <div
      className="relative size-full overflow-hidden"
      style={{
        background: `#${theme.background}`,
        color: `#${theme.text}`,
        direction: rtl ? 'rtl' : 'ltr',
        fontFamily: font,
        padding,
      }}
    >
      <div
        className="absolute left-0 top-0 h-full"
        style={{ width: compact ? '1.2%' : '0.9%', background: `#${theme.accent}` }}
      />
      {slide.layout === 'title' ? (
        <div className="flex size-full flex-col justify-center" style={{ paddingInline: '4%' }}>
          <div
            className="font-bold leading-[1.08]"
            style={{ fontSize: titleSize, letterSpacing: '-0.03em' }}
          >
            {slide.title}
          </div>
          {slide.bullets[0] ? (
            <div className="mt-[5%] max-w-[78%] opacity-75" style={{ fontSize: bodySize }}>
              {slide.bullets[0]}
            </div>
          ) : null}
          {!compact ? (
            <div
              className="mt-[8%] font-bold uppercase tracking-[0.18em]"
              style={{ color: `#${theme.accent}`, fontSize: 10 }}
            >
              JH SlideCraft
            </div>
          ) : null}
        </div>
      ) : (
        <div className="flex size-full flex-col" style={{ paddingInline: '3.5%' }}>
          <div
            className="rounded-full font-bold"
            style={{
              alignSelf: rtl ? 'flex-end' : 'flex-start',
              background: `#${theme.accentSoft}`,
              color: `#${theme.accent}`,
              fontSize: compact ? 6 : 10,
              padding: compact ? '1% 3%' : '4px 12px',
            }}
          >
            {String(slide.id).padStart(2, '0')}
          </div>
          <div
            className="mt-[4%] font-bold leading-[1.1]"
            style={{ fontSize: titleSize, letterSpacing: '-0.025em' }}
          >
            {slide.title}
          </div>
          <ul className="mt-[5%] space-y-[3%]" style={{ fontSize: bodySize }}>
            {slide.bullets.slice(0, compact ? 3 : 5).map((bullet, index) => (
              <li key={`${slide.id}-${index}`} className="flex gap-[2%] leading-[1.35]">
                <span style={{ color: `#${theme.accent}` }}>•</span>
                <span className="min-w-0 flex-1">{bullet}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {slide.image ? (
        <img
          src={slide.image.dataUrl}
          alt=""
          className="absolute bottom-[7%] right-[5%] h-[34%] w-[26%] rounded-md object-cover"
          style={{ boxShadow: `0 8px 24px -12px #${theme.text}55` }}
        />
      ) : null}
    </div>
  );
}

export function DeckPreview({
  deck,
  activeIndex,
  onSelect,
  onEdit,
  onRecreate,
  slideBusy,
}: {
  deck: GeneratedDeck;
  activeIndex: number;
  onSelect: (index: number) => void;
  onEdit: (index: number) => void;
  onRecreate: (index: number) => void;
  slideBusy: number | null;
}) {
  const { t } = useI18n();
  const current = deck.slides[activeIndex] ?? deck.slides[0];
  const safeIndex = Math.min(activeIndex, deck.slides.length - 1);

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (event.key === 'ArrowLeft') onSelect(Math.max(0, safeIndex - 1));
      if (event.key === 'ArrowRight') onSelect(Math.min(deck.slides.length - 1, safeIndex + 1));
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [deck.slides.length, onSelect, safeIndex]);

  if (!current) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="eyebrow">{t.studio.preview.kicker}</p>
          <h2 className="mt-1 text-[19px] font-semibold tracking-[-0.03em] text-ink">
            {deck.title}
          </h2>
        </div>
        <p className="shrink-0 text-[12px] font-semibold text-muted">
          {String(safeIndex + 1).padStart(2, '0')} / {String(deck.slides.length).padStart(2, '0')}
        </p>
      </div>

      <div className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="relative aspect-[16/9] w-full bg-slate-50">
          <SlideCanvas slide={current} deck={deck} />
          <div className="absolute inset-x-2 bottom-2 flex items-center justify-between sm:inset-x-4 sm:bottom-4">
            <IconButton
              label={t.studio.preview.previous}
              variant="glass"
              className="size-9 bg-white/95"
              disabled={safeIndex === 0}
              onClick={() => onSelect(safeIndex - 1)}
            >
              <ChevronLeft className="size-4" />
            </IconButton>
            <IconButton
              label={t.studio.preview.next}
              variant="glass"
              className="size-9 bg-white/95"
              disabled={safeIndex === deck.slides.length - 1}
              onClick={() => onSelect(safeIndex + 1)}
            >
              <ChevronRight className="size-4" />
            </IconButton>
          </div>
        </div>

        <div className="border-t border-slate-200 bg-white p-4">
          <div className="flex items-start gap-2">
            <StickyNote className="mt-0.5 size-4 shrink-0 text-iris" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted">
                {t.studio.preview.notes}
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">{current.notes}</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={<Pencil className="size-3.5" />}
              onClick={() => onEdit(safeIndex)}
            >
              {t.studio.preview.edit}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={<RefreshCw className="size-3.5" />}
              loading={slideBusy === safeIndex}
              loadingLabel={t.studio.preview.recreating}
              onClick={() => onRecreate(safeIndex)}
            >
              {t.studio.preview.recreate}
            </Button>
          </div>
        </div>
      </div>

      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {deck.slides.map((slide, index) => (
          <button
            key={slide.id}
            type="button"
            onClick={() => onSelect(index)}
            aria-label={`${t.studio.preview.slide} ${index + 1}`}
            aria-current={index === safeIndex}
            className={`w-[112px] shrink-0 overflow-hidden rounded-xl border bg-white text-left transition-shadow ${
              index === safeIndex
                ? 'border-iris shadow-[0_0_0_2px_rgba(79,70,229,0.16)]'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="aspect-[16/9] w-full">
              <SlideCanvas slide={slide} deck={deck} compact />
            </div>
            <p className="truncate px-2 py-1.5 text-[10px] font-semibold text-ink">
              {String(index + 1).padStart(2, '0')} · {slide.title}
            </p>
          </button>
        ))}
      </div>
    </section>
  );
}
