// config — Multiplicaciones
export const API = 'https://script.google.com/macros/s/AKfycby-E52GLlqrcVfQgsCPKi-wnZLciV2F5mCCxUNdiFMf8a0X2BMRHnWNR8NGSMagSs16qg/exec';
export const KEY = 'multiplicaciones.profiles.v2';
export const periods = { day: 'Hoy', week: 'Semana', month: 'Mes', all: 'Histórico' };
export const GROUPS = Object.freeze(['Ninguno', 'Clase 2ºA', 'Clase 2ºB', 'Clase 2ºC', 'Clase 2ºD']);
// El valor almacenado 'Ninguno' es una elección explícita; null/vacío no lo es.
export function groupLabel(group) {
    return group === 'Ninguno' ? 'Sin grupo' : GROUPS.includes(group) ? group : '';
}
export const DURATIONS = [60, 180, 300];
// Los umbrales de cada duración se derivan de la misión de un minuto.
const ONE_MINUTE_THRESHOLDS = [8, 12, 15, 18];
export const THRESHOLDS = Object.freeze(Object.fromEntries(DURATIONS.map(duration => [
    duration, Object.freeze(ONE_MINUTE_THRESHOLDS.map(n => n * duration / 60))
])));
export const TIMEZONE = "Europe/Madrid";
