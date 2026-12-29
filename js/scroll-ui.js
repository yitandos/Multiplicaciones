// Indicadores persistentes y límites de filas visibles en jugadores y ranking.
// El navegador sigue gestionando el scroll táctil, horizontal y por teclado.
import { $ } from './dom.js?v=20261229.5';

const VIEWPORTS = ['knownPlayers','otherPlayers','rankContent'];
const PLAYER_VISIBLE_ROWS = Object.freeze({knownPlayers:2,otherPlayers:5});
const RANK_VISIBLE_ROWS = 6;
let observer = null, observedTable = null;

function fitPlayerList(id) {
    const viewport = $(id), limit = PLAYER_VISIBLE_ROWS[id];
    if (viewport.children.length <= limit) {
        viewport.style.maxHeight = '';
        return;
    }
    if (!viewport.clientWidth) return; // Todavía no es visible.
    const last = viewport.children[limit - 1];
    // Incluir los márgenes interiores, huecos, bordes y alturas reales de las
    // filas (nombre, grupo y botón de quitar sesión pueden ocupar varias líneas).
    const rect = viewport.getBoundingClientRect();
    const bottom = last.getBoundingClientRect().bottom;
    const style = getComputedStyle(viewport);
    const padding = parseFloat(style.paddingBottom) || 0;
    const border = parseFloat(style.borderBottomWidth) || 0;
    const height = Math.ceil(bottom - rect.top + viewport.scrollTop + padding + border);
    if (height > 0) viewport.style.maxHeight = height + 'px';
}

function fitRanking() {
    const viewport = $('rankContent');
    const table = viewport.children[0] || null;
    if (observer && observedTable !== table) {
        if (observedTable) observer.unobserve(observedTable);
        observedTable = table;
        if (table) observer.observe(table);
    }
    const rows = table?.tBodies?.[0]?.rows;
    if (!rows || rows.length <= RANK_VISIBLE_ROWS) {
        viewport.style.maxHeight = '';
        return;
    }
    if (!viewport.clientWidth) return; // Todavía no es visible.
    // Medir filas reales: algunos nombres/grupos ocupan más de una línea.
    if (typeof table.getBoundingClientRect !== 'function') return;
    const bottom = rows[RANK_VISIBLE_ROWS - 1].getBoundingClientRect().bottom;
    const top = table.getBoundingClientRect().top;
    const scrollbar = Math.max(0, viewport.offsetHeight - viewport.clientHeight);
    const height = Math.ceil(bottom - top + scrollbar);
    if (height > 0) viewport.style.maxHeight = height + 'px';
}

function updateIndicator(id) {
    const viewport = $(id), rail = $(id+'Rail'), thumb = $(id+'Thumb');
    const visible = viewport.clientHeight, total = viewport.scrollHeight;
    const overflow = total - visible;
    // Medir el desbordamiento real tras ajustar la altura de las filas.
    rail.hidden = !(visible > 0 && overflow > 1);
    if (rail.hidden) return;
    const size = Math.min(100, Math.max(100 * visible / total, 100 * 12 / visible));
    const progress = Math.max(0, Math.min(1, viewport.scrollTop / overflow));
    thumb.style.height = size + '%';
    thumb.style.top = (100 - size) * progress + '%';
}

export function refreshScroll(id) {
    if (id === 'rankContent') fitRanking();
    else if (id in PLAYER_VISIBLE_ROWS) fitPlayerList(id);
    updateIndicator(id);
}
export function refreshScrolls() {
    for (const id of VIEWPORTS) refreshScroll(id);
}
export function initScrollUi() {
    for (const id of VIEWPORTS) $(id).addEventListener('scroll', () => updateIndicator(id), {passive:true});
    window.addEventListener('resize', refreshScrolls);
    // Incluye cambios de orientación, visibilidad, ajuste de texto y ancho.
    if (typeof ResizeObserver === 'function') {
        observer = new ResizeObserver(refreshScrolls);
        for (const id of VIEWPORTS) observer.observe($(id));
    }
}
