import { DECK_THEMES } from '@/config/themes';
import { SLIDE_HEIGHT, SLIDE_WIDTH, clamp } from '@/lib/slide-geometry';
import {
  newSlideElementId,
  type ChartKind,
  type ChartSlideElement,
  type GeneratedDeck,
  type GeneratedSlide,
  type ImageSlideElement,
  type ShapeKind,
  type ShapeSlideElement,
  type SlideElement,
  type TableSlideElement,
  type TextAlign,
  type TextSlideElement,
} from './types';

type Palette = {
  background: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  accentSoft: string;
  font: string;
};

function palette(deck: GeneratedDeck): Palette {
  const theme = DECK_THEMES[deck.theme] ?? DECK_THEMES.editorial;
  const withHash = (value: string) => (value.startsWith('#') ? value : `#${value}`);
  return {
    background: withHash(theme.background),
    surface: withHash(theme.surface),
    text: withHash(theme.text),
    muted: withHash(theme.muted),
    accent: withHash(theme.accent),
    accentSoft: withHash(theme.accentSoft),
    font: deck.language === 'bn' || deck.language === 'bilingual'
      ? '"Noto Sans Bengali Variable", "Nirmala UI", Vrinda, sans-serif'
      : `${theme.font}, sans-serif`,
  };
}

function autoFontSize(text: string, base: number, boxW: number, boxH: number): number {
  let size = base;
  while (size > 12) {
    const charsPerLine = Math.max(10, Math.floor(boxW / (size * 0.52)));
    const explicitLines = text.split('\n').length;
    const wrappedLines = text
      .split('\n')
      .reduce((total, line) => total + Math.max(1, Math.ceil(line.length / charsPerLine)), 0);
    const lines = Math.max(explicitLines, wrappedLines);
    if (lines * size * 1.38 <= boxH) break;
    size -= 2;
  }
  return size;
}

function text(
  value: string,
  x: number,
  y: number,
  w: number,
  h: number,
  p: Palette,
  overrides: Partial<TextSlideElement> = {},
): TextSlideElement {
  const size = overrides.fontSize ?? autoFontSize(value, 28, w, h);
  return {
    id: newSlideElementId(),
    type: 'text',
    x,
    y,
    w,
    h,
    z: 0,
    text: value,
    fontFamily: p.font,
    bold: false,
    italic: false,
    underline: false,
    align: 'left' as TextAlign,
    color: p.text,
    lineHeight: 1.3,
    ...overrides,
    fontSize: size,
  };
}

function shape(
  kind: ShapeKind,
  x: number,
  y: number,
  w: number,
  h: number,
  p: Palette,
  overrides: Partial<ShapeSlideElement> = {},
): ShapeSlideElement {
  return {
    id: newSlideElementId(),
    type: 'shape',
    x,
    y,
    w,
    h,
    z: 0,
    shape: kind,
    fill: p.accent,
    stroke: p.accent,
    strokeWidth: 1,
    text: '',
    textColor: '#FFFFFF',
    textSize: 22,
    ...overrides,
  };
}

function image(src: string, x: number, y: number, w: number, h: number): ImageSlideElement {
  return {
    id: newSlideElementId(),
    type: 'image',
    x,
    y,
    w,
    h,
    z: 0,
    src,
    fit: 'cover',
    radius: 14,
  };
}

function table(rows: string[][], x: number, y: number, w: number, h: number, p: Palette): TableSlideElement {
  return {
    id: newSlideElementId(),
    type: 'table',
    x,
    y,
    w,
    h,
    z: 0,
    rows: rows.map((row) => row.map(String)),
    headerRow: true,
    fontSize: rows.length > 7 ? 17 : 21,
    borderColor: p.muted,
  };
}

function chart(
  labels: string[],
  values: number[],
  title: string,
  x: number,
  y: number,
  w: number,
  h: number,
  p: Palette,
  kind: ChartKind = 'bar',
): ChartSlideElement {
  return {
    id: newSlideElementId(),
    type: 'chart',
    x,
    y,
    w,
    h,
    z: 0,
    chart: kind,
    labels,
    values,
    colors: [p.accent, p.accentSoft, p.muted],
    title,
  };
}

function withZ(elements: SlideElement[]): SlideElement[] {
  return elements.map((element, index) => ({ ...element, z: index }));
}

function bulletLines(slide: GeneratedSlide): string[] {
  return slide.bullets.filter((bullet) => bullet.trim().length > 0);
}

function buildTitleElements(slide: GeneratedSlide, p: Palette): SlideElement[] {
  return [
    shape('rect', 0, 0, 14, SLIDE_HEIGHT, p, { fill: p.accent, stroke: p.accent, strokeWidth: 0 }),
    text(slide.title, 92, 200, 1040, 230, p, {
      fontSize: autoFontSize(slide.title, 62, 1040, 230),
      bold: true,
      align: 'center',
      color: p.text,
      lineHeight: 1.1,
    }),
    text(slide.bullets[0] ?? '', 160, 450, 960, 100, p, {
      fontSize: 28,
      align: 'center',
      color: p.muted,
    }),
    text('JH SLIDECRAFT', 92, 640, 600, 40, p, {
      fontSize: 16,
      bold: true,
      color: p.accent,
    }),
  ];
}

function buildSectionElements(slide: GeneratedSlide, p: Palette): SlideElement[] {
  return [
    shape('rect', 0, 0, 14, SLIDE_HEIGHT, p, { fill: p.accent, stroke: p.accent, strokeWidth: 0 }),
    text(slide.title, 110, 240, 1060, 220, p, {
      fontSize: autoFontSize(slide.title, 58, 1060, 220),
      bold: true,
      align: 'center',
      lineHeight: 1.1,
    }),
    text(slide.bullets[0] ?? '', 160, 480, 960, 90, p, {
      fontSize: 27,
      align: 'center',
      color: p.muted,
    }),
    text('JH SLIDECRAFT', 110, 640, 600, 40, p, {
      fontSize: 16,
      bold: true,
      color: p.accent,
    }),
  ];
}

function splitIntoColumns(bullets: string[]): string[][] {
  if (bullets.length <= 6) return [bullets];
  const columns = bullets.length > 10 ? 2 : 1;
  if (columns === 1) return [bullets];
  const per = Math.ceil(bullets.length / 2);
  return [bullets.slice(0, per), bullets.slice(per)];
}

function buildContentElements(slide: GeneratedSlide, p: Palette): SlideElement[] {
  const elements: SlideElement[] = [
    shape('rect', 0, 0, 14, SLIDE_HEIGHT, p, { fill: p.accent, stroke: p.accent, strokeWidth: 0 }),
    shape('roundRect', 68, 52, 104, 52, p, { fill: p.accentSoft, stroke: p.accentSoft, strokeWidth: 0 }),
    text(String(slide.id).padStart(2, '0'), 68, 52, 104, 52, p, {
      fontSize: 21,
      bold: true,
      align: 'center',
      color: p.accent,
      lineHeight: 1,
    }),
    text(slide.title, 68, 128, 1144, 120, p, {
      fontSize: autoFontSize(slide.title, 46, 1144, 120),
      bold: true,
      lineHeight: 1.12,
    }),
  ];

  const bullets = bulletLines(slide);
  const columns = splitIntoColumns(bullets);
  const width = columns.length === 2 ? 540 : 1120;
  columns.forEach((column, columnIndex) => {
    const x = 68 + columnIndex * (width + 36);
    const value = column.map((line) => `•  ${line}`).join('\n');
    elements.push(
      text(value, x, 276, width, 360, p, {
        fontSize: autoFontSize(value, 29, width, 360),
        color: p.text,
        lineHeight: 1.38,
      }),
    );
  });

  elements.push(
    text(`${slide.id} / ${slide.id}`, 1070, 662, 140, 30, p, {
      fontSize: 15,
      align: 'right',
      color: p.muted,
    }),
  );

  if (slide.image) {
    elements.push(image(slide.image.dataUrl, 930, 420, 270, 180));
  }
  return elements;
}

function buildArrowFlowElements(slide: GeneratedSlide, p: Palette): SlideElement[] {
  const elements: SlideElement[] = [
    shape('rect', 0, 0, 14, SLIDE_HEIGHT, p, { fill: p.accent, stroke: p.accent, strokeWidth: 0 }),
    text(slide.title, 68, 100, 1144, 130, p, {
      fontSize: autoFontSize(slide.title, 44, 1144, 130),
      bold: true,
    }),
  ];
  const steps = bulletLines(slide).slice(0, 8);
  const rows = steps.length > 4 ? 2 : 1;
  const perRow = Math.ceil(steps.length / rows);
  const availableHeight = rows === 2 ? 320 : 360;
  const stepHeight = rows === 2 ? 116 : 168;
  steps.forEach((step, index) => {
    const row = Math.floor(index / perRow);
    const inRow = index % perRow;
    const countInRow = Math.min(perRow, steps.length - row * perRow);
    const gap = 18;
    const width = (1120 - gap * (countInRow - 1)) / countInRow;
    const x = 80 + inRow * (width + gap);
    const y = 280 + row * (availableHeight / rows + 16);
    elements.push(
      shape('chevron', x, y, width, stepHeight, p, {
        fill: index % 2 === 0 ? p.accent : p.accentSoft,
        stroke: p.accent,
        textColor: index % 2 === 0 ? '#FFFFFF' : p.text,
      }),
      text(step, x + 22, y + 12, Math.max(40, width - 58), stepHeight - 24, p, {
        fontSize: autoFontSize(step, 22, width - 58, stepHeight - 24),
        bold: true,
        align: 'center',
        color: index % 2 === 0 ? '#FFFFFF' : p.text,
        lineHeight: 1.18,
      }),
    );
  });
  return elements;
}

function buildPyramidElements(slide: GeneratedSlide, p: Palette): SlideElement[] {
  const elements: SlideElement[] = [
    shape('rect', 0, 0, 14, SLIDE_HEIGHT, p, { fill: p.accent, stroke: p.accent, strokeWidth: 0 }),
    text(slide.title, 68, 100, 1144, 130, p, {
      fontSize: autoFontSize(slide.title, 44, 1144, 130),
      bold: true,
    }),
  ];
  const tiers = bulletLines(slide).slice(0, 7);
  const tierHeight = Math.min(96, 360 / Math.max(1, tiers.length));
  tiers.forEach((tier, index) => {
    const width = 980 * (1 - index * (0.62 / Math.max(1, tiers.length)));
    const x = (SLIDE_WIDTH - width) / 2;
    const y = 250 + index * (tierHeight + 8);
    elements.push(
      shape('trapezoid', x, y, width, tierHeight, p, {
        fill: index % 2 === 0 ? p.accent : p.accentSoft,
        stroke: p.accent,
        textColor: index % 2 === 0 ? '#FFFFFF' : p.text,
      }),
      text(tier, x + 40, y + 8, width - 80, tierHeight - 16, p, {
        fontSize: autoFontSize(tier, 22, width - 80, tierHeight - 16),
        bold: true,
        align: 'center',
        color: index % 2 === 0 ? '#FFFFFF' : p.text,
        lineHeight: 1.12,
      }),
    );
  });
  return elements;
}

function buildTableElements(slide: GeneratedSlide, p: Palette): SlideElement[] {
  const rows = slide.tableRows?.length
    ? slide.tableRows
    : bulletLines(slide).map((bullet, index) => [String(index + 1), bullet, '']);
  return [
    shape('rect', 0, 0, 14, SLIDE_HEIGHT, p, { fill: p.accent, stroke: p.accent, strokeWidth: 0 }),
    text(slide.title, 68, 80, 1144, 130, p, {
      fontSize: autoFontSize(slide.title, 44, 1144, 130),
      bold: true,
    }),
    table(rows, 68, 236, 1144, Math.min(410, 110 + rows.length * 52), p),
  ];
}

function buildChartElements(slide: GeneratedSlide, p: Palette): SlideElement[] {
  const data = slide.chartData ?? {
    labels: bulletLines(slide).slice(0, 8).map((_, index) => `Item ${index + 1}`),
    values: bulletLines(slide).slice(0, 8).map((_, index) => 40 + ((index * 17) % 60)),
    label: 'Values',
  };
  return [
    shape('rect', 0, 0, 14, SLIDE_HEIGHT, p, { fill: p.accent, stroke: p.accent, strokeWidth: 0 }),
    text(slide.title, 68, 80, 1144, 130, p, {
      fontSize: autoFontSize(slide.title, 44, 1144, 130),
      bold: true,
    }),
    chart(data.labels, data.values, data.label, 96, 236, 1088, 400, p),
  ];
}

function buildCodeElements(slide: GeneratedSlide, p: Palette): SlideElement[] {
  const code = slide.codeSnippet || slide.bullets.join('\n');
  return [
    shape('rect', 0, 0, SLIDE_WIDTH, SLIDE_HEIGHT, p, {
      fill: p.background,
      stroke: p.background,
      strokeWidth: 0,
    }),
    shape('roundRect', 68, 52, 104, 52, p, { fill: p.accentSoft, stroke: p.accentSoft, strokeWidth: 0 }),
    text('CODE', 68, 52, 104, 52, p, {
      fontSize: 21,
      bold: true,
      align: 'center',
      color: p.accent,
      lineHeight: 1,
    }),
    text(slide.title, 68, 128, 1144, 110, p, {
      fontSize: autoFontSize(slide.title, 42, 1144, 110),
      bold: true,
    }),
    shape('roundRect', 68, 260, 1144, 388, p, {
      fill: '#1E1E1E',
      stroke: p.accent,
      strokeWidth: 2,
    }),
    text(code, 100, 286, 1080, 336, p, {
      fontFamily: '"JetBrains Mono", Consolas, monospace',
      fontSize: autoFontSize(code, 22, 1080, 336),
      color: '#D4D4D4',
      lineHeight: 1.35,
    }),
  ];
}

function buildConclusionElements(slide: GeneratedSlide, p: Palette): SlideElement[] {
  const elements: SlideElement[] = [
    shape('rect', 0, 0, SLIDE_WIDTH, SLIDE_HEIGHT, p, {
      fill: p.background,
      stroke: p.background,
      strokeWidth: 0,
    }),
    shape('roundRect', 260, 150, 760, 440, p, {
      fill: p.accentSoft,
      stroke: p.accent,
      strokeWidth: 2,
    }),
    text(slide.title, 310, 190, 660, 120, p, {
      fontSize: autoFontSize(slide.title, 42, 660, 120),
      bold: true,
      align: 'center',
    }),
  ];
  const bullets = bulletLines(slide);
  const lines = bullets.length ? bullets.map((line) => `✓  ${line}`).join('\n') : 'Key takeaways go here.';
  elements.push(
    text(lines, 320, 330, 640, 220, p, {
      fontSize: autoFontSize(lines, 26, 640, 220),
      lineHeight: 1.4,
    }),
  );
  if (slide.image) elements.push(image(slide.image.dataUrl, 950, 480, 240, 150));
  return elements;
}

export function buildElementsForSlide(slide: GeneratedSlide, deck: GeneratedDeck): SlideElement[] {
  const p = palette(deck);
  let elements: SlideElement[];
  switch (slide.layout) {
    case 'title':
      elements = buildTitleElements(slide, p);
      break;
    case 'section':
      elements = buildSectionElements(slide, p);
      break;
    case 'arrow_flow':
      elements = buildArrowFlowElements(slide, p);
      break;
    case 'pyramid':
      elements = buildPyramidElements(slide, p);
      break;
    case 'table':
      elements = buildTableElements(slide, p);
      break;
    case 'chart':
      elements = buildChartElements(slide, p);
      break;
    case 'code':
      elements = buildCodeElements(slide, p);
      break;
    case 'conclusion':
      elements = buildConclusionElements(slide, p);
      break;
    case 'content':
    default:
      elements = buildContentElements(slide, p);
      break;
  }
  return withZ(elements);
}

export function materializeDeck(deck: GeneratedDeck): GeneratedDeck {
  const theme = DECK_THEMES[deck.theme] ?? DECK_THEMES.editorial;
  return {
    ...deck,
    slides: deck.slides.map((slide) => ({
      ...slide,
      background: slide.background ?? {
        kind: 'solid',
        color: theme.background.startsWith('#') ? theme.background : `#${theme.background}`,
      },
      elements: slide.elements?.length ? slide.elements : buildElementsForSlide(slide, deck),
    })),
  };
}

export function blankSlide(id: number, title: string, themeId: GeneratedDeck['theme']): GeneratedSlide {
  const theme = DECK_THEMES[themeId] ?? DECK_THEMES.editorial;
  const deck: GeneratedDeck = {
    title,
    language: 'en',
    theme: themeId,
    slides: [],
  };
  const base: GeneratedSlide = {
    id,
    title,
    bullets: ['Add your first point here', 'Add a second point here', 'Add a third point here'],
    notes: '',
    layout: 'content',
    background: { kind: 'solid', color: `#${theme.background}` },
  };
  return { ...base, elements: buildElementsForSlide(base, deck) };
}

export function createTextElement(deck: GeneratedDeck, value = 'Double-tap to edit this text'): TextSlideElement {
  const p = palette(deck);
  return {
    id: newSlideElementId(),
    type: 'text',
    x: clamp(180, 0, SLIDE_WIDTH - 480),
    y: clamp(260, 0, SLIDE_HEIGHT - 140),
    w: 480,
    h: 120,
    z: 99,
    text: value,
    fontFamily: p.font,
    fontSize: 32,
    bold: false,
    italic: false,
    underline: false,
    align: 'left',
    color: p.text,
    lineHeight: 1.3,
  };
}

export function createShapeElement(deck: GeneratedDeck, kind: ShapeKind): ShapeSlideElement {
  const p = palette(deck);
  return shape(kind, clamp(480, 0, SLIDE_WIDTH - 280), clamp(300, 0, SLIDE_HEIGHT - 180), 280, 160, p, { z: 99 });
}

export function createImageElement(src: string): ImageSlideElement {
  return image(src, clamp(440, 0, SLIDE_WIDTH - 360), clamp(220, 0, SLIDE_HEIGHT - 260), 360, 240);
}

export function createTableElement(deck: GeneratedDeck, rows: number, columns: number): TableSlideElement {
  const p = palette(deck);
  const safeRows = Math.min(12, Math.max(2, rows));
  const safeColumns = Math.min(8, Math.max(2, columns));
  const grid = Array.from({ length: safeRows }, (_, rowIndex) =>
    Array.from({ length: safeColumns }, (_, columnIndex) =>
      rowIndex === 0 ? `Header ${columnIndex + 1}` : `Cell ${rowIndex} · ${columnIndex + 1}`,
    ),
  );
  return table(grid, 160, 220, 960, Math.min(420, 80 + safeRows * 48), p);
}

export function createChartElement(deck: GeneratedDeck, labels: string[], values: number[], kind: ChartKind = 'bar'): ChartSlideElement {
  const p = palette(deck);
  return chart(labels, values, 'Values', 150, 220, 980, 400, p, kind);
}
