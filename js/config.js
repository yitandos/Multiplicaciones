// config — Multiplicaciones
export const API = 'https://script.google.com/macros/s/AKfycby-E52GLlqrcVfQgsCPKi-wnZLciV2F5mCCxUNdiFMf8a0X2BMRHnWNR8NGSMagSs16qg/exec';
export const KEY = 'multiplicaciones.profiles.v2';
// Restricción temporal de perfiles por identificador interno (revisión manual).
// Retirar el identificador al levantar la restricción o antes de reutilizarlo.
const REVIEW_PLAYER_IDS = new Set([15]);
export const isRestrictedPlayer = id => REVIEW_PLAYER_IDS.has(Number(id));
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
