/**
 * Paleta do design system Reasy, na variação "sóbrio" do cardápio de mesa: base neutra quente, texto quase
 * preto e o laranja só na ação e em destaques. Nos componentes, as cores vêm de `useTheme()`.
 */
export const colors = {
  /** Laranja da marca. Logo, símbolo e indicador de aba; texto branco só em tamanho grande. */
  brand500: '#FF4800',
  /** Laranja de ação: botão primário, checkbox marcado. */
  action: '#D03A00',
  actionPressed: '#8F2800',
  brand700: '#B33200',
  brand50: '#FFF1EA',
  /** Faixa da seleção de texto no Android: o laranja da marca translúcido, para o texto continuar legível. */
  brandSelection: 'rgba(255, 72, 0, 0.3)',

  mint500: '#A1DED7',
  mint100: '#DDF3F0',
  mint800: '#2F5F5A',
  cream100: '#FFF7DC',
  yellow400: '#FFCF01',
  yellow100: '#FFF3BF',
  /** Vinho original da marca, usado nos textos sobre o laranja da tela de entrada. */
  wine900: '#500210',

  ink900: '#1F1416',
  ink700: '#5B4E50',
  ink500: '#6E6264',
  ink300: '#CFC8C2',

  bgPage: '#F6F4F1',
  bgSurface: '#FFFFFF',
  bgSubtle: '#FAF9F7',
  bgMuted: '#EEEAE5',

  /** Divisórias e contornos decorativos. */
  borderDefault: '#E3DED8',
  /** Contorno de controles (campo, checkbox, botão secundário). */
  borderStrong: '#857C76',

  info700: '#0F5E57',
  info500: '#2FA69A',
  info50: '#DDF3F0',

  success700: '#1E6B45',
  successPressed: '#144A30',
  success500: '#2E9E63',
  success50: '#E2F3E8',

  warning700: '#7A4E00',
  warning500: '#FFCF01',
  warning50: '#FFF3BF',

  danger700: '#A8172A',
  danger500: '#D92D3F',
  danger50: '#FDE7E9',

  /** Botão neutro com ícone branco (editar item do carrinho). */
  neutralAction: '#6E6264',
  neutralActionPressed: '#5B4E50',
  /** Botão de excluir com ícone branco, pressionado. */
  dangerPressed: '#A8172A',
  /** Fundo atrás da câmera: sempre escuro. */
  camera: '#1F1416',

  overlay: 'rgba(31, 20, 22, 0.5)',
  onAction: '#FFFFFF',
  /** Círculos decorativos em creme sobre o laranja da tela de entrada. */
  onBrandSoft: 'rgba(255, 247, 220, 0.18)',
  onBrandFaint: 'rgba(255, 247, 220, 0.12)',

  /** Superfícies escuras: menu lateral, descanso e o painel das telas de instalação. */
  bgDark: '#1F1416',
  /** Um tom acima do `bgDark`, para uma coluna escura ao lado dele: os grupos do cardápio. */
  bgDarkRaised: '#3A2B2E',
  onDark: '#FFF7DC',
  onDarkSecondary: 'rgba(255, 247, 220, 0.8)',
  onDarkMuted: 'rgba(255, 247, 220, 0.6)',
  darkHover: 'rgba(255, 247, 220, 0.1)',
  darkBorder: 'rgba(255, 247, 220, 0.12)',
};

export type Colors = typeof colors;

export type Tone = 'neutral' | 'brand' | 'info' | 'success' | 'warning' | 'danger';

/** Texto, fundo e barra de cada tom de status (Badge, IconTile, cartões). */
export const makeTones = (colors: Colors): Record<Tone, { fg: string; bg: string; bar: string }> => ({
  neutral: { fg: colors.ink700, bg: colors.bgMuted, bar: colors.borderDefault },
  brand: { fg: colors.brand700, bg: colors.brand50, bar: colors.action },
  info: { fg: colors.info700, bg: colors.info50, bar: colors.mint800 },
  success: { fg: colors.success700, bg: colors.success50, bar: colors.success500 },
  warning: { fg: colors.warning700, bg: colors.warning50, bar: colors.warning700 },
  danger: { fg: colors.danger700, bg: colors.danger50, bar: colors.danger500 },
});
