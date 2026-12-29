import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { useTheme } from '@/theme';

type Shape =
  | { d: string }
  | { circle: [cx: number, cy: number, r: number] }
  | { rect: [x: number, y: number, w: number, h: number, rx: number] };

/** Ícones de traço no estilo Lucide da Reasy (24×24, pontas arredondadas, sem preenchimento). */
const ICONS = {
  'chevron-left': { sw: 2.2, shapes: [{ d: 'M15 6l-6 6 6 6' }] },
  'chevron-right': { sw: 2.2, shapes: [{ d: 'M9 6l6 6-6 6' }] },
  'chevron-down': { sw: 2.4, shapes: [{ d: 'M6 9l6 6 6-6' }] },
  adicionar: { sw: 2.4, shapes: [{ d: 'M12 5v14M5 12h14' }] },
  menos: { sw: 2.4, shapes: [{ d: 'M5 12h14' }] },
  confirmar: { sw: 2.6, shapes: [{ d: 'M5 13l4 4 10-10' }] },
  pesquisar: { sw: 2, shapes: [{ circle: [11, 11, 7] }, { d: 'M20 20l-4.3-4.3' }] },
  recibo: { sw: 2, shapes: [{ d: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6' }] },
  imprimir: {
    sw: 2,
    shapes: [{ d: 'M7 9V3h10v6' }, { rect: [3, 9, 18, 8, 1] }, { d: 'M7 14h10v7H7z' }],
  },
  editar: { sw: 2, shapes: [{ d: 'M4 20h4L19 9l-4-4L4 16z' }, { d: 'M13.5 6.5l4 4' }] },
  excluir: { sw: 2, shapes: [{ d: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3' }] },
  notificacao: { sw: 2, shapes: [{ d: 'M6 8a6 6 0 0112 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 004 0' }] },
  fechar: { sw: 2, shapes: [{ d: 'M18 6 6 18M6 6l12 12' }] },
  relogio: { sw: 2, shapes: [{ d: 'M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0' }] },
  lua: { sw: 2, shapes: [{ d: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z' }] },
  sair: { sw: 2, shapes: [{ d: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9' }] },
  olho: {
    sw: 2,
    shapes: [
      {
        d: 'M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
      },
    ],
  },
  'olho-fechado': {
    sw: 2,
    shapes: [
      {
        d: 'M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49M14.084 14.158a3 3 0 0 1-4.242-4.242M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143M2 2l20 20',
      },
    ],
  },
  wifi: { sw: 2, shapes: [{ d: 'M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01' }] },
  'wifi-off': {
    sw: 2,
    shapes: [{ d: 'M2 2l20 20M8.5 16.4a6 6 0 0 1 7 0M5 12.6a11 11 0 0 1 5.2-2.5M14.4 10.2A11 11 0 0 1 19 12.6M1.4 9a16 16 0 0 1 4.2-2.6M10.7 5.1A16 16 0 0 1 22.6 9M12 20h.01' }],
  },
  alerta: { sw: 2, shapes: [{ d: 'M12 3.5L2.5 20h19z' }, { d: 'M12 10v4.5M12 17.5h.01' }] },
  qrcode: {
    sw: 2,
    shapes: [
      { rect: [3, 3, 7, 7, 1] },
      { rect: [14, 3, 7, 7, 1] },
      { rect: [3, 14, 7, 7, 1] },
      { d: 'M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h3v-3' },
    ],
  },
  grade: {
    sw: 2,
    shapes: [{ rect: [3, 3, 7, 7, 1] }, { rect: [14, 3, 7, 7, 1] }, { rect: [14, 14, 7, 7, 1] }, { rect: [3, 14, 7, 7, 1] }],
  },
  // Barra inferior (lucide house, shopping-cart)
  casa: {
    sw: 2,
    shapes: [
      { d: 'M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8' },
      { d: 'M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' },
    ],
  },
  etiqueta: {
    sw: 2,
    shapes: [
      {
        d: 'M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z',
      },
      { circle: [7.5, 7.5, 0.6] },
    ],
  },
  carrinho: {
    sw: 2,
    shapes: [
      { circle: [8, 21, 1] },
      { circle: [19, 21, 1] },
      { d: 'M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12' },
    ],
  },
  // Cardápio e produto sem foto
  talheres: {
    sw: 1.8,
    shapes: [{ d: 'M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7' }],
  },
} satisfies Record<string, { sw: number; shapes: Shape[] }>;

export type IconName = keyof typeof ICONS;

export function Icon({
  name,
  size = 16,
  color,
  strokeWidth,
}: {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const { colors } = useTheme();
  const def = ICONS[name];
  const sw = strokeWidth ?? def.sw;
  const stroke = { stroke: color ?? colors.ink900, strokeWidth: sw, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {(def.shapes as Shape[]).map((s, i) =>
        'd' in s ? (
          <Path key={i} d={s.d} {...stroke} />
        ) : 'circle' in s ? (
          <Circle key={i} cx={s.circle[0]} cy={s.circle[1]} r={s.circle[2]} {...stroke} />
        ) : (
          <Rect key={i} x={s.rect[0]} y={s.rect[1]} width={s.rect[2]} height={s.rect[3]} rx={s.rect[4]} {...stroke} />
        ),
      )}
    </Svg>
  );
}
