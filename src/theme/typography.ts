import type { TextStyle } from 'react-native';

import type { Colors } from './colors';

const tabular: TextStyle['fontVariant'] = ['tabular-nums'];

/** Sora, carregada em todos os pesos (400–800) no layout raiz; o fontWeight escolhe a face. */
export const fontFamily = 'Sora';

/**
 * Estilos de texto nomeados. Telas usam ThemedText, nunca fontSize solto.
 * A Neokuro (display da Reasy) é licenciada pela Adobe Fonts; sem ela, os títulos usam Sora, como nas prévias do design.
 */
const makeStyles = (colors: Colors) =>
  ({
    /** Frase do descanso e das telas de abertura. */
    hero: { fontSize: 44, lineHeight: 52, fontWeight: '800', letterSpacing: -0.9, color: colors.ink900 },
    pageTitle: { fontSize: 26, lineHeight: 33, fontWeight: '700', letterSpacing: -0.3, color: colors.ink900 },
    /** Rótulos do menu lateral. */
    nav: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
    /** Teclas do teclado de PIN. */
    key: { fontSize: 24, lineHeight: 30, fontWeight: '600', color: colors.ink900, fontVariant: tabular },
    /** Título de seção do cardápio. */
    groupTitle: { fontSize: 17, lineHeight: 22, fontWeight: '700', color: colors.ink900 },
    screenTitle: { fontSize: 17, lineHeight: 21, fontWeight: '700', letterSpacing: -0.17, color: colors.ink900 },
    screenSubtitle: { fontSize: 11.5, lineHeight: 15, color: colors.ink700 },
    dialogTitle: { fontSize: 20, lineHeight: 25, fontWeight: '700', letterSpacing: -0.2, color: colors.ink900 },
    alertTitle: { fontSize: 18, lineHeight: 23, fontWeight: '700', color: colors.ink900 },
    alertText: { fontSize: 14, lineHeight: 21, color: colors.ink700 },
    sectionTitle: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: colors.ink900 },
    overline: { fontSize: 10.5, lineHeight: 13, fontWeight: '700', letterSpacing: 1.05, textTransform: 'uppercase', color: colors.ink700 },
    body: { fontSize: 15, lineHeight: 21, color: colors.ink900 },
    bodySecondary: { fontSize: 13.5, lineHeight: 20, color: colors.ink700 },
    itemName: { fontSize: 14, lineHeight: 19, fontWeight: '600', color: colors.ink900 },
    productName: { fontSize: 14, lineHeight: 18, fontWeight: '700', color: colors.ink900 },
    caption: { fontSize: 12, lineHeight: 17, color: colors.ink700 },
    captionStrong: { fontSize: 12.5, lineHeight: 16, fontWeight: '600', color: colors.ink700 },
    meta: { fontSize: 11.5, lineHeight: 15, color: colors.ink500, fontVariant: tabular },
    /** Rótulo acima do campo. */
    label: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: colors.ink900 },
    button: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
    buttonSm: { fontSize: 14, lineHeight: 18, fontWeight: '600' },
    badge: { fontSize: 11, lineHeight: 14, fontWeight: '600' },
    tab: { fontSize: 13, lineHeight: 17, fontWeight: '500', color: colors.ink500 },
    kpi: { fontSize: 30, lineHeight: 33, fontWeight: '700', letterSpacing: -0.6, color: colors.ink900, fontVariant: tabular },
    tileNumber: { fontSize: 24, lineHeight: 27, fontWeight: '700', color: colors.ink900, fontVariant: tabular },
    price: { fontSize: 13, lineHeight: 18, color: colors.ink700, fontVariant: tabular },
    priceStrong: { fontSize: 18, lineHeight: 23, fontWeight: '700', color: colors.ink900, fontVariant: tabular },
    productPrice: { fontSize: 21, lineHeight: 27, fontWeight: '700', color: colors.ink900, fontVariant: tabular },
    qty: { fontSize: 14, lineHeight: 19, fontWeight: '700', color: colors.ink900, fontVariant: tabular },
    total: { fontSize: 15, lineHeight: 21, fontWeight: '700', color: colors.ink900, fontVariant: tabular },
  }) as const satisfies Record<string, TextStyle>;

type WithFamily<T> = { [K in keyof T]: T[K] & { fontFamily: string } };
type TextStyles = WithFamily<ReturnType<typeof makeStyles>>;

export const makeTextStyles = (colors: Colors) =>
  Object.fromEntries(Object.entries(makeStyles(colors)).map(([k, v]) => [k, { fontFamily, ...v }])) as TextStyles;

export type TypeVariant = keyof TextStyles;
