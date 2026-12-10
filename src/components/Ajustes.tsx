'use client';
import { Trash2 } from 'lucide-react';
import type { Ajustes as Config, Pago } from '../lib/bot';
import { leerValor } from '../lib/ventas';

const MENSAJES = [['bienvenida', 'Bienvenida (primer mensaje)'], ['noEntiendo', 'Cuando no entiende'], ['asesorSi', 'Al pasar a un asesor disponible'], ['asesorNo', 'Si no hay asesor disponible']] as const;

const ENTREGA = [['pedirCaptura', 'Pedir la captura del pago'], ['capturaRecibida', 'Captura recibida'], ['pagoValidado', 'Pago validado'], ['efectivo', 'Pago en efectivo'], ['pedirUbicacion', 'Pedir la ubicación'], ['ubicacionRecibida', 'Ubicación recibida']] as const;

// Achica el QR para que quepa en el navegador y en Telegram.
async function achicar(archivo: File) {
  const img = await createImageBitmap(archivo);
  const escala = Math.min(1, 700 / Math.max(img.width, img.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = img.width * escala;
  lienzo.height = img.height * escala;
  const c = lienzo.getContext('2d')!;
  c.fillStyle = '#fff';
  c.fillRect(0, 0, lienzo.width, lienzo.height);
  c.drawImage(img, 0, 0, lienzo.width, lienzo.height);
  return lienzo.toDataURL('image/jpeg', 0.9);
}

const quitar = <T,>(l: T[], i: number) => l.filter((_, j) => j !== i);
const poner = <T,>(l: T[], i: number, p: Partial<T>) => l.map((x, j) => (j === i ? { ...x, ...p } : x));

export function Ajustes({ ajustes, onCambio, onRestaurar }: { ajustes: Config; onCambio: (a: Config) => void; onRestaurar: () => void }) {
  const { claves, productos } = ajustes;
  const cambiar = (p: Partial<Config>) => onCambio({ ...ajustes, ...p });

  const pagar = (medio: string, p: Partial<Pago>) => cambiar({ pagos: { ...ajustes.pagos, [medio]: { ...ajustes.pagos[medio], ...p } } });

  const mensajes = (titulo: string, lista: typeof MENSAJES | typeof ENTREGA) => (
    <div className="tarjeta space-y-3">
      <p className="font-semibold">{titulo}</p>
      {lista.map(([k, nombre]) => (
        <label key={k} className="block text-sm text-white/75">{nombre}
          <textarea rows={2} className="campo mt-1 rounded-3xl py-2" value={ajustes[k]} onChange={(e) => cambiar({ [k]: e.target.value })} />
        </label>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="tarjeta space-y-4">
        <p className="font-semibold">Datos de pago (el bot los envía al confirmar)</p>
        {Object.entries(ajustes.pagos).map(([medio, pago]) => (
          <div key={medio} className="space-y-2">
            <label className="block text-sm text-white/75">{medio}: número o cuenta
              <textarea rows={3} className="campo mt-1 rounded-3xl py-2" value={pago.texto} onChange={(e) => pagar(medio, { texto: e.target.value })} />
            </label>
            {medio === 'Yape' && <div className="flex flex-wrap items-center gap-3">
              <p className="w-full text-sm text-white/55">Este QR también se envía a quien paga con Plin.</p>
              {pago.qr && <img src={pago.qr} alt={`QR de ${medio}`} className="h-24 rounded-2xl" />}
              <label className="boton flex cursor-pointer items-center focus-within:ring-2 focus-within:ring-purple-400">{pago.qr ? 'Cambiar QR' : 'Subir QR'}
                <input type="file" accept="image/*" className="sr-only" aria-label={`Subir QR de ${medio}`}
                  onChange={async (e) => {
                    const archivo = e.target.files?.[0];
                    e.target.value = '';
                    if (!archivo) return;
                    try { pagar(medio, { qr: await achicar(archivo) }); }
                    catch { window.dispatchEvent(new CustomEvent('show-toast', { detail: 'No se pudo leer la imagen' })); }
                  }} />
              </label>
              {pago.qr && <button className="boton text-red-300" onClick={() => pagar(medio, { qr: undefined })}>Quitar QR</button>}
            </div>}
          </div>
        ))}
      </div>
      {mensajes('Pago y entrega', ENTREGA)}
      {mensajes('Mensajes del bot', MENSAJES)}
      <div className="tarjeta space-y-3">
        <p className="font-semibold">Respuestas por palabra clave</p>
        {claves.map((c, i) => (
          <div key={i} className="flex flex-col gap-2 sm:flex-row">
            <input aria-label="Palabra clave" placeholder="Palabra" className="campo sm:w-40" value={c.palabra} onChange={(e) => cambiar({ claves: poner(claves, i, { palabra: e.target.value }) })} />
            <input aria-label="Respuesta" placeholder="Respuesta" className="campo" value={c.respuesta} onChange={(e) => cambiar({ claves: poner(claves, i, { respuesta: e.target.value }) })} />
            <button aria-label="Quitar respuesta" className="boton shrink-0" onClick={() => cambiar({ claves: quitar(claves, i) })}><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
        <button className="boton" onClick={() => cambiar({ claves: [...claves, { palabra: '', respuesta: '' }] })}>Agregar respuesta</button>
      </div>
      <div className="tarjeta space-y-3">
        <p className="font-semibold">Productos</p>
        {productos.map((p, i) => (
          <div key={`${productos.length}-${i}`} className="flex gap-2">
            <input aria-label="Producto" placeholder="Nombre" className="campo" value={p.nombre} onChange={(e) => cambiar({ productos: poner(productos, i, { nombre: e.target.value }) })} />
            <input aria-label="Precio en soles" inputMode="decimal" className="campo w-28" defaultValue={(p.precio / 100).toFixed(2)}
              onBlur={(e) => { const precio = leerValor(e.target.value); if (precio) cambiar({ productos: poner(productos, i, { precio }) }); else e.target.value = (p.precio / 100).toFixed(2); }} />
            <button aria-label="Quitar producto" className="boton shrink-0" onClick={() => cambiar({ productos: quitar(productos, i) })}><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
        <button className="boton" onClick={() => cambiar({ productos: [...productos, { nombre: 'Producto nuevo', precio: 1000 }] })}>Agregar producto</button>
      </div>
      <button onClick={onRestaurar} className="boton">Restaurar datos de ejemplo</button>
    </div>
  );
}
