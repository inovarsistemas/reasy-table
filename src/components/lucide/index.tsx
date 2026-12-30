import { createElement, type ComponentType } from 'react';
import Svg, { Circle, Ellipse, Line, Path, Polyline, Rect } from 'react-native-svg';

/** Um traço: só o `d` de um path, ou a tag com os atributos. */
type Node = string | [tag: string, attrs: Record<string, string>];

const TAGS: Record<string, ComponentType<object>> = {
  path: Path, circle: Circle, ellipse: Ellipse, line: Line, polyline: Polyline, rect: Rect,
} as Record<string, ComponentType<object>>;

/** Os desenhos do Lucide 1.96 (licença ao lado), todos: o restaurante escolhe o ícone no ERP. Só carrega quando algum aparece. */
const all = () => require('./icons.json') as Record<string, Node[]>;

export const lucideNodes = (name: string) => (Object.hasOwn(all(), name) ? all()[name] : all().utensils);

/** Ícone pelo nome do Lucide ("cup-soda"). Nome desconhecido vira `utensils`. */
export function LucideIcon({ name, size, color }: { name: string; size: number; color: string }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {lucideNodes(name).map((node, i) => {
        const [tag, attrs] = typeof node === 'string' ? ['path', { d: node }] : node;
        return createElement(TAGS[tag], { key: i, ...attrs });
      })}
    </Svg>
  );
}
