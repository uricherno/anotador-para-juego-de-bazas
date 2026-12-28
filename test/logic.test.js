import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../public/logic.js';

test('puntaje al cuadrado: 10 + n², y errar siempre resta 10', () => {
  const p = (a, b) => L.puntos(L.PUNTAJES.cuadrado, a, b);
  assert.deepEqual([p(0, 0), p(1, 1), p(2, 2), p(3, 3), p(5, 5)], [10, 11, 14, 19, 35]);
  assert.deepEqual([p(1, 0), p(0, 4), p(3, 1)], [-10, -10, -10]);
});
test('puntaje clásico', () => {
  const p = (a, b) => L.puntos(L.PUNTAJES.clasico, a, b);
  assert.deepEqual([p(0, 0), p(3, 3), p(3, 1), p(1, 4)], [10, 25, -10, -15]);
});
test('puntaje podrida', () => {
  const p = (a, b) => L.puntos(L.PUNTAJES.podrida, a, b);
  assert.deepEqual([p(3, 3), p(3, 5), p(0, 0)], [16, -6, 10]);
});
test('puntaje sin castigo', () => {
  const p = (a, b) => L.puntos(L.PUNTAJES.suave, a, b);
  assert.deepEqual([p(2, 2), p(2, 3), p(1, 0)], [12, 3, 0]);
});
test('secuencias', () => {
  assert.deepEqual(L.secuencia('sube-baja', 3), [1, 2, 3, 2, 1]);
  assert.deepEqual(L.secuencia('baja-sube', 3), [3, 2, 1, 2, 3]);
  assert.deepEqual(L.secuencia('sube', 3), [1, 2, 3]);
  assert.deepEqual(L.secuencia('baja', 3), [3, 2, 1]);
  assert.equal(L.maxCartas(40, 4), 10);
  assert.equal(L.maxCartas(52, 3), 13);
});
test('el que reparte habla último y tiene un número prohibido', () => {
  assert.deepEqual(L.orden(1, 4), [2, 3, 0, 1]);
  assert.equal(L.prohibido(7, [null, 2, 1, 3], 0), 1);
  assert.equal(L.prohibido(2, [null, 2, 1, 3], 0), null);
  assert.equal(L.prohibido(7, [null, 2, null, 3], 0), null);
});
test('ranking con empate y solo rondas cerradas', () => {
  const g = L.crearPartida({ jugadores: ['A', '', 'C'], regla: L.PUNTAJES.clasico, tipo: 'sube', max: 2, obligacion: true });
  assert.equal(g.jugadores[1], 'Jugador 2');
  Object.assign(g.rondas[0], { pedidas: [0, 0, 0], hechas: [0, 0, 1], cerrada: true });
  Object.assign(g.rondas[1], { pedidas: [2, 0, 0], hechas: [2, 0, 0] });
  assert.deepEqual(L.totales(g), [10, 10, -5]);
  assert.deepEqual(L.ranking(g).map((r) => r.puesto), [1, 1, 3]);
});
