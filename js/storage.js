// storage — Multiplicaciones
import { KEY } from './config.js?v=20261223.6';
export let storageOK = true;
export let legacyPlayerId = null;
export const state = { current:null, sessions:{} };
let legacyPlayerName = null;

const isPlayerId = value => /^[1-9]\d*$/.test(String(value));
const normalizeName = value => typeof value === 'string'
    ? value.normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase('es')
    : '';

try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (typeof saved === 'string') {
        // Compatibilidad si una selección antigua solo contiene el alias.
        if (isPlayerId(saved)) state.current = legacyPlayerId = String(saved);
        else legacyPlayerName = normalizeName(saved) || null;
    } else if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
        if (isPlayerId(saved.current)) state.current = String(saved.current);
        // El formato anterior a los tokens guardaba {current:id}.
        // También se admite una selección antigua por alias. No se confunde
        // con una instalación moderna cuyo mapa de sesiones esté vacío.
        if (!Object.prototype.hasOwnProperty.call(saved,'sessions')) {
            const previous = saved.current ?? saved.name;
            const candidateId = typeof previous === 'object' && previous ? previous.id : previous;
            if (isPlayerId(candidateId)) state.current = legacyPlayerId = String(candidateId);
            else legacyPlayerName = normalizeName(typeof previous === 'object' && previous ? previous.name : previous) || null;
        }
        for (const [id, session] of Object.entries(saved.sessions || {})) {
            // Si falta el código mostrado en pantalla, el token permite recuperarlo.
            if (isPlayerId(id) && typeof session?.sessionToken === 'string' && session.sessionToken) {
                const accessId = Number.isInteger(session.accessId) && session.accessId >= 0 && session.accessId <= 99
                    ? session.accessId : null;
                state.sessions[id] = { sessionToken:session.sessionToken, accessId };
            }
        }
    }
} catch { storageOK = false; }

// Resolver un alias antiguo solo contra un jugador activo con nombre exacto
// (normalizado igual que en Sheets). No usar búsqueda parcial ni sin tildes.
export function resolveLegacyPlayer(players) {
    if (legacyPlayerId !== null || !legacyPlayerName) return;
    const matches = players.filter(p => normalizeName(p.name) === legacyPlayerName);
    if (matches.length === 1) state.current = legacyPlayerId = String(matches[0].id);
}

export function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch { storageOK = false; }
}
export function rememberPlayer(id, sessionToken, accessId) {
    // Solo al confirmar una sesión se sustituye el formato local antiguo.
    legacyPlayerId = legacyPlayerName = null;
    state.sessions[String(id)] = { sessionToken, accessId };
    state.current = String(id);
    persist();
}
export function forgetPlayer(id) {
    if (legacyPlayerId === String(id)) legacyPlayerId = legacyPlayerName = null;
    delete state.sessions[String(id)];
    if (state.current === String(id)) state.current = null;
    persist();
}
