export type Lectura = { ciudad: string; referencia: string; valor: number; medio: string };

const MEDIOS: Record<string, string> = { neki: 'Nequi', nequi: 'Nequi', daviplata: 'Daviplata', efectivo: 'Efectivo', transferencia: 'Transferencia', tarjeta: 'Tarjeta' };

export function leerValor(texto: string): number | null {
  const m = texto.trim().match(/^\$?\s*(\d{1,3}(?:\.\d{3})+|\d+)\s*(mil|k)?$/i);
  if (!m) return null;
  const n = Number(m[1].replace(/\./g, '')) * (m[2] ? 1000 : 1);
  return n > 0 ? n : null;
}

/** "ciudad, referencia, valor, medio de pago". Devuelve null si no está seguro. */
export function leerVenta(texto: string): Lectura | null {
  const p = texto.split(/[,;]|\.(?:\s+|$)/).map((s) => s.trim()).filter(Boolean);
  if (p.length === 3) {
    const junto = p[0].match(/^(.*\D)\s+(\S*\d\S*)$/); // "Pereira 28"
    if (junto) p.splice(0, 1, junto[1].trim(), junto[2]);
  }
  if (p.length !== 4) return null;
  const [ciudad, referencia, crudo, medio] = p;
  const valor = leerValor(crudo);
  const pago = MEDIOS[medio.toLowerCase()];
  return valor && pago ? { ciudad, referencia, valor, medio: pago } : null;
}

export const comision = (valor: number, porcentaje: number) => Math.round((valor * porcentaje) / 100);
