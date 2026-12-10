// Bot de reglas fijas. Función pura: así cualquier canal (Telegram, WhatsApp) usa la misma lógica.
import { esEfectivo, MEDIOS, soles } from './ventas.ts';

export type Producto = { nombre: string; precio: number };
export type Pago = { texto: string; qr?: string };
export type Ajustes = {
  bienvenida: string; noEntiendo: string; asesorSi: string; asesorNo: string; disponible: boolean;
  pagos: Record<string, Pago>;
  pedirCaptura: string; capturaRecibida: string; pagoValidado: string; efectivo: string; pedirUbicacion: string; ubicacionRecibida: string;
  claves: { palabra: string; respuesta: string }[]; productos: Producto[];
};
/** `imagen`: "qr:Yape" para los QR de Ajustes, o la dirección de una foto del cliente. */
export type Salida = { texto: string; imagen?: string };
export type Mensaje = Salida & { de: 'cliente' | 'bot' | 'asesor' };
export type Pedido = { producto?: Producto; ciudad?: string; medio?: string };
export type Chat = {
  id: string; nombre: string; telegramId?: number; modo: 'bot' | 'espera' | 'manual';
  mensajes: Mensaje[]; pedido: Pedido | null; fallos: number;
};
export type Compra = { producto: string; valor: number; ciudad: string; medio: string };
export type Entrada = { texto: string; foto?: string; ubicacion?: string };
export type Venta = Compra & {
  id: number; chatId: string; cliente: string; fecha: string; estado: 'por_validar' | 'validada' | 'rechazada';
  captura?: string; ubicacion?: string;
};
export type Falta = 'captura' | 'ubicacion';

/** Qué falta que mande el cliente para una venta. Efectivo: ubicación. Digital: captura y, ya validado, ubicación. */
export function falta(v: Venta): Falta | null {
  if (v.estado === 'rechazada') return null;
  if (!esEfectivo(v.medio) && v.estado === 'por_validar') return v.captura ? null : 'captura';
  return v.ubicacion ? null : 'ubicacion';
}

const limpiar = (t: string) => ` ${t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim()} `;
const tiene = (texto: string, palabra: string) => limpiar(palabra).trim() !== '' && texto.includes(limpiar(palabra).trimEnd());

const SALUDO = /^ (hola|holi|buenas|buenos dias|buenas tardes|buenas noches|buen dia)( .{0,12})? $/;
const CORTESIA = /^ (gracias|muchas gracias|ok|okey|listo|ya|dale|vale|perfecto)( gracias)? $/;
const DIRECCION = / (av|avenida|jr|jiron|calle|psje|pasaje|mz|manzana|lt|lote|urb|urbanizacion|aahh|km) | \d+ |maps\./;

function pregunta(p: Pedido, a: Ajustes): string {
  if (!p.producto) return '¿Qué producto quieres?\n' + a.productos.map((x, i) => `${i + 1}. ${x.nombre} — ${soles(x.precio)}`).join('\n');
  if (!p.ciudad) return '¿A qué ciudad lo enviamos?';
  if (!p.medio) return `¿Cómo vas a pagar? ${MEDIOS.join(', ')}.`;
  return `Resumen: ${p.producto.nombre}, ${soles(p.producto.precio)}, envío a ${p.ciudad}, pago con ${p.medio}. ¿Confirmas? (sí / no)`;
}

/** Datos de pago de un medio digital: texto con el total y, si hay, su QR. */
export function datosPago(medio: string, valor: number, a: Ajustes): Salida[] {
  const pago = a.pagos[medio];
  const salidas: Salida[] = [{ texto: `Total: ${soles(valor)}\n${pago?.texto ?? ''}`.trim() }];
  // Con el QR de Yape también se puede plinear; el banco no usa QR.
  if ((medio === 'Yape' || medio === 'Plin') && a.pagos.Yape?.qr) salidas.push({ texto: '', imagen: 'qr:Yape' });
  salidas.push({ texto: a.pedirCaptura });
  return salidas;
}

/**
 * Recibe lo que mandó el cliente. `venta` es su compra que aún espera captura o ubicación.
 * Devuelve el chat actualizado, las respuestas, la compra confirmada y lo que haya que guardar en la venta.
 */
export function responder(chat: Chat, entrada: Entrada, a: Ajustes, venta?: Venta):
  { chat: Chat; respuestas: Salida[]; compra?: Compra; captura?: string; ubicacion?: string } {
  const primero = chat.mensajes.length === 0;
  const { texto, foto } = entrada;
  const t = limpiar(texto);
  const espera = venta ? falta(venta) : null;
  let { modo, pedido, fallos } = chat;
  let compra: Compra | undefined;
  const respuestas: Salida[] = [];
  const decir = (x: string) => { respuestas.push({ texto: x }); };

  // La captura y la ubicación se guardan aunque el chat lo lleve una persona.
  const captura = espera === 'captura' ? foto : undefined;
  const ubicacion = espera === 'ubicacion'
    ? entrada.ubicacion ?? (!pedido && DIRECCION.test(t) && !texto.includes('?') ? texto.trim().slice(0, 200) : undefined)
    : undefined;

  const listo = () => {
    const recibido: Mensaje = { de: 'cliente', texto: entrada.ubicacion ? `📍 ${entrada.ubicacion}` : texto, imagen: foto };
    const mensajes = [...chat.mensajes, recibido, ...respuestas.map((r) => ({ ...r, de: 'bot' as const }))];
    return { chat: { ...chat, modo, pedido, fallos, mensajes }, respuestas, compra, captura, ubicacion };
  };
  if (modo !== 'bot') return listo();

  const derivar = () => { modo = 'espera'; pedido = null; fallos = 0; decir(a.disponible ? a.asesorSi : a.asesorNo); };
  const recordar = () => {
    if (pedido) decir(pregunta(pedido, a));
    else if (espera) decir(espera === 'captura' ? a.pedirCaptura : a.pedirUbicacion);
  };
  const noEntendi = () => {
    if (primero) return;
    if (++fallos >= 2) return derivar();
    decir(a.noEntiendo);
    recordar();
  };
  const avanzar = (p: Pedido) => { pedido = p; fallos = 0; decir(pregunta(p, a)); };
  const cancelar = () => { pedido = null; fallos = 0; decir('Pedido cancelado.'); };
  const clave = a.claves.find((c) => tiene(t, c.palabra));

  if (primero) decir(a.bienvenida);

  if (captura) { fallos = 0; decir(a.capturaRecibida); }
  else if (ubicacion) { fallos = 0; decir(a.ubicacionRecibida); }
  else if (foto || entrada.ubicacion) derivar(); // llegó algo que no se estaba pidiendo
  else if (/ (asesor|asesora|persona|humano) /.test(t)) derivar();
  else if (pedido && t === ' cancelar ') cancelar();
  else if (espera === 'captura' && !pedido && / (numero|cuenta|cci|qr|donde|yape|yapeo|plin) /.test(t)) respuestas.push(...datosPago(venta!.medio, venta!.valor, a));
  else if (clave) { fallos = 0; decir(clave.respuesta); recordar(); }
  else if (SALUDO.test(t)) { fallos = 0; if (!primero) { decir(a.bienvenida); recordar(); } }
  else if (!pedido) {
    if (/ (quiero|comprar|pedido|pedir) /.test(t) && a.productos.length) {
      const producto = a.productos.find((x) => tiene(t, x.nombre));
      avanzar(producto ? { producto } : {});
    } else if (espera) {
      // No se cancela solo: puede que el cliente ya haya pagado.
      if (t === ' cancelar ') derivar();
      else if (++fallos >= 2) derivar();
      else recordar();
    } else if (CORTESIA.test(t)) { fallos = 0; if (!primero) decir('¡Gracias a ti! 😊'); }
    else noEntendi();
  } else if (!pedido.producto) {
    const producto = a.productos[Number(t) - 1] ?? a.productos.find((x) => tiene(t, x.nombre));
    if (producto) avanzar({ producto }); else noEntendi();
  } else if (!pedido.ciudad) {
    const ciudad = texto.trim();
    if (/^[\p{L} .-]{3,40}$/u.test(ciudad) && ciudad.split(/\s+/).length <= 4 && !CORTESIA.test(t)) avanzar({ ...pedido, ciudad });
    else noEntendi();
  } else if (!pedido.medio) {
    const medio = / contra ?entrega /.test(t) ? 'Efectivo' : MEDIOS.find((m) => tiene(t, m));
    if (medio) avanzar({ ...pedido, medio }); else noEntendi();
  } else if (/^ (si|confirmo|si confirmo|si por favor) $/.test(t)) {
    compra = { producto: pedido.producto.nombre, valor: pedido.producto.precio, ciudad: pedido.ciudad, medio: pedido.medio };
    pedido = null; fallos = 0;
    if (esEfectivo(compra.medio)) { decir(a.efectivo); decir(a.pedirUbicacion); }
    else respuestas.push(...datosPago(compra.medio, compra.valor, a));
  } else if (t === ' no ') cancelar();
  else noEntendi();

  return listo();
}
