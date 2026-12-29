// config — Multiplicaciones
export const API = 'https://script.google.com/macros/s/AKfycby-E52GLlqrcVfQgsCPKi-wnZLciV2F5mCCxUNdiFMf8a0X2BMRHnWNR8NGSMagSs16qg/exec';
export const KEY = 'multiplicaciones.profiles.v2';
// Piloto: ID interno reservado para usuario_prueba, no su código de acceso.
export const isTrainingTestPlayer = id => Number(id) === 1;
// Restricción temporal de perfiles por identificador interno (revisión manual).
// Retirar el identificador al levantar la restricción o antes de reutilizarlo.
const REVIEW_PLAYER_IDS = new Set([15]);
// Avisos de una sola vez por navegador. Cambiar la clave permite emitir
// otro aviso en el futuro sin afectar a los ya reconocidos.
const TIMED_REVIEWS = new Map([
    [12, { delay:10000, key:'multiplicaciones.review.v1.12.20261229' }]
]);
const acknowledgedReviews = new Set();
function pendingReview(id) {
    const review = TIMED_REVIEWS.get(Number(id));
    if (!review || REVIEW_PLAYER_IDS.has(Number(id)) || acknowledgedReviews.has(review.key)) return null;
    try {
        if (localStorage.getItem(review.key) === 'acknowledged') return null;
    } catch { /* Si el almacenamiento no está disponible, queda la memoria de esta página. */ }
    return review;
}
export function reviewDelay(id) { return pendingReview(id)?.delay ?? null; }
export function acknowledgeReview(id) {
    const review = pendingReview(id);
    if (!review) return false;
    acknowledgedReviews.add(review.key);
    try { localStorage.setItem(review.key, 'acknowledged'); }
    catch { /* No se puede garantizar la persistencia al cerrar el navegador. */ }
    return true;
}
export const isRestrictedPlayer = id => REVIEW_PLAYER_IDS.has(Number(id)) || pendingReview(id) !== null;
export const periods = { all: 'Histórico', group: 'Grupo', month: 'Mes', week: 'Semana', day: 'Día' };
export const PERIOD_ORDER = ['all','month','week','day'];
export const RANK_ORDER = ['all','group','month','week','day'];
export const GROUPS = Object.freeze(['Ninguno', 'Clase 2ºA', 'Clase 2ºB', 'Clase 2ºC', 'Clase 2ºD']);
// El valor almacenado 'Ninguno' es una elección explícita; null/vacío no lo es.
export function groupLabel(group) {
    return group === 'Ninguno' ? 'Sin grupo' : GROUPS.includes(group) ? group : '';
}
export const MISSION_DURATION = 90;
export const MISSION_VERSION = 1;
export const THRESHOLDS = Object.freeze({ [MISSION_DURATION]: Object.freeze([12,18,24,28]) });
export const TIMEZONE = "Europe/Madrid";
