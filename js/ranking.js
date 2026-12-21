// ranking — Multiplicaciones
import { $ } from './dom.js?v=20261221.7';
import { show } from './navigation.js?v=20261221.7';
import { player } from './players.js?v=20261221.7';
import { seconds } from './game.js?v=20261221.7';
import { periods, TIMEZONE } from './config.js?v=20261221.7';
import { periodLabel } from './periods.js?v=20261221.7';
import { SCORE_VERSION, score } from './scoring.js?v=20261221.7';
import { fetchRanking, submitResult, newSubmissionId } from './api.js?v=20261221.7';
let resultToken = 0, pendingResult = null;
export function publishResult(result) {
    const p = player();
    if (!p) return;
    pendingResult = { playerId:p.id, ...result, submissionId:newSubmissionId() };
    return savePendingResult();
}
async function savePendingResult() {
    if (!pendingResult) return;
    const token = ++resultToken, data = pendingResult;
    $('retrySave').hidden = true;
    $('retrySave').disabled = true;
    $('personalResult').textContent = 'Guardando récord personal…';
    $('globalResult').textContent = 'Consultando ranking global…';
    try {
        const out = await submitResult(data);
        if (!out.ok) throw Error(out.error || 'El servidor rechazó la misión.');
        if (out.scoreVersion !== SCORE_VERSION || out.score !== score(data.correct, data.tables))
            throw Error('La puntuación de la API no coincide. Actualiza Apps Script y GitHub Pages.');
        if (!out.personal || !out.results) throw Error('La API no devolvió los datos de récord y ranking.');
        if (token !== resultToken) return;
        pendingResult = null;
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
            $('globalResult').textContent = 'No se pudo confirmar el ranking global.\nMotivo: ' + (err.message || String(err));
            $('retrySave').hidden = false;
            $('retrySave').disabled = false;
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
        if (!out.ok || out.scoreVersion !== SCORE_VERSION)
            throw Error(out.error || 'Backend pendiente de actualizar');
        if (token !== rankToken)
            return;
        $('rankStatus').textContent = periodLabel(p, out.periodKey) + (out.ranking.length ? '' : ' · Todavía no hay resultados');
        $('rankContent').append(makeTable(['Pos.', 'Jugador', 'Tablas', 'Puntos', 'Fecha y hora'], out.ranking.map(x => [x.position, x.name, x.tableCount, x.score, new Date(x.date).toLocaleString('es-ES', { timeZone: TIMEZONE, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', year: '2-digit' })])));
    }
    catch (err) {
        if (token === rankToken)
            $('rankStatus').textContent = 'No se pudo cargar el ranking. Pulsa Actualizar.';
        console.error(err);
    }
}
function openRanking() { show('ranking'); loadRanking(); }
export function initRanking() {
    $('retrySave').onclick = () => savePendingResult();
    $('rankingButton').onclick = openRanking;
    $('resultRank').onclick = () => { $('rankDuration').value = String(seconds); openRanking(); };
    $('refreshRank').onclick = loadRanking;
    $('rankDuration').onchange = $('rankPeriod').onchange = loadRanking;
}
