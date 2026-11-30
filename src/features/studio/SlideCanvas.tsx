import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { DECK_THEMES } from '@/config/themes';
import { fitScale, ensureWithinSlide, SLIDE_HEIGHT, SLIDE_WIDTH } from '@/lib/slide-geometry';
import type { GeneratedDeck, GeneratedSlide, SlideElement } from './types';

type ColorRole = 'text' | 'fill' | 'stroke';

export interface SlideCanvasProps {
  slide: GeneratedSlide;
  deck: GeneratedDeck;
  projectorMode?: boolean;
  interactive?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  onChange?: (element: SlideElement) => void;
  onDragEnd?: (original: SlideElement, final: SlideElement) => void;
  className?: string;
}

function asCss(color: string): string {
  return color.startsWith('#') ? color : `#${color}`;
}

function shapeClip(kind: string): string | undefined {
  switch (kind) {
    case 'triangle':
      return 'polygon(50% 0%, 100% 100%, 0% 100%)';
    case 'pyramid':
      return 'polygon(50% 0%, 100% 100%, 0% 100%)';
    case 'arrow':
      return 'polygon(0% 30%, 72% 30%, 72% 0%, 100% 50%, 72% 100%, 72% 70%, 0% 70%)';
    case 'chevron':
      return 'polygon(0% 0%, 78% 0%, 100% 50%, 78% 100%, 0% 100%, 22% 50%)';
    case 'trapezoid':
      return 'polygon(14% 0%, 86% 0%, 100% 100%, 0% 100%)';
    default:
      return undefined;
  }
}

export function SlideCanvas({
  slide,
  deck,
  projectorMode = false,
  interactive = false,
  selectedId = null,
  onSelect,
  onChange,
  onDragEnd,
  className,
}: SlideCanvasProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.25);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const update = () => {
      const width = frame.clientWidth;
      const height = frame.clientHeight;
      if (width > 0 && height > 0) setScale(fitScale(width, height));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  const theme = DECK_THEMES[deck.theme] ?? DECK_THEMES.editorial;
  const themeColors = useMemo(
    () => ({
      background: asCss(theme.background),
      surface: asCss(theme.surface),
      text: asCss(theme.text),
      muted: asCss(theme.muted),
      accent: asCss(theme.accent),
      accentSoft: asCss(theme.accentSoft),
    }),
    [theme],
  );

  function projectColor(color: string, role: ColorRole): string {
    if (!projectorMode) return asCss(color);
    const value = asCss(color).toLowerCase();
    if (value === themeColors.accent.toLowerCase()) return '#00FFFF';
    if (value === themeColors.accentSoft.toLowerCase()) return '#003B3B';
    if (value === themeColors.muted.toLowerCase()) return '#AAAAAA';
    if (value === themeColors.background.toLowerCase()) return '#000000';
    if (role === 'text') return '#FFFFFF';
    if (role === 'stroke') return '#00FFFF';
    return '#111827';
  }

  function startDrag(
    event: ReactPointerEvent<HTMLElement>,
    element: SlideElement,
    mode: 'move' | 'resize',
  ) {
    if (!interactive || !onChange) return;
    event.preventDefault();
    event.stopPropagation();
    onSelect?.(element.id);
    const startX = event.clientX;
    const startY = event.clientY;
    const origin = { x: element.x, y: element.y, w: element.w, h: element.h };
    let latest = element;

    function handleMove(moveEvent: PointerEvent) {
      const dx = (moveEvent.clientX - startX) / scale;
      const dy = (moveEvent.clientY - startY) / scale;
      const next = mode === 'move'
        ? { ...element, x: origin.x + dx, y: origin.y + dy }
        : { ...element, w: origin.w + dx, h: origin.h + dy };
      latest = ensureWithinSlide(next);
      onChange?.(latest);
    }
    function handleUp() {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      if (latest !== element) onDragEnd?.(element, latest);
    }
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp, { once: true });
  }

  const background = slide.background ?? { kind: 'solid' as const, color: themeColors.background };
  const backgroundStyle =
    background.kind === 'gradient'
      ? `linear-gradient(${background.vertical === false ? '90deg' : '180deg'}, ${projectColor(background.color, 'fill')}, ${projectColor(background.color2 ?? themeColors.accentSoft, 'fill')})`
      : projectColor(background.color, 'fill');

  const elements = [...(slide.elements ?? [])].sort((a, b) => a.z - b.z);

  function renderElement(element: SlideElement) {
    const selected = interactive && selectedId === element.id;
    const base: CSSProperties = {
      position: 'absolute',
      left: element.x,
      top: element.y,
      width: element.w,
      height: element.h,
      zIndex: element.z + 1,
      outline: selected ? '3px solid #6366F1' : undefined,
      outlineOffset: 2,
      touchAction: interactive ? 'none' : undefined,
      cursor: interactive ? 'move' : undefined,
    };

    if (element.type === 'text') {
      return (
        <div
          key={element.id}
          style={{
            ...base,
            fontFamily: element.fontFamily,
            fontSize: element.fontSize,
            fontWeight: element.bold ? 700 : 400,
            fontStyle: element.italic ? 'italic' : 'normal',
            textDecoration: element.underline ? 'underline' : undefined,
            textAlign: element.align,
            lineHeight: element.lineHeight,
            color: projectColor(element.color, 'text'),
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            overflow: 'hidden',
          }}
          onPointerDown={(event) => startDrag(event, element, 'move')}
        >
          {element.text}
        </div>
      );
    }

    if (element.type === 'shape') {
      const clip = shapeClip(element.shape);
      const isLine = element.shape === 'line';
      return (
        <div
          key={element.id}
          style={{
            ...base,
            background: isLine
              ? projectColor(element.stroke, 'stroke')
              : projectColor(element.fill, 'fill'),
            border: clip || isLine ? undefined : `${Math.max(1, element.strokeWidth)}px solid ${projectColor(element.stroke, 'stroke')}`,
            clipPath: clip,
            borderRadius: element.shape === 'roundRect' ? 18 : element.shape === 'ellipse' ? '50%' : 8,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 12,
            textAlign: 'center',
            color: projectColor(element.textColor, 'text'),
            fontSize: element.textSize,
            fontWeight: 700,
            overflow: 'hidden',
          }}
          onPointerDown={(event) => startDrag(event, element, 'move')}
        >
          {isLine ? null : element.text}
        </div>
      );
    }

    if (element.type === 'image') {
      return (
        <img
          key={element.id}
          src={element.src}
          alt=""
          draggable={false}
          style={{
            ...base,
            objectFit: element.fit,
            borderRadius: element.radius,
          }}
          onPointerDown={(event) => startDrag(event, element, 'move')}
        />
      );
    }

    if (element.type === 'table') {
      return (
        <div key={element.id} style={{ ...base, overflow: 'hidden' }} onPointerDown={(event) => startDrag(event, element, 'move')}>
          <table style={{ width: '100%', height: '100%', borderCollapse: 'collapse', fontSize: element.fontSize, tableLayout: 'fixed' }}>
            <tbody>
              {element.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) => {
                    const isHeader = element.headerRow && rowIndex === 0;
                    const Cell = isHeader ? 'th' : 'td';
                    return (
                      <Cell
                        key={cellIndex}
                        style={{
                          border: `1px solid ${projectColor(element.borderColor, 'stroke')}`,
                          padding: 8,
                          background: isHeader ? projectColor(themeColors.accent, 'fill') : rowIndex % 2 === 0 ? projectColor(themeColors.surface, 'fill') : 'transparent',
                          color: isHeader ? '#FFFFFF' : projectColor(themeColors.text, 'text'),
                          fontWeight: isHeader ? 700 : 400,
                          wordBreak: 'break-word',
                          verticalAlign: 'middle',
                        }}
                      >
                        {cell}
                      </Cell>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    const max = Math.max(1, ...element.values.map((value) => Math.abs(value)));
    const chartColor = projectColor(element.colors[0] ?? themeColors.accent, 'fill');
    const softColor = projectColor(element.colors[1] ?? themeColors.accentSoft, 'fill');

    return (
      <div key={element.id} style={{ ...base, overflow: 'hidden' }} onPointerDown={(event) => startDrag(event, element, 'move')}>
        {element.title ? (
          <div style={{ fontSize: 20, fontWeight: 700, color: projectColor(themeColors.muted, 'text') }}>{element.title}</div>
        ) : null}
        {element.chart === 'bar' ? (
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: element.h - 36, padding: '8px 12px 0' }}>
            {element.values.map((value, index) => (
              <div key={index} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, minWidth: 0 }}>
                <div style={{ fontSize: 15, color: chartColor, fontWeight: 700 }}>{value}</div>
                <div style={{ width: '100%', height: `${Math.max(2, (Math.abs(value) / max) * (element.h - 110))}px`, background: chartColor, borderRadius: 8 }} />
                <div style={{ fontSize: 14, color: projectColor(themeColors.muted, 'text'), textAlign: 'center', wordBreak: 'break-word' }}>
                  {element.labels[index] ?? ''}
                </div>
              </div>
            ))}
          </div>
        ) : null}
        {element.chart === 'line' ? (
          <svg viewBox={`0 0 ${element.w} ${element.h - 36}`} style={{ width: '100%', height: element.h - 36 }} aria-hidden="true">
            <polyline
              fill="none"
              stroke={chartColor}
              strokeWidth={6}
              points={element.values.map((value, index) => {
                const x = element.values.length === 1 ? element.w / 2 : (index / (element.values.length - 1)) * (element.w - 60) + 30;
                const y = (element.h - 36) - 24 - (Math.abs(value) / max) * (element.h - 110);
                return `${x},${y}`;
              }).join(' ')}
            />
            {element.values.map((value, index) => {
              const x = element.values.length === 1 ? element.w / 2 : (index / (element.values.length - 1)) * (element.w - 60) + 30;
              const y = (element.h - 36) - 24 - (Math.abs(value) / max) * (element.h - 110);
              return <circle key={index} cx={x} cy={y} r={7} fill={softColor} />;
            })}
          </svg>
        ) : null}
        {element.chart === 'pie' ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, padding: 12 }}>
            <div
              style={{
                width: Math.min(element.h - 60, 240),
                height: Math.min(element.h - 60, 240),
                borderRadius: '50%',
                background: `conic-gradient(${element.values.map((value, index) => {
                  const total = Math.max(1, element.values.reduce((sum, item) => sum + Math.abs(item), 0));
                  const before = element.values.slice(0, index).reduce((sum, item) => sum + Math.abs(item), 0);
                  const after = before + Math.abs(value);
                  return `${element.colors[index % element.colors.length] ?? chartColor} ${(before / total) * 100}% ${(after / total) * 100}%`;
                }).join(', ')})`,
              }}
            />
            <div style={{ display: 'grid', gap: 6, fontSize: 18 }}>
              {element.labels.map((label, index) => (
                <span key={index} style={{ color: projectColor(themeColors.text, 'text') }}>{label}: {element.values[index]}</span>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div ref={frameRef} className={`flex size-full items-center justify-center overflow-hidden ${className ?? ''}`}>
      <div style={{ width: SLIDE_WIDTH * scale, height: SLIDE_HEIGHT * scale, position: 'relative' }}>
        <div
          style={{
            width: SLIDE_WIDTH,
            height: SLIDE_HEIGHT,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            position: 'absolute',
            inset: 0,
            background: backgroundStyle,
            direction: deck.language === 'ar' ? 'rtl' : 'ltr',
            fontFamily: deck.language === 'bn' || deck.language === 'bilingual'
              ? '"Noto Sans Bengali Variable", "Nirmala UI", Vrinda, sans-serif'
              : `${theme.font}, sans-serif`,
          }}
          onPointerDown={(event) => {
            if (interactive && event.target === event.currentTarget) onSelect?.(null);
          }}
        >
          {elements.map(renderElement)}
          {interactive && selectedId ? (
            <div
              role="button"
              aria-label="Resize element"
              onPointerDown={(event) => {
                const selected = elements.find((element) => element.id === selectedId);
                if (selected) startDrag(event, selected, 'resize');
              }}
              style={{
                position: 'absolute',
                left: (elements.find((element) => element.id === selectedId)?.x ?? 0) + (elements.find((element) => element.id === selectedId)?.w ?? 0) - 10,
                top: (elements.find((element) => element.id === selectedId)?.y ?? 0) + (elements.find((element) => element.id === selectedId)?.h ?? 0) - 10,
                width: 22,
                height: 22,
                borderRadius: 6,
                background: '#6366F1',
                border: '3px solid #FFFFFF',
                zIndex: 200,
                touchAction: 'none',
                cursor: 'nwse-resize',
              }}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
