// storage — Multiplicaciones
import { KEY, GROUPS } from './config.js?v=20261229.12';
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
                // Los formatos anteriores no incluían nombre ni grupo: se
                // recuperan una sola vez del servidor antes del primer acceso rápido.
                const name = typeof session.name === 'string' && session.name.trim() ? session.name : null;
                const group = GROUPS.includes(session.group) ? session.group : null;
                state.sessions[id] = { sessionToken:session.sessionToken, accessId, name, group };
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
export function rememberPlayer(id, sessionToken, accessId, name, group) {
    // Solo al confirmar una sesión se sustituye el formato local antiguo.
    legacyPlayerId = legacyPlayerName = null;
    state.sessions[String(id)] = { sessionToken, accessId, name, group };
    state.current = String(id);
    persist();
}
// Copia de los perfiles conocidos, no de todo el directorio de jugadores.
export function cachedPlayers() {
    return Object.entries(state.sessions).filter(([,s]) => s.name)
        .map(([id,s]) => ({id:Number(id), name:s.name, group:s.group, hasAccessId:s.accessId !== null}));
}

export function completeSession(id) {
    const s = state.sessions[String(id)];
    return Boolean(s?.name && Number.isInteger(s.accessId) && GROUPS.includes(s.group) && s.sessionToken);
}

// La lista pública puede actualizar nombre y grupo, pero jamás proporciona
// el código privado ni cambia el token de una sesión.
export function syncPublicProfiles(players) {
    let changed = false;
    for (const p of players) {
        const id=String(p.id), s=state.sessions[id];
        // Un hueco reutilizado nunca hereda el navegador de su dueño anterior.
        if (p.recycledId && (!s?.sessionToken?.startsWith('v3.'))) {
            if (s || legacyPlayerId===id || state.current===id) { forgetPlayer(id); changed=true; }
            continue;
        }
        if (!s) continue;
        const name = typeof p.name === 'string' && p.name.trim() ? p.name : s.name;
        const group = p.group === undefined ? s.group : GROUPS.includes(p.group) ? p.group : null;
        const accessId = p.hasAccessId === false ? null : s.accessId;
        if (s.name !== name || s.group !== group || s.accessId !== accessId) {
            Object.assign(s, { name, group, accessId });
            changed = true;
        }
    }
    if (changed) persist();
}

export function forgetPlayer(id) {
    if (legacyPlayerId === String(id)) legacyPlayerId = legacyPlayerName = null;
    delete state.sessions[String(id)];
    if (state.current === String(id)) state.current = null;
    persist();
}
