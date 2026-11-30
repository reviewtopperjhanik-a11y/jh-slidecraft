import type { ThemeId } from '@/config/themes';

export type StudioInputMode = 'topic' | 'content';
export type SlideLayout = 'title' | 'section' | 'content' | 'conclusion';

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

export function sourceText(input: GenerationInput): string {
  return (input.mode === 'topic' ? input.topic : input.content).trim();
}
