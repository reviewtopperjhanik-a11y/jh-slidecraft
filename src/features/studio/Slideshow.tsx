import { ChevronLeft, ChevronRight, StickyNote, X } from 'lucide-react';
import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { IconButton } from '@/components/ui/IconButton';
import { useI18n } from '@/i18n/useI18n';
import type { GeneratedDeck, SlideTransition } from './types';
import { SlideCanvas } from './SlideCanvas';

/** Keyframes injected once per slideshow so transitions work without a CSS build step. */
const TRANSITION_STYLES = `
@keyframes jhFadeIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes jhSlideIn { from { opacity: 0; transform: translateX(72px); } to { opacity: 1; transform: translateX(0); } }
@keyframes jhZoomIn { from { opacity: 0; transform: scale(0.84); } to { opacity: 1; transform: scale(1); } }
.jh-anim-fade { animation: jhFadeIn 0.45s ease both; }
.jh-anim-slide { animation: jhSlideIn 0.45s cubic-bezier(0.22, 1, 0.36, 1) both; }
.jh-anim-zoom { animation: jhZoomIn 0.5s cubic-bezier(0.22, 1, 0.36, 1) both; }
`;

const ANIMATION_CLASS: Record<SlideTransition, string> = {
  none: '',
  fade: 'jh-anim-fade',
  slide: 'jh-anim-slide',
  zoom: 'jh-anim-zoom',
};

export interface SlideshowProps {
  deck: GeneratedDeck;
  initialIndex: number;
  onExit: (index: number) => void;
}

export function Slideshow({ deck, initialIndex, onExit }: SlideshowProps) {
  const { t } = useI18n();
  const [index, setIndex] = useState(() => Math.min(Math.max(0, initialIndex), deck.slides.length - 1));
  const [notesOpen, setNotesOpen] = useState(false);
  const [enterKey, setEnterKey] = useState(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const shownIndex = useRef(index);

  const slide = deck.slides[index];

  // Re-trigger the entrance animation whenever the visible slide changes.
  useEffect(() => {
    if (shownIndex.current !== index) {
      shownIndex.current = index;
      setEnterKey((value) => value + 1);
    }
  }, [index]);

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'ArrowRight' || event.key === ' ' || event.key === 'PageDown') {
        event.preventDefault();
        setIndex((current) => Math.min(deck.slides.length - 1, current + 1));
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault();
        setIndex((current) => Math.max(0, current - 1));
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [deck.slides.length]);

  function handleTouchStart(event: TouchEvent) {
    const touch = event.touches[0];
    if (touch) touchStart.current = { x: touch.clientX, y: touch.clientY };
  }

  function handleTouchEnd(event: TouchEvent) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) setIndex((current) => Math.min(deck.slides.length - 1, current + 1));
    else setIndex((current) => Math.max(0, current - 1));
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col bg-black"
      role="dialog"
      aria-modal="true"
      aria-label={t.studio.slideshow.title}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="flex shrink-0 items-center justify-between gap-3 px-4 py-3 text-white sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="truncate text-[13px] font-semibold sm:text-[15px]">{deck.title}</span>
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold tabular-nums">
            {index + 1} / {deck.slides.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setNotesOpen((open) => !open)}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold transition-colors ${
              notesOpen ? 'bg-white text-black' : 'bg-white/15 text-white hover:bg-white/25'
            }`}
            aria-expanded={notesOpen}
          >
            <StickyNote className="size-3.5" />
            {notesOpen ? t.studio.slideshow.hideNotes : t.studio.slideshow.notes}
          </button>
          <IconButton label={t.studio.slideshow.exit} variant="glass" className="size-9 bg-white/15 text-white" onClick={() => onExit(index)}>
            <X className="size-4" />
          </IconButton>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-2 sm:px-6 sm:pb-6">
        {slide ? (
          <style>{TRANSITION_STYLES}</style>
        ) : null}
        {slide ? (
          <div key={enterKey} className={`size-full max-w-[1600px] ${ANIMATION_CLASS[slide.transition ?? 'none']}`}>
            <SlideCanvas slide={slide} deck={deck} />
          </div>
        ) : null}
        <div className="pointer-events-none absolute inset-x-2 bottom-3 flex items-center justify-between sm:inset-x-6 sm:bottom-6">
          <IconButton
            label={t.studio.slideshow.previous}
            variant="glass"
            className="pointer-events-auto size-11 bg-white/90 text-black disabled:opacity-40"
            disabled={index === 0}
            onClick={() => setIndex((current) => Math.max(0, current - 1))}
          >
            <ChevronLeft className="size-5" />
          </IconButton>
          <IconButton
            label={t.studio.slideshow.next}
            variant="glass"
            className="pointer-events-auto size-11 bg-white/90 text-black disabled:opacity-40"
            disabled={index === deck.slides.length - 1}
            onClick={() => setIndex((current) => Math.min(deck.slides.length - 1, current + 1))}
          >
            <ChevronRight className="size-5" />
          </IconButton>
        </div>
      </div>

      {notesOpen ? (
        <div className="shrink-0 border-t border-white/15 bg-neutral-900 px-4 py-3 text-white sm:px-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/60">{t.studio.slideshow.notes}</p>
          <p className="mt-1 max-h-24 overflow-y-auto text-[13px] leading-relaxed text-white/90">
            {slide?.notes || '—'}
          </p>
        </div>
      ) : (
        <p className="shrink-0 pb-3 text-center text-[10.5px] text-white/45 sm:pb-4">
          {t.studio.slideshow.hint}
        </p>
      )}
    </div>
  );
}
