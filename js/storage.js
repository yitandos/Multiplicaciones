// storage — Multiplicaciones
import { KEY } from './config.js?v=20261221.7';
export let storageOK = true;
export let state = { current: null };
try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && typeof saved === 'object')
        state.current = saved.current ?? null;
}
catch {
    storageOK = false;
}
export function persist() { try {
    localStorage.setItem(KEY, JSON.stringify(state));
}
catch {
    storageOK = false;
} }
