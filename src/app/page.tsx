'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BarChart3, CheckCircle2, MessageCircle, Receipt, Settings, ShoppingBag } from 'lucide-react';
import { Ajustes } from '../components/Ajustes';
import { Chats } from '../components/Chats';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LiquidTabs } from '../components/LiquidTabs';
import { ToastContainer } from '../components/ToastContainer';
import { Miniatura, Visor } from '../components/Visor';
import { installPressFx } from '../components/pressFx';
import { falta, responder, type Ajustes as Config, type Chat, type Entrada, type Salida, type Venta } from '../lib/bot';
import { esEfectivo, leerValor, soles } from '../lib/ventas';

type Gasto = { id: number; categoria: string; valor: number; fecha: string };
type Datos = { ajustes: Config; chats: Chat[]; ventas: Venta[]; gastos: Gasto[]; offset: number };
type Envio = { chatId: number; texto: string; imagen?: string; pedirUbicacion?: boolean };

// shortcut: datos en el navegador de una sola persona y una sola pestaña; se reemplaza por Supabase.
const CLAVE = 'arm-peru-v1';

const hace = (meses: number) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - meses); return d.toISOString(); };
const ejemplo = (): Datos => ({
  ajustes: {
    bienvenida: '¡Hola! 👋 Gracias por escribirnos. Pregunta lo que necesites, escribe "quiero" para pedir o "asesor" para hablar con una persona.',
    noEntiendo: 'No te entendí. Escribe "quiero" para pedir o "asesor" para hablar con una persona.',
    asesorSi: 'Te paso con un asesor, en un momento te responde.',
    asesorNo: 'Ahora no hay asesores disponibles. Te responderemos pronto.',
    disponible: true,
    pagos: {
      Yape: { texto: 'Yapea al 999 999 999 (Tu negocio).' },
      Plin: { texto: 'Plinea al 999 999 999 (Tu negocio).' },
      Transferencia: { texto: 'BCP soles: 000-00000000-0-00\nCCI: 000-000-000000000000-00\nTitular: Tu negocio' },
    },
    pedirCaptura: 'Cuando pagues, envíanos la captura por aquí 📸',
    capturaRecibida: '¡Recibimos tu captura! Vamos a validar el pago.',
    pagoValidado: '✅ Validamos tu pago. ¡Gracias por tu compra!',
    efectivo: 'Perfecto, pagas en efectivo al repartidor cuando recibas tu pedido.',
    pedirUbicacion: '📍 Envíanos tu ubicación (o escribe tu dirección y una referencia).',
    ubicacionRecibida: '¡Listo! Ya tenemos tu ubicación y coordinamos la entrega. 🛵',
    claves: [{ palabra: 'precio', respuesta: 'Polo S/ 35.00 y casaca S/ 89.90.' }, { palabra: 'envío', respuesta: 'Lima S/ 10.00. Provincias por Shalom u Olva.' }],
    productos: [{ nombre: 'Polo', precio: 3500 }, { nombre: 'Casaca', precio: 8990 }],
  },
  chats: [],
  ventas: [3, 2, 1, 0].map((m, i) => ({ id: i + 1, chatId: '', cliente: ['María', 'José', 'Lucía', 'Carlos'][i], producto: 'Polo', ciudad: ['Lima', 'Arequipa', 'Trujillo', 'Lima'][i], valor: [18000, 26000, 22000, 9000][i], medio: 'Yape', fecha: hace(m), estado: 'validada' })),
  gastos: [{ id: 1, categoria: 'Publicidad', valor: 6000, fecha: hace(1) }, { id: 2, categoria: 'Envíos', valor: 2500, fecha: hace(0) }],
  offset: 0,
});

const mes = (iso: string) => new Date(iso).toLocaleDateString('es-PE', { month: 'short', year: '2-digit' });
const avisar = (t: string) => window.dispatchEvent(new CustomEvent('show-toast', { detail: t }));

// En orden, para que el cliente no reciba las respuestas cambiadas.
let cola: Promise<unknown> = Promise.resolve();
const mandar = (envios: Envio[]) => {
  for (const e of envios) {
    cola = cola.then(async () => {
      const r = await fetch('/api/telegram', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(e) }).catch(() => null);
      if (!r?.ok) avisar('No se pudo enviar por Telegram');
    });
  }
};

const aEnvio = (chatId: number, s: Salida, a: Config): Envio => ({
  chatId, texto: s.texto,
  imagen: s.imagen?.startsWith('qr:') ? a.pagos[s.imagen.slice(3)]?.qr : undefined,
  pedirUbicacion: s.texto === a.pedirUbicacion,
});

const cambiarChat = (d: Datos, id: string, cambio: (c: Chat) => Chat): Datos => ({ ...d, chats: d.chats.map((c) => (c.id === id ? cambio(c) : c)) });

const chatNuevo = (id: string, nombre: string, telegramId?: number): Chat => ({ id, nombre, telegramId, modo: 'bot', mensajes: [], pedido: null, fallos: 0 });

/** Mensaje de un cliente (Telegram o prueba): responde el bot y registra la compra si la confirmó. */
function llega(d: Datos, id: string, entrada: Entrada, envios: Envio[]): Datos {
  const chat = d.chats.find((c) => c.id === id)!;
  const pendiente = [...d.ventas].reverse().find((v) => v.chatId === id && falta(v));
  const r = responder(chat, entrada, d.ajustes, pendiente);
  if (chat.telegramId) envios.push(...r.respuestas.map((x) => aEnvio(chat.telegramId!, x, d.ajustes)));
  if (r.captura) avisar(`${chat.nombre} envió la captura del pago`);
  if (r.ubicacion) avisar(`${chat.nombre} envió su ubicación`);
  if (r.chat.modo === 'espera' && chat.modo !== 'espera') avisar(`${chat.nombre} está esperando un asesor`);
  let ventas = d.ventas;
  if (pendiente && (r.captura || r.ubicacion)) ventas = ventas.map((v) => (v.id === pendiente.id ? { ...v, captura: r.captura ?? v.captura, ubicacion: r.ubicacion ?? v.ubicacion } : v));
  if (r.compra) ventas = [...ventas, { ...r.compra, id: Math.max(0, ...ventas.map((v) => v.id)) + 1, chatId: id, cliente: chat.nombre, fecha: new Date().toISOString(), estado: 'por_validar' }];
  // El chat con actividad sube al primer lugar.
  return { ...d, ventas, chats: [r.chat, ...d.chats.filter((c) => c.id !== id)] };
}

function escribir(d: Datos, id: string, texto: string, de: 'bot' | 'asesor', envios: Envio[]): Datos {
  const chat = d.chats.find((c) => c.id === id);
  if (chat?.telegramId) envios.push(aEnvio(chat.telegramId, { texto }, d.ajustes));
  return cambiarChat(d, id, (c) => ({ ...c, mensajes: [...c.mensajes, { de, texto }] }));
}

const mapa = (u: string) => (u.startsWith('https://maps.google.com/') ? u : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(u)}`);

function Ubicacion({ v }: { v: Venta }) {
  if (!v.ubicacion) return null;
  return <a href={mapa(v.ubicacion)} target="_blank" rel="noreferrer" className="block truncate text-sm text-[#d8b4fe] underline">📍 {v.ubicacion.startsWith('https://') ? 'Ver ubicación' : v.ubicacion}</a>;
}

const SECCIONES = [
  { id: 'chat', nombre: 'Chats', Icono: MessageCircle },
  { id: 'validar', nombre: 'Por validar', Icono: CheckCircle2 },
  { id: 'ventas', nombre: 'Ventas', Icono: ShoppingBag },
  { id: 'gastos', nombre: 'Gastos', Icono: Receipt },
  { id: 'tablero', nombre: 'Tablero', Icono: BarChart3 },
  { id: 'ajustes', nombre: 'Ajustes', Icono: Settings },
] as const;
type Seccion = (typeof SECCIONES)[number]['id'];

export default function Panel() {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [seccion, setSeccion] = useState<Seccion>('chat');
  const [filtro, setFiltro] = useState<'validada' | 'rechazada'>('validada');
  const [rechazar, setRechazar] = useState<number | null>(null);
  const [telegram, setTelegram] = useState('');
  const [borrar, setBorrar] = useState<string | null>(null);
  const actual = useRef<Datos | null>(null);

  // Única forma de cambiar datos: el envío a Telegram queda fuera del render de React.
  const aplicar = (cambio: (d: Datos, envios: Envio[]) => Datos) => {
    const envios: Envio[] = [];
    actual.current = cambio(actual.current!, envios);
    setDatos(actual.current);
    try { localStorage.setItem(CLAVE, JSON.stringify(actual.current)); }
    catch { avisar('No hay espacio para guardar: usa imágenes más pequeñas'); }
    mandar(envios);
  };

  useEffect(() => {
    installPressFx();
    let guardado: Datos | null = null;
    try { guardado = JSON.parse(localStorage.getItem(CLAVE) ?? 'null'); } catch {}
    // Lo guardado antes puede no traer los ajustes nuevos: se completan con los de ejemplo.
    actual.current = guardado ? { ...guardado, ajustes: { ...ejemplo().ajustes, ...guardado.ajustes } } : ejemplo();
    setDatos(actual.current);

    let vivo = true;
    let espera: ReturnType<typeof setTimeout>;
    const consultar = async () => {
      const r = await fetch(`/api/telegram?offset=${actual.current!.offset}`).then((x) => x.json()).catch(() => ({ estado: 'error', mensajes: [] }));
      if (!vivo) return;
      setTelegram(r.estado);
      if (r.mensajes.length) aplicar((d, envios) => {
        for (const m of r.mensajes) {
          if (m.update < d.offset) continue;
          d = { ...d, offset: m.update + 1 };
          if (!m.chatId) continue;
          const id = `tg-${m.chatId}`;
          if (!d.chats.some((c) => c.id === id)) d = { ...d, chats: [chatNuevo(id, m.nombre, m.chatId), ...d.chats] };
          d = llega(d, id, { texto: m.texto, foto: m.foto, ubicacion: m.ubicacion }, envios);
        }
        return d;
      });
      espera = setTimeout(consultar, 2000);
    };
    consultar();
    return () => { vivo = false; clearTimeout(espera); };
  }, []);

  if (!datos) return null;
  const { ventas, gastos, chats, ajustes } = datos;
  const pendientes = ventas.filter((v) => v.estado === 'por_validar');

  const nuevoChat = () => {
    const id = `prueba-${Date.now()}`;
    aplicar((d) => ({ ...d, chats: [chatNuevo(id, `Cliente de prueba ${d.chats.length + 1}`), ...d.chats] }));
    return id;
  };

  const resolver = (id: number, estado: 'validada' | 'rechazada') => {
    const venta = ventas.find((v) => v.id === id)!;
    const textos = estado === 'rechazada'
      ? [`No pudimos validar el pago del pedido #${id}. Escribe "asesor" para ayudarte.`]
      : [ajustes.pagoValidado, ...(venta.ubicacion ? [] : [ajustes.pedirUbicacion])];
    aplicar((d, envios) => textos.reduce((x, texto) => escribir(x, venta.chatId, texto, 'bot', envios), { ...d, ventas: d.ventas.map((v) => (v.id === id ? { ...v, estado } : v)) }));
    avisar(estado === 'validada' ? `Venta #${id} validada` : `Venta #${id} rechazada`);
  };

  const agregarGasto = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const categoria = String(f.get('categoria')).trim();
    const valor = leerValor(String(f.get('valor')));
    if (!categoria || !valor) return avisar('Revisa la categoría y el monto');
    form.reset();
    aplicar((d) => ({ ...d, gastos: [...d.gastos, { id: Date.now(), categoria, valor, fecha: new Date().toISOString() }] }));
    avisar('Gasto guardado');
  };

  const validadas = ventas.filter((v) => v.estado === 'validada');
  const suma = (l: { valor: number }[]) => l.reduce((t, x) => t + x.valor, 0);
  const meses = [5, 4, 3, 2, 1, 0].map((m) => mes(hace(m)));
  const porMes = meses.map((m) => ({ m, vendido: suma(validadas.filter((v) => mes(v.fecha) === m)), gastado: suma(gastos.filter((g) => mes(g.fecha) === m)) }));
  const tope = Math.max(1, ...porMes.flatMap((x) => [x.vendido, x.gastado]));
  const categorias = [...new Set(gastos.map((g) => g.categoria))].map((c) => ({ c, v: suma(gastos.filter((g) => g.categoria === c)) }));

  const fila = (v: Venta) => (
    <div className="min-w-0 flex-1">
      <p className="truncate font-semibold">#{v.id} · {v.cliente} · {v.producto}</p>
      <p className="text-sm text-white/55">{v.ciudad} · {v.medio} · {new Date(v.fecha).toLocaleDateString('es-PE')}</p>
    </div>
  );

  return (
    <div className="min-h-dvh md:pl-64">
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-[radial-gradient(60%_50%_at_20%_0%,rgba(85,16,141,.45),transparent),radial-gradient(50%_40%_at_100%_100%,rgba(45,20,145,.35),transparent)]" />

      <nav aria-label="Secciones" className="cristal fixed inset-x-3 bottom-3 z-40 flex justify-around rounded-full p-1.5 md:inset-y-3 md:right-auto md:w-56 md:flex-col md:justify-start md:gap-1 md:rounded-3xl md:p-3">
        <p className="hidden px-3 py-3 font-sora text-2xl font-bold md:block">ARM</p>
        {SECCIONES.map(({ id, nombre, Icono }) => (
          <button key={id} onClick={() => setSeccion(id)} aria-current={seccion === id ? 'page' : undefined} aria-label={nombre}
            className={`relative flex h-11 min-w-11 items-center justify-center gap-3 rounded-full px-3 text-sm md:justify-start ${seccion === id ? 'text-white' : 'text-white/55'}`}>
            {seccion === id && <motion.span layoutId="activa" transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.7 }} className="absolute inset-0 rounded-full bg-white/15" />}
            <Icono className="relative h-5 w-5" />
            <span className="relative hidden md:inline">{nombre}</span>
            {id === 'validar' && pendientes.length > 0 && <span className="absolute right-0 top-0 rounded-full bg-[#a855f7] px-1.5 text-xs md:right-3 md:top-3">{pendientes.length}</span>}
            {id === 'chat' && chats.some((c) => c.modo === 'espera') && <span className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full bg-amber-300 md:right-3 md:top-4" />}
          </button>
        ))}
      </nav>

      <main className="relative mx-auto max-w-4xl px-4 pb-28 pt-6 md:pb-10">
        <p className="text-sm text-white/40">Demo con datos de ejemplo</p>
        <h1 className="mb-5 font-sora text-3xl font-bold">{SECCIONES.find((s) => s.id === seccion)!.nombre}</h1>

        {seccion === 'chat' && (
          <Chats chats={chats} pagos={ajustes.pagos} disponible={ajustes.disponible} telegram={telegram}
            onDisponible={(disponible) => aplicar((d) => ({ ...d, ajustes: { ...d.ajustes, disponible } }))}
            onNuevo={nuevoChat}
            onCliente={(id, entrada) => aplicar((d, envios) => llega(d, id, entrada, envios))}
            // Responder como negocio toma el chat, así el bot no habla encima.
            onAsesor={(id, texto) => aplicar((d, envios) => escribir(cambiarChat(d, id, (c) => ({ ...c, modo: 'manual', pedido: null })), id, texto, 'asesor', envios))}
            onModo={(id, modo) => aplicar((d) => cambiarChat(d, id, (c) => ({ ...c, modo, pedido: null, fallos: 0 })))}
            onBorrar={setBorrar} />
        )}

        {seccion === 'validar' && (
          <ul className="space-y-3">
            {pendientes.length === 0 && <li className="tarjeta text-white/55">No hay ventas por validar.</li>}
            <AnimatePresence>
              {pendientes.map((v) => {
                const efectivo = esEfectivo(v.medio);
                const sinUbicacion = efectivo && !v.ubicacion;
                const paso = efectivo
                  ? sinUbicacion ? '⏳ Esperando la ubicación' : '🛵 Cobrar al entregar'
                  : v.captura ? '📸 Captura recibida: revisa que llegó el pago' : '⏳ Esperando la captura';
                return (
                  <motion.li key={v.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94 }} className="tarjeta flex flex-wrap items-center gap-3">
                    {fila(v)}
                    <p className="font-sora text-xl">{soles(v.valor)}</p>
                    <div className="w-full min-w-0">
                      <p className="text-sm text-amber-300">{paso}</p>
                      <Ubicacion v={v} />
                      {v.captura && (v.captura === 'prueba'
                        ? <p className="text-sm text-white/55">📷 Captura de prueba</p>
                        : <Miniatura src={v.captura} alt={`Captura del pago #${v.id}`} className="mt-2 max-h-40" />)}
                    </div>
                    <button onClick={() => resolver(v.id, 'validada')} disabled={sinUbicacion} className="boton boton-marca disabled:cursor-not-allowed disabled:opacity-40">{efectivo ? 'Cobrado: validar' : 'Validar pago'}</button>
                    <button onClick={() => setRechazar(v.id)} className="boton text-red-300">Rechazar</button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}

        {seccion === 'ventas' && (
          <>
            <LiquidTabs<'validada' | 'rechazada'> tabs={[{ id: 'validada', label: 'Validadas' }, { id: 'rechazada', label: 'Rechazadas' }]} value={filtro} onChange={setFiltro} className="mb-4 rounded-full bg-white/10 p-1" />
            <ul className="space-y-3">
              {ventas.filter((v) => v.estado === filtro).reverse().map((v) => (
                <li key={v.id} className="tarjeta flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    {fila(v)}
                    <Ubicacion v={v} />
                    {v.chatId && falta(v) === 'ubicacion' && <p className="text-sm text-amber-300">⏳ Falta la ubicación</p>}
                  </div>
                  <p className="font-sora">{soles(v.valor)}</p>
                </li>
              ))}
            </ul>
          </>
        )}

        {seccion === 'gastos' && (
          <>
            <form onSubmit={agregarGasto} className="tarjeta mb-4 flex flex-col gap-2 sm:flex-row">
              <input name="categoria" className="campo" aria-label="Categoría" placeholder="Categoría" />
              <input name="valor" className="campo" aria-label="Monto en soles" placeholder="Monto, ej. 25.50" />
              <button className="boton boton-marca shrink-0">Agregar</button>
            </form>
            <ul className="space-y-3">
              {[...gastos].reverse().map((g) => (
                <li key={g.id} className="tarjeta flex justify-between"><span>{g.categoria}</span><span className="font-sora">{soles(g.valor)}</span></li>
              ))}
            </ul>
          </>
        )}

        {seccion === 'tablero' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {([['Vendido', suma(validadas)], ['Gastos', suma(gastos)], ['Ganancia', suma(validadas) - suma(gastos)]] as const).map(([n, v]) => (
                <div key={n} className="tarjeta"><p className="text-sm text-white/55">{n}</p><p className="font-sora text-2xl">{soles(v)}</p></div>
              ))}
            </div>
            <div className="tarjeta">
              <p className="mb-3 font-semibold">Ventas contra gastos por mes</p>
              <div className="flex h-44 items-end gap-3">
                {porMes.map(({ m, vendido, gastado }) => (
                  <div key={m} className="flex h-full flex-1 flex-col items-center justify-end gap-1" role="img" aria-label={`${m}: vendido ${soles(vendido)}, gastos ${soles(gastado)}`} title={`${m}: ${soles(vendido)} / ${soles(gastado)}`}>
                    <div className="flex w-full flex-1 items-end justify-center gap-1">
                      <div className="w-1/2 rounded-full bg-[#a855f7]" style={{ height: `${(vendido / tope) * 100}%` }} />
                      <div className="w-1/2 rounded-full bg-white/30" style={{ height: `${(gastado / tope) * 100}%` }} />
                    </div>
                    <span className="text-xs text-white/55">{m}</span>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-white/55"><span className="text-[#a855f7]">●</span> Ventas <span className="ml-3 text-white/40">●</span> Gastos</p>
            </div>
            <div className="tarjeta space-y-3">
              <p className="font-semibold">Gastos por categoría</p>
              {categorias.map(({ c, v }) => (
                <div key={c}>
                  <p className="flex justify-between text-sm"><span>{c}</span><span>{soles(v)}</span></p>
                  <div className="mt-1 h-2 rounded-full bg-white/10"><div className="h-2 rounded-full bg-[#a855f7]" style={{ width: `${(v / suma(gastos)) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {seccion === 'ajustes' && (
          <Ajustes ajustes={ajustes} onCambio={(a) => aplicar((d) => ({ ...d, ajustes: a }))}
            onRestaurar={() => { aplicar((d) => ({ ...ejemplo(), offset: d.offset })); avisar('Datos de ejemplo restaurados'); }} />
        )}
      </main>

      <ConfirmDialog open={rechazar !== null} title="¿Rechazar venta?" text="Se le avisará al cliente." confirmLabel="Rechazar"
        onCancel={() => setRechazar(null)} onConfirm={() => { resolver(rechazar!, 'rechazada'); setRechazar(null); }} />
      <ConfirmDialog open={borrar !== null} title="¿Borrar chat?" confirmLabel="Borrar"
        text={pendientes.some((v) => v.chatId === borrar)
          ? 'Tiene un pedido por validar: la venta se queda, pero el cliente ya no recibirá los avisos.'
          : 'Se borran los mensajes. Las ventas se conservan.'}
        onCancel={() => setBorrar(null)}
        onConfirm={() => { aplicar((d) => ({ ...d, chats: d.chats.filter((c) => c.id !== borrar) })); setBorrar(null); avisar('Chat borrado'); }} />
      <Visor />
      <ToastContainer />
    </div>
  );
}
