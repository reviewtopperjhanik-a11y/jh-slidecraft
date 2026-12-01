import { buildElementsForSlide } from '@/features/studio/slide-elements';
import type { GeneratedDeck, GeneratedSlide } from '@/features/studio/types';
import type { TemplateDefinition } from '@/config/themes';

export function createSampleDeck(template: TemplateDefinition): GeneratedDeck {
  const slides: GeneratedSlide[] = [
    {
      id: 1,
      title: 'Sample Title Slide',
      bullets: [],
      notes: '',
      layout: 'title',
    },
    {
      id: 2,
      title: 'Content Slide',
      bullets: ['Bullet point one', 'Bullet point two', 'Bullet point three'],
      notes: '',
      layout: 'content',
    },
    {
      id: 3,
      title: 'Chart Slide',
      bullets: [],
      notes: '',
      layout: 'chart',
      chartData: { labels: ['Q1', 'Q2', 'Q3', 'Q4'], values: [25, 35, 40, 30], label: 'Revenue' },
    },
    {
      id: 4,
      title: 'Closing Slide',
      bullets: ['Thank you', 'Questions?'],
      notes: '',
      layout: 'conclusion',
    },
  ];

  const deck: GeneratedDeck = {
    title: template.name,
    language: 'en',
    theme: template.id,
    slides,
  };

  // Build elements for each slide
  for (const slide of deck.slides) {
    slide.elements = buildElementsForSlide(slide, deck);
  }

  return deck;
}
