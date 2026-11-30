import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  RefreshCw,
  StickyNote,
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  RotateCcw,
  Zap,
  Monitor,
  Users,
  Mic,
  Camera,
  Download,
  Brain,
  Send,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Modal } from '@/components/ui/Modal';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';
import { DECK_THEMES } from '@/config/themes';
import { useI18n } from '@/i18n/useI18n';
import type { GeneratedDeck, GeneratedSlide, GroupSplitAssignment } from './types';

function SlideCanvas({
  slide,
  deck,
  compact = false,
  projectorMode = false,
}: {
  slide: GeneratedSlide;
  deck: GeneratedDeck;
  compact?: boolean;
  projectorMode?: boolean;
}) {
  const theme = DECK_THEMES[deck.theme];
  const bengali = deck.language === 'bn' || deck.language === 'bilingual';
  const rtl = deck.language === 'ar';
  const font = bengali ? '"Noto Sans Bengali Variable", sans-serif' : `${theme.font}, sans-serif`;
  const padding = compact ? '5%' : '6%';
  const titleSize = compact ? 'clamp(7px, 2.1vw, 15px)' : 'clamp(19px, 3.2vw, 38px)';
  const bodySize = compact ? 'clamp(5px, 1.25vw, 9px)' : 'clamp(11px, 1.55vw, 18px)';

  const bgColor = projectorMode ? '#000000' : `#${theme.background}`;
  const textColor = projectorMode ? '#FFFFFF' : `#${theme.text}`;
  const accentColor = projectorMode ? '#00FFFF' : `#${theme.accent}`;
  const mutedColor = projectorMode ? '#AAAAAA' : `#${theme.muted}`;
  const accentSoftColor = projectorMode ? '#003333' : `#${theme.accentSoft}`;

  const renderArrowFlow = () => (
    <div className="flex size-full items-center justify-center" style={{ paddingInline: '4%' }}>
      <div className="flex gap-2 overflow-x-auto pb-2" style={{ width: '100%' }}>
        {slide.bullets.slice(0, 4).map((step, i) => (
          <div
            key={i}
            className="flex-shrink-0 flex flex-col items-center"
            style={{
              minWidth: compact ? '120px' : '180px',
              background: i % 2 === 0 ? accentColor : accentSoftColor,
              color: i % 2 === 0 ? (projectorMode ? '#000' : '#fff') : textColor,
              borderRadius: '12px',
              padding: compact ? '8px 12px' : '16px 20px',
              boxShadow: `0 4px 12px ${accentColor}40`,
            }}
          >
            <div className="font-bold text-center" style={{ fontSize: compact ? '11px' : '14px' }}>
              {step}
            </div>
            {i < slide.bullets.length - 1 && (
              <div style={{ color: accentColor, marginTop: '4px' }}>→</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  const renderPyramid = () => (
    <div className="flex size-full flex-col items-center justify-center" style={{ paddingInline: '10%' }}>
      {slide.bullets.slice(0, 4).map((tier, i) => (
        <div
          key={i}
          className="w-full text-center mb-2"
          style={{
            width: `${100 - i * 22}%`,
            background: i % 2 === 0 ? accentColor : accentSoftColor,
            color: i % 2 === 0 ? (projectorMode ? '#000' : '#fff') : textColor,
            borderRadius: '8px',
            padding: compact ? '6px' : '12px',
            boxShadow: `0 4px 12px ${accentColor}40`,
            fontSize: compact ? '10px' : '14px',
            fontWeight: 'bold',
          }}
        >
          {tier}
        </div>
      ))}
    </div>
  );

  const renderTable = () => {
    const rows = slide.tableRows && slide.tableRows.length > 0
      ? slide.tableRows
      : slide.bullets.map((b, i) => [String(i + 1), b, '']);

    return (
      <div className="overflow-auto" style={{ paddingInline: '4%', maxHeight: '60%' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: compact ? '8px' : '11px' }}>
          <thead>
            <tr style={{ background: accentColor, color: projectorMode ? '#000' : '#fff' }}>
              {rows[0]?.map((cell, ci) => (
                <th key={ci} style={{ padding: '6px 8px', textAlign: 'left', border: '1px solid', borderColor: mutedColor }}>
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(1).map((row, ri) => (
              <tr key={ri} style={{ background: ri % 2 === 0 ? accentSoftColor : 'transparent' }}>
                {row.map((cell, ci) => (
                  <td key={ci} style={{ padding: '6px 8px', border: '1px solid', borderColor: mutedColor, color: textColor }}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderChart = () => {
    const chartData = slide.chartData || {
      labels: slide.bullets.slice(0, 6).map((_, i) => `Item ${i + 1}`),
      values: slide.bullets.slice(0, 6).map((_, idx) => 40 + ((idx * 17) % 60)),
      label: 'Values',
    };
    const maxVal = Math.max(...chartData.values);
    const chartHeight = compact ? 120 : 200;

    return (
      <div className="flex size-full items-end justify-center gap-2 px-4" style={{ height: `${chartHeight}px` }}>
        {chartData.values.map((val, i) => (
          <div
            key={i}
            className="flex-1 flex flex-col items-end"
            style={{ maxWidth: compact ? '40px' : '60px' }}
          >
            <div
              className="w-full rounded-t transition-all duration-500"
              style={{
                height: `${(val / maxVal) * 100}%`,
                background: `linear-gradient(180deg, ${accentColor}, ${accentSoftColor})`,
                minHeight: '4px',
              }}
            />
            <div className="text-center mt-1 text-[8px]" style={{ color: mutedColor, fontSize: compact ? '7px' : '9px' }}>
              {chartData.labels[i]}
            </div>
            <div className="text-right text-[8px] font-bold" style={{ color: accentColor, fontSize: compact ? '7px' : '9px' }}>
              {val}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderCode = () => (
    <div className="overflow-auto" style={{ paddingInline: '4%', maxHeight: '55%', background: '#1E1E1E', borderRadius: '8px' }}>
      <pre style={{ margin: 0, padding: compact ? '8px' : '16px', fontSize: compact ? '7px' : '10px', lineHeight: 1.5, fontFamily: 'JetBrains Mono, Consolas, monospace', color: '#D4D4D4' }}>
        {slide.codeSnippet || slide.bullets.join('\n')}
      </pre>
    </div>
  );

  const renderSection = () => (
    <div className="flex size-full flex-col items-center justify-center text-center" style={{ paddingInline: '8%' }}>
      <div className="font-bold leading-[1.08] mb-4" style={{ fontSize: titleSize, letterSpacing: '-0.03em', color: textColor }}>
        {slide.title}
      </div>
      {slide.bullets[0] && (
        <div className="max-w-[70%] opacity-75" style={{ fontSize: bodySize, color: mutedColor }}>
          {slide.bullets[0]}
        </div>
      )}
    </div>
  );

  const renderConclusion = () => (
    <div className="flex size-full flex-col items-center justify-center text-center" style={{ paddingInline: '15%' }}>
      <div
        className="rounded-2xl p-6 text-center"
        style={{
          background: accentSoftColor,
          border: `2px solid ${accentColor}`,
          width: '100%',
          maxWidth: compact ? '280px' : '400px',
        }}
      >
        <div className="font-bold mb-3" style={{ fontSize: compact ? '14px' : '20px', color: textColor }}>
          {slide.title}
        </div>
        <ul className="space-y-2 text-left" style={{ fontSize: compact ? '10px' : '12px', color: textColor }}>
          {slide.bullets.map((bullet, i) => (
            <li key={i} className="flex gap-2">
              <span style={{ color: accentColor }}>✓</span>
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  const renderContent = () => (
    <div className="flex size-full flex-col" style={{ paddingInline: '3.5%' }}>
      <div
        className="rounded-full font-bold"
        style={{
          alignSelf: rtl ? 'flex-end' : 'flex-start',
          background: accentSoftColor,
          color: accentColor,
          fontSize: compact ? 6 : 10,
          padding: compact ? '1% 3%' : '4px 12px',
        }}
      >
        {String(slide.id).padStart(2, '0')}
      </div>
      <div
        className="mt-[4%] font-bold leading-[1.1]"
        style={{ fontSize: titleSize, letterSpacing: '-0.025em', color: textColor }}
      >
        {slide.title}
      </div>
      <ul className="mt-[5%] space-y-[3%]" style={{ fontSize: bodySize, color: textColor }}>
        {slide.bullets.slice(0, compact ? 3 : 5).map((bullet, index) => (
          <li key={`${slide.id}-${index}`} className="flex gap-[2%] leading-[1.35]">
            <span style={{ color: accentColor }}>•</span>
            <span className="min-w-0 flex-1">{bullet}</span>
          </li>
        ))}
      </ul>
    </div>
  );

  const renderTitle = () => (
    <div className="flex size-full flex-col justify-center" style={{ paddingInline: '4%' }}>
      <div className="font-bold leading-[1.08]" style={{ fontSize: titleSize, letterSpacing: '-0.03em', color: textColor }}>
        {slide.title}
      </div>
      {slide.bullets[0] && (
        <div className="mt-[5%] max-w-[78%] opacity-75" style={{ fontSize: bodySize, color: mutedColor }}>
          {slide.bullets[0]}
        </div>
      )}
      {!compact && (
        <div className="mt-[8%] font-bold uppercase tracking-[0.18em]" style={{ color: accentColor, fontSize: 10 }}>
          JH SlideCraft
        </div>
      )}
    </div>
  );

  const layoutRenderers: Record<string, () => React.ReactNode> = {
    arrow_flow: renderArrowFlow,
    pyramid: renderPyramid,
    table: renderTable,
    chart: renderChart,
    code: renderCode,
    section: renderSection,
    conclusion: renderConclusion,
    content: renderContent,
    title: renderTitle,
  };

  const renderLayout = layoutRenderers[slide.layout] || renderContent;

  return (
    <div
      className="relative size-full overflow-hidden"
      style={{
        background: bgColor,
        color: textColor,
        direction: rtl ? 'rtl' : 'ltr',
        fontFamily: font,
        padding,
      }}
    >
      <div
        className="absolute left-0 top-0 h-full"
        style={{ width: compact ? '1.2%' : '0.9%', background: accentColor }}
      />
      {renderLayout()}
      {slide.image && slide.layout !== 'table' && slide.layout !== 'code' && (
        <img
          src={slide.image.dataUrl}
          alt=""
          className="absolute bottom-[7%] right-[5%] h-[34%] w-[26%] rounded-md object-cover"
          style={{ boxShadow: `0 8px 24px -12px ${textColor}55` }}
        />
      )}
    </div>
  );
}

export function DeckPreview({
  deck,
  activeIndex,
  onSelect,
  onEdit,
  onRecreate,
  onMoveUp,
  onMoveDown,
  onAddSlide,
  onDeleteSlide,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onAutoPolish,
  humanTouchScore,
  projectorMode,
  onToggleProjector,
  slideBusy,
  onVoiceInput,
  onPhotoNote,
  onStudentHandout,
}: {
  deck: GeneratedDeck;
  activeIndex: number;
  onSelect: (index: number) => void;
  onEdit: (index: number) => void;
  onRecreate: (index: number) => void;
  onMoveUp: (index: number) => void;
  onMoveDown: (index: number) => void;
  onAddSlide: (index: number) => void;
  onDeleteSlide: (index: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onAutoPolish: () => void;
  humanTouchScore: number;
  projectorMode: boolean;
  onToggleProjector: () => void;
  slideBusy: number | null;
  onVoiceInput: () => void;
  onPhotoNote: () => void;
  onStudentHandout: () => void;
}) {
  const { t } = useI18n();
  const current = deck.slides[activeIndex] ?? deck.slides[0];
  const safeIndex = Math.min(activeIndex, deck.slides.length - 1);
  const [groupSplitOpen, setGroupSplitOpen] = useState(false);
  const [presenters, setPresenters] = useState<number>(3);
  const [assignments, setAssignments] = useState<GroupSplitAssignment[]>([]);
  const [whatsappNumbers, setWhatsappNumbers] = useState<string[]>([]);

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (event.key === 'ArrowLeft') onSelect(Math.max(0, safeIndex - 1));
      if (event.key === 'ArrowRight') onSelect(Math.min(deck.slides.length - 1, safeIndex + 1));
      if (event.ctrlKey && event.key === 'z') {
        event.preventDefault();
        if (event.shiftKey) onRedo(); else onUndo();
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [deck.slides.length, onSelect, safeIndex, onUndo, onRedo]);

  if (!current) return null;

  const generateAssignments = () => {
    const slideCount = deck.slides.length;
    const perPresenter = Math.ceil(slideCount / presenters);
    const newAssignments: GroupSplitAssignment[] = [];
    const newNumbers: string[] = [];

    for (let i = 0; i < presenters; i++) {
      const start = i * perPresenter;
      const end = Math.min(start + perPresenter, slideCount);
      if (start < end) {
        newAssignments.push({
          presenter: `Presenter ${i + 1}`,
          slides: Array.from({ length: end - start }, (_, k) => start + k + 1),
          whatsappNote: '',
        });
        newNumbers.push('');
      }
    }
    setAssignments(newAssignments);
    setWhatsappNumbers(newNumbers);
  };

  useEffect(() => {
    if (groupSplitOpen) generateAssignments();
  }, [groupSplitOpen, presenters, deck.slides.length]);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">{t.studio.preview.kicker}</p>
          <h2 className="mt-1 text-[19px] font-semibold tracking-[-0.03em] text-ink">
            {deck.title}
          </h2>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-iris/30 bg-iris/10 px-3 py-1.5">
            <Brain className="size-3.5 text-iris" />
            <span className="text-[11px] font-bold text-iris">
              {t.studio.preview.humanTouchScore} {humanTouchScore}%
            </span>
            <Button variant="ghost" size="sm" className="h-7 px-2" onClick={onAutoPolish}>
              <Zap className="size-3.5" />
              {t.studio.preview.autoPolish}
            </Button>
          </div>
          <Button
            variant={projectorMode ? 'primary' : 'secondary'}
            size="sm"
            leadingIcon={<Monitor className="size-3.5" />}
            onClick={onToggleProjector}
          >
            {t.studio.preview.projectorCheck}
          </Button>
          <Button variant="secondary" size="sm" leadingIcon={<Users className="size-3.5" />} onClick={() => setGroupSplitOpen(true)}>
            {t.studio.preview.groupSplit}
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="relative aspect-[16/9] w-full bg-slate-50">
          <SlideCanvas slide={current} deck={deck} projectorMode={projectorMode} />
          <div className="absolute inset-x-2 bottom-2 flex items-center justify-between sm:inset-x-4 sm:bottom-4">
            <IconButton
              label={t.studio.preview.previous}
              variant="glass"
              className="size-9 bg-white/95"
              disabled={safeIndex === 0}
              onClick={() => onSelect(safeIndex - 1)}
            >
              <ChevronLeft className="size-4" />
            </IconButton>
            <IconButton
              label={t.studio.preview.next}
              variant="glass"
              className="size-9 bg-white/95"
              disabled={safeIndex === deck.slides.length - 1}
              onClick={() => onSelect(safeIndex + 1)}
            >
              <ChevronRight className="size-4" />
            </IconButton>
          </div>
        </div>

        <div className="border-t border-slate-200 bg-white p-4">
          <div className="flex items-start gap-2 mb-4">
            <StickyNote className="mt-0.5 size-4 shrink-0 text-iris" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted">
                {t.studio.preview.notes}
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">{current.notes}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-3">
            <Button variant="secondary" size="sm" leadingIcon={<Pencil className="size-3.5" />} onClick={() => onEdit(safeIndex)}>
              {t.studio.preview.edit}
            </Button>
            <Button variant="secondary" size="sm" leadingIcon={<RefreshCw className="size-3.5" />} loading={slideBusy === safeIndex} loadingLabel={t.studio.preview.recreating} onClick={() => onRecreate(safeIndex)}>
              {t.studio.preview.recreate}
            </Button>
            <Button variant="secondary" size="sm" leadingIcon={<ArrowUp className="size-3.5" />} disabled={safeIndex === 0} onClick={() => onMoveUp(safeIndex)}>
              {t.studio.preview.moveUp}
            </Button>
            <Button variant="secondary" size="sm" leadingIcon={<ArrowDown className="size-3.5" />} disabled={safeIndex === deck.slides.length - 1} onClick={() => onMoveDown(safeIndex)}>
              {t.studio.preview.moveDown}
            </Button>
            <Button variant="secondary" size="sm" leadingIcon={<Plus className="size-3.5" />} onClick={() => onAddSlide(safeIndex)}>
              {t.studio.preview.addSlide}
            </Button>
            <Button variant="secondary" size="sm" leadingIcon={<Trash2 className="size-3.5" />} disabled={deck.slides.length <= 1} onClick={() => onDeleteSlide(safeIndex)}>
              {t.studio.preview.deleteSlide}
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" leadingIcon={<RotateCcw className="size-3.5" />} disabled={!canUndo} onClick={onUndo}>
              {t.studio.preview.undo}
            </Button>
            <Button variant="secondary" size="sm" leadingIcon={<RotateCcw className="size-3.5" />} disabled={!canRedo} onClick={onRedo}>
              {t.studio.preview.redo}
            </Button>
            <Button variant="secondary" size="sm" leadingIcon={<Mic className="size-3.5" />} onClick={onVoiceInput}>
              {t.studio.preview.voiceInput}
            </Button>
            <Button variant="secondary" size="sm" leadingIcon={<Camera className="size-3.5" />} onClick={onPhotoNote}>
              {t.studio.preview.photoNote}
            </Button>
            <Button variant="secondary" size="sm" leadingIcon={<Download className="size-3.5" />} onClick={onStudentHandout}>
              {t.studio.preview.studentHandout}
            </Button>
          </div>
        </div>
      </div>

      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {deck.slides.map((slide, index) => (
          <button
            key={slide.id}
            type="button"
            onClick={() => onSelect(index)}
            aria-label={`${t.studio.preview.slide} ${index + 1}`}
            aria-current={index === safeIndex}
            className={`w-[112px] shrink-0 overflow-hidden rounded-xl border bg-white text-left transition-shadow ${
              index === safeIndex
                ? 'border-iris shadow-[0_0_0_2px_rgba(79,70,229,0.16)]'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="aspect-[16/9] w-full">
              <SlideCanvas slide={slide} deck={deck} compact projectorMode={projectorMode} />
            </div>
            <p className="truncate px-2 py-1.5 text-[10px] font-semibold text-ink">
              {String(index + 1).padStart(2, '0')} · {slide.title}
            </p>
          </button>
        ))}
      </div>

      <Modal
        open={groupSplitOpen}
        onClose={() => setGroupSplitOpen(false)}
        title={t.studio.preview.groupSplit}
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setGroupSplitOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button onClick={() => { /* TODO: send WhatsApp notes */ setGroupSplitOpen(false); }}>
              <Send className="size-3.5 mr-1" />
              {t.studio.preview.sendWhatsApp}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <SelectField
            label={t.studio.preview.presenterCount}
            value={presenters}
            onChange={(e) => setPresenters(Number(e.target.value))}
            options={[
              { value: '2', label: '2' },
              { value: '3', label: '3' },
              { value: '4', label: '4' },
              { value: '5', label: '5' },
            ]}
          />
          <div className="space-y-3">
            {assignments.map((assignment, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <TextField
                    label={t.studio.preview.presenterName}
                    value={assignment.presenter}
                    onChange={(e) => {
                      const next = [...assignments];
                      next[idx] = { ...next[idx], presenter: e.target.value };
                      setAssignments(next);
                    }}
                    className="w-48"
                  />
                  <span className="text-[11px] font-mono text-muted">
                    {t.studio.preview.slide} {assignment.slides.join(', ')}
                  </span>
                </div>
                <TextField
                  label={t.studio.preview.whatsappNumber}
                  value={whatsappNumbers[idx] || ''}
                  onChange={(e) => {
                    const next = [...whatsappNumbers];
                    next[idx] = e.target.value;
                    setWhatsappNumbers(next);
                  }}
                  placeholder="+8801XXXXXXXXX"
                />
                <div>
                  <label htmlFor={`note-${idx}`} className="mb-2 block text-[13px] font-semibold text-ink">
                    {t.studio.preview.customNote}
                  </label>
                  <textarea
                    id={`note-${idx}`}
                    value={assignment.whatsappNote}
                    onChange={(e) => {
                      const next = [...assignments];
                      next[idx] = { ...next[idx], whatsappNote: e.target.value };
                      setAssignments(next);
                    }}
                    rows={2}
                    className="w-full resize-y rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-[13px] leading-relaxed text-ink outline-none focus:border-iris/50"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </section>
  );
}