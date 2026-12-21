// storage — Multiplicaciones
import { KEY } from './config.js';
export let storageOK = true;
export let state = { current: null, records: {} };
try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && saved.records)
        state = saved;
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
