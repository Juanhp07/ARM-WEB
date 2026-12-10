import test from 'node:test';
import assert from 'node:assert/strict';
import { datosPago, falta, responder, type Ajustes, type Chat, type Entrada, type Venta } from '../src/lib/bot.ts';
import { leerValor, soles } from '../src/lib/ventas.ts';

const a: Ajustes = {
  bienvenida: 'Hola', noEntiendo: 'No entendí', asesorSi: 'Ya te atienden', asesorNo: 'Luego', disponible: true,
  pagos: { Yape: { texto: 'Yape 999', qr: 'data:image/jpeg;base64,AA' } },
  pedirCaptura: 'captura?', capturaRecibida: 'captura ok', pagoValidado: 'validado', efectivo: 'al repartidor', pedirUbicacion: 'ubicacion?', ubicacionRecibida: 'ubicacion ok',
  claves: [{ palabra: 'envío', respuesta: 'S/ 10' }], productos: [{ nombre: 'Polo', precio: 3550 }],
};
const nuevo = (): Chat => ({ id: '1', nombre: 'María', modo: 'bot', mensajes: [], pedido: null, fallos: 0 });
const e = (x: string | Entrada): Entrada => (typeof x === 'string' ? { texto: x } : x);
const conversar = (entradas: (string | Entrada)[], chat = nuevo(), venta?: Venta) =>
  entradas.map((x) => { const r = responder(chat, e(x), a, venta); chat = r.chat; return r; });
const textos = (r: { respuestas: { texto: string }[] }) => r.respuestas.map((x) => x.texto);
const venta = (v: Partial<Venta>): Venta => ({ id: 1, chatId: '1', cliente: 'María', fecha: '', estado: 'por_validar', producto: 'Polo', valor: 3550, ciudad: 'Lima', medio: 'Yape', ...v });
const abierto = (): Chat => ({ ...nuevo(), mensajes: [{ de: 'cliente', texto: 'hola' }] });

test('pago digital: confirma y recibe datos, QR y pedido de captura', () => {
  const r = conversar(['Hola', 'quiero', '1', 'cuanto el envio?', 'Arequipa', 'con yape', 'Sí']);
  assert.deepEqual(textos(r[0]), ['Hola']);
  assert.equal(textos(r[3])[0], 'S/ 10');
  assert.deepEqual(r.at(-1)!.compra, { producto: 'Polo', valor: 3550, ciudad: 'Arequipa', medio: 'Yape' });
  assert.deepEqual(r.at(-1)!.respuestas, [{ texto: 'Total: S/ 35.50\nYape 999' }, { texto: '', imagen: 'qr:Yape' }, { texto: 'captura?' }]);
});

test('QR de Yape: sirve para Plin, no para transferencia', () => {
  assert.ok(datosPago('Plin', 100, a).some((x) => x.imagen === 'qr:Yape'));
  assert.ok(!datosPago('Transferencia', 100, a).some((x) => x.imagen));
});

test('efectivo: pide ubicación al confirmar y la guarda', () => {
  const r = conversar(['hola', 'quiero polo', 'Lima', 'contra entrega', 'si']);
  assert.equal(r.at(-1)!.compra!.medio, 'Efectivo');
  assert.deepEqual(textos(r.at(-1)!), ['al repartidor', 'ubicacion?']);
  const v = venta({ medio: 'Efectivo' });
  assert.equal(falta(v), 'ubicacion');
  assert.equal(conversar(['Av. Grau 123, Barranco'], abierto(), v)[0].ubicacion, 'Av. Grau 123, Barranco');
  assert.equal(conversar([{ texto: '', ubicacion: 'https://maps.google.com/?q=1,2' }], abierto(), v)[0].ubicacion, 'https://maps.google.com/?q=1,2');
  assert.equal(conversar(['ok gracias'], abierto(), v)[0].ubicacion, undefined);
});

test('captura: se guarda, y el número se puede volver a pedir', () => {
  const v = venta({});
  assert.equal(conversar([{ texto: '', foto: 'f1' }], abierto(), v)[0].captura, 'f1');
  assert.match(textos(conversar(['a que numero yapeo?'], abierto(), v)[0])[0], /Yape 999/);
  assert.deepEqual(textos(conversar(['ya pague'], abierto(), v)[0]), ['captura?']);
  assert.equal(conversar(['ya pague', 'oye'], abierto(), v)[1].chat.modo, 'espera');
  const manual = responder({ ...abierto(), modo: 'manual' }, { texto: '', foto: 'f2' }, a, v);
  assert.equal(manual.captura, 'f2');
  assert.deepEqual(manual.respuestas, []);
});

test('qué falta en cada etapa', () => {
  assert.equal(falta(venta({})), 'captura');
  assert.equal(falta(venta({ captura: 'f' })), null);
  assert.equal(falta(venta({ estado: 'validada' })), 'ubicacion');
  assert.equal(falta(venta({ estado: 'validada', ubicacion: 'x' })), null);
  assert.equal(falta(venta({ estado: 'rechazada' })), null);
});

test('saludos, cortesías y ciudad inválida', () => {
  assert.deepEqual(textos(conversar(['hola', 'gracias'])[1]), ['¡Gracias a ti! 😊']);
  const r = conversar(['hola', 'quiero', '1', 'cuanto demora?']);
  assert.equal(r[3].chat.pedido!.ciudad, undefined);
});

test('deriva a una persona y deja de responder', () => {
  assert.equal(conversar(['hola', 'quiero un asesor'])[1].chat.modo, 'espera');
  const r = conversar(['hola', 'asdf', 'qwer', 'envio']);
  assert.equal(r[2].chat.modo, 'espera');
  assert.deepEqual(r[3].respuestas, []);
  assert.equal(conversar([{ texto: '', foto: 'x' }], abierto())[0].chat.modo, 'espera');
});

test('soles', () => {
  assert.equal(leerValor('35'), 3500);
  assert.equal(leerValor('35,5'), 3550);
  assert.equal(leerValor('S/ 1,250.00'), 125000);
  assert.equal(leerValor('abc'), null);
  assert.equal(leerValor('0'), null);
  assert.equal(soles(3550), 'S/ 35.50');
});
