// storage — Multiplicaciones
import { KEY } from './config.js?v=20261222.2';
export let storageOK = true;
export const state = { current:null, sessions:{} };
try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && typeof saved === 'object') {
        if (/^[1-9]\d*$/.test(String(saved.current))) state.current = String(saved.current);
        for (const [id, session] of Object.entries(saved.sessions || {})) {
            if (/^[1-9]\d*$/.test(id) && typeof session?.sessionToken === 'string' &&
                Number.isInteger(session.accessId) && session.accessId >= 0 && session.accessId <= 99)
                state.sessions[id] = { sessionToken:session.sessionToken, accessId:session.accessId };
        }
    }
} catch { storageOK = false; }

export function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch { storageOK = false; }
}
export function rememberPlayer(id, sessionToken, accessId) {
    state.sessions[String(id)] = { sessionToken, accessId };
    state.current = String(id);
    persist();
}
export function forgetPlayer(id) {
    delete state.sessions[String(id)];
    if (state.current === String(id)) state.current = null;
    persist();
}
