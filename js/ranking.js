// ranking — Multiplicaciones
import { $ } from './dom.js?v=20261224.3';
import { show } from './navigation.js?v=20261224.3';
import { player, playerGroups, requestReidentification } from './players.js?v=20261224.3';
import { seconds } from './game.js?v=20261224.3';
import { periods, TIMEZONE, GROUPS, DURATIONS } from './config.js?v=20261224.3';
import { periodLabel } from './periods.js?v=20261224.3';
import { SCORE_VERSION, score } from './scoring.js?v=20261224.3';
import { fetchRanking, fetchPlayers, submitResult, newSubmissionId } from './api.js?v=20261224.3';
import { refreshPersonalRecords } from './records.js?v=20261224.3';
let resultToken = 0, pendingResult = null;
export function publishResult(result) {
    const p = player();
    if (!p) return;
    pendingResult = {
        data:{ playerId:p.id, sessionToken:p.sessionToken, ...result, submissionId:newSubmissionId() },
        name:p.name,
        group:GROUPS.slice(1).includes(p.group) ? p.group : null
    };
    return savePendingResult();
}
async function savePendingResult() {
    if (!pendingResult) return;
    const token = ++resultToken, {data, group, name} = pendingResult;
    const current = player();
    // Tras identificarse otra vez, conservar el envío y usar la sesión nueva.
    // Nunca atribuir una misión pendiente a otro jugador.
    if (current && String(current.id) === String(data.playerId)) data.sessionToken = current.sessionToken;
    $('rankCelebration').hidden = true;
    $('rankCelebrationPlaces').replaceChildren();
    $('rankCongratulations').textContent = '';
    $('retrySave').hidden = true;
    $('missionStanding').hidden = true;
    $('missionStanding').replaceChildren();
    $('retrySave').disabled = true;
    $('personalResult').textContent = 'Guardando récord personal…';
    $('globalResult').textContent = 'Consultando ranking global…';
    try {
        const out = await submitResult(data);
        if (!out.ok && out.code === 'SESSION_INVALID' && token === resultToken && !$('result').hidden &&
            current && String(current.id) === String(data.playerId)) {
            $('personalResult').textContent = 'Identifícate y pulsa Reintentar guardado para guardar la misión.';
            $('globalResult').textContent = '';
            $('retrySave').hidden = false;
            $('retrySave').disabled = false;
            requestReidentification(current, 'result', 'Vuelve a introducir tu ID para guardar la misión.');
            return;
        }
        if (!out.ok) throw Error(out.error || 'El servidor rechazó la misión.');
        if (out.scoreVersion !== SCORE_VERSION || out.score !== score(data.correct, data.tables))
            throw Error('La puntuación de la API no coincide. Actualiza Apps Script y GitHub Pages.');
        const entries = ['all', 'day', 'week', 'month'].map(id => [id, periods[id]]);
        if (!out.personal || !out.results || !out.recordScores ||
            entries.some(([id]) => !Number.isSafeInteger(out.recordScores[id]) || out.recordScores[id] < 0 ||
                typeof out.results[id]?.position !== 'number' || typeof out.personal[id] !== 'boolean'))
            throw Error('La API no devolvió los récords y puestos actuales. Actualiza Apps Script.');
        refreshPersonalRecords(data.playerId);
        if (token !== resultToken) return;
        // El guardado queda confirmado antes de consultar la clase (otra petición).
        const groupCell = renderStanding(out, entries, group);
        renderCelebration(out, entries, name);
        pendingResult = null;
        $('personalResult').textContent = '';
        $('globalResult').textContent = '';
        if (groupCell) void loadGroupStanding(data, group, groupCell, token);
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
function renderStanding(out, entries, group) {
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
    let groupCell = null;
    if (group) {
        const row = body.insertRow(), label = row.insertCell(), record = row.insertCell();
        row.className = 'standing-group';
        label.textContent = group;
        // La clasificación de clase usa el mismo récord personal histórico.
        record.textContent = out.recordScores.all + ' pts';
        groupCell = row.insertCell();
        groupCell.textContent = 'Consultando…';
    }
    $('missionStanding').replaceChildren(table);
    $('missionStanding').hidden = false;
    return groupCell;
}

async function loadGroupStanding(data, group, cell, token) {
    try {
        const out = await fetchRanking(data.duration, 'all', group);
        if (!out.ok || out.scoreVersion !== SCORE_VERSION || out.group !== group || !Array.isArray(out.ranking))
            throw Error(out.error || 'No se pudo consultar la clase.');
        if (token !== resultToken) return;
        const entry = out.ranking.find(x => String(x.playerId) === String(data.playerId));
        if (entry && Number.isInteger(entry.position) && entry.position > 0) {
            cell.textContent = entry.position + 'º';
        } else if (entry) {
            throw Error('Puesto de clase inválido.');
        } else {
            cell.textContent = '';
            const status = document.createElement('span');
            status.className = 'standing-unranked';
            status.textContent = 'Fuera del Top 20';
            cell.append(status);
        }
    } catch (error) {
        // Un fallo de la consulta de clase no invalida el resultado ya guardado.
        if (token === resultToken) cell.textContent = 'No disponible';
        console.error(error);
    }
}

function renderCelebration(out, entries, name) {
    const places = entries.filter(([id]) => {
        const r = out.results[id];
        return r.classified && r.updated && r.position > 0;
    });
    if (!places.length) return;
    $('rankCongratulations').textContent = '¡Enhorabuena, ' + name + '!';
    $('rankCelebrationPlaces').replaceChildren(...places.map(([id,label]) => {
        const card = document.createElement('div'), period = document.createElement('span'), position = document.createElement('strong');
        period.textContent = label;
        position.textContent = out.results[id].position + 'º';
        card.append(period, position);
        return card;
    }));
    $('rankCelebration').hidden = false;
}

function addNew(cell, label) {
    const badge = document.createElement('small');
    badge.className = 'standing-new';
    badge.textContent = label;
    cell.append(badge);
}
// En el ranking la clase aparece como segunda línea del nombre para conservar
// la anchura de las columnas. La fila propia se identifica por ID permanente.
function makeTable(rows, currentId, group, groups) {
    const table = document.createElement('table');
    table.className = 'ranktable';
    const head = table.createTHead().insertRow();
    for (const h of ['Pos.', 'Jugador', 'Tablas', 'Puntos', 'Fecha y hora']) {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = h;
        head.append(th);
    }
    const groupLabels = [];
    const body = table.createTBody();
    for (const entry of rows) {
        const tr = body.insertRow();
        if (currentId != null && String(entry.playerId) === String(currentId)) {
            tr.className = 'mine';
            tr.setAttribute('aria-current', 'true');
        }
        tr.insertCell().textContent = entry.position;
        const name = tr.insertCell(), nameText = document.createElement('span'), groupText = document.createElement('small');
        nameText.className = 'rank-player-name';
        nameText.textContent = entry.name;
        groupText.className = 'rank-player-group';
        name.append(nameText, groupText);
        groupLabels.push([String(entry.playerId), groupText]);
        tr.insertCell().textContent = entry.tableCount;
        tr.insertCell().textContent = entry.score;
        tr.insertCell().textContent = new Date(entry.date).toLocaleString('es-ES', { timeZone: TIMEZONE,
            day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit', year:'2-digit' });
    }
    function setGroups(map) {
        for (const [id,label] of groupLabels) {
            const value = group || map.get(id);
            label.textContent = value === null || value === 'Ninguno' ? 'Sin grupo' : GROUPS.includes(value) ? value : '';
            label.hidden = !label.textContent;
        }
    }
    setGroups(groups);
    return { table, setGroups };
}

// Actualización de los grupos públicos en paralelo: no es necesario esperar
// a esta petición para mostrar la clasificación ni cambiar la sesión local.
let rankGroups = new Map(), rankGroupToken = 0, rankGroupsRequest = Promise.resolve(rankGroups);
function refreshRankGroups() {
    const token = ++rankGroupToken, cached = playerGroups();
    rankGroups = cached;
    rankGroupsRequest = fetchPlayers().then(out => {
        if (!out.ok || !Array.isArray(out.players)) throw Error(out.error || 'Lista de jugadores inválida.');
        const fresh = new Map(out.players.map(p => [String(p.id), p.group]));
        if (token === rankGroupToken) rankGroups = fresh;
        return fresh;
    }).catch(error => {
        console.error(error);
        return cached;
    });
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
    const currentId = player()?.id, groupsRequest = rankGroupsRequest;
    const selection = select.value, allowedGroup = ownGroup();
    const group = allowedGroup && selection === 'group:' + allowedGroup ? allowedGroup : null;
    const p = group ? 'all' : (Object.keys(periods).includes(selection) ? selection : 'all');
    if (!group && selection !== p) select.value = p;
    $('rankTitle').textContent = '🏆 ' + (group || 'Ranking global');
    $('rankStatus').textContent = 'Cargando…';
    $('rankContent').replaceChildren();
    try {
        const out = await fetchRanking(d, p, group);
        if (!out.ok || out.scoreVersion !== SCORE_VERSION || (group && out.group !== group) || !Array.isArray(out.ranking))
            throw Error(out.error || 'Backend pendiente de actualizar');
        if (token !== rankToken || $('ranking').hidden || String(player()?.id) !== String(currentId))
            return;
        $('rankStatus').textContent = periodLabel(p, out.periodKey) + (out.ranking.length ? '' : ' - Todavía no hay resultados');
        const {table, setGroups} = makeTable(out.ranking, currentId, group, rankGroups);
        $('rankContent').append(table);
        if (!group) void groupsRequest.then(map => {
            if (token === rankToken && !$('ranking').hidden && String(player()?.id) === String(currentId)) setGroups(map);
        });
    }
    catch (err) {
        if (token === rankToken)
            $('rankStatus').textContent = 'No se pudo cargar el ranking. Pulsa Actualizar.';
        console.error(err);
    }
}
function openRanking() { setRankPeriods(); show('ranking'); refreshRankGroups(); return loadRanking(); }
export function initRanking() {
    $('retrySave').onclick = () => savePendingResult();
    $('rankingButton').onclick = openRanking;
    $('resultRank').onclick = () => { rankDuration(seconds); openRanking(); };
    $('refreshRank').onclick = () => { refreshRankGroups(); return loadRanking(); };
    $('rankDuration').onchange = $('rankPeriod').onchange = loadRanking;
}
