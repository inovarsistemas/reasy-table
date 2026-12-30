import type { CatalogCategories, MenuCategory } from '@/api/types';

import { useCategoriesQuery } from './queries';
import { useDeviceSettingsQuery } from './settings';

type Group = CatalogCategories['groups'][number];
/** `entry`: o grupo que abre ao tocar na categoria. '' = o primeiro da coluna, que na padrão pode ser "Mais pedidos". */
export type MenuItem = { key: string; name: string; icon: string; isDefault: boolean; groups: Group[]; entry: string };

/**
 * As categorias do restaurante com os grupos do cardápio de agora. Grupo sem categoria (ainda não chegou ao ERP) entra na padrão,
 * para não sumir. Categoria sem nenhum grupo no cardápio não aparece, porque não teria o que abrir. [] = sem categorias: os
 * grupos aparecem direto.
 */
export function buildMenu(categories: MenuCategory[], groups: Group[]): MenuItem[] {
  if (!categories.length) return [];
  const main = categories.find((c) => c.isDefault) ?? categories[0];
  const placed = new Set(categories.flatMap((c) => c.groups));
  return categories
    .map((c, i) => {
      const own = c.groups.flatMap((name) => groups.filter((g) => g.name === name));
      const list = c === main ? [...own, ...groups.filter((g) => !placed.has(g.name))] : own;
      // A posição entra na chave: o id pode ser nulo.
      return { key: `${i}:${c.id}`, name: c.name, icon: c.icon, isDefault: c === main, groups: list, entry: c === main ? '' : (list[0]?.name ?? '') };
    })
    .filter((c) => c.isDefault || c.groups.length > 0);
}

/** A categoria de um grupo. "Mais pedidos", "Promoções" e grupo desconhecido ficam na padrão. */
export const categoryOf = (menu: MenuItem[], group: string) =>
  menu.find((c) => c.groups.some((g) => g.name === group)) ?? menu.find((c) => c.isDefault);

export function useMenu(): MenuItem[] {
  const categories = useDeviceSettingsQuery().data?.categories ?? [];
  const groups = useCategoriesQuery().data?.groups;
  return groups ? buildMenu(categories, groups) : [];
}
