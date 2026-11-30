import type { LayoutPreset } from '@/features/studio/types';

/**
 * Template / theme catalog.
 *
 * A template is a lightweight JSON palette (six colours + a font) plus the
 * layout preset the deck should favour. Everything is stored flat so a pack
 * can be fetched from GitHub at runtime and validated without extra tooling.
 *
 * The four original ids (`editorial`, `classroom`, `vivid`, `minimal`) are kept
 * verbatim so decks created before the catalog existed still render.
 */

export type ThemeCategory =
  | 'academic'
  | 'business'
  | 'engineering'
  | 'medical'
  | 'pitch'
  | 'minimal';

export interface DeckTheme {
  background: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  accentSoft: string;
  font: string;
}

export interface TemplateDefinition {
  id: string;
  /** Brand-style name, shown as-is in both languages. */
  name: string;
  category: ThemeCategory;
  palette: DeckTheme;
  /** Layout the deck should favour for detailed content slides. */
  layoutPreset: LayoutPreset;
  /** Optional art-direction override for the AI prompt. */
  tone?: string;
  /** True when the template arrived from a remote GitHub pack. */
  remote?: boolean;
}

export const TEMPLATE_CATEGORY_ORDER: ThemeCategory[] = [
  'academic',
  'business',
  'engineering',
  'medical',
  'pitch',
  'minimal',
];

/** `ThemeId` is open-ended because remote packs can add new palettes. */
export type ThemeId = string;

const DEFAULT_FONT = 'Manrope';

function palette(
  background: string,
  surface: string,
  text: string,
  muted: string,
  accent: string,
  accentSoft: string,
  font: string = DEFAULT_FONT,
): DeckTheme {
  return { background, surface, text, muted, accent, accentSoft, font };
}

function template(
  id: string,
  name: string,
  category: ThemeCategory,
  layoutPreset: LayoutPreset,
  colors: DeckTheme,
  tone?: string,
): TemplateDefinition {
  return { id, name, category, layoutPreset, palette: colors, tone };
}

/** 54 bundled templates. Remote packs can add more on demand. */
export const BUILTIN_TEMPLATES: TemplateDefinition[] = [
  // ── Academic ──────────────────────────────────────────────────────────
  template('classroom', 'Classroom', 'academic', 'twoColumn',
    palette('FFFBEB', 'FFFFFF', '1C1917', '78716C', 'B45309', 'FEF3C7')),
  template('academic-ink', 'Academic Ink', 'academic', 'twoColumn',
    palette('F8FAFC', 'FFFFFF', '0F172A', '64748B', '1D4ED8', 'DBEAFE')),
  template('academic-oxford', 'Oxford Blue', 'academic', 'comparison',
    palette('F4F6FB', 'FFFFFF', '0E1B33', '5B6B84', '1E3A8A', 'DDE5F8', 'Instrument Serif')),
  template('academic-sage', 'Sage Lecture', 'academic', 'timeline',
    palette('F5F8F4', 'FFFFFF', '16281C', '5C6F62', '2F6F4F', 'DCFCE7')),
  template('academic-parchment', 'Parchment', 'academic', 'twoColumn',
    palette('FBF6EC', 'FFFDF7', '2B2118', '7A6A57', '8A5A2B', 'F3E4CF', 'Instrument Serif')),
  template('academic-notebook', 'Blue Notebook', 'academic', 'table',
    palette('F6FAFF', 'FFFFFF', '0F172A', '64748B', '0369A1', 'E0F2FE')),
  template('academic-crimson', 'Crimson Notes', 'academic', 'comparison',
    palette('FDF7F7', 'FFFFFF', '1F1315', '7F6A6E', '9F1239', 'FFE4E6')),
  template('academic-slate', 'Slate Seminar', 'academic', 'twoColumn',
    palette('F3F5F8', 'FFFFFF', '101827', '667085', '334155', 'E2E8F0')),
  template('academic-gold', 'Gold Leaf', 'academic', 'timeline',
    palette('FCFAF3', 'FFFFFF', '17140D', '6F6552', 'A16207', 'FEF3C7')),
  template('academic-forest', 'Forest Study', 'academic', 'table',
    palette('F4F8F4', 'FFFFFF', '12201A', '56695E', '166534', 'DCFCE7')),

  // ── Business ──────────────────────────────────────────────────────────
  template('business-navy', 'Boardroom Navy', 'business', 'kpi',
    palette('F6F9FD', 'FFFFFF', '0B1F3A', '5A6B80', '1E40AF', 'DBEAFE')),
  template('business-executive', 'Executive', 'business', 'comparison',
    palette('F5F5F4', 'FFFFFF', '1C1917', '78716C', '0F172A', 'E2E8F0')),
  template('business-emerald', 'Emerald Ledger', 'business', 'kpi',
    palette('F3F9F6', 'FFFFFF', '0B2A22', '5E7A70', '047857', 'D1FAE5')),
  template('business-corporate', 'Corporate Blue', 'business', 'table',
    palette('F3F7FB', 'FFFFFF', '0F2033', '5C7186', '0B5FA5', 'DBEAFE')),
  template('business-graphite', 'Graphite Report', 'business', 'kpi',
    palette('F6F6F7', 'FFFFFF', '111114', '6B6B73', '3F3F46', 'E4E4E7')),
  template('business-bronze', 'Bronze Brief', 'business', 'comparison',
    palette('FBF8F3', 'FFFFFF', '241C14', '7A6A58', '92400E', 'F5E7D3')),
  template('business-royal', 'Royal Indigo', 'business', 'twoColumn',
    palette('F6F7FB', 'FFFFFF', '151B33', '5F6884', '4338CA', 'E0E7FF')),
  template('business-teal', 'Teal Strategy', 'business', 'timeline',
    palette('F2F9F9', 'FFFFFF', '0B2527', '5B7375', '0F766E', 'CCFBF1')),
  template('business-wine', 'Merlot Deck', 'business', 'kpi',
    palette('FBF6F7', 'FFFFFF', '26121A', '7A5A64', '9F1239', 'FFE4E6')),
  template('business-boardroom', 'Boardroom Slate', 'business', 'table',
    palette('F4F6F8', 'FFFFFF', '0F172A', '64748B', '475569', 'E2E8F0')),

  // ── Engineering ───────────────────────────────────────────────────────
  template('engineering-blueprint', 'Blueprint', 'engineering', 'arrowFlow',
    palette('F2F6FB', 'FFFFFF', '0B2545', '5B7089', '1D4ED8', 'DBEAFE')),
  template('engineering-steel', 'Steel Spec', 'engineering', 'table',
    palette('F3F5F7', 'FFFFFF', '111827', '5F6B7A', '475569', 'E2E8F0')),
  template('engineering-copper', 'Copper Wire', 'engineering', 'arrowFlow',
    palette('FBF7F3', 'FFFFFF', '241A12', '7A6553', 'B45309', 'FEEBD2')),
  template('engineering-circuit', 'Circuit Green', 'engineering', 'arrowFlow',
    palette('F2FBF7', 'FFFFFF', '0A2418', '55746A', '059669', 'D1FAE5')),
  template('engineering-carbon', 'Carbon Dark', 'engineering', 'table',
    palette('0B1220', '111A2C', 'E8EEF9', '93A4BE', '38BDF8', '123049'),
    'High-contrast dark deck. Treat the layout like a technical datasheet: labels short, numbers exact.'),
  template('engineering-graphite', 'Graphite Grid', 'engineering', 'arrowFlow',
    palette('0E1116', '151A22', 'E6EAF0', '94A3B8', 'F59E0B', '2A2113')),
  template('engineering-amber', 'Amber Schematic', 'engineering', 'timeline',
    palette('FDF9F1', 'FFFFFF', '1F1A10', '746A56', 'B45309', 'FEF3C7')),
  template('engineering-navy', 'Navy Blueprint', 'engineering', 'table',
    palette('0A1A2F', '12263F', 'E8F1FB', '9DB2C9', '60A5FA', '13314F')),

  // ── Medical ───────────────────────────────────────────────────────────
  template('medical-clinical', 'Clinical', 'medical', 'table',
    palette('F7FAFC', 'FFFFFF', '0F172A', '5E6B7A', '0E7490', 'CFFAFE')),
  template('medical-scrubs', 'Scrubs Green', 'medical', 'timeline',
    palette('F3FBF8', 'FFFFFF', '0B2B24', '5C7A71', '0F766E', 'CCFBF1')),
  template('medical-caduceus', 'Caduceus Blue', 'medical', 'comparison',
    palette('F6F9FC', 'FFFFFF', '12263A', '5C7186', '1D4ED8', 'DBEAFE')),
  template('medical-vital', 'Vital Red', 'medical', 'kpi',
    palette('FDF7F8', 'FFFFFF', '241318', '7C5B64', 'BE123C', 'FFE4E6'),
    'Calm and clinical, never alarming. Lead with the evidence, then the recommendation.'),
  template('medical-pulse', 'Pulse', 'medical', 'timeline',
    palette('F5F8FB', 'FFFFFF', '0E1B2A', '5A6E82', '2563EB', 'DBEAFE')),
  template('medical-mint', 'Ward Mint', 'medical', 'table',
    palette('F4FBF7', 'FFFFFF', '0D2418', '5B7368', '16A34A', 'DCFCE7')),
  template('medical-lab', 'Lab Violet', 'medical', 'comparison',
    palette('F7F8FB', 'FFFFFF', '141B2E', '626C84', '6D28D9', 'EDE9FE')),
  template('medical-ward', 'Ward Round', 'medical', 'twoColumn',
    palette('F8F9FA', 'FFFFFF', '1C1917', '78716C', '334155', 'E2E8F0')),

  // ── Pitch ─────────────────────────────────────────────────────────────
  template('vivid', 'Vivid', 'pitch', 'kpi',
    palette('F5F3FF', 'FFFFFF', '1E1B4B', '6D28D9', '7C3AED', 'EDE9FE')),
  template('pitch-midnight', 'Midnight Pitch', 'pitch', 'kpi',
    palette('0B1020', '141B33', 'F1F5FF', 'A5B1D6', '6366F1', '1E2450'),
    'Confident dark stage. One big number or claim per slide, spoken-word rhythm.'),
  template('pitch-sunrise', 'Sunrise', 'pitch', 'comparison',
    palette('FFF8F3', 'FFFFFF', '2A1608', '7C5B45', 'EA580C', 'FFEDD5')),
  template('pitch-graphite', 'Graphite Pop', 'pitch', 'kpi',
    palette('101114', '181B21', 'F4F5F7', 'A3A9B6', 'F43F5E', '3A1420')),
  template('pitch-electric', 'Electric Blue', 'pitch', 'comparison',
    palette('F3F8FF', 'FFFFFF', '0B1B33', '5C7392', '2563EB', 'DBEAFE')),
  template('pitch-forest', 'Forest Fund', 'pitch', 'kpi',
    palette('0B1A14', '12261D', 'EAF6EF', 'A0BFAF', '34D399', '12382A')),
  template('pitch-coral', 'Coral Warm', 'pitch', 'timeline',
    palette('FFF7F6', 'FFFFFF', '2A1512', '7C5F5A', 'F97316', 'FFE8DC')),
  template('pitch-violet', 'Violet Stage', 'pitch', 'comparison',
    palette('120B2E', '1A1240', 'F3EEFF', 'BDB0E6', '8B5CF6', '2A1B5E')),
  template('pitch-mono', 'Mono Manifesto', 'pitch', 'twoColumn',
    palette('FFFFFF', 'F8FAFC', '0A0A0A', '6B7280', '111827', 'E5E7EB')),
  template('pitch-ocean', 'Deep Ocean', 'pitch', 'kpi',
    palette('06202B', '0A2C3A', 'E8F8FC', '9DC4CE', '22D3EE', '0E3A4B')),

  // ── Minimal ───────────────────────────────────────────────────────────
  template('editorial', 'Editorial', 'minimal', 'twoColumn',
    palette('F8FAFC', 'FFFFFF', '0F172A', '64748B', '4F46E5', 'E0E7FF')),
  template('minimal', 'Minimal', 'minimal', 'twoColumn',
    palette('FFFFFF', 'F8FAFC', '0F172A', '94A3B8', '0F766E', 'CCFBF1')),
  template('minimal-paper', 'Paper', 'minimal', 'twoColumn',
    palette('FDFDFC', 'FFFFFF', '111111', '8A8A8A', '111111', 'EDEDED')),
  template('minimal-ink', 'Ink', 'minimal', 'twoColumn',
    palette('F8F8F8', 'FFFFFF', '0A0A0A', '737373', '1F2937', 'E5E7EB')),
  template('minimal-stone', 'Stone', 'minimal', 'comparison',
    palette('F7F6F3', 'FFFFFF', '1C1917', '78716C', '57534E', 'E7E5E4', 'Instrument Serif')),
  template('minimal-sand', 'Sand', 'minimal', 'timeline',
    palette('FBF9F4', 'FFFFFF', '1F1B16', '7A7266', '8A6D3B', 'F1E7D6', 'Instrument Serif')),
  template('minimal-sky', 'Quiet Sky', 'minimal', 'table',
    palette('F7FAFD', 'FFFFFF', '0F172A', '64748B', '0369A1', 'E0F2FE')),
  template('minimal-jade', 'Jade', 'minimal', 'twoColumn',
    palette('F7FBF8', 'FFFFFF', '0E1B14', '64756C', '047857', 'D1FAE5')),
];

/* ------------------------------------------------------------------ *
 * Runtime registry
 *
 * `DECK_THEMES` / `THEME_IDS` stay mutable so a GitHub pack can extend the
 * catalog at runtime and every renderer (canvas, PNG, PPTX, handout) picks
 * the new palette up through the same lookup it already used.
 * ------------------------------------------------------------------ */

export const DECK_THEMES: Record<string, DeckTheme> = {};
export const TEMPLATE_BY_ID: Record<string, TemplateDefinition> = {};
export const THEME_IDS: string[] = [];

const registry = new Map<string, TemplateDefinition>();
const builtinIds = new Set(BUILTIN_TEMPLATES.map((item) => item.id));

function indexTemplate(definition: TemplateDefinition): void {
  registry.set(definition.id, definition);
  TEMPLATE_BY_ID[definition.id] = definition;
  DECK_THEMES[definition.id] = definition.palette;
  if (!THEME_IDS.includes(definition.id)) THEME_IDS.push(definition.id);
}

for (const definition of BUILTIN_TEMPLATES) indexTemplate(definition);

/** Adds a validated template to the live registry. No-op when it exists. */
export function registerTemplate(definition: TemplateDefinition): boolean {
  if (registry.has(definition.id)) return false;
  indexTemplate(definition);
  return true;
}

/** Removes remote templates (built-in ids are never removed). */
export function unregisterRemoteTemplates(ids: string[]): void {
  for (const id of ids) {
    if (builtinIds.has(id)) continue;
    registry.delete(id);
    delete TEMPLATE_BY_ID[id];
    delete DECK_THEMES[id];
    const index = THEME_IDS.indexOf(id);
    if (index >= 0) THEME_IDS.splice(index, 1);
  }
}

export function listTemplates(): TemplateDefinition[] {
  return Array.from(registry.values());
}

export function getTemplate(id: string): TemplateDefinition | undefined {
  return registry.get(id);
}

/** Theme lookup with the same editorial fallback every renderer expects. */
export function getTheme(id: string): DeckTheme {
  return DECK_THEMES[id] ?? DECK_THEMES.editorial ?? BUILTIN_TEMPLATES[0]!.palette;
}

export function isThemeId(value: string): boolean {
  return registry.has(value);
}

export function themeLabel(id: string): string {
  return registry.get(id)?.name ?? id;
}

export function templatesInCategory(category: ThemeCategory): TemplateDefinition[] {
  return listTemplates().filter((item) => item.category === category);
}
