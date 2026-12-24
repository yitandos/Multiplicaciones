// records — Multiplicaciones
import { $ } from './dom.js?v=20261224.1';
import { fetchRecords } from './api.js?v=20261224.1';
import { player, requestReidentification } from './players.js?v=20261224.1';
import { show } from './navigation.js?v=20261224.1';
import { periodLabel } from './periods.js?v=20261224.1';
import { DURATIONS } from './config.js?v=20261224.1';
import { SCORE_VERSION } from './scoring.js?v=20261224.1';
let requestToken = 0;
async function renderRecords() {
    const p = player(), period = $('recordPeriod').value, token = ++requestToken;
    const content = $('recordContent');
    content.textContent = 'Cargando récords…';
    if (!p) return;
    try {
        const out = await fetchRecords(p.id, period, p.sessionToken);
        if (!out.ok && out.code === 'SESSION_INVALID' && token === requestToken && !$('records').hidden) {
            content.textContent = 'Identifícate de nuevo para consultar tus récords.';
            requestReidentification(p, 'menu', 'Vuelve a introducir tu ID para consultar tus récords.');
            return;
        }
        if (!out.ok || out.scoreVersion !== SCORE_VERSION || !Array.isArray(out.records)) throw Error(out.error || 'API no actualizada');
        if (token !== requestToken || player()?.id !== p.id) return;
        content.replaceChildren();
        const key = out.periodKey;
        const heading = document.createElement('p');
        heading.textContent = periodLabel(period, key);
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
    } catch (error) {
        if (token === requestToken) content.textContent = 'No se pudieron cargar los récords. Vuelve a Mis récords para reintentar.';
        console.error(error);
    }
}
export function initRecords() {
    $('recordsButton').onclick = () => { renderRecords(); show('records'); };
    $('recordPeriod').onchange = renderRecords;
}
