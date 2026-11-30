import { DECK_THEMES } from '@/config/themes';
import type {
  ChartSlideElement,
  GeneratedDeck,
  GeneratedSlide,
  ShapeKind,
  ShapeSlideElement,
  SlideElement,
  TableSlideElement,
  TextSlideElement,
  ImageSlideElement,
} from '@/features/studio/types';
import { pxToInches } from './slide-geometry';

type PptxApi = import('pptxgenjs').default;
type Slide = ReturnType<PptxApi['addSlide']>;

const SHAPE_MAP: Record<ShapeKind, string> = {
  rect: 'rect',
  roundRect: 'roundRect',
  ellipse: 'ellipse',
  arrow: 'rightArrow',
  chevron: 'chevron',
  triangle: 'triangle',
  trapezoid: 'trapezoid',
  pyramid: 'triangle',
  line: 'line',
};

function hex(color: string): string {
  return color.replace(/^#/, '');
}

function fontFace(family: string): string {
  return family.split(',')[0].replace(/["']/g, '').trim() || 'Manrope';
}

function addText(page: Slide, element: TextSlideElement): void {
  page.addText(element.text, {
    x: pxToInches(element.x),
    y: pxToInches(element.y),
    w: pxToInches(element.w),
    h: pxToInches(element.h),
    fontFace: fontFace(element.fontFamily),
    fontSize: Math.max(6, element.fontSize * 0.75),
    bold: element.bold,
    italic: element.italic,
    underline: element.underline ? { style: 'sng' } : undefined,
    align: element.align,
    color: hex(element.color),
    valign: 'top',
    breakLine: false,
    lineSpacingMultiple: element.lineHeight,
    margin: 0,
    fit: 'shrink',
  });
}

function addShape(pptx: PptxApi, page: Slide, element: ShapeSlideElement): void {
  const isLine = element.shape === 'line';
  const options: Record<string, unknown> = {
    x: pxToInches(element.x),
    y: pxToInches(element.y),
    w: pxToInches(element.w),
    h: pxToInches(element.h),
    line: isLine
      ? { color: hex(element.stroke), width: Math.max(1, element.strokeWidth) }
      : element.strokeWidth > 0
        ? { color: hex(element.stroke), width: element.strokeWidth }
        : { color: hex(element.fill), transparency: 100 },
  };
  if (!isLine) options.fill = { color: hex(element.fill) };
  if (element.text && !isLine) {
    options.text = element.text;
    options.fontSize = Math.max(6, element.textSize * 0.75);
    options.color = hex(element.textColor);
    options.bold = true;
    options.align = 'center';
    options.valign = 'middle';
    options.margin = 0.02;
    options.fit = 'shrink';
  }
  page.addShape(pptx.ShapeType[SHAPE_MAP[element.shape] as keyof typeof pptx.ShapeType], options as Parameters<Slide['addShape']>[1]);
}

function addImage(page: Slide, element: ImageSlideElement): void {
  page.addImage({
    data: element.src,
    x: pxToInches(element.x),
    y: pxToInches(element.y),
    w: pxToInches(element.w),
    h: pxToInches(element.h),
    sizing: {
      type: element.fit === 'cover' ? 'crop' : 'contain',
      w: pxToInches(element.w),
      h: pxToInches(element.h),
    },
  });
}

function addTable(pptx: PptxApi, page: Slide, element: TableSlideElement, deck: GeneratedDeck): void {
  const theme = DECK_THEMES[deck.theme] ?? DECK_THEMES.editorial;
  const columns = Math.max(1, ...element.rows.map((row) => row.length));
  const rows = element.rows.map((row, rowIndex) =>
    Array.from({ length: columns }, (_, columnIndex) => {
      const isHeader = element.headerRow && rowIndex === 0;
      return {
        text: row[columnIndex] ?? '',
        options: {
          fontSize: Math.max(6, element.fontSize * 0.75),
          color: isHeader ? 'FFFFFF' : hex(theme.text),
          bold: isHeader,
          fill: { color: isHeader ? hex(theme.accent) : rowIndex % 2 === 0 ? hex(theme.surface) : hex(theme.background) },
          border: { type: 'solid', pt: 1, color: hex(element.borderColor) },
          valign: 'middle',
          margin: 0.04,
        },
      };
    }),
  );
  page.addTable(rows as Parameters<Slide['addTable']>[0], {
    x: pxToInches(element.x),
    y: pxToInches(element.y),
    w: pxToInches(element.w),
    h: pxToInches(element.h),
    colW: Array(columns).fill(pxToInches(element.w / columns)),
    rowH: pxToInches(element.h / Math.max(1, element.rows.length)),
    fontFace: fontFace(theme.font),
    border: { type: 'solid', pt: 1, color: hex(element.borderColor) },
    valign: 'middle',
  });
  void pptx;
}

function addChart(pptx: PptxApi, page: Slide, element: ChartSlideElement): void {
  const type = element.chart === 'pie' ? 'pie' : element.chart === 'line' ? 'line' : 'bar';
  const max = Math.max(1, ...element.values.map((value) => Math.abs(value)));
  page.addChart(pptx.ChartType[type], [
    {
      name: element.title || 'Values',
      labels: element.labels,
      values: element.values.map((value) => Math.abs(value)),
    },
  ], {
    x: pxToInches(element.x),
    y: pxToInches(element.y),
    w: pxToInches(element.w),
    h: pxToInches(element.h),
    chartColors: element.colors.length ? element.colors.map(hex) : ['4F46E5'],
    showLegend: element.chart === 'pie',
    showTitle: Boolean(element.title),
    title: element.title,
    catAxisOrientation: 'minMax',
    valAxisMaxVal: max * 1.2,
    valAxisMinVal: 0,
  } as Parameters<Slide['addChart']>[2]);
}

/** Renders the explicit element model so manual editor changes survive export exactly. */
export function addElementsSlide(
  pptx: PptxApi,
  slide: GeneratedSlide,
  deck: GeneratedDeck,
): void {
  const theme = DECK_THEMES[deck.theme] ?? DECK_THEMES.editorial;
  const page = pptx.addSlide();
  const background = slide.background;

  if (background?.kind === 'gradient') {
    page.background = { color: hex(background.color) };
    page.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: background.vertical === false ? 0 : pxToInches(360),
      w: 13.333,
      h: pxToInches(360),
      fill: { color: hex(background.color2 ?? theme.accentSoft), transparency: 45 },
      line: { color: hex(background.color2 ?? theme.accentSoft), transparency: 100 },
    } as Parameters<Slide['addShape']>[1]);
  } else {
    page.background = { color: hex(background?.color ?? theme.background) };
  }

  const elements = [...(slide.elements ?? [])].sort((a, b) => a.z - b.z);
  elements.forEach((element: SlideElement) => {
    switch (element.type) {
      case 'text':
        addText(page, element);
        break;
      case 'shape':
        addShape(pptx, page, element);
        break;
      case 'image':
        addImage(page, element);
        break;
      case 'table':
        addTable(pptx, page, element, deck);
        break;
      case 'chart':
        addChart(pptx, page, element);
        break;
      default:
        break;
    }
  });

  if (slide.notes) page.addNotes(slide.notes);
}
