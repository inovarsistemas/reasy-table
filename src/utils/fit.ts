/**
 * Tamanho de letra para um nome curto aparecer inteiro: ele quebra entre palavras, e a palavra que passaria de `max` letras diminui.
 * Maiúsculas são mais largas e contam mais.
 */
export function fitWord(text: string, fontSize: number, max: number) {
  const longest = Math.max(1, ...text.split(' ').map((w) => [...w].reduce((n, c) => n + (c !== c.toLowerCase() ? 1.25 : 1), 0)));
  return fontSize * Math.min(1, max / longest);
}
