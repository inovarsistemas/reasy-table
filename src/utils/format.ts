/** R$ 3.899,00 — formatado à mão para não depender do Intl do motor JS. */
export function brl(value: number) {
  const [int, dec] = Math.abs(value).toFixed(2).split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${value < 0 ? '-' : ''}R$ ${grouped},${dec}`;
}

export function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

export function itemsLabel(n: number) {
  return plural(n, 'item', 'itens');
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name;
}

/** Hora no fuso do aparelho, ex. "20:14". */
export function clock(ms: number) {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
