// Dinero siempre en céntimos (entero) para no perder precisión con decimales.
export const MEDIOS = ['Yape', 'Plin', 'Transferencia', 'Efectivo'];
// "Contraentrega" quedó en ventas guardadas antes: es lo mismo que efectivo.
export const esEfectivo = (medio: string) => medio === 'Efectivo' || medio === 'Contraentrega';

export const soles = (centimos: number) =>
  'S/ ' + (centimos / 100).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** "35", "35.50", "35,5", "S/ 1,250.00" → céntimos. Devuelve null si no está seguro. */
export function leerValor(texto: string): number | null {
  const m = texto.trim().match(/^(?:s\/\.?)?\s*(\d{1,3}(?:,\d{3})+|\d+)(?:[.,](\d{1,2}))?$/i);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, '')) * 100 + Number((m[2] ?? '').padEnd(2, '0'));
  return n > 0 ? n : null;
}
