// storage — Multiplicaciones
import { KEY } from './config.js?v=20261223.1';
export let storageOK = true;
export let legacyPlayerId = null;
export const state = { current:null, sessions:{} };
try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && typeof saved === 'object') {
        if (/^[1-9]\d*$/.test(String(saved.current))) state.current = String(saved.current);
        // La versión sin identificación guardaba solo {current:id}.
        // No confundir sesiones eliminadas o inválidas de versiones nuevas
        // con una instalación antigua.
        if (state.current && !Object.prototype.hasOwnProperty.call(saved, 'sessions'))
            legacyPlayerId = state.current;
        for (const [id, session] of Object.entries(saved.sessions || {})) {
            // La credencial de sesión es suficiente para recuperar el ID desde Sheets.
            // No perder una sesión válida porque falte el ID que se muestra en pantalla.
            if (/^[1-9]\d*$/.test(id) && typeof session?.sessionToken === 'string' && session.sessionToken) {
                const accessId = Number.isInteger(session.accessId) && session.accessId >= 0 && session.accessId <= 99
                    ? session.accessId : null;
                state.sessions[id] = { sessionToken:session.sessionToken, accessId };
            }
        }
    }
} catch { storageOK = false; }

export function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch { storageOK = false; }
}
export function rememberPlayer(id, sessionToken, accessId) {
    // Al confirmar una sesión se sustituye el formato local antiguo.
    legacyPlayerId = null;
    state.sessions[String(id)] = { sessionToken, accessId };
    state.current = String(id);
    persist();
}
export function forgetPlayer(id) {
    if (legacyPlayerId === String(id)) legacyPlayerId = null;
    delete state.sessions[String(id)];
    if (state.current === String(id)) state.current = null;
    persist();
}
