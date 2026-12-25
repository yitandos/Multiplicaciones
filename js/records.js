// Récords personales — precarga de histórico y caché en memoria por sesión.
import { $ } from './dom.js?v=20261225.12';
import { fetchRecords } from './api.js?v=20261225.12';
import { player, requestReidentification } from './players.js?v=20261225.12';
import { show } from './navigation.js?v=20261225.12';
import { periodLabel, keys } from './periods.js?v=20261225.12';
import { DURATIONS } from './config.js?v=20261225.12';
import { SCORE_VERSION } from './scoring.js?v=20261225.12';

const TTL = 60000;
const cache = new Map();
let requestToken = 0;
const keyFor = (p, period) => JSON.stringify([String(p.id), p.sessionToken, period]);
const samePlayer = p => String(player()?.id) === String(p.id) && player()?.sessionToken === p.sessionToken;

// Reutiliza una petición en curso o una respuesta reciente. Un periodo
// caducado nunca se muestra con la fecha del periodo anterior.
function recordEntry(p, period) {
    const key = keyFor(p, period), previous = cache.get(key), periodKey = keys()[period];
    const valid = Boolean(previous?.value && previous.value.periodKey === periodKey);
    if (previous?.pending && previous.periodKey === periodKey) return previous;
    if (valid && Date.now() - previous.updated < TTL && !previous.error) return previous;
    const entry = { id:String(p.id), periodKey, value:valid ? previous.value : null, updated:0, pending:null, error:null };
    cache.set(key, entry);
    entry.pending = fetchRecords(p.id, period, p.sessionToken).then(out => {
        if (!out.ok || out.scoreVersion !== SCORE_VERSION || !Array.isArray(out.records)) {
            const error = Error(out.error || 'API no actualizada');
            error.code = out.code;
            throw error;
        }
        entry.value = out;
        entry.updated = Date.now();
    }).catch(error => {
        entry.error = error;
        if (error.code === 'SESSION_INVALID') entry.value = null;
        console.error(error);
    }).finally(() => { entry.pending = null; });
    return entry;
}

// La precarga no cambia de pantalla ni obliga a identificarse si falla.
export function prefetchRecords(p = player()) {
    if (p?.sessionToken) recordEntry(p, 'all');
}

function drawRecords(out, period) {
    const content = $('recordContent');
    content.replaceChildren();
    const heading = document.createElement('p');
    heading.textContent = periodLabel(period, out.periodKey);
    content.append(heading);
    const grid = document.createElement('div');
    grid.className = 'recordgrid';
    for (const duration of DURATIONS) {
        const r = out.records.find(r => r.duration === duration);
        const card = document.createElement('article');
        card.className = 'recordcard';
        const valid = Boolean(r);
        card.innerHTML = `<strong>${duration / 60} min</strong>${valid ? `<div class="recordscore">${r.score}</div><small>Puntos</small><p>${r.tableCount} tablas</p>` : '<p>¡Juega tu primera partida!</p>'}`;
        grid.append(card);
    }
    content.append(grid);
}

async function renderRecords() {
    const p = player(), select = $('recordPeriod'), token = ++requestToken;
    const period = ['all','day','week','month'].includes(select.value) ? select.value : 'all';
    select.value = period;
    const content = $('recordContent');
    if (!p) {
        content.textContent = 'Elige un jugador para consultar sus récords.';
        return;
    }
    const key = keyFor(p, period), entry = recordEntry(p, period);
    if (entry.value) drawRecords(entry.value, period);
    else content.textContent = 'Cargando récords…';
    await entry.pending;
    if (token !== requestToken || $('records').hidden || !samePlayer(p) || $('recordPeriod').value !== period) return;
    // Si una misión ha invalidado esta consulta, utilizar la petición nueva.
    if (cache.get(key) !== entry) return renderRecords();
    if (entry.error?.code === 'SESSION_INVALID') {
        content.textContent = 'Identifícate de nuevo para consultar tus récords.';
        requestReidentification(p, 'menu', 'Vuelve a introducir tu ID para consultar tus récords.');
        return;
    }
    if (entry.value) drawRecords(entry.value, period);
    else content.textContent = 'No se pudieron cargar los récords. Vuelve a Mis récords para reintentar.';
}

// Solo se invalida la caché del jugador cuya misión ha sido confirmada.
// Una petición anterior no puede sustituir la nueva marca.
export function refreshPersonalRecords(playerId) {
    for (const [key, entry] of cache)
        if (entry.id === String(playerId)) cache.delete(key);
    const p = player();
    if (!p || String(p.id) !== String(playerId)) return;
    prefetchRecords(p);
    if (!$('records').hidden) void renderRecords();
}

export function initRecords() {
    $('recordsButton').onclick = () => { show('records'); return renderRecords(); };
    $('recordPeriod').onchange = renderRecords;
}
