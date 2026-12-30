// tables — Multiplicaciones
import { $ } from './dom.js?v=20261230.8';
import { show } from './navigation.js?v=20261230.8';
import { openTricks } from './tricks.js?v=20261230.8';
let lookupTable = 1;
import { TABLES, DIFFICULTY, OCCURRENCE } from './scoring.js?v=20261230.8';

function randomInt(n) {
    const buf = new Uint32Array(1), limit = Math.floor(4294967296 / n) * n;
    do {
        crypto.getRandomValues(buf);
    } while (buf[0] >= limit);
    return buf[0] % n;
}
export function randomQuestion(selected) {
    // Pesos enteros en cuartos; 1 y 10 tienen la misma ocurrencia que las demás.
    let x = randomInt(selected.reduce((sum, n) => sum + 4 * OCCURRENCE[n], 0));
    let a = selected[selected.length - 1];
    for (const n of selected) {
        x -= 4 * OCCURRENCE[n];
        if (x < 0) { a = n; break; }
    }
    // El cero no es seleccionable: como segundo factor pesa 1 frente a 4
    // de cada factor del 1 al 10 (probabilidad total 1/41).
    const ticket = randomInt(41);
    const b = ticket === 0 ? 0 : 1 + Math.floor((ticket - 1) / 4);
    return { a, b };
}
function renderTable(n) {
    lookupTable = n;
    $('tableTitle').textContent = 'Tabla del ' + n;
    Array.from($('tableChoices').children).forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === n)));
    $('tableRows').replaceChildren();
    for (let i = 0; i <= 10; i++) {
        const row = document.createElement('div');
        row.textContent = `${n} × ${i} = ${n * i}`;
        $('tableRows').append(row);
    }
}
export function openLookup(n=1) { show('lookup'); renderTable(n); }
export const boxes = () => Array.from($('choices').querySelectorAll('input'));
export function update() {
    const selected = boxes().filter(x => x.checked).length;
    $('start').disabled = selected === 0;
    $('all').setAttribute('aria-pressed', String(selected === TABLES.length));
    $('none').setAttribute('aria-pressed', String(selected === 0));
}
export function initTables() {
    for (const n of TABLES) {
        const label = document.createElement('label'), input = document.createElement('input');
        input.type = 'checkbox';
        input.value = n;
        input.checked = false;
        const number = document.createElement('span');
        number.textContent = n;
        const difficulty = document.createElement('small');
        difficulty.className = 'table-difficulty';
        const level = DIFFICULTY[n];
        difficulty.setAttribute('role', 'img');
        difficulty.setAttribute('aria-label', `Dificultad ${level} de 5`);
        difficulty.title = `Dificultad ${level} de 5`;
        const filled = document.createElement('span'), empty = document.createElement('span');
        filled.className = 'stars-filled';
        empty.className = 'stars-empty';
        filled.textContent = '★'.repeat(level);
        empty.textContent = '☆'.repeat(5 - level);
        difficulty.append(filled, empty);
        label.append(input, number, difficulty);
        $('choices').insertBefore(label, $('choices').querySelector('.selection-actions'));
    }
    for (let n = 0; n <= 10; n++) {
        const btn = document.createElement('button');
        btn.textContent = n;
        btn.setAttribute('aria-pressed', 'false');
        btn.onclick = () => renderTable(n);
        $('tableChoices').append(btn);
    }
    $('consult').onclick = () => openLookup();
    $('lookupTricks').onclick = () => openTricks(lookupTable, () => openLookup(lookupTable), 'Volver a Tablas');
    $('choices').addEventListener('change', update);
    $('all').onclick = () => { boxes().forEach(x => x.checked = true); update(); };
    $('none').onclick = () => { boxes().forEach(x => x.checked = false); update(); };
}
