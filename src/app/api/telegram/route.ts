import { z } from 'zod';

// shortcut: puente local con getUpdates (el bot solo responde con la página abierta);
// antes de publicar: webhook con token secreto y Supabase.
const token = () => process.env.TELEGRAM_BOT_TOKEN;
const api = () => `https://api.telegram.org/bot${token()}`;
const telegram = (metodo: string, cuerpo: object | FormData) =>
  fetch(`${api()}/${metodo}`, {
    method: 'POST', cache: 'no-store',
    ...(cuerpo instanceof FormData ? { body: cuerpo } : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) }),
  }).then((r) => r.json()).catch(() => ({ ok: false }));

// La ruta no tiene sesión: solo desarrollo local y solo desde la propia página.
const prohibido = (req: Request) =>
  process.env.NODE_ENV === 'production' || req.headers.get('sec-fetch-site') !== 'same-origin';

// El token no puede llegar al navegador, así que las fotos pasan por aquí.
async function foto(id: string) {
  const r = await telegram('getFile', { file_id: id });
  if (!r.ok) return new Response(null, { status: 404 });
  const archivo = await fetch(`https://api.telegram.org/file/bot${token()}/${r.result.file_path}`, { cache: 'no-store' });
  const tipo = /\.png$/i.test(r.result.file_path) ? 'image/png' : /\.webp$/i.test(r.result.file_path) ? 'image/webp' : 'image/jpeg';
  return new Response(archivo.body, { status: archivo.status, headers: { 'content-type': tipo, 'x-content-type-options': 'nosniff' } });
}

function leer(u: any) {
  const m = u.message;
  if (m?.chat.type !== 'private') return { update: u.update_id, chatId: null };
  const imagen = m.photo?.at(-1).file_id ?? (m.document?.mime_type?.startsWith('image/') ? m.document.file_id : undefined);
  const lugar = m.location && `https://maps.google.com/?q=${m.location.latitude},${m.location.longitude}`;
  return {
    update: u.update_id, chatId: m.chat.id, nombre: m.from.first_name,
    texto: m.text ?? m.caption ?? (imagen || lugar ? '' : '(mensaje no compatible)'),
    foto: imagen && `/api/telegram?foto=${encodeURIComponent(imagen)}`,
    ubicacion: lugar,
  };
}

export async function GET(req: Request) {
  if (prohibido(req)) return new Response(null, { status: 403 });
  const params = new URL(req.url).searchParams;
  if (!token()) return Response.json({ estado: 'sin-token', mensajes: [] });
  const id = params.get('foto');
  if (id) return foto(id);
  const r = await telegram('getUpdates', { offset: Number(params.get('offset')) || 0, allowed_updates: ['message'] });
  if (!r.ok) return Response.json({ estado: 'error', mensajes: [] });
  return Response.json({ estado: 'conectado', mensajes: r.result.map(leer) });
}

const Envio = z.object({
  chatId: z.number().int(),
  texto: z.string().max(4096).default(''),
  imagen: z.string().max(3_000_000).regex(/^data:image\/jpeg;base64,/).optional(),
  pedirUbicacion: z.boolean().optional(),
}).refine((e) => e.texto || e.imagen);

export async function POST(req: Request) {
  if (prohibido(req)) return new Response(null, { status: 403 });
  const envio = Envio.safeParse(await req.json().catch(() => null));
  if (!envio.success || !token()) return new Response(null, { status: 400 });
  const { chatId, texto, imagen, pedirUbicacion } = envio.data;
  let r;
  if (imagen) {
    const form = new FormData();
    form.set('chat_id', String(chatId));
    form.set('photo', new Blob([Buffer.from(imagen.split(',')[1], 'base64')], { type: 'image/jpeg' }), 'qr.jpg');
    r = await telegram('sendPhoto', form);
  } else {
    const teclado = pedirUbicacion
      ? { keyboard: [[{ text: '📍 Enviar mi ubicación', request_location: true }]], one_time_keyboard: true, resize_keyboard: true }
      : { remove_keyboard: true };
    r = await telegram('sendMessage', { chat_id: chatId, text: texto, reply_markup: teclado });
  }
  return new Response(null, { status: r.ok ? 204 : 502 });
}
