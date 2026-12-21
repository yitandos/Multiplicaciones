// tables — Multiplicaciones
import { $ } from './dom.js?v=20261221.2';
import { show } from './navigation.js?v=20261221.2';
const weight = n => n === 0 ? .25 : n === 1 || n === 10 ? .5 : 1;
function randomInt(n) {
    const buf = new Uint32Array(1), limit = Math.floor(4294967296 / n) * n;
    do {
        crypto.getRandomValues(buf);
    } while (buf[0] >= limit);
    return buf[0] % n;
}
export function randomQuestion(selected) {
    let a, b;
    let x = randomInt(selected.reduce((sum, n) => sum + 4 * weight(n), 0));
    a = selected[selected.length - 1];
    for (const n of selected) {
        x -= 4 * weight(n);
        if (x < 0) {
            a = n;
            break;
        }
    }
    b = 1 + randomInt(10);
    return { a, b };
}
function renderTable(n) {
    $('tableTitle').textContent = 'Tabla del ' + n;
    Array.from($('tableChoices').children).forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === n)));
    $('tableRows').replaceChildren();
    for (let i = 0; i <= 10; i++) {
        const row = document.createElement('div');
        row.textContent = `${n} × ${i} = ${n * i}`;
        $('tableRows').append(row);
    }
}
export const boxes = () => Array.from($('choices').querySelectorAll('input'));
export function update() {
    const selected = boxes().filter(x => x.checked).length;
    $('start').disabled = selected === 0;
    $('all').setAttribute('aria-pressed', String(selected === 11));
    $('none').setAttribute('aria-pressed', String(selected === 0));
}
export function initTables() {
    for (let n = 0; n <= 10; n++) {
        const label = document.createElement('label'), input = document.createElement('input');
        input.type = 'checkbox';
        input.value = n;
        input.checked = false;
        label.append(input, document.createTextNode(n));
        $('choices').insertBefore(label, $('choices').querySelector('.selection-actions'));
        const btn = document.createElement('button');
        btn.textContent = n;
        btn.setAttribute('aria-pressed', 'false');
        btn.onclick = () => renderTable(n);
        $('tableChoices').append(btn);
    }
    $('consult').onclick = () => { show('lookup'); renderTable(1); };
    $('choices').addEventListener('change', update);
    $('all').onclick = () => { boxes().forEach(x => x.checked = true); update(); };
    $('none').onclick = () => { boxes().forEach(x => x.checked = false); update(); };
}
