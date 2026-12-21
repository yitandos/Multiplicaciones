// api — Multiplicaciones
import { API } from './config.js?v=20261221.6';
export async function fetchPlayers() {
    const response = await fetch(API + '?action=players&_=' + Date.now(), { cache: 'no-store', redirect: 'follow', credentials: 'omit' });
    if (!response.ok) throw Error('HTTP ' + response.status);
    return response.json();
}
export async function fetchRanking(duration, period) { return (await fetch(API + '?action=ranking&duration=' + duration + '&period=' + period + '&_=' + Date.now())).json(); }
export async function submitResult(data) { return (await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(data), redirect: 'follow' })).json(); }

export async function fetchRecords(playerId, period) { return (await fetch(API + '?action=records&playerId=' + encodeURIComponent(playerId) + '&period=' + encodeURIComponent(period) + '&_=' + Date.now())).json(); }

export async function createPlayer(name) {
    return submitResult({ action: 'createPlayer', name });
}
