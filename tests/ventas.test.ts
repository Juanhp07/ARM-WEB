import test from 'node:test';
import assert from 'node:assert/strict';
import { comision, leerValor, leerVenta } from '../src/lib/ventas.ts';

const esperada = { ciudad: 'Pereira', referencia: '28', valor: 50000, medio: 'Nequi' };

test('lee las formas del ejemplo', () => {
  for (const t of ['Pereira, 28, 50 mil, Nequi', 'Pereira 28, 50 mil. Neki.', 'Pereira; 28; $50.000; nequi', 'Pereira 28, 50k, Nequi'])
    assert.deepEqual(leerVenta(t), esperada, t);
});

test('no adivina', () => {
  for (const t of ['hola a todas', 'vendí la 28 en cincuenta lucas', 'Pereira, 28, 50,000, Nequi', 'Pereira, 28, 0, Nequi', 'Pereira, 28, 50 mil, fiado'])
    assert.equal(leerVenta(t), null, t);
});

test('valores y comisión', () => {
  assert.equal(leerValor('1.250.000'), 1250000);
  assert.equal(leerValor('5.00'), null);
  assert.equal(comision(50000, 10), 5000);
});
