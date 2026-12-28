/** O QR da comanda traz só o número dela, como no app do garçom. */
export function parseComandaQr(data: string): number | null {
  const raw = data.trim();
  if (!/^\d{1,9}$/.test(raw)) return null;
  return Number(raw) || null;
}
