import * as L from './logic.js';

const $ = (id) => document.getElementById(id);
const app = $('app');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const signo = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const num = (n) => (n < 0 ? `−${-n}` : `${n}`);
const plural = (n, uno, muchos) => `${n} ${n === 1 ? uno : muchos}`;
const lista = (xs) => new Intl.ListFormat('es', { type: 'conjunction' }).format(xs);

/* ---------- Guardado ---------- */
const CLAVE = 'bazas-v1';
const config0 = { jugadores: ['', '', '', ''], puntaje: 'cuadrado', propio: { ...L.PUNTAJES.propio }, tipo: 'sube-baja', mazo: 40, max: null, obligacion: true };
let estado = { config: config0, partida: null };
try {
  const g = JSON.parse(localStorage.getItem(CLAVE));
  if (g) {
    estado = { config: { ...config0, ...g.config }, partida: g.partida ?? null, version: g.version };
    // La primera versión venía con otro puntaje: pasar lo guardado al de la casa
    if (!g.version && estado.config.puntaje === 'clasico') {
      estado.config.puntaje = 'cuadrado';
      if (estado.partida) estado.partida.regla = { ...L.PUNTAJES.cuadrado };
    }
  }
} catch { /* guardado ilegible: se empieza de cero */ }
estado.version = 2;
const guardar = () => {
  if (edicion) return; // una corrección a medias no se guarda
  try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch { /* modo privado */ }
};

// Cosas de pantalla que no hace falta guardar
let vista = 'ronda';
let elegido = null; // jugador que se está anotando
let edicion = null; // { i, fase } al corregir una ronda vieja
let reglasAbiertas = false;

const ICONO = {
  subir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  quitar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
};
const naipe = (palo, dentro) => `<div class="naipe p-${palo}" aria-hidden="true">${dentro ?? `<svg><use href="#${palo}"/></svg>`}</div>`;

/* ---------- Inicio ---------- */
const regla = () => (estado.config.puntaje === 'propio' ? estado.config.propio : L.PUNTAJES[estado.config.puntaje]);
const tope = () => L.maxCartas(estado.config.mazo, estado.config.jugadores.length);
const maximo = () => Math.min(estado.config.max ?? 10, tope());

function explicar(r) {
  const acierta = r.cuadrado ? `${r.acierto} + las que pediste al cuadrado` : r.porBaza ? `${r.acierto} + ${r.porBaza} por baza` : `${r.acierto}`;
  const falla = r.castigoFijo ? `siempre −${r.castigoFijo}` : r.castigo ? `−${r.castigo} por cada baza de diferencia` : r.consuelo ? `${r.consuelo} por baza hecha` : '0';
  return `Si acertás: ${acierta}. Si fallás: ${falla}.`;
}

function pantallaInicio() {
  const c = estado.config;
  const n = c.jugadores.length;
  const rondas = L.secuencia(c.tipo, maximo()).length;
  const op = (v, t, sel) => `<option value="${v}"${String(v) === String(sel) ? ' selected' : ''}>${t}</option>`;
  const numero = (k, t) => `<div class="campo"><label for="p-${k}">${t}</label><input type="number" inputmode="numeric" min="0" max="100" id="p-${k}" data-propio="${k}" value="${c.propio[k]}"></div>`;
  return `<div class="inicio">
    <header class="portada">
      <div class="abanico">${['oro', 'copa', 'espada', 'basto'].map((p) => naipe(p)).join('')}</div>
      <h1>Bazas</h1>
      <p class="nota">El anotador para la mesa</p>
    </header>
    <section class="panel">
      <h2>¿Quiénes juegan?</h2>
      <p class="nota">Ponelos en el orden en que están sentados. El primero reparte primero.</p>
      <ul class="jugadores">${c.jugadores.map((j, i) => `<li>
        <input type="text" data-k="j${i}" data-jugador="${i}" value="${esc(j)}" placeholder="Jugador ${i + 1}" aria-label="Nombre del jugador ${i + 1}" maxlength="18" autocomplete="off" autocapitalize="words" enterkeyhint="next">
        <button class="icono" data-k="s${i}" data-a="subir" data-v="${i}" aria-label="Subir a ${esc(j || `jugador ${i + 1}`)}"${i ? '' : ' disabled'}>${ICONO.subir}</button>
        <button class="icono" data-k="q${i}" data-a="quitar" data-v="${i}" aria-label="Quitar a ${esc(j || `jugador ${i + 1}`)}"${n > L.MIN_JUGADORES ? '' : ' disabled'}>${ICONO.quitar}</button>
      </li>`).join('')}</ul>
      ${n < L.MAX_JUGADORES ? '<button class="ancho" data-k="agregar" data-a="agregar">Agregar jugador</button>' : ''}
    </section>
    <details class="panel" id="reglas"${reglasAbiertas ? ' open' : ''}>
      <summary data-k="reglas">Reglas de la mesa<small>${plural(rondas, 'ronda', 'rondas')}, hasta ${plural(maximo(), 'carta', 'cartas')}, puntaje ${L.PUNTAJES[c.puntaje].nombre.toLowerCase()}</small></summary>
      <div class="campos">
        <div class="campo"><label for="puntaje">Puntaje</label>
          <select id="puntaje" data-config="puntaje">${Object.entries(L.PUNTAJES).map(([k, p]) => op(k, p.nombre, c.puntaje)).join('')}</select>
          <p class="nota" id="explica">${explicar(regla())}</p></div>
        ${c.puntaje === 'propio' ? `<div class="trio">${numero('acierto', 'Por acertar')}${numero('porBaza', 'Más, por baza')}${numero('castigo', 'Resta al fallar')}</div>` : ''}
        <div class="campo"><label for="tipo">Cartas por ronda</label>
          <select id="tipo" data-config="tipo">${op('sube-baja', 'Suben y bajan', c.tipo)}${op('baja-sube', 'Bajan y suben', c.tipo)}${op('sube', 'Solo suben', c.tipo)}${op('baja', 'Solo bajan', c.tipo)}</select></div>
        <div class="campo"><label for="mazo">Mazo</label>
          <select id="mazo" data-config="mazo">${op(40, 'Española, 40 cartas', c.mazo)}${op(48, 'Española, 48 cartas', c.mazo)}${op(52, 'Póker, 52 cartas', c.mazo)}</select></div>
        <div class="campo"><label for="max">Máximo de cartas</label>
          <select id="max" data-config="max">${Array.from({ length: tope() }, (_, i) => op(i + 1, i + 1, maximo())).join('')}</select></div>
        <label class="tilde"><input type="checkbox" id="obligacion" data-config="obligacion"${c.obligacion ? ' checked' : ''}><span>El que reparte no puede hacer que los pedidos sumen justo</span></label>
      </div>
    </details>
    <button class="principal ancho" data-k="empezar" data-a="empezar">Empezar partida</button>
    <button class="ancho" data-k="ayuda" data-a="ayuda">Cómo se juega</button>
  </div>`;
}

/* ---------- Ronda ---------- */
const donde = () => edicion ?? { i: estado.partida.actual, fase: estado.partida.fase };

/** Qué falta para poder avanzar; null si está todo bien. */
function problema(p, i, fase) {
  const r = p.rondas[i];
  if (!L.completa(r[fase])) return '';
  const s = L.suma(r[fase]);
  if (fase === 'pedidas') {
    return p.obligacion && s === r.cartas ? `Los pedidos suman ${s}, justo las cartas. ${p.jugadores[L.reparte(i, p.jugadores.length)]} tiene que cambiar.` : null;
  }
  if (s === r.cartas) return null;
  return s > r.cartas ? `Hay ${s - r.cartas} de más. Tocá un nombre para corregir.` : `Falta anotar ${r.cartas - s}. Tocá un nombre para corregir.`;
}

const siguienteVacio = (p, i, fase) => L.orden(i, p.jugadores.length).find((j) => p.rondas[i][fase][j] === null) ?? null;

function pantallaRonda(p) {
  const { i, fase } = donde();
  const r = p.rondas[i];
  const n = p.jugadores.length;
  const dealer = L.reparte(i, n);
  const pidiendo = fase === 'pedidas';
  const vals = r[fase];
  const error = problema(p, i, fase);
  const activo = elegido ?? siguienteVacio(p, i, fase);
  const tot = L.totales(p);

  const filas = L.orden(i, n).map((j) => {
    const v = vals[j];
    let delta = '';
    if (!pidiendo && v !== null) {
      const pts = L.puntos(p.regla, r.pedidas[j], v);
      const ok = r.pedidas[j] === v;
      delta = `<span class="delta ${ok ? 'bien' : 'mal'}">${signo(pts)}<span class="oculto-visual"> puntos, ${ok ? 'acertó' : 'falló'}</span></span>`;
    }
    const detalle = pidiendo ? `${num(tot[j])} puntos${j === dealer ? ', reparte' : ''}` : `Pidió ${r.pedidas[j]}`;
    return `<li><button class="fila" data-k="f${j}" data-a="elegir" data-v="${j}"${j === activo ? ' aria-current="true"' : ''}>
      <span><b>${esc(p.jugadores[j])}</b><small>${detalle}</small></span>${delta || '<span></span>'}
      <span class="valor">${v ?? '<span aria-label="sin anotar">·</span>'}</span></button></li>`;
  }).join('');

  const s = L.suma(vals);
  let guia;
  let teclas = '';
  if (activo !== null) {
    const veto = pidiendo && p.obligacion && activo === dealer ? L.prohibido(r.cartas, r.pedidas, dealer) : null;
    const nombre = esc(p.jugadores[activo]);
    guia = pidiendo ? `¿Cuántas pide ${nombre}?${veto !== null ? ` No puede pedir ${veto}.` : ''}` : `¿Cuántas hizo ${nombre}?`;
    const t = r.cartas + 1;
    const cols = t <= 6 ? t : t <= 12 ? Math.ceil(t / 2) : 5; // filas parejas
    teclas = `<div class="teclas" style="--cols:${cols}">${Array.from({ length: r.cartas + 1 }, (_, k) => `<button data-k="t${k}" data-a="anotar" data-v="${k}" aria-pressed="${vals[activo] === k}"${!pidiendo && r.pedidas[activo] === k ? ` class="pedido" aria-label="${k}, lo que pidió"` : ''}${veto === k ? ' disabled' : ''}>${k}</button>`).join('')}</div>`;
  } else if (error) {
    guia = `<span class="mal">${esc(error)}</span>`;
  } else if (pidiendo) {
    const d = s - r.cartas;
    guia = `Pidieron ${s} de ${r.cartas}: ${d === 0 ? 'justo' : d > 0 ? `${d === 1 ? 'sobra' : 'sobran'} ${d}` : `${d === -1 ? 'falta' : 'faltan'} ${-d}`}`;
  } else guia = 'Ronda anotada';

  const ultima = i === p.rondas.length - 1;
  const avanzar = pidiendo ? 'Anotar resultado' : edicion ? 'Guardar corrección' : ultima ? 'Ver quién ganó' : 'Siguiente ronda';
  const palo = ['oro', 'copa', 'espada', 'basto'][i % 4];
  return `<div class="cuerpo">
      <header class="ronda">${naipe(palo, `<span>${r.cartas}</span>`)}
        <div><h1>${pidiendo ? 'Pedidos' : 'Resultado'}</h1>
        <p>${edicion ? 'Corrigiendo la ronda' : 'Ronda'} ${i + 1} de ${p.rondas.length}, ${plural(r.cartas, 'carta', 'cartas')}</p>
        <p>Reparte ${esc(p.jugadores[dealer])}</p></div>
      </header>
      <ul class="filas">${filas}</ul>
    </div>
    <div class="abajo">
      <p class="guia" id="guia">${guia}</p>
      ${teclas}
      <div class="acciones">
        ${i > 0 || !pidiendo || edicion ? '<button data-k="atras" data-a="atras">Atrás</button>' : ''}
        <button class="principal" data-k="avanzar" data-a="avanzar"${error === null ? '' : ' disabled'}>${avanzar}</button>
      </div>
    </div>`;
}

/* ---------- Tabla y final ---------- */
function tabla(p) {
  const acum = p.jugadores.map(() => 0);
  const filas = p.rondas.map((r, i) => {
    const celdas = p.jugadores.map((_, j) => {
      if (!r.cerrada) return '<td></td>';
      const ok = r.pedidas[j] === r.hechas[j];
      acum[j] += L.puntos(p.regla, r.pedidas[j], r.hechas[j]);
      return `<td><b>${num(acum[j])}</b><small class="${ok ? 'bien' : 'mal'}">${ok ? `hizo ${r.hechas[j]}` : `${r.hechas[j]} de ${r.pedidas[j]}`}</small></td>`;
    }).join('');
    return `<tr><th scope="row">${r.cerrada ? `<button data-k="r${i}" data-a="corregir" data-v="${i}" aria-label="Corregir ronda ${i + 1}, ${plural(r.cartas, 'carta', 'cartas')}">${r.cartas}</button>` : r.cartas}</th>${celdas}</tr>`;
  }).join('');
  return `<div class="marco" role="region" aria-label="Tabla de puntos" tabindex="0"><table>
    <thead><tr><th scope="col">Cartas</th>${p.jugadores.map((j) => `<th scope="col"><span>${esc(j)}</span></th>`).join('')}</tr></thead>
    <tbody>${filas}</tbody>
    <tfoot><tr><th scope="row">Total</th>${acum.map((t) => `<td>${num(t)}</td>`).join('')}</tr></tfoot>
  </table></div>
  <p class="nota" style="padding:.75rem .25rem">Para corregir una ronda, tocá su número de cartas.</p>`;
}

function pantallaFinal(p) {
  const rk = L.ranking(p);
  const ganan = rk.filter((x) => x.puesto === 1).map((x) => x.nombre);
  return `<div class="cuerpo">
    <div class="final">${naipe('oro')}
      <h1>${ganan.length === 1 ? `Ganó ${esc(ganan[0])}` : `Empataron ${esc(lista(ganan))}`}</h1></div>
    <ol class="panel puestos">${rk.map((x) => `<li${x.puesto === 1 ? ' class="primero"' : ''}><span>${x.puesto}.º</span>${esc(x.nombre)}<b>${num(x.total)}</b></li>`).join('')}</ol>
  </div>
  <div class="abajo">
    <button class="principal" data-k="revancha" data-a="revancha">Revancha</button>
    <div class="acciones"><button class="ancho" data-k="compartir" data-a="compartir">Compartir</button>
    <button class="ancho" data-k="nueva" data-a="nueva">Cambiar jugadores</button></div>
  </div>`;
}

/* ---------- Dibujar ---------- */
function dibujar() {
  const foco = document.activeElement?.dataset?.k;
  const p = estado.partida;
  if (!p) app.innerHTML = pantallaInicio();
  else {
    const primera = p.fin && !edicion ? 'Final' : 'Ronda';
    const cont = vista === 'tabla' ? `<div class="cuerpo">${tabla(p)}</div>` : p.fin && !edicion ? pantallaFinal(p) : pantallaRonda(p);
    app.innerHTML = `<div class="partida"><nav class="arriba" aria-label="Partida">
      <div class="solapas"><button data-k="v1" data-a="vista" data-v="ronda" aria-pressed="${vista === 'ronda'}">${primera}</button>
      <button data-k="v2" data-a="vista" data-v="tabla" aria-pressed="${vista === 'tabla'}">Tabla</button></div>
      <button class="icono" data-k="menu" data-a="menu" aria-label="Menú">${ICONO.menu}</button></nav>${cont}</div>`;
    app.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }
  if (foco) app.querySelector(`[data-k="${foco}"]:not(:disabled)`)?.focus({ preventScroll: true });
  $('aviso').textContent = $('guia')?.textContent ?? '';
  guardar();
  pantallaPrendida();
}

function preguntar(titulo, texto, boton) {
  const d = $('confirmar');
  $('confirmar-t').textContent = titulo;
  $('confirmar-p').textContent = texto;
  $('confirmar-si').textContent = boton;
  d.returnValue = '';
  d.showModal();
  return new Promise((ok) => d.addEventListener('close', () => ok(d.returnValue === 'si'), { once: true }));
}

function empezar() {
  const c = estado.config;
  estado.partida = L.crearPartida({ jugadores: c.jugadores, regla: regla(), tipo: c.tipo, max: maximo(), obligacion: c.obligacion });
  vista = 'ronda'; elegido = null; edicion = null;
  scrollTo(0, 0);
}

const acciones = {
  subir(v) { const j = estado.config.jugadores; [j[v - 1], j[v]] = [j[v], j[v - 1]]; },
  quitar(v) { estado.config.jugadores.splice(v, 1); },
  agregar() { estado.config.jugadores.push(''); setTimeout(() => app.querySelector(`[data-jugador="${estado.config.jugadores.length - 1}"]`)?.focus()); },
  empezar,
  ayuda() { $('ayuda').showModal(); },
  vista(_, v) { vista = v; edicion = null; elegido = null; scrollTo(0, 0); },
  elegir(v) { elegido = v; },
  anotar(v) {
    const p = estado.partida;
    const { i, fase } = donde();
    const r = p.rondas[i];
    r[fase][elegido ?? siguienteVacio(p, i, fase)] = v;
    elegido = null;
    // Si falta uno solo, sus bazas son las que quedan
    if (fase === 'hechas' && r.hechas.filter((x) => x === null).length === 1) {
      const resto = r.cartas - L.suma(r.hechas);
      if (resto >= 0) r.hechas[r.hechas.indexOf(null)] = resto;
    }
  },
  avanzar() {
    const p = estado.partida;
    const { i, fase } = donde();
    if (problema(p, i, fase) !== null) return;
    elegido = null;
    scrollTo(0, 0);
    if (fase === 'pedidas') {
      if (edicion) edicion.fase = 'hechas'; else p.fase = 'hechas';
      return;
    }
    p.rondas[i].cerrada = true;
    if (edicion) { edicion = null; vista = 'tabla'; return; }
    if (i === p.rondas.length - 1) p.fin = true;
    else { p.actual++; p.fase = 'pedidas'; }
  },
  atras() {
    const p = estado.partida;
    elegido = null;
    scrollTo(0, 0);
    if (edicion) {
      if (edicion.fase === 'hechas') edicion.fase = 'pedidas';
      else { deshacerEdicion(); vista = 'tabla'; }
    } else if (p.fase === 'hechas') p.fase = 'pedidas';
    else { p.actual--; p.fase = 'hechas'; p.rondas[p.actual].cerrada = false; }
  },
  corregir(v) {
    const r = estado.partida.rondas[v];
    edicion = { i: v, fase: 'pedidas', antes: structuredClone(r) };
    vista = 'ronda'; elegido = null;
    scrollTo(0, 0);
  },
  menu() { $('menu-terminar').hidden = estado.partida.fin || !estado.partida.rondas.some((r) => r.cerrada); $('menu').returnValue = ''; $('menu').showModal(); },
  revancha: empezar,
  nueva() { estado.partida = null; vista = 'ronda'; edicion = null; scrollTo(0, 0); },
  async compartir() {
    const texto = `Bazas\n${L.ranking(estado.partida).map((x) => `${x.puesto}.º ${x.nombre}: ${num(x.total)}`).join('\n')}`;
    try {
      if (navigator.share) return await navigator.share({ text: texto });
      await navigator.clipboard.writeText(texto);
      app.querySelector('[data-a="compartir"]').textContent = 'Copiado';
      $('aviso').textContent = 'Resultado copiado';
    } catch { /* la persona canceló */ }
  },
};

// Salir de una corrección a medias deja la ronda como estaba
function deshacerEdicion() {
  if (!edicion) return;
  estado.partida.rondas[edicion.i] = edicion.antes;
  edicion = null;
}

app.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  const a = b.dataset.a;
  if (a === 'vista') deshacerEdicion();
  if (a === 'compartir' || a === 'menu' || a === 'ayuda') return acciones[a]();
  acciones[a](Number(b.dataset.v), b.dataset.v);
  dibujar();
});

app.addEventListener('input', (e) => {
  const { jugador, propio } = e.target.dataset;
  if (jugador !== undefined) estado.config.jugadores[jugador] = e.target.value;
  else if (propio) {
    estado.config.propio[propio] = Math.min(100, Math.max(0, Math.trunc(Number(e.target.value)) || 0));
    $('explica').textContent = explicar(regla());
  } else return;
  guardar();
});

app.addEventListener('change', (e) => {
  const k = e.target.dataset.config;
  if (!k) return;
  const id = e.target.id;
  estado.config[k] = e.target.type === 'checkbox' ? e.target.checked : k === 'mazo' || k === 'max' ? Number(e.target.value) : e.target.value;
  dibujar();
  $(id)?.focus({ preventScroll: true });
});

app.addEventListener('toggle', (e) => { if (e.target.id === 'reglas') reglasAbiertas = e.target.open; }, true);

app.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.target.dataset.jugador === undefined) return;
  const sig = app.querySelector(`[data-jugador="${Number(e.target.dataset.jugador) + 1}"]`);
  if (sig) sig.focus(); else e.target.blur();
});

$('menu').addEventListener('close', async () => {
  const v = $('menu').returnValue;
  $('menu').returnValue = '';
  if (v === 'ayuda') return acciones.ayuda();
  if (v === 'terminar') {
    if (!await preguntar('¿Terminar ahora?', 'Se cuentan solo las rondas ya anotadas.', 'Sí, terminar')) return;
    deshacerEdicion();
    estado.partida.fin = true; vista = 'ronda'; elegido = null;
  } else if (v === 'borrar') {
    if (!estado.partida.fin && !await preguntar('¿Borrar esta partida?', 'Se pierden los puntos anotados. Los nombres quedan guardados.', 'Sí, borrar')) return;
    acciones.nueva();
  } else return;
  dibujar();
});

// Safari todavía no cierra los diálogos al tocar afuera
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const afuera = (e, d) => {
    const r = d.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  for (const d of document.querySelectorAll('dialog[closedby="any"]')) {
    let apretó = false;
    d.addEventListener('pointerdown', (e) => { apretó = afuera(e, d); });
    d.addEventListener('pointerup', (e) => { if (apretó && afuera(e, d)) d.close(); });
  }
}

// Que no se apague la pantalla mientras hay partida
let traba = null;
let pidiendoTraba = false;
async function pantallaPrendida() {
  const hace = estado.partida && !estado.partida.fin;
  if (!hace) { traba?.release().catch(() => {}); traba = null; return; }
  if (!('wakeLock' in navigator) || pidiendoTraba || (traba && !traba.released) || document.hidden) return;
  pidiendoTraba = true;
  try { traba = await navigator.wakeLock.request('screen'); } catch { /* sin batería o sin permiso */ }
  pidiendoTraba = false;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) pantallaPrendida(); });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
dibujar();
