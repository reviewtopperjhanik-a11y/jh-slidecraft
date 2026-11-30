export type ThemeId = 'editorial' | 'classroom' | 'vivid' | 'minimal';

export interface DeckTheme {
  background: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  accentSoft: string;
  font: string;
}

export const THEME_IDS: ThemeId[] = ['editorial', 'classroom', 'vivid', 'minimal'];

export const DECK_THEMES: Record<ThemeId, DeckTheme> = {
  editorial: {
    background: 'F8FAFC',
    surface: 'FFFFFF',
    text: '0F172A',
    muted: '64748B',
    accent: '4F46E5',
    accentSoft: 'E0E7FF',
    font: 'Manrope',
  },
  classroom: {
    background: 'FFFBEB',
    surface: 'FFFFFF',
    text: '1C1917',
    muted: '78716C',
    accent: 'B45309',
    accentSoft: 'FEF3C7',
    font: 'Manrope',
  },
  vivid: {
    background: 'F5F3FF',
    surface: 'FFFFFF',
    text: '1E1B4B',
    muted: '6D28D9',
    accent: '7C3AED',
    accentSoft: 'EDE9FE',
    font: 'Manrope',
  },
  minimal: {
    background: 'FFFFFF',
    surface: 'F8FAFC',
    text: '0F172A',
    muted: '94A3B8',
    accent: '0F766E',
    accentSoft: 'CCFBF1',
    font: 'Manrope',
  },
};

export function isThemeId(value: string): value is ThemeId {
  return THEME_IDS.some((id) => id === value);
}
