import type { ThemeId } from '@/config/themes';

export type StudioInputMode = 'topic' | 'content';
export type SlideLayout =
  | 'title'
  | 'section'
  | 'content'
  | 'arrow_flow'
  | 'pyramid'
  | 'table'
  | 'chart'
  | 'code'
  | 'conclusion';

export interface StudioImage {
  id: string;
  name: string;
  tags: string[];
  dataUrl: string;
}

export interface ReferenceImage {
  name: string;
  dataUrl: string;
}

export type TextAlign = 'left' | 'center' | 'right';
export type ShapeKind =
  | 'rect'
  | 'roundRect'
  | 'ellipse'
  | 'arrow'
  | 'chevron'
  | 'triangle'
  | 'trapezoid'
  | 'pyramid'
  | 'line';
export type ChartKind = 'bar' | 'line' | 'pie';

export interface SlideBackground {
  kind: 'solid' | 'gradient';
  color: string;
  color2?: string;
  vertical?: boolean;
}

interface SlideElementBase {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
}

export interface TextSlideElement extends SlideElementBase {
  type: 'text';
  text: string;
  fontFamily: string;
  fontSize: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  align: TextAlign;
  color: string;
  lineHeight: number;
}

export interface ShapeSlideElement extends SlideElementBase {
  type: 'shape';
  shape: ShapeKind;
  fill: string;
  stroke: string;
  strokeWidth: number;
  text: string;
  textColor: string;
  textSize: number;
}

export interface ImageSlideElement extends SlideElementBase {
  type: 'image';
  src: string;
  fit: 'cover' | 'contain';
  radius: number;
}

export interface TableSlideElement extends SlideElementBase {
  type: 'table';
  rows: string[][];
  headerRow: boolean;
  fontSize: number;
  borderColor: string;
}

export interface ChartSlideElement extends SlideElementBase {
  type: 'chart';
  chart: ChartKind;
  labels: string[];
  values: number[];
  colors: string[];
  title: string;
}

export type SlideElement =
  | TextSlideElement
  | ShapeSlideElement
  | ImageSlideElement
  | TableSlideElement
  | ChartSlideElement;

export interface GeneratedSlide {
  id: number;
  title: string;
  bullets: string[];
  notes: string;
  layout: SlideLayout;
  image?: StudioImage;
  tableRows?: string[][];
  chartData?: { labels: string[]; values: number[]; label: string };
  codeSnippet?: string;
  /** Explicit, editable canvas objects. Legacy slides are materialised on load. */
  elements?: SlideElement[];
  background?: SlideBackground;
}

export interface GeneratedDeck {
  title: string;
  language: string;
  theme: ThemeId;
  slides: GeneratedSlide[];
}

export interface GenerationInput {
  mode: StudioInputMode;
  topic: string;
  content: string;
  slideCount: number;
  language: string;
  theme: ThemeId;
  images: StudioImage[];
  referenceImage?: ReferenceImage;
}

export interface StudentHandoutSlide {
  slideNumber: number;
  title: string;
  keyPoints: string[];
  notes: string;
}

export interface GroupSplitAssignment {
  presenter: string;
  slides: number[];
  whatsappNote: string;
}

export function sourceText(input: GenerationInput): string {
  return (input.mode === 'topic' ? input.topic : input.content).trim();
}

export function newSlideElementId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export const LAYOUT_LABELS: Record<SlideLayout, string> = {
  title: 'Title',
  section: 'Section',
  content: 'Content',
  arrow_flow: 'Arrow Flow',
  pyramid: 'Pyramid',
  table: 'Table',
  chart: 'Chart',
  code: 'Code',
  conclusion: 'Conclusion',
};

export const LAYOUT_ICONS: Record<SlideLayout, string> = {
  title: 'FileText',
  section: 'Square',
  content: 'List',
  arrow_flow: 'ArrowRight',
  pyramid: 'Triangle',
  table: 'Table',
  chart: 'BarChart2',
  code: 'Code',
  conclusion: 'Flag',
};
