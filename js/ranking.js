// ranking — Multiplicaciones
import { $ } from './dom.js?v=20261223.4';
import { show } from './navigation.js?v=20261223.4';
import { player } from './players.js?v=20261223.4';
import { seconds } from './game.js?v=20261223.4';
import { periods, TIMEZONE, GROUPS, DURATIONS } from './config.js?v=20261223.4';
import { periodLabel } from './periods.js?v=20261223.4';
import { SCORE_VERSION, score } from './scoring.js?v=20261223.4';
import { fetchRanking, submitResult, newSubmissionId } from './api.js?v=20261223.4';
let resultToken = 0, pendingResult = null;
export function publishResult(result) {
    const p = player();
    if (!p) return;
    pendingResult = { playerId:p.id, sessionToken:p.sessionToken, ...result, submissionId:newSubmissionId() };
    return savePendingResult();
}
async function savePendingResult() {
    if (!pendingResult) return;
    const token = ++resultToken, data = pendingResult;
    $('retrySave').hidden = true;
    $('missionStanding').hidden = true;
    $('missionStanding').replaceChildren();
    $('retrySave').disabled = true;
    $('personalResult').textContent = 'Guardando récord personal…';
    $('globalResult').textContent = 'Consultando ranking global…';
    try {
        const out = await submitResult(data);
        if (!out.ok) throw Error(out.error || 'El servidor rechazó la misión.');
        if (out.scoreVersion !== SCORE_VERSION || out.score !== score(data.correct, data.tables))
            throw Error('La puntuación de la API no coincide. Actualiza Apps Script y GitHub Pages.');
        const entries = Object.entries(periods);
        if (!out.personal || !out.results || !out.recordScores ||
            entries.some(([id]) => !Number.isSafeInteger(out.recordScores[id]) || out.recordScores[id] < 0 ||
                typeof out.results[id]?.position !== 'number' || typeof out.personal[id] !== 'boolean'))
            throw Error('La API no devolvió los récords y puestos actuales. Actualiza Apps Script.');
        if (token !== resultToken) return;
        renderStanding(out, entries);
        pendingResult = null;
        $('personalResult').textContent = '';
        $('globalResult').textContent = '';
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
function renderStanding(out, entries) {
    const table = document.createElement('table');
    table.className = 'standing-table';
    table.setAttribute('aria-label', 'Récord personal y puesto actual por periodo');
    const header = table.createTHead().insertRow();
    for (const label of ['Periodo', 'Récord personal', 'Ranking']) {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = label;
        header.append(th);
    }
    const body = table.createTBody();
    for (const [id,label] of entries) {
        const row = body.insertRow(), name = row.insertCell(), record = row.insertCell(), rank = row.insertCell();
        name.textContent = label;
        record.textContent = out.recordScores[id] + ' pts';
        if (out.personal[id]) addNew(record, 'Nuevo récord');
        const result = out.results[id];
        if (result.classified && result.position > 0) {
            rank.textContent = result.position + 'º';
            if (result.updated) addNew(rank, 'Nuevo puesto');
        } else {
            const status = document.createElement('span');
            status.className = 'standing-unranked';
            status.textContent = 'Fuera del Top 20';
            rank.append(status);
        }
    }
    $('missionStanding').replaceChildren(table);
    $('missionStanding').hidden = false;
}
function addNew(cell, label) {
    const badge = document.createElement('small');
    badge.className = 'standing-new';
    badge.textContent = label;
    cell.append(badge);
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
// Cada jugador ve los periodos globales y, si pertenece a una clase, su histórico.
function ownGroup() {
    const group = player()?.group;
    return GROUPS.slice(1).includes(group) ? group : null;
}

function setRankPeriods() {
    const select = $('rankPeriod'), previous = select.value;
    const entries = ['all', 'day', 'week', 'month'].map(id => [id, periods[id]]);
    const group = ownGroup();
    if (group) entries.push(['group:' + group, group]);
    select.replaceChildren(...entries.map(([value, label]) => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = label;
        return option;
    }));
    select.value = entries.some(([value]) => value === previous) ? previous : 'all';
}

// Safari puede restaurar un selector sin valor. No enviar nunca una duración
// vacía ni fuera de las tres admitidas por el juego.
function rankDuration(preferred = $('rankDuration').value) {
    const valid = DURATIONS.map(String);
    const selected = valid.includes(String(preferred)) ? String(preferred) : valid[0];
    $('rankDuration').value = selected;
    return selected;
}

let rankToken = 0;
async function loadRanking() {
    const token = ++rankToken, d = rankDuration(), select = $('rankPeriod');
    const selection = select.value, allowedGroup = ownGroup();
    const group = allowedGroup && selection === 'group:' + allowedGroup ? allowedGroup : null;
    const p = group ? 'all' : (Object.keys(periods).includes(selection) ? selection : 'all');
    if (!group && selection !== p) select.value = p;
    $('rankTitle').textContent = '🏆 ' + (group || 'Ranking global');
    $('rankStatus').textContent = 'Cargando…';
    $('rankContent').replaceChildren();
    try {
        const out = await fetchRanking(d, p, group);
        if (!out.ok || out.scoreVersion !== SCORE_VERSION || (group && out.group !== group))
            throw Error(out.error || 'Backend pendiente de actualizar');
        if (token !== rankToken)
            return;
        $('rankStatus').textContent = periodLabel(p, out.periodKey) + (out.ranking.length ? '' : ' - Todavía no hay resultados');
        $('rankContent').append(makeTable(['Pos.', 'Jugador', 'Tablas', 'Puntos', 'Fecha y hora'], out.ranking.map(x => [x.position, x.name, x.tableCount, x.score, new Date(x.date).toLocaleString('es-ES', { timeZone: TIMEZONE, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', year: '2-digit' })])));
    }
    catch (err) {
        if (token === rankToken)
            $('rankStatus').textContent = 'No se pudo cargar el ranking. Pulsa Actualizar.';
        console.error(err);
    }
}
function openRanking() { setRankPeriods(); show('ranking'); loadRanking(); }
export function initRanking() {
    $('retrySave').onclick = () => savePendingResult();
    $('rankingButton').onclick = openRanking;
    $('resultRank').onclick = () => { rankDuration(seconds); openRanking(); };
    $('refreshRank').onclick = loadRanking;
    $('rankDuration').onchange = $('rankPeriod').onchange = loadRanking;
}
