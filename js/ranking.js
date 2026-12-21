// ranking — Multiplicaciones
import { $ } from './dom.js?v=20261221.5';
import { show } from './navigation.js?v=20261221.5';
import { player } from './players.js?v=20261221.5';
import { seconds } from './game.js?v=20261221.5';
import { periods, TIMEZONE } from './config.js?v=20261221.5';
import { periodLabel } from './periods.js?v=20261221.5';
import { fetchRanking, submitResult } from './api.js?v=20261221.5';
let resultToken = 0;
export async function publishResult(result) {
    const token = ++resultToken, p = player();
    if (!p)
        return;
    const data = { playerId: p.id, ...result };
    $('personalResult').textContent = 'Guardando récord personal…';
    $('globalResult').textContent = 'Consultando ranking global…';
    try {
        const out = await submitResult(data);
        if (!out.ok)
            throw Error(out.error || 'Error de API');
        if (token !== resultToken)
            return;
        const entries = Object.entries(periods);
        const improved = entries.filter(([id]) => out.personal?.[id] === true).map(([,label]) => label);
        const existing = entries.filter(([id]) => out.personal?.[id] === false).map(([,label]) => label);
        $('personalResult').textContent = !out.personal ? 'Backend pendiente de actualizar.' : [
            improved.length ? '⭐ Nuevo récord personal:\n' + improved.join(' · ') : '',
            existing.length ? '⭐ Récord personal:\n' + existing.join(' · ') : ''
        ].filter(Boolean).join('\n\n');
        const ranks = entries.filter(([id]) => out.results?.[id]?.classified && out.results[id].position > 0);
        const format = ([id,label]) => `${label}: ${out.results[id].position}º`;
        const newRanks = ranks.filter(([id]) => out.results[id].updated).map(format);
        const oldRanks = ranks.filter(([id]) => !out.results[id].updated).map(format);
        $('globalResult').textContent = [
            newRanks.length ? '🏆 Nuevo puesto en Ranking:\n' + newRanks.join(' · ') : '',
            oldRanks.length ? '🏆 Puesto en Ranking:\n' + oldRanks.join(' · ') : ''
        ].filter(Boolean).join('\n\n');
    }
    catch (err) {
        if (token === resultToken) {
            $('personalResult').textContent = 'No se pudo confirmar el récord personal.';
            $('globalResult').textContent = 'No se pudo confirmar el ranking global.';
        }
        console.error(err);
    }
}
function makeTable(headers, rows) {
    const t = document.createElement('table');
    t.className = 'ranktable';
    const head = t.createTHead().insertRow();
    for (const h of headers) {
        const th = document.createElement('th');
        th.textContent = h;
        head.append(th);
    }
    const body = t.createTBody();
    for (const row of rows) {
        const tr = body.insertRow();
        for (const v of row)
            tr.insertCell().textContent = v;
    }
    return t;
}
let rankToken = 0;
async function loadRanking() {
    const token = ++rankToken, d = $('rankDuration').value, p = $('rankPeriod').value;
    $('rankStatus').textContent = 'Cargando…';
    $('rankContent').replaceChildren();
    try {
        const out = await fetchRanking(d, p);
        if (!out.ok)
            throw Error(out.error);
        if (token !== rankToken)
            return;
        $('rankStatus').textContent = periodLabel(p, out.periodKey) + (out.ranking.length ? '' : ' · Todavía no hay resultados');
        $('rankContent').append(makeTable(['Pos.', 'Jugador', 'Tablas', '✓', '✗', 'Fecha y hora'], out.ranking.map(x => [x.position, x.name, x.tableCount, x.correct, x.errors, new Date(x.date).toLocaleString('es-ES', { timeZone: TIMEZONE, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', year: '2-digit' })])));
    }
    catch (err) {
        if (token === rankToken)
            $('rankStatus').textContent = 'No se pudo cargar el ranking. Pulsa Actualizar.';
        console.error(err);
    }
}
function openRanking() { show('ranking'); loadRanking(); }
export function initRanking() {
    $('rankingButton').onclick = openRanking;
    $('resultRank').onclick = () => { $('rankDuration').value = String(seconds); openRanking(); };
    $('refreshRank').onclick = loadRanking;
    $('rankDuration').onchange = $('rankPeriod').onchange = loadRanking;
}
