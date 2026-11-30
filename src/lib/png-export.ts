import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { DECK_THEMES } from '@/config/themes';
import type { GeneratedDeck, GeneratedSlide } from '@/features/studio/types';

const CANVAS_W = 1600;
const CANVAS_H = 900;

type Ctx = CanvasRenderingContext2D;

export interface SafePngResult {
  base64: string;
  fileName: string;
}

function color(value: string): string {
  return value.startsWith('#') ? value : `#${value}`;
}

function fontStack(deck: GeneratedDeck): string {
  return deck.language === 'bn' || deck.language === 'bilingual'
    ? '"Noto Sans Bengali Variable", "Nirmala UI", Vrinda, sans-serif'
    : '"Manrope", sans-serif';
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  ctx.fill();
}

function wrapText(ctx: Ctx, text: string, maxWidth: number, maxLines: number): string[] {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const token of tokens) {
    const candidate = current ? `${current} ${token}` : token;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = token;
      if (lines.length >= maxLines) break;
    } else {
      current = candidate;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines.length ? lines : [text];
}

function drawCenteredText(
  ctx: Ctx,
  text: string,
  cx: number,
  top: number,
  maxWidth: number,
  maxLines: number,
  lineHeight: number,
): void {
  const lines = wrapText(ctx, text, maxWidth, maxLines);
  lines.forEach((line, index) => {
    ctx.fillText(line, cx, top + index * lineHeight);
  });
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

function drawHeader(
  ctx: Ctx,
  slide: GeneratedSlide,
  themeId: GeneratedDeck['theme'],
  deck: GeneratedDeck,
  index: number,
  total: number,
): void {
  const theme = DECK_THEMES[themeId];
  const font = fontStack(deck);
  ctx.fillStyle = color(theme.background);
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = color(theme.accent);
  ctx.fillRect(0, 0, 14, CANVAS_H);

  ctx.fillStyle = color(theme.accentSoft);
  roundRect(ctx, 72, 62, 126, 52, 26);
  ctx.fillStyle = color(theme.accent);
  ctx.font = `bold 26px "Manrope", sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(String(index + 1).padStart(2, '0'), 135, 97);
  ctx.textAlign = 'left';

  ctx.fillStyle = color(theme.text);
  ctx.font = `bold 54px ${font}`;
  const titleLines = wrapText(ctx, slide.title, CANVAS_W - 190, 2);
  titleLines.forEach((line, i) => ctx.fillText(line, 72, 190 + i * 62));

  ctx.fillStyle = color(theme.muted);
  ctx.font = '24px "Manrope", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${index + 1} / ${total}`, CANVAS_W - 72, CANVAS_H - 46);
  ctx.textAlign = 'left';
}

function drawFeatureSlide(ctx: Ctx, slide: GeneratedSlide, deck: GeneratedDeck, themeId: GeneratedDeck['theme'], index: number, total: number): void {
  const theme = DECK_THEMES[themeId];
  const font = fontStack(deck);
  const accent = color(theme.accent);
  const accentSoft = color(theme.accentSoft);
  const text = color(theme.text);
  const muted = color(theme.muted);
  drawHeader(ctx, slide, themeId, deck, index, total);

  if (slide.layout === 'arrow_flow') {
    const steps = slide.bullets.slice(0, 4);
    const gap = 24;
    const boxW = (CANVAS_W - 170 - gap * Math.max(0, steps.length - 1)) / Math.max(1, steps.length);
    const boxH = 130;
    const y = 400;
    steps.forEach((step, i) => {
      const x = 85 + i * (boxW + gap);
      ctx.fillStyle = i % 2 === 0 ? accent : accentSoft;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + boxW - 36, y);
      ctx.lineTo(x + boxW, y + boxH / 2);
      ctx.lineTo(x + boxW - 36, y + boxH);
      ctx.lineTo(x, y + boxH);
      ctx.lineTo(x + 36, y + boxH / 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : text;
      ctx.font = `bold 24px ${font}`;
      ctx.textAlign = 'center';
      drawCenteredText(ctx, step, x + boxW / 2, y + 52, boxW - 70, 2, 30);
      ctx.textAlign = 'left';
    });
    return;
  }

  if (slide.layout === 'pyramid') {
    const tiers = slide.bullets.slice(0, 4);
    const baseW = 900;
    const tierH = 112;
    tiers.forEach((tier, i) => {
      const w = baseW * (1 - i * 0.22);
      const x = (CANVAS_W - w) / 2;
      const y = 330 + i * (tierH + 18);
      ctx.fillStyle = i % 2 === 0 ? accent : accentSoft;
      ctx.beginPath();
      ctx.moveTo(x + 46, y);
      ctx.lineTo(x + w - 46, y);
      ctx.lineTo(x + w, y + tierH);
      ctx.lineTo(x, y + tierH);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : text;
      ctx.font = `bold 26px ${font}`;
      ctx.textAlign = 'center';
      ctx.fillText(tier, CANVAS_W / 2, y + 70, w - 100);
      ctx.textAlign = 'left';
    });
    return;
  }

  if (slide.layout === 'table') {
    const rows = slide.tableRows?.length ? slide.tableRows : slide.bullets.map((bullet, i) => [String(i + 1), bullet, '']);
    const colCount = Math.max(1, ...rows.map((row) => row.length));
    const tableW = CANVAS_W - 170;
    const colW = tableW / colCount;
    const rowH = Math.min(86, 420 / Math.max(1, rows.length));
    const startX = 85;
    const startY = 330;
    rows.forEach((row, rowIndex) => {
      row.forEach((cell, colIndex) => {
        const x = startX + colIndex * colW;
        const y = startY + rowIndex * rowH;
        ctx.fillStyle = rowIndex === 0 ? accent : rowIndex % 2 === 0 ? color(theme.surface) : color(theme.background);
        ctx.fillRect(x, y, colW, rowH);
        ctx.strokeStyle = muted;
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, colW, rowH);
        ctx.fillStyle = rowIndex === 0 ? '#FFFFFF' : text;
        ctx.font = `${rowIndex === 0 ? 'bold ' : ''}22px ${font}`;
        ctx.fillText(cell, x + 14, y + rowH / 2 + 8, colW - 28);
      });
    });
    return;
  }

  if (slide.layout === 'chart') {
    const chart = slide.chartData ?? {
      labels: slide.bullets.slice(0, 6).map((_, i) => `Item ${i + 1}`),
      values: slide.bullets.slice(0, 6).map(() => 40),
      label: 'Values',
    };
    const max = Math.max(1, ...chart.values);
    const areaX = 110;
    const areaY = 690;
    const areaW = CANVAS_W - 220;
    const areaH = 390;
    const barW = areaW / Math.max(1, chart.values.length);
    ctx.strokeStyle = muted;
    ctx.beginPath();
    ctx.moveTo(areaX, areaY);
    ctx.lineTo(areaX + areaW, areaY);
    ctx.stroke();
    chart.values.forEach((value, i) => {
      const h = (value / max) * areaH;
      const x = areaX + i * barW + barW * 0.18;
      const y = areaY - h;
      const gradient = ctx.createLinearGradient(0, y, 0, areaY);
      gradient.addColorStop(0, accent);
      gradient.addColorStop(1, accentSoft);
      ctx.fillStyle = gradient;
      roundRect(ctx, x, y, barW * 0.64, h, 10);
      ctx.fillStyle = muted;
      ctx.font = '20px "Manrope", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(chart.labels[i] ?? ''), x + barW * 0.32, areaY + 32, barW - 8);
      ctx.fillStyle = accent;
      ctx.font = 'bold 20px "Manrope", sans-serif';
      ctx.fillText(String(value), x + barW * 0.32, y - 12);
      ctx.textAlign = 'left';
    });
    return;
  }

  if (slide.layout === 'code') {
    ctx.fillStyle = '#1E1E1E';
    roundRect(ctx, 85, 320, CANVAS_W - 170, 480, 18);
    ctx.fillStyle = '#D4D4D4';
    ctx.font = '22px "JetBrains Mono", Consolas, monospace';
    const lines = (slide.codeSnippet || slide.bullets.join('\n')).split('\n').slice(0, 18);
    lines.forEach((line, i) => ctx.fillText(line, 115, 365 + i * 26, CANVAS_W - 230));
    return;
  }

  if (slide.image) {
    // Handled after layout by drawSlide.
  }

  const bullets = slide.bullets.slice(0, 5);
  ctx.font = `28px ${font}`;
  bullets.forEach((bullet, i) => {
    const y = 360 + i * 88;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(100, y - 9, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = text;
    const lines = wrapText(ctx, bullet, CANVAS_W - 260, 2);
    lines.forEach((line, lineIndex) => ctx.fillText(line, 126, y + lineIndex * 36));
  });
}

function drawSpecialSlide(ctx: Ctx, slide: GeneratedSlide, deck: GeneratedDeck, themeId: GeneratedDeck['theme']): void {
  const theme = DECK_THEMES[themeId];
  const font = fontStack(deck);
  const accent = color(theme.accent);
  const accentSoft = color(theme.accentSoft);
  const text = color(theme.text);
  const muted = color(theme.muted);

  ctx.fillStyle = color(theme.background);
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 16, CANVAS_H);
  ctx.textAlign = 'center';

  if (slide.layout === 'conclusion') {
    ctx.fillStyle = accentSoft;
    roundRect(ctx, 400, 250, 800, 420, 36);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = text;
    ctx.font = `bold 52px ${font}`;
    ctx.textAlign = 'center';
    ctx.fillText(slide.title, CANVAS_W / 2, 350, 720);
    ctx.font = `26px ${font}`;
    slide.bullets.slice(0, 5).forEach((bullet, i) => {
      ctx.fillStyle = accent;
      ctx.fillText('✓', 460, 430 + i * 44);
      ctx.fillStyle = text;
      ctx.textAlign = 'left';
      ctx.fillText(bullet, 500, 430 + i * 44, 640);
      ctx.textAlign = 'center';
    });
  } else {
    ctx.fillStyle = text;
    ctx.font = `bold ${slide.layout === 'title' ? 78 : 68}px ${font}`;
    drawCenteredText(ctx, slide.title, CANVAS_W / 2, slide.layout === 'title' ? 380 : 400, CANVAS_W - 260, 3, 84);
    if (slide.bullets[0]) {
      ctx.fillStyle = muted;
      ctx.font = `30px ${font}`;
      ctx.fillText(slide.bullets[0], CANVAS_W / 2, 620, CANVAS_W - 320);
    }
    ctx.fillStyle = accent;
    ctx.font = 'bold 22px "Manrope", sans-serif';
    ctx.fillText('JH SLIDECRAFT', CANVAS_W / 2, CANVAS_H - 80);
  }
  ctx.textAlign = 'left';
}

async function drawSlide(ctx: Ctx, slide: GeneratedSlide, deck: GeneratedDeck, index: number, total: number): Promise<void> {
  const isSpecial = slide.layout === 'title' || slide.layout === 'section' || slide.layout === 'conclusion';
  if (isSpecial) {
    drawSpecialSlide(ctx, slide, deck, deck.theme);
  } else {
    drawFeatureSlide(ctx, slide, deck, deck.theme, index, total);
  }
  if (slide.image) {
    const image = await loadImage(slide.image.dataUrl);
    if (image) ctx.drawImage(image, CANVAS_W - 470, CANVAS_H - 380, 400, 240);
  }
}

function canvasToBase64(canvas: HTMLCanvasElement): string {
  const dataUrl = canvas.toDataURL('image/png');
  const comma = dataUrl.indexOf(',');
  return comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
}

export async function buildSafePngZip(deck: GeneratedDeck): Promise<SafePngResult> {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const folder = zip.folder('slides') ?? zip;

  for (let index = 0; index < deck.slides.length; index += 1) {
    const canvas = document.createElement('canvas');
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available for PNG export.');
    ctx.textBaseline = 'alphabetic';
    await drawSlide(ctx, deck.slides[index], deck, index, deck.slides.length);
    folder.file(`${String(index + 1).padStart(2, '0')}.png`, canvasToBase64(canvas), { base64: true });
  }

  folder.file('README.txt', [
    'JH SlideCraft — Safe PNG Export',
    `Deck: ${deck.title}`,
    `Slides: ${deck.slides.length}`,
    'Each slide is a 1600x900 PNG with fonts flattened for reliable viewing.',
  ].join('\n'));

  const base64 = await zip.generateAsync({ type: 'base64', compression: 'DEFLATE' });
  const safeName = deck.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'jh-slidecraft';
  return { base64, fileName: `${safeName}-png.zip` };
}

function base64ToBlob(base64: string, mime: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new Blob([bytes], { type: mime });
}

export function downloadSafePngZip(base64: string, fileName: string): void {
  const url = URL.createObjectURL(base64ToBlob(base64, 'application/zip'));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export async function shareSafePngZip(base64: string, fileName: string): Promise<'shared' | 'downloaded'> {
  if (!Capacitor.isNativePlatform()) {
    downloadSafePngZip(base64, fileName);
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
    text: 'PNG slides exported from JH SlideCraft',
    files: [uri],
    dialogTitle: 'Share PNG slides',
  });
  return 'shared';
}
