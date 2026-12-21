// records — Multiplicaciones
import { $ } from './dom.js?v=20261221.4';
import { fetchRecords } from './api.js?v=20261221.4';
import { player } from './players.js?v=20261221.4';
import { show } from './navigation.js?v=20261221.4';
import { periodLabel } from './periods.js?v=20261221.4';
import { DURATIONS, THRESHOLDS } from './config.js?v=20261221.4';
let requestToken = 0;
async function renderRecords() {
    const p = player(), period = $('recordPeriod').value, token = ++requestToken;
    const content = $('recordContent');
    content.textContent = 'Cargando récords…';
    if (!p) return;
    try {
        const out = await fetchRecords(p.id, period);
        if (!out.ok || !Array.isArray(out.records)) throw Error(out.error || 'API no actualizada');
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
        const thresholds = THRESHOLDS[duration];
        const level = valid ? thresholds.filter(n => r.correct >= n).length : 0;
        const names = ['🌱 Aprendiz', '🛡️ Guardián', '🦸 Héroe', '⚡ Superhéroe', '🌟 Leyenda'];
        card.innerHTML = `<strong>${duration / 60} min</strong>${valid ? `<div class="recordscore">${r.correct}</div><small>Aciertos</small><p>${r.tableCount} tablas<br>${r.errors} fallos</p><strong class="level${level}">${names[level]}</strong>` : '<p>¡Juega tu primera partida!</p>'}`;
        grid.append(card);
    }
    content.append(grid);
    } catch (error) {
        if (token === requestToken) content.textContent = 'No se pudieron cargar los récords. Pulsa Actualizar.';
        console.error(error);
    }
}
export function initRecords() {
    $('recordsButton').onclick = () => { renderRecords(); show('records'); };
    $('recordPeriod').onchange = renderRecords;
    $('refreshRecords').onclick = renderRecords;
}
