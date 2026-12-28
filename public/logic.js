// Reglas y cuentas del juego. Sin DOM, para poder probarlas solas.

export const PUNTAJES = {
  // El de la casa: 10 + pedidas al cuadrado; errar resta 10 fijo
  cuadrado: { nombre: 'Al cuadrado', acierto: 10, porBaza: 0, cuadrado: true, castigo: 0, castigoFijo: 10, consuelo: 0 },
  clasico: { nombre: 'Clásico', acierto: 10, porBaza: 5, castigo: 5, consuelo: 0 },
  podrida: { nombre: 'Podrida', acierto: 10, porBaza: 2, castigo: 3, consuelo: 0 },
  suave: { nombre: 'Sin castigo', acierto: 10, porBaza: 1, castigo: 0, consuelo: 1 },
  propio: { nombre: 'A medida', acierto: 10, porBaza: 5, castigo: 5, consuelo: 0 },
};

export const MAX_CARTAS = 13;
export const MIN_JUGADORES = 3;
export const MAX_JUGADORES = 8;

export const maxCartas = (mazo, jugadores) =>
  Math.min(MAX_CARTAS, Math.floor(mazo / jugadores));

/** Lista con las cartas que se reparten en cada ronda. */
export function secuencia(tipo, max) {
  const sube = Array.from({ length: max }, (_, i) => i + 1);
  const baja = [...sube].reverse();
  if (tipo === 'sube') return sube;
  if (tipo === 'baja') return baja;
  if (tipo === 'baja-sube') return [...baja, ...sube.slice(1)];
  return [...sube, ...baja.slice(1)];
}

export function puntos(regla, pedidas, hechas) {
  if (pedidas === hechas) return regla.acierto + regla.porBaza * hechas + (regla.cuadrado ? hechas ** 2 : 0);
  // "|| 0" evita el -0 cuando no hay castigo
  return regla.consuelo * hechas - (regla.castigoFijo ?? 0) - regla.castigo * Math.abs(pedidas - hechas) || 0;
}

export const suma = (xs) => xs.reduce((a, x) => a + (x ?? 0), 0);
export const completa = (xs) => xs.every((x) => x !== null);

export const reparte = (ronda, jugadores) => ronda % jugadores;

/** Orden para pedir: arranca el siguiente al que reparte, que habla último. */
export function orden(ronda, jugadores) {
  const d = reparte(ronda, jugadores);
  return Array.from({ length: jugadores }, (_, i) => (d + 1 + i) % jugadores);
}

/** Número que no puede pedir el que reparte, o null si puede pedir cualquiera. */
export function prohibido(cartas, pedidos, dealer) {
  const otros = pedidos.filter((_, i) => i !== dealer);
  if (!completa(otros)) return null;
  const n = cartas - suma(otros);
  return n >= 0 ? n : null;
}

export const rondaTerminada = (r) =>
  completa(r.pedidas) && completa(r.hechas) && suma(r.hechas) === r.cartas;

export function totales(partida) {
  const t = partida.jugadores.map(() => 0);
  for (const r of partida.rondas) {
    if (!r.cerrada) continue;
    t.forEach((_, i) => { t[i] += puntos(partida.regla, r.pedidas[i], r.hechas[i]); });
  }
  return t;
}

/** Posiciones de mayor a menor; los empatados comparten puesto. */
export function ranking(partida) {
  const t = totales(partida);
  return t
    .map((total, i) => ({ i, nombre: partida.jugadores[i], total, puesto: 1 + t.filter((x) => x > total).length }))
    .sort((a, b) => b.total - a.total || a.i - b.i);
}

export function crearPartida({ jugadores, regla, tipo, max, obligacion }) {
  return {
    jugadores: jugadores.map((n, i) => n.trim() || `Jugador ${i + 1}`),
    regla: { ...regla },
    obligacion,
    rondas: secuencia(tipo, max).map((cartas) => ({
      cartas,
      pedidas: jugadores.map(() => null),
      hechas: jugadores.map(() => null),
      cerrada: false,
    })),
    actual: 0,
    fase: 'pedidas',
    fin: false,
  };
}
