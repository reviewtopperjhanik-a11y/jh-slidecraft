import { Directory, Filesystem } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { DECK_THEMES } from '@/config/themes';
import type { GeneratedDeck, GeneratedSlide } from '@/features/studio/types';

type PptxApi = import('pptxgenjs').default;

export interface PptxResult {
  base64: string;
  fileName: string;
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'jh-slidecraft-deck'
  );
}

function pptxImage(dataUrl: string): string {
  const match = /^data:([^;]+);base64,(.*)$/s.exec(dataUrl);
  if (!match) return dataUrl;
  return `${match[1]};base64,${match[2] ?? ''}`;
}

function fontFor(language: string): string {
  return language === 'bn' || language === 'bilingual' ? 'Noto Sans Bengali Variable' : 'Manrope';
}

function addTitleSlide(
  pptx: PptxApi,
  slide: GeneratedSlide,
  themeId: GeneratedDeck['theme'],
  language: string,
): void {
  const theme = DECK_THEMES[themeId];
  const page = pptx.addSlide();
  page.background = { color: theme.background };
  const font = fontFor(language);

  page.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 0.22,
    h: 7.5,
    fill: { color: theme.accent },
    line: { color: theme.accent, transparency: 100 },
  });
  page.addText(slide.title, {
    x: 0.9,
    y: 2.1,
    w: 11.5,
    h: 1.6,
    fontFace: font,
    fontSize: 38,
    bold: true,
    color: theme.text,
    valign: 'middle',
  });
  if (slide.bullets[0]) {
    page.addText(slide.bullets[0], {
      x: 0.92,
      y: 3.8,
      w: 10.5,
      h: 0.8,
      fontFace: font,
      fontSize: 18,
      color: theme.muted,
    });
  }
  page.addText('JH SLIDECRAFT', {
    x: 0.92,
    y: 6.65,
    w: 4,
    h: 0.3,
    fontFace: 'Manrope',
    fontSize: 10,
    bold: true,
    charSpacing: 2,
    color: theme.accent,
  });
  if (slide.image) {
    page.addImage({
      data: pptxImage(slide.image.dataUrl),
      x: 9.5,
      y: 5.5,
      w: 2.6,
      h: 1.4,
      sizing: { type: 'crop', w: 2.6, h: 1.4 },
    });
  }
  page.addNotes(slide.notes);
}

function addContentSlide(
  pptx: PptxApi,
  slide: GeneratedSlide,
  themeId: GeneratedDeck['theme'],
  language: string,
  index: number,
  total: number,
): void {
  const theme = DECK_THEMES[themeId];
  const page = pptx.addSlide();
  page.background = { color: theme.background };
  const font = fontFor(language);
  const isSection = slide.layout === 'section';

  page.addShape(pptx.ShapeType.roundRect, {
    x: 0.6,
    y: 0.55,
    w: 1.05,
    h: 0.42,
    rectRadius: 0.2,
    fill: { color: theme.accentSoft },
    line: { color: theme.accentSoft, transparency: 100 },
  });
  page.addText(String(index + 1).padStart(2, '0'), {
    x: 0.6,
    y: 0.55,
    w: 1.05,
    h: 0.42,
    fontFace: 'Manrope',
    fontSize: 11,
    bold: true,
    color: theme.accent,
    align: 'center',
    valign: 'middle',
  });
  page.addText(slide.title, {
    x: 0.6,
    y: 1.15,
    w: slide.image ? 7.3 : 12,
    h: 1.1,
    fontFace: font,
    fontSize: isSection ? 34 : 29,
    bold: true,
    color: theme.text,
    valign: 'middle',
  });

  if (slide.image) {
    page.addImage({
      data: pptxImage(slide.image.dataUrl),
      x: 8.35,
      y: 2.4,
      w: 4.35,
      h: 3.2,
      sizing: { type: 'crop', w: 4.35, h: 3.2 },
    });
  }

  const bullets = slide.bullets.map((bullet) => ({ text: bullet, options: { bullet: true } }));
  page.addText(bullets, {
    x: 0.75,
    y: 2.5,
    w: slide.image ? 7.2 : 11.7,
    h: 3.1,
    fontFace: font,
    fontSize: isSection ? 20 : 17,
    color: theme.text,
    breakLine: true,
    paraSpaceAfter: 10,
    valign: 'top',
  });
  page.addText(`${index + 1} / ${total}`, {
    x: 11.4,
    y: 6.95,
    w: 1.4,
    h: 0.25,
    fontFace: 'Manrope',
    fontSize: 9,
    color: theme.muted,
    align: 'right',
  });
  page.addNotes(slide.notes);
}

export async function buildPptx(deck: GeneratedDeck): Promise<PptxResult> {
  const { default: PptxGenJS } = await import('pptxgenjs');
  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: 'JH_WIDE', width: 13.333, height: 7.5 });
  pptx.layout = 'JH_WIDE';
  pptx.author = 'JH Soft Corporation';
  pptx.company = 'JH Soft Corporation';
  pptx.subject = 'Generated with JH SlideCraft';
  pptx.title = deck.title;
  pptx.theme = {
    headFontFace: fontFor(deck.language),
    bodyFontFace: fontFor(deck.language),
  };

  deck.slides.forEach((slide, index) => {
    if (slide.layout === 'title' && index === 0) {
      addTitleSlide(pptx, slide, deck.theme, deck.language);
    } else {
      addContentSlide(pptx, slide, deck.theme, deck.language, index, deck.slides.length);
    }
  });

  const base64 = (await pptx.write({ outputType: 'base64' })) as string;
  return {
    base64,
    fileName: `${slugify(deck.title)}.pptx`,
  };
}

function base64ToBlob(base64: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new Blob([bytes], {
    type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  });
}

export function downloadPptx(base64: string, fileName: string): void {
  const url = URL.createObjectURL(base64ToBlob(base64));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export async function sharePptx(base64: string, fileName: string): Promise<'shared' | 'downloaded'> {
  if (!Capacitor.isNativePlatform()) {
    downloadPptx(base64, fileName);
    return 'downloaded';
  }
  await Filesystem.writeFile({
    path: fileName,
    data: base64,
    directory: Directory.Cache,
  });
  const { uri } = await Filesystem.getUri({ path: fileName, directory: Directory.Cache });
  await Share.share({
    title: fileName,
    text: 'Editable PowerPoint deck made with JH SlideCraft',
    files: [uri],
    dialogTitle: 'Share deck',
  });
  return 'shared';
}
