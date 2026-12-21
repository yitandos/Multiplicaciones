// records — Multiplicaciones
import { $ } from './dom.js';
import { state, persist, storageOK } from './storage.js';
import { player } from './players.js';
import { show } from './navigation.js';
import { keys, periodLabel } from './periods.js';
import { periods, DURATIONS, THRESHOLDS } from './config.js';
function better(a, b) { return !b || a.tables.length > b.tables.length || (a.tables.length === b.tables.length && (a.correct > b.correct || (a.correct === b.correct && a.errors < b.errors))); }
export function savePersonal(data) {
    const p = player(), seconds = data.duration;
    const now = new Date(), k = keys(now), record = { ...data, date: now.toISOString() };
    const improved = [];
    for (const period of Object.keys(periods)) {
        const id = seconds + '_' + period, old = state.records[String(p.id)][id];
        if (!old || old.periodKey !== k[period] || better(record, old)) {
            state.records[String(p.id)][id] = { ...record, periodKey: k[period] };
            improved.push(periods[period]);
        }
    }
    persist();
    $('personalResult').textContent = improved.length ? '⭐ Nuevo récord personal: ' + improved.join(', ') : '';
    if (!storageOK)
        $('personalResult').textContent += '\nNo se pudo guardar en el navegador.';
}
function renderRecords() {
    const p = player();
    const period = $('recordPeriod').value;
    const key = keys()[period];
    const content = $('recordContent');
    content.replaceChildren();
    const heading = document.createElement('p');
    heading.textContent = periodLabel(period, key);
    content.append(heading);
    const grid = document.createElement('div');
    grid.className = 'recordgrid';
    for (const duration of DURATIONS) {
        const r = state.records[String(p.id)]?.[duration + '_' + period];
        const card = document.createElement('article');
        card.className = 'recordcard';
        const valid = r && r.periodKey === key;
        const thresholds = THRESHOLDS[duration];
        const level = valid ? thresholds.filter(n => r.correct >= n).length : 0;
        const names = ['🌱 Aprendiz', '🛡️ Guardián', '🦸 Héroe', '⚡ Superhéroe', '🌟 Leyenda'];
        card.innerHTML = `<strong>${duration / 60} min</strong>${valid ? `<div class="recordscore">${r.correct}</div><small>Aciertos</small><p>${r.tables.length} tablas<br>${r.errors} fallos</p><strong class="level${level}">${names[level]}</strong>` : '<p>¡Juega tu primera partida!</p>'}`;
        grid.append(card);
    }
    content.append(grid);
}
export function initRecords() {
    $('recordsButton').onclick = () => { renderRecords(); show('records'); };
    $('recordPeriod').onchange = renderRecords;
}
