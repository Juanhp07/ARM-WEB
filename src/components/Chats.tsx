'use client';
import { useState, type FormEvent, type MouseEvent } from 'react';
import { ArrowLeft, Bot, Camera, MapPin, MoreHorizontal, Plus, Trash2, User } from 'lucide-react';
import { PopoverMenu } from './PopoverMenu';
import { Miniatura } from './Visor';
import type { Chat, Entrada, Mensaje, Pago } from '../lib/bot';

const ESTADO = { bot: 'Piloto automático', espera: 'Esperando asesor', manual: 'Manual' };
const TELEGRAM: Record<string, string> = { conectado: '● Telegram conectado', 'sin-token': 'Telegram sin token: prueba desde la página', error: 'Telegram no responde: revisa el token' };

type Props = {
  chats: Chat[]; pagos: Record<string, Pago>; disponible: boolean; telegram: string;
  onDisponible: (v: boolean) => void; onNuevo: () => string;
  onCliente: (id: string, entrada: Entrada) => void; onAsesor: (id: string, texto: string) => void;
  onModo: (id: string, modo: 'bot' | 'manual') => void; onBorrar: (id: string) => void;
};

const enviar = (accion: (texto: string) => void) => (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const form = e.currentTarget;
  const texto = String(new FormData(form).get('texto')).trim();
  if (!texto) return;
  form.reset();
  accion(texto);
};

function Imagen({ m, pagos }: { m: Mensaje; pagos: Record<string, Pago> }) {
  if (!m.imagen) return null;
  if (m.imagen === 'prueba') return <span className="block">📷 Captura de prueba</span>;
  const src = m.imagen.startsWith('qr:') ? pagos[m.imagen.slice(3)]?.qr : m.imagen;
  if (!src) return <span className="block">🖼️ Imagen no disponible</span>;
  return <Miniatura src={src} alt={m.imagen.startsWith('qr:') ? `QR de ${m.imagen.slice(3)}` : 'Foto del cliente'} className="my-1 max-h-48" />;
}

export function Chats({ chats, pagos, disponible, telegram, onDisponible, onNuevo, onCliente, onAsesor, onModo, onBorrar }: Props) {
  const [abierto, setAbierto] = useState<string | null>(null);
  const chat = chats.find((c) => c.id === abierto);
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const elegido = chats.find((c) => c.id === menu?.id);

  // Clic derecho (o el botón "⋯" en celular y teclado).
  const abrirMenu = (id: string) => (e: MouseEvent<HTMLElement>) => {
    e.preventDefault();
    const r = e.currentTarget.getBoundingClientRect();
    setMenu({ id, x: e.clientX || r.left, y: e.clientY || r.bottom });
  };

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-white/55">{TELEGRAM[telegram] ?? 'Conectando…'}</p>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="h-5 w-5 accent-[#a855f7]" checked={disponible} onChange={(e) => onDisponible(e.target.checked)} /> Estoy disponible</label>
      </div>
      <div className="grid gap-3 md:grid-cols-[14rem_1fr]">
        <ul className={`space-y-2 md:block ${chat ? 'hidden' : ''}`}>
          <li><button onClick={() => setAbierto(onNuevo())} className="boton flex w-full items-center justify-center gap-2"><Plus className="h-4 w-4" /> Chat de prueba</button></li>
          {chats.map((c) => (
            <li key={c.id}>
              <button onClick={() => setAbierto(c.id)} onContextMenu={abrirMenu(c.id)} aria-current={c.id === abierto || undefined} className={`w-full rounded-3xl px-4 py-3 text-left ${c.id === abierto ? 'bg-white/15' : 'bg-white/5'}`}>
                <span className="block truncate font-semibold">{c.nombre}</span>
                <span className={`block truncate text-xs ${c.modo === 'espera' ? 'text-amber-300' : 'text-white/55'}`}>{c.modo === 'espera' ? '🔔 Esperando asesor' : c.mensajes.at(-1)?.texto || (c.mensajes.length ? '📷 Imagen' : 'Sin mensajes')}</span>
              </button>
            </li>
          ))}
        </ul>

        {!chat && <p className="tarjeta hidden text-white/55 md:block">Elige un chat o escribe a tu bot desde Telegram.</p>}
        {chat && (
          <section className="tarjeta min-w-0 space-y-3">
            <header className="flex flex-wrap items-center gap-2">
              <button onClick={() => setAbierto(null)} aria-label="Volver a la lista" className="boton px-3 md:hidden"><ArrowLeft className="h-4 w-4" /></button>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{chat.nombre}</p>
                <p className="text-xs text-white/55">{ESTADO[chat.modo]}{chat.telegramId ? ' · Telegram' : ' · Prueba'}</p>
              </div>
              <button onClick={() => onModo(chat.id, chat.modo === 'manual' ? 'bot' : 'manual')} className="boton flex items-center gap-2">
                {chat.modo === 'manual' ? <><Bot className="h-4 w-4" /> Devolver al bot</> : <><User className="h-4 w-4" /> Tomar chat</>}
              </button>
              <button onClick={abrirMenu(chat.id)} aria-label="Más opciones del chat" aria-haspopup="menu" className="boton px-3"><MoreHorizontal className="h-4 w-4" /></button>
            </header>
            <div role="log" aria-live="polite" className="flex h-[40dvh] flex-col-reverse gap-2 overflow-y-auto">
              {[...chat.mensajes].reverse().map((m, i) => (
                <div key={chat.mensajes.length - i} className={`max-w-[85%] shrink-0 whitespace-pre-line break-words rounded-3xl px-4 py-2 ${m.de === 'cliente' ? 'self-start bg-white/10' : 'self-end bg-[#55108d]'}`}>
                  {m.de !== 'cliente' && <span className="block text-xs text-white/55">{m.de === 'bot' ? 'Bot' : 'Tú'}</span>}
                  <Imagen m={m} pagos={pagos} />
                  {m.texto.startsWith('📍 https://') ? <a href={m.texto.slice(3)} target="_blank" rel="noreferrer" className="underline">📍 Ver ubicación</a> : m.texto}
                </div>
              ))}
            </div>
            <form onSubmit={enviar((t) => onAsesor(chat.id, t))} className="flex gap-2">
              <input name="texto" className="campo" aria-label="Responder como negocio" placeholder="Responder como negocio" autoComplete="off" />
              <button className="boton boton-marca">Enviar</button>
            </form>
            {!chat.telegramId && (
              <div className="space-y-2 border-t border-dashed border-white/15 pt-3">
                <form onSubmit={enviar((texto) => onCliente(chat.id, { texto }))} className="flex gap-2">
                  <input name="texto" className="campo" aria-label="Escribir como cliente" placeholder="Escribir como cliente (prueba)" autoComplete="off" />
                  <button className="boton">Simular</button>
                </form>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => onCliente(chat.id, { texto: '', foto: 'prueba' })} className="boton flex items-center gap-2"><Camera className="h-4 w-4" /> Enviar captura</button>
                  <button onClick={() => onCliente(chat.id, { texto: '', ubicacion: 'https://maps.google.com/?q=-12.0464,-77.0428' })} className="boton flex items-center gap-2"><MapPin className="h-4 w-4" /> Enviar ubicación</button>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
      <PopoverMenu open={!!elegido} anchor={menu} onClose={() => setMenu(null)} items={!elegido ? [] : [
        { label: 'Abrir chat', onSelect: () => setAbierto(elegido.id) },
        elegido.modo === 'manual'
          ? { label: 'Devolver al bot', icon: <Bot className="h-4 w-4" />, onSelect: () => onModo(elegido.id, 'bot') }
          : { label: 'Tomar chat', icon: <User className="h-4 w-4" />, onSelect: () => onModo(elegido.id, 'manual') },
        { label: 'Borrar chat', icon: <Trash2 className="h-4 w-4" />, danger: true, onSelect: () => onBorrar(elegido.id) },
      ]} />
    </>
  );
}
