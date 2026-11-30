import type { ThemeId } from '@/config/themes';

export type StudioInputMode = 'topic' | 'content';
export type SlideLayout = 'title' | 'section' | 'content' | 'arrow_flow' | 'pyramid' | 'table' | 'chart' | 'code' | 'conclusion';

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