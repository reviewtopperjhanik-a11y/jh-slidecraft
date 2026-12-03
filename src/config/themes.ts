import type { LayoutPreset, GeneratedSlide, SlideElement } from '@/features/studio/types';
import realTemplatesJson from '@/config/templates/real-templates.json';

interface RealTemplateJson {
  id: string;
  name: string;
  category: ThemeCategory;
  layoutPreset: LayoutPreset;
  palette: DeckTheme;
  slides: GeneratedSlide[];
  masterShapes: SlideElement[];
  source?: string;
}

const REAL_TEMPLATES: TemplateDefinition[] = (realTemplatesJson.templates as RealTemplateJson[]).map((t) => ({
  id: t.id,
  name: t.name,
  category: t.category,
  layoutPreset: t.layoutPreset,
  palette: t.palette,
  slides: t.slides,
  masterShapes: t.masterShapes,
  source: t.source ?? 'real-pptx',
}));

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
  /** Real extracted slides parsed from the original .pptx (no fake samples). */
  slides?: GeneratedSlide[];
  /** Decorative master shapes extracted from slideLayouts. */
  masterShapes?: SlideElement[];
  /** Origin: 'real-pptx' | 'remote-pack'. */
  source?: string;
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

/** Real .pptx templates parsed from official catalogs + a neutral default. */
const editorialDefault: TemplateDefinition = {
  id: 'editorial',
  name: 'Editorial',
  category: 'minimal',
  layoutPreset: 'twoColumn',
  palette: palette('F8FAFC', 'FFFFFF', '0F172A', '64748B', '4F46E5', 'E0E7FF'),
};

export const BUILTIN_TEMPLATES: TemplateDefinition[] = [
  editorialDefault,
  ...REAL_TEMPLATES,
];

export const REAL_PPTX_TEMPLATES: TemplateDefinition[] = REAL_TEMPLATES;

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
