import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bold,
  ChevronDown,
  ChevronUp,
  Copy,
  ImagePlus,
  Italic,
  Layers,
  Minus,
  Plus,
  Redo2,
  Save,
  Shapes,
  Trash2,
  Type,
  Underline,
  Undo2,
  X,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { SelectField } from '@/components/ui/SelectField';
import { useToast } from '@/components/ui/useToast';
import { useI18n } from '@/i18n/useI18n';
import { blobToBase64, compressImage } from '@/lib/image-compression';
import { ensureWithinSlide, SLIDE_HEIGHT, SLIDE_WIDTH } from '@/lib/slide-geometry';
import {
  blankSlide,
  createChartElement,
  createImageElement,
  createShapeElement,
  createTableElement,
  createTextElement,
} from './slide-elements';
import { SlideCanvas } from './SlideCanvas';
import {
  newSlideElementId,
  type ChartKind,
  type ChartSlideElement,
  type GeneratedDeck,
  type GeneratedSlide,
  type ShapeKind,
  type ShapeSlideElement,
  type SlideElement,
  type TableSlideElement,
  type TextAlign,
  type TextSlideElement,
} from './types';

export interface EditorPageProps {
  deck: GeneratedDeck;
  activeIndex: number;
  onSelectSlide: (index: number) => void;
  onSave: (deck: GeneratedDeck, index: number) => void;
  onExit: () => void;
}

type Panel = 'add' | 'format' | 'background' | null;

export function EditorPage({ deck, activeIndex, onSelectSlide, onSave, onExit }: EditorPageProps) {
  const { t } = useI18n();
  const toast = useToast();
  const [draft, setDraft] = useState<GeneratedDeck>(() => structuredClone(deck));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [undoStack, setUndoStack] = useState<GeneratedDeck[]>([]);
  const [redoStack, setRedoStack] = useState<GeneratedDeck[]>([]);
  const [panel, setPanel] = useState<Panel>(null);
  const [tableRows, setTableRows] = useState(4);
  const [tableColumns, setTableColumns] = useState(4);
  const [chartLabels, setChartLabels] = useState('Q1\nQ2\nQ3\nQ4');
  const [chartValues, setChartValues] = useState('42\n58\n65\n80');
  const [chartKind, setChartKind] = useState<ChartKind>('bar');
  const imageInputRef = useRef<HTMLInputElement>(null);
  const dragSnapshot = useRef<GeneratedDeck | null>(null);

  const slide = draft.slides[Math.min(activeIndex, draft.slides.length - 1)];
  const safeIndex = Math.min(activeIndex, draft.slides.length - 1);
  const selected = slide?.elements?.find((element) => element.id === selectedId) ?? null;

  function recordHistory(snapshot: GeneratedDeck) {
    setUndoStack((prev) => [...prev.slice(-29), snapshot]);
    setRedoStack([]);
  }

  function applyChange(next: GeneratedDeck) {
    recordHistory(draft);
    setDraft(next);
  }

  function updateSlide(mutator: (current: GeneratedSlide) => GeneratedSlide, trackHistory = true) {
    const next: GeneratedDeck = {
      ...draft,
      slides: draft.slides.map((item, index) => (index === safeIndex ? mutator(item) : item)),
    };
    if (trackHistory) applyChange(next);
    else setDraft(next);
  }

  function updateElement(updated: SlideElement, trackHistory = true) {
    updateSlide(
      (current) => ({
        ...current,
        elements: (current.elements ?? []).map((item) => (item.id === updated.id ? updated : item)),
      }),
      trackHistory,
    );
  }

  function undo() {
    if (!undoStack.length) return;
    const previous = undoStack[undoStack.length - 1];
    setRedoStack((prev) => [draft, ...prev].slice(0, 30));
    setUndoStack((prev) => prev.slice(0, -1));
    setDraft(previous);
    setSelectedId(null);
  }

  function redo() {
    if (!redoStack.length) return;
    const next = redoStack[0];
    setUndoStack((prev) => [...prev, draft].slice(-30));
    setRedoStack((prev) => prev.slice(1));
    setDraft(next);
    setSelectedId(null);
  }

  function handleSelect(id: string | null) {
    if (id) dragSnapshot.current = draft;
    setSelectedId(id);
    if (id) setPanel('format');
  }

  function handleDragEnd() {
    if (!dragSnapshot.current) return;
    recordHistory(dragSnapshot.current);
    dragSnapshot.current = null;
  }

  function addElement(element: SlideElement) {
    updateSlide((current) => {
      const maxZ = Math.max(0, ...(current.elements ?? []).map((item) => item.z));
      return { ...current, elements: [...(current.elements ?? []), { ...element, z: maxZ + 1 }] };
    });
    setSelectedId(element.id);
    setPanel('format');
    toast.show(t.studio.toast.elementAdded, 'success');
  }

  function duplicateElement() {
    if (!selected) return;
    const maxZ = Math.max(0, ...(slide.elements ?? []).map((item) => item.z));
    addElement({ ...selected, id: newSlideElementId(), x: selected.x + 24, y: selected.y + 24, z: maxZ + 1 });
  }

  function deleteElement() {
    if (!selected) return;
    updateSlide((current) => ({
      ...current,
      elements: (current.elements ?? []).filter((item) => item.id !== selected.id),
    }));
    setSelectedId(null);
    toast.show(t.studio.toast.elementDeleted, 'info');
  }

  function changeZ(direction: 1 | -1) {
    if (!selected || !slide.elements) return;
    const ordered = [...slide.elements].sort((a, b) => a.z - b.z);
    const at = ordered.findIndex((item) => item.id === selected.id);
    const other = ordered[at + direction];
    if (!other) return;
    const next = ordered.map((item) => {
      if (item.id === selected.id) return { ...item, z: other.z };
      if (item.id === other.id) return { ...item, z: selected.z };
      return item;
    });
    updateSlide((current) => ({ ...current, elements: next }));
  }

  function nudge(dx: number, dy: number) {
    if (!selected) return;
    updateElement(ensureWithinSlide({ ...selected, x: selected.x + dx, y: selected.y + dy }));
  }

  function align(kind: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') {
    if (!selected) return;
    const x = kind === 'left' ? 0 : kind === 'center' ? (SLIDE_WIDTH - selected.w) / 2 : kind === 'right' ? SLIDE_WIDTH - selected.w : selected.x;
    const y = kind === 'top' ? 0 : kind === 'middle' ? (SLIDE_HEIGHT - selected.h) / 2 : kind === 'bottom' ? SLIDE_HEIGHT - selected.h : selected.y;
    updateElement(ensureWithinSlide({ ...selected, x, y }));
  }

  function addSlide() {
    const id = Math.max(0, ...draft.slides.map((item) => item.id)) + 1;
    const created = blankSlide(id, t.studio.preview.newSlideTitle, draft.theme);
    const next: GeneratedDeck = { ...draft, slides: [...draft.slides, created] };
    applyChange(next);
    onSelectSlide(draft.slides.length);
    setSelectedId(null);
    toast.show(t.studio.toast.slideAdded, 'success');
  }

  function duplicateSlide() {
    if (!slide) return;
    const copy: GeneratedSlide = {
      ...structuredClone(slide),
      id: Math.max(0, ...draft.slides.map((item) => item.id)) + 1,
      elements: (slide.elements ?? []).map((element) => ({ ...structuredClone(element), id: newSlideElementId() })),
    };
    const slides = [...draft.slides];
    slides.splice(safeIndex + 1, 0, copy);
    applyChange({ ...draft, slides });
    onSelectSlide(safeIndex + 1);
    setSelectedId(null);
    toast.show(t.studio.toast.slideDuplicated, 'success');
  }

  function deleteSlide() {
    if (draft.slides.length <= 1) return;
    const slides = draft.slides.filter((_, index) => index !== safeIndex);
    applyChange({ ...draft, slides });
    onSelectSlide(Math.max(0, safeIndex - 1));
    setSelectedId(null);
    toast.show(t.studio.toast.slideDeleted, 'info');
  }

  async function addImageFile(file: File | undefined) {
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const compressed = await compressImage(file, 1280, 0.8);
      addElement(createImageElement(await blobToBase64(compressed)));
    } catch {
      toast.show(t.studio.errors.photoNoteError, 'error');
    }
  }

  function setBackground(kind: 'solid' | 'gradient', color: string, color2?: string, vertical = true) {
    updateSlide((current) => ({ ...current, background: { kind, color, color2, vertical } }));
  }

  if (!slide) return null;

  const propertyPanel = selected ? (
    <div className="space-y-3">
      {selected.type === 'text' ? (
        <>
          <label className="block text-[12px] font-semibold text-ink">{t.studio.preview.notes}</label>
          <textarea
            value={(selected as TextSlideElement).text}
            onChange={(event) => updateElement({ ...selected, text: event.target.value } as TextSlideElement)}
            rows={3}
            className="w-full resize-y rounded-xl border border-slate-200 p-2 text-[12px] outline-none focus:border-iris/50"
          />
          <label className="block text-[12px] font-semibold text-ink">{t.studio.editor.fontSize}</label>
          <input
            type="number"
            min={8}
            max={140}
            value={(selected as TextSlideElement).fontSize}
            onChange={(event) => updateElement({ ...selected, fontSize: Number(event.target.value) } as TextSlideElement)}
            className="w-full rounded-xl border border-slate-200 p-2 text-[12px] outline-none"
          />
          <div className="flex flex-wrap gap-1">
            <IconButton label={t.studio.editor.bold} variant={ (selected as TextSlideElement).bold ? 'primary' : 'secondary' } className="size-9" onClick={() => updateElement({ ...selected, bold: !(selected as TextSlideElement).bold } as TextSlideElement)}><Bold className="size-4" /></IconButton>
            <IconButton label={t.studio.editor.italic} variant={(selected as TextSlideElement).italic ? 'primary' : 'secondary'} className="size-9" onClick={() => updateElement({ ...selected, italic: !(selected as TextSlideElement).italic } as TextSlideElement)}><Italic className="size-4" /></IconButton>
            <IconButton label={t.studio.editor.underline} variant={(selected as TextSlideElement).underline ? 'primary' : 'secondary'} className="size-9" onClick={() => updateElement({ ...selected, underline: !(selected as TextSlideElement).underline } as TextSlideElement)}><Underline className="size-4" /></IconButton>
            {(['left', 'center', 'right'] as TextAlign[]).map((align) => (
              <IconButton key={align} label={t.studio.editor[align === 'left' ? 'alignLeft' : align === 'center' ? 'alignCenter' : 'alignRight']} variant={(selected as TextSlideElement).align === align ? 'primary' : 'secondary'} className="size-9" onClick={() => updateElement({ ...selected, align } as TextSlideElement)}>
                {align === 'left' ? <AlignLeft className="size-4" /> : align === 'center' ? <AlignCenter className="size-4" /> : <AlignRight className="size-4" />}
              </IconButton>
            ))}
          </div>
          <ColorField label={t.studio.editor.color} value={(selected as TextSlideElement).color} onChange={(color) => updateElement({ ...selected, color } as TextSlideElement)} />
        </>
      ) : null}

      {selected.type === 'shape' ? (
        <>
          <label className="block text-[12px] font-semibold text-ink">{t.studio.preview.notes}</label>
          <input
            value={(selected as ShapeSlideElement).text}
            onChange={(event) => updateElement({ ...selected, text: event.target.value } as ShapeSlideElement)}
            className="w-full rounded-xl border border-slate-200 p-2 text-[12px] outline-none"
          />
          <ColorField label={t.studio.editor.fill} value={(selected as ShapeSlideElement).fill} onChange={(fill) => updateElement({ ...selected, fill } as ShapeSlideElement)} />
          <ColorField label={t.studio.editor.stroke} value={(selected as ShapeSlideElement).stroke} onChange={(stroke) => updateElement({ ...selected, stroke } as ShapeSlideElement)} />
        </>
      ) : null}

      {selected.type === 'image' ? (
        <ColorField label={t.studio.editor.fill} value="#FFFFFF" onChange={() => undefined} disabled />
      ) : null}

      {selected.type === 'table' ? (
        <>
          <label className="block text-[12px] font-semibold text-ink">{t.studio.editor.rows}</label>
          <textarea
            value={(selected as TableSlideElement).rows.map((row) => row.join(' | ')).join('\n')}
            onChange={(event) => updateElement({
              ...selected,
              rows: event.target.value.split('\n').map((line) => line.split('|').map((cell) => cell.trim())),
            } as TableSlideElement)}
            rows={5}
            className="w-full resize-y rounded-xl border border-slate-200 p-2 font-mono text-[11px] outline-none"
          />
          <ColorField label={t.studio.editor.color} value={(selected as TableSlideElement).borderColor} onChange={(borderColor) => updateElement({ ...selected, borderColor } as TableSlideElement)} />
        </>
      ) : null}

      {selected.type === 'chart' ? (
        <>
          <label className="block text-[12px] font-semibold text-ink">{t.studio.editor.labels}</label>
          <textarea value={(selected as ChartSlideElement).labels.join('\n')} onChange={(event) => updateElement({ ...selected, labels: event.target.value.split('\n') } as ChartSlideElement)} rows={4} className="w-full rounded-xl border border-slate-200 p-2 text-[12px] outline-none" />
          <label className="block text-[12px] font-semibold text-ink">{t.studio.editor.values}</label>
          <textarea value={(selected as ChartSlideElement).values.join('\n')} onChange={(event) => updateElement({ ...selected, values: event.target.value.split('\n').map(Number).filter((value) => Number.isFinite(value)) } as ChartSlideElement)} rows={4} className="w-full rounded-xl border border-slate-200 p-2 text-[12px] outline-none" />
          <SelectField label={t.studio.editor.chartType} value={(selected as ChartSlideElement).chart} onChange={(event) => updateElement({ ...selected, chart: event.target.value as ChartKind } as ChartSlideElement)} options={[
            { value: 'bar', label: t.studio.editor.bar },
            { value: 'line', label: t.studio.editor.line },
            { value: 'pie', label: t.studio.editor.pie },
          ]} />
        </>
      ) : null}

      <div className="flex flex-wrap gap-1 border-t border-slate-200 pt-3">
        <IconButton label={t.studio.editor.duplicate} variant="secondary" className="size-9" onClick={duplicateElement}><Copy className="size-4" /></IconButton>
        <IconButton label={t.studio.editor.bringForward} variant="secondary" className="size-9" onClick={() => changeZ(1)}><ChevronUp className="size-4" /></IconButton>
        <IconButton label={t.studio.editor.sendBackward} variant="secondary" className="size-9" onClick={() => changeZ(-1)}><ChevronDown className="size-4" /></IconButton>
        <IconButton label={t.studio.editor.delete} variant="secondary" className="size-9 text-danger" onClick={deleteElement}><Trash2 className="size-4" /></IconButton>
      </div>
    </div>
  ) : null;

  const addPanel = (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-[12px] font-semibold text-ink">{t.studio.editor.addShape}</p>
        <div className="flex flex-wrap gap-1">
          {(['rect', 'roundRect', 'ellipse', 'arrow', 'chevron', 'triangle', 'trapezoid', 'line'] as ShapeKind[]).map((kind) => (
            <Button key={kind} variant="secondary" size="sm" onClick={() => addElement(createShapeElement(draft, kind))}>
              {t.studio.editor.shapes[kind]}
            </Button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 text-[12px] font-semibold text-ink">{t.studio.editor.addTable}</p>
        <div className="flex items-center gap-2">
          <NumberField label={t.studio.editor.rows} value={tableRows} onChange={setTableRows} />
          <NumberField label={t.studio.editor.columns} value={tableColumns} onChange={setTableColumns} />
          <Button size="sm" onClick={() => addElement(createTableElement(draft, tableRows, tableColumns))}>{t.studio.editor.create}</Button>
        </div>
      </div>
      <div>
        <p className="mb-2 text-[12px] font-semibold text-ink">{t.studio.editor.addChart}</p>
        <textarea value={chartLabels} onChange={(event) => setChartLabels(event.target.value)} rows={3} placeholder={t.studio.editor.labels} className="w-full rounded-xl border border-slate-200 p-2 text-[12px] outline-none" />
        <textarea value={chartValues} onChange={(event) => setChartValues(event.target.value)} rows={3} placeholder={t.studio.editor.values} className="mt-2 w-full rounded-xl border border-slate-200 p-2 text-[12px] outline-none" />
        <div className="mt-2 flex items-center gap-2">
          <SelectField label={t.studio.editor.chartType} value={chartKind} onChange={(event) => setChartKind(event.target.value as ChartKind)} options={[
            { value: 'bar', label: t.studio.editor.bar },
            { value: 'line', label: t.studio.editor.line },
            { value: 'pie', label: t.studio.editor.pie },
          ]} />
          <Button size="sm" onClick={() => addElement(createChartElement(
            draft,
            chartLabels.split('\n').filter(Boolean),
            chartValues.split('\n').map(Number).filter((value) => Number.isFinite(value)),
            chartKind,
          ))}>{t.studio.editor.create}</Button>
        </div>
      </div>
    </div>
  );

  const backgroundPanel = (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Button variant={slide.background?.kind === 'solid' ? 'primary' : 'secondary'} size="sm" onClick={() => setBackground('solid', slide.background?.color ?? '#FFFFFF')}>{t.studio.editor.solid}</Button>
        <Button variant={slide.background?.kind === 'gradient' ? 'primary' : 'secondary'} size="sm" onClick={() => setBackground('gradient', slide.background?.color ?? '#FFFFFF', slide.background?.color2 ?? '#E0E7FF')}>{t.studio.editor.gradient}</Button>
      </div>
      <ColorField label={t.studio.editor.color} value={slide.background?.color ?? '#FFFFFF'} onChange={(color) => setBackground(slide.background?.kind ?? 'solid', color, slide.background?.color2)} />
      {slide.background?.kind === 'gradient' ? (
        <>
          <ColorField label={t.studio.editor.secondColor} value={slide.background.color2 ?? '#E0E7FF'} onChange={(color2) => setBackground('gradient', slide.background?.color ?? '#FFFFFF', color2, slide.background?.vertical !== false)} />
          <label className="flex items-center gap-2 text-[12px] font-semibold text-ink">
            <input type="checkbox" checked={slide.background.vertical !== false} onChange={(event) => setBackground('gradient', slide.background?.color ?? '#FFFFFF', slide.background?.color2, event.target.checked)} />
            {t.studio.editor.vertical}
          </label>
        </>
      ) : null}
    </div>
  );

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-slate-100">
      <header className="shrink-0 border-b border-slate-200 bg-white px-3 py-2 sm:px-5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="truncate text-[15px] font-semibold text-ink">{t.studio.editor.title} · {slide.title}</h1>
            <p className="hidden truncate text-[11px] text-muted sm:block">{t.studio.editor.subtitle}</p>
          </div>
          <div className="flex items-center gap-1">
            <IconButton label={t.studio.editor.undo} variant="secondary" className="size-9" disabled={!undoStack.length} onClick={undo}><Undo2 className="size-4" /></IconButton>
            <IconButton label={t.studio.editor.redo} variant="secondary" className="size-9" disabled={!redoStack.length} onClick={redo}><Redo2 className="size-4" /></IconButton>
            <IconButton label={t.studio.slideshow.exit} variant="secondary" className="size-9" onClick={onExit}><X className="size-4" /></IconButton>
            <Button size="sm" leadingIcon={<Save className="size-3.5" />} onClick={() => onSave(draft, safeIndex)}>{t.studio.editor.saveBack}</Button>
          </div>
        </div>
        <div className="no-scrollbar mt-2 flex gap-1 overflow-x-auto pb-1">
          <Button variant={panel === 'add' ? 'primary' : 'secondary'} size="sm" leadingIcon={<Plus className="size-3.5" />} onClick={() => setPanel(panel === 'add' ? null : 'add')}>{t.studio.editor.addShape}</Button>
          <Button variant="secondary" size="sm" leadingIcon={<Type className="size-3.5" />} onClick={() => addElement(createTextElement(draft))}>{t.studio.editor.addText}</Button>
          <Button variant="secondary" size="sm" leadingIcon={<ImagePlus className="size-3.5" />} onClick={() => imageInputRef.current?.click()}>{t.studio.editor.addImage}</Button>
          <Button variant={panel === 'background' ? 'primary' : 'secondary'} size="sm" leadingIcon={<Layers className="size-3.5" />} onClick={() => setPanel(panel === 'background' ? null : 'background')}>{t.studio.editor.background}</Button>
          <span className="mx-1 w-px shrink-0 bg-slate-200" />
          <IconButton label={t.studio.editor.nudgeLeft} variant="secondary" className="size-8 shrink-0" disabled={!selected} onClick={() => nudge(-10, 0)}><ArrowLeft className="size-3.5" /></IconButton>
          <IconButton label={t.studio.editor.nudgeRight} variant="secondary" className="size-8 shrink-0" disabled={!selected} onClick={() => nudge(10, 0)}><ArrowRight className="size-3.5" /></IconButton>
          <IconButton label={t.studio.editor.nudgeUp} variant="secondary" className="size-8 shrink-0" disabled={!selected} onClick={() => nudge(0, -10)}><ArrowUp className="size-3.5" /></IconButton>
          <IconButton label={t.studio.editor.nudgeDown} variant="secondary" className="size-8 shrink-0" disabled={!selected} onClick={() => nudge(0, 10)}><ArrowDown className="size-3.5" /></IconButton>
          <span className="mx-1 w-px shrink-0 bg-slate-200" />
          <IconButton label={t.studio.editor.alignLeft} variant="secondary" className="size-8 shrink-0" disabled={!selected} onClick={() => align('left')}><AlignLeft className="size-3.5" /></IconButton>
          <IconButton label={t.studio.editor.alignCenter} variant="secondary" className="size-8 shrink-0" disabled={!selected} onClick={() => align('center')}><AlignCenter className="size-3.5" /></IconButton>
          <IconButton label={t.studio.editor.alignRight} variant="secondary" className="size-8 shrink-0" disabled={!selected} onClick={() => align('right')}><AlignRight className="size-3.5" /></IconButton>
          <IconButton label={t.studio.editor.bringForward} variant="secondary" className="size-8 shrink-0" disabled={!selected} onClick={() => changeZ(1)}><ChevronUp className="size-3.5" /></IconButton>
          <IconButton label={t.studio.editor.sendBackward} variant="secondary" className="size-8 shrink-0" disabled={!selected} onClick={() => changeZ(-1)}><ChevronDown className="size-3.5" /></IconButton>
          <span className="mx-1 w-px shrink-0 bg-slate-200" />
          <Button variant="secondary" size="sm" leadingIcon={<Plus className="size-3.5" />} onClick={addSlide}>{t.studio.editor.addSlide}</Button>
          <Button variant="secondary" size="sm" leadingIcon={<Copy className="size-3.5" />} onClick={duplicateSlide}>{t.studio.editor.duplicateSlide}</Button>
          <Button variant="secondary" size="sm" leadingIcon={<Trash2 className="size-3.5" />} disabled={draft.slides.length <= 1} onClick={deleteSlide}>{t.studio.editor.deleteSlide}</Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="flex min-h-0 flex-1 flex-col p-3">
          <div className="min-h-0 flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <SlideCanvas
              slide={slide}
              deck={draft}
              interactive
              selectedId={selectedId}
              onSelect={handleSelect}
              onChange={(element) => updateElement(element, false)}
              onDragEnd={handleDragEnd}
            />
          </div>
          <div className="no-scrollbar mt-3 flex shrink-0 gap-2 overflow-x-auto pb-1">
            {draft.slides.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => { onSelectSlide(index); setSelectedId(null); }}
                className={`w-24 shrink-0 overflow-hidden rounded-xl border bg-white text-left ${index === safeIndex ? 'border-iris' : 'border-slate-200'}`}
                aria-label={`${t.studio.preview.slide} ${index + 1}`}
              >
                <div className="aspect-[16/9]"><SlideCanvas slide={item} deck={draft} /></div>
                <p className="truncate px-1.5 py-1 text-[10px] font-semibold text-ink">{index + 1}. {item.title}</p>
              </button>
            ))}
          </div>
        </div>

        <aside className="w-full shrink-0 overflow-y-auto border-t border-slate-200 bg-white p-4 lg:w-80 lg:border-l lg:border-t-0">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[13px] font-semibold text-ink">
              {panel === 'add' ? t.studio.editor.addShape : panel === 'background' ? t.studio.editor.background : selected ? t.studio.editor.title : t.studio.editor.selectHint}
            </h2>
            {panel ? (
              <IconButton label={t.common.close} variant="ghost" className="size-8" onClick={() => setPanel(null)}><X className="size-4" /></IconButton>
            ) : null}
          </div>
          {panel === 'add' ? addPanel : panel === 'background' ? backgroundPanel : propertyPanel ?? (
            <div className="flex flex-col items-center gap-2 py-8 text-center text-muted">
              <Shapes className="size-7" />
              <p className="text-[12px]">{t.studio.editor.selectHint}</p>
            </div>
          )}
        </aside>
      </div>

      <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={(event: ChangeEvent<HTMLInputElement>) => { void addImageFile(event.target.files?.[0]); event.target.value = ''; }} />
    </div>
  );
}

function ColorField({ label, value, onChange, disabled }: { label: string; value: string; onChange: (value: string) => void; disabled?: boolean }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[12px] font-semibold text-ink">{label}</span>
      <span className="flex items-center gap-2 rounded-xl border border-slate-200 p-1.5">
        <input type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'} onChange={(event) => onChange(event.target.value)} disabled={disabled} className="size-8 cursor-pointer rounded-lg border-0 bg-transparent p-0" />
        <input value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled} className="min-w-0 flex-1 border-none bg-transparent font-mono text-[12px] outline-none" />
      </span>
    </label>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="block w-20">
      <span className="mb-1 block text-[11px] font-semibold text-muted">{label}</span>
      <span className="flex items-center rounded-xl border border-slate-200">
        <button type="button" onClick={() => onChange(Math.max(2, value - 1))} className="p-1.5 text-muted"><Minus className="size-3" /></button>
        <span className="flex-1 text-center text-[12px] font-bold text-ink">{value}</span>
        <button type="button" onClick={() => onChange(Math.min(12, value + 1))} className="p-1.5 text-muted"><Plus className="size-3" /></button>
      </span>
    </label>
  );
}
