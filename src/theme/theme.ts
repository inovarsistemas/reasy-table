import { colors, makeTones } from './colors';
import { shadows } from './shadows';
import { makeTextStyles } from './typography';

const theme = { colors, shadows, tones: makeTones(colors), textStyles: makeTextStyles(colors) };

export type Theme = typeof theme;

/** Cores, sombras, tons e estilos de texto. O cardápio de mesa tem um tema só. */
export const useTheme = (): Theme => theme;
