'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BarChart3, CheckCircle2, MessageCircle, Receipt, Settings, ShoppingBag } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LiquidTabs } from '../components/LiquidTabs';
import { ToastContainer } from '../components/ToastContainer';
import { installPressFx } from '../components/pressFx';
import { comision, leerValor, leerVenta, type Lectura } from '../lib/ventas';

type Venta = Lectura & { id: number; vendedora: string; fecha: string; estado: 'por_validar' | 'validada' | 'rechazada'; comision: number };
type Gasto = { id: number; categoria: string; valor: number; fecha: string };
type Mensaje = { de: string; texto: string };
type Datos = { porcentaje: number; ventas: Venta[]; gastos: Gasto[]; chat: Mensaje[] };

// shortcut: datos en el navegador de una sola persona; se reemplaza por Supabase en el paso 2 del diseño.
const CLAVE = 'arm-demo-v1';

const hace = (meses: number) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - meses); return d.toISOString(); };
const ejemplo = (): Datos => ({
  porcentaje: 10,
  ventas: [3, 2, 1, 0].map((m, i) => ({ id: i + 1, ciudad: ['Cali', 'Bogotá', 'Medellín', 'Pereira'][i], referencia: String(20 + i), valor: [180000, 260000, 220000, 90000][i], medio: 'Nequi', vendedora: 'Ana', fecha: hace(m), estado: 'validada', comision: [18000, 26000, 22000, 9000][i] })),
  gastos: [{ id: 1, categoria: 'Publicidad', valor: 60000, fecha: hace(1) }, { id: 2, categoria: 'Envíos', valor: 25000, fecha: hace(0) }],
  chat: [{ de: 'ARM', texto: 'Escribe una venta así: Pereira, 28, 50 mil, Nequi' }],
});

const pesos = (n: number) => '$' + n.toLocaleString('es-CO');
const mes = (iso: string) => new Date(iso).toLocaleDateString('es-CO', { month: 'short', year: '2-digit' });
const avisar = (t: string) => window.dispatchEvent(new CustomEvent('show-toast', { detail: t }));

const SECCIONES = [
  { id: 'chat', nombre: 'Simulador', Icono: MessageCircle },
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

  useEffect(() => {
    installPressFx();
    let guardado: Datos | null = null;
    try { guardado = JSON.parse(localStorage.getItem(CLAVE) ?? 'null'); } catch {}
    setDatos(guardado ?? ejemplo());
  }, []);
  useEffect(() => { if (datos) localStorage.setItem(CLAVE, JSON.stringify(datos)); }, [datos]);

  if (!datos) return null;
  const { ventas, gastos, chat, porcentaje } = datos;
  const pendientes = ventas.filter((v) => v.estado === 'por_validar');

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const texto = String(new FormData(form).get('texto')).trim();
    if (!texto) return;
    form.reset();
    let nuevas = ventas;
    let respuesta: string;
    const leida = leerVenta(texto);
    const ultima = pendientes.at(-1);
    if (texto.toLowerCase() === 'no' && ultima) {
      nuevas = ventas.filter((v) => v.id !== ultima.id);
      respuesta = `Anulada la venta #${ultima.id}.`;
    } else if (leida) {
      const id = Math.max(0, ...ventas.map((v) => v.id)) + 1;
      nuevas = [...ventas, { ...leida, id, vendedora: 'Tú', fecha: new Date().toISOString(), estado: 'por_validar', comision: 0 }];
      respuesta = `#${id} · ${leida.ciudad} · ${leida.referencia} · ${pesos(leida.valor)} · ${leida.medio}. ¿Quedó bien? (responde "no" para anular)`;
    } else {
      respuesta = 'No la entendí. Escríbela así: Pereira, 28, 50 mil, Nequi';
    }
    setDatos({ ...datos, ventas: nuevas, chat: [...chat, { de: 'Tú', texto }, { de: 'ARM', texto: respuesta }] });
  };

  const resolver = (id: number, estado: 'validada' | 'rechazada') => {
    const venta = ventas.find((v) => v.id === id)!;
    const gana = estado === 'validada' ? comision(venta.valor, porcentaje) : 0;
    const texto = estado === 'validada' ? `Venta #${id} validada. Tu comisión: ${pesos(gana)}` : `Venta #${id} rechazada.`;
    setDatos({ ...datos, ventas: ventas.map((v) => (v.id === id ? { ...v, estado, comision: gana } : v)), chat: [...chat, { de: 'ARM', texto }] });
    avisar(texto);
  };

  const agregarGasto = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const categoria = String(f.get('categoria')).trim();
    const valor = leerValor(String(f.get('valor')));
    if (!categoria || !valor) return avisar('Revisa la categoría y el valor');
    form.reset();
    setDatos({ ...datos, gastos: [...gastos, { id: Date.now(), categoria, valor, fecha: new Date().toISOString() }] });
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
      <p className="truncate font-semibold">#{v.id} · {v.ciudad} · {v.referencia}</p>
      <p className="text-sm text-white/55">{v.vendedora} · {v.medio} · {new Date(v.fecha).toLocaleDateString('es-CO')}</p>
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
          </button>
        ))}
      </nav>

      <main className="relative mx-auto max-w-3xl px-4 pb-28 pt-6 md:pb-10">
        <p className="text-sm text-white/40">Demo con datos de ejemplo</p>
        <h1 className="mb-5 font-sora text-3xl font-bold">{SECCIONES.find((s) => s.id === seccion)!.nombre}</h1>

        {seccion === 'chat' && (
          <section className="tarjeta space-y-3">
            <div role="log" aria-live="polite" className="flex h-[52dvh] flex-col-reverse gap-2 overflow-y-auto">
              {[...chat].reverse().map((m, i) => (
                <p key={chat.length - i} className={`max-w-[85%] rounded-3xl px-4 py-2 ${m.de === 'Tú' ? 'self-end bg-[#55108d]' : 'self-start bg-white/10'}`}>{m.texto}</p>
              ))}
            </div>
            <form onSubmit={enviar} className="flex gap-2">
              <input name="texto" className="campo" aria-label="Mensaje" placeholder="Pereira, 28, 50 mil, Nequi" autoComplete="off" />
              <button className="boton boton-marca">Enviar</button>
            </form>
          </section>
        )}

        {seccion === 'validar' && (
          <ul className="space-y-3">
            {pendientes.length === 0 && <li className="tarjeta text-white/55">No hay ventas por validar.</li>}
            <AnimatePresence>
              {pendientes.map((v) => (
                <motion.li key={v.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94 }} className="tarjeta flex flex-wrap items-center gap-3">
                  {fila(v)}
                  <p className="font-sora text-xl">{pesos(v.valor)}</p>
                  <button onClick={() => resolver(v.id, 'validada')} className="boton boton-marca">Validar</button>
                  <button onClick={() => setRechazar(v.id)} className="boton text-red-300">Rechazar</button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}

        {seccion === 'ventas' && (
          <>
            <LiquidTabs<'validada' | 'rechazada'> tabs={[{ id: 'validada', label: 'Validadas' }, { id: 'rechazada', label: 'Rechazadas' }]} value={filtro} onChange={setFiltro} className="mb-4 rounded-full bg-white/10 p-1" />
            <ul className="space-y-3">
              {ventas.filter((v) => v.estado === filtro).reverse().map((v) => (
                <li key={v.id} className="tarjeta flex items-center gap-3">
                  {fila(v)}
                  <div className="text-right"><p className="font-sora">{pesos(v.valor)}</p><p className="text-sm text-[#d8b4fe]">Comisión {pesos(v.comision)}</p></div>
                </li>
              ))}
            </ul>
          </>
        )}

        {seccion === 'gastos' && (
          <>
            <form onSubmit={agregarGasto} className="tarjeta mb-4 flex flex-col gap-2 sm:flex-row">
              <input name="categoria" className="campo" aria-label="Categoría" placeholder="Categoría" />
              <input name="valor" className="campo" aria-label="Valor" placeholder="Valor, ej. 20 mil" />
              <button className="boton boton-marca shrink-0">Agregar</button>
            </form>
            <ul className="space-y-3">
              {[...gastos].reverse().map((g) => (
                <li key={g.id} className="tarjeta flex justify-between"><span>{g.categoria}</span><span className="font-sora">{pesos(g.valor)}</span></li>
              ))}
            </ul>
          </>
        )}

        {seccion === 'tablero' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {([['Vendido', suma(validadas)], ['Gastos', suma(gastos)], ['Comisiones', validadas.reduce((t, v) => t + v.comision, 0)]] as const).map(([n, v]) => (
                <div key={n} className="tarjeta"><p className="text-sm text-white/55">{n}</p><p className="font-sora text-2xl">{pesos(v)}</p></div>
              ))}
            </div>
            <div className="tarjeta">
              <p className="mb-3 font-semibold">Ventas contra gastos por mes</p>
              <div className="flex h-44 items-end gap-3">
                {porMes.map(({ m, vendido, gastado }) => (
                  <div key={m} className="flex h-full flex-1 flex-col items-center justify-end gap-1" role="img" aria-label={`${m}: vendido ${pesos(vendido)}, gastos ${pesos(gastado)}`} title={`${m}: ${pesos(vendido)} / ${pesos(gastado)}`}>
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
                  <p className="flex justify-between text-sm"><span>{c}</span><span>{pesos(v)}</span></p>
                  <div className="mt-1 h-2 rounded-full bg-white/10"><div className="h-2 rounded-full bg-[#a855f7]" style={{ width: `${(v / suma(gastos)) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {seccion === 'ajustes' && (
          <div className="tarjeta space-y-4">
            <label className="block">Comisión por venta (%)
              <input type="number" min={0} max={100} className="campo mt-2" value={porcentaje} onChange={(e) => setDatos({ ...datos, porcentaje: Math.min(100, Math.max(0, Number(e.target.value))) })} />
            </label>
            <button onClick={() => { setDatos(ejemplo()); avisar('Datos de ejemplo restaurados'); }} className="boton">Restaurar datos de ejemplo</button>
          </div>
        )}
      </main>

      <ConfirmDialog open={rechazar !== null} title="¿Rechazar venta?" text="La venta no sumará comisión." confirmLabel="Rechazar"
        onCancel={() => setRechazar(null)} onConfirm={() => { resolver(rechazar!, 'rechazada'); setRechazar(null); }} />
      <ToastContainer />
    </div>
  );
}
