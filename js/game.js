// game — Multiplicaciones
import { $ } from './dom.js?v=20261221.5';
import { show } from './navigation.js?v=20261221.5';
import { boxes, update, randomQuestion } from './tables.js?v=20261221.5';
import { goals, medal, finalGraph, celebration } from './titles.js?v=20261221.5';
import { publishResult } from './ranking.js?v=20261221.5';
import { countdown, clockText, feedback as competitionFeedback } from './competition.js?v=20261221.5';
import { feedback as practiceFeedback } from './practice.js?v=20261221.5';
let mode = 'practice', a, b, g = 0, e = 0, feedbackTimer, clockTimer, countdownTimer, deadline = 0, seconds = 60, locked = false, active = false, selected = [], lastAnswer = '';
export function stop() { active = false; locked = true; clearTimeout(feedbackTimer); clearInterval(clockTimer); clearInterval(countdownTimer); }
function setup(m) {
    stop();
    mode = m;
    $('setupTitle').textContent = m === 'competition' ? '🏆 Misión Especial' : '✏️ Entrenamiento';
    $('duration').hidden = m !== 'competition';
    $('rankingHint').hidden = m !== 'competition';
    show('setup');
    update();
}
function stats() {
    const [bronze, silver, gold, platinum] = goals(seconds);
    $('medals').innerHTML = `<div class="targets">${[[bronze, '🛡️'], [silver, '🦸'], [gold, '⚡'], [platinum, '🌟']].map(([n, icon]) => `<span class="${g >= n ? 'earned' : ''}">${icon} ${n}${g >= n ? ' ✓' : ''}</span>`).join('')}</div><div class="track"><i style="width:${Math.min(100, g / platinum * 100)}%"></i></div><div class="medalstatus">${medal(g, seconds)}</div>`;
    $('good').textContent = g;
    $('bad').textContent = e;
    $('rate').textContent = g + e ? Math.round(100 * g / (g + e)) + '%' : '—';
}
function expired() { return mode === 'competition' && Date.now() >= deadline; }
function tick() {
    if (!active)
        return;
    const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    $('clock').textContent = clockText(left);
    $('clock').classList.toggle('urgent', left <= 10);
    if (expired())
        finish();
}
function finish() {
    if (!active)
        return;
    stop();
    $('clock').textContent = '00:00';
    $('answer').blur();
    $('finalScore').textContent = g;
    $('finalMedal').textContent = celebration(g, seconds);
    finalGraph(g, seconds);
    $('summary').textContent = `${e} errores · ${g + e ? Math.round(100 * g / (g + e)) : 0}% de aciertos · ${seconds / 60} min`;
    $('resultTables').textContent = 'Tablas: ' + selected.join(', ');
    show('result');
    publishResult({ duration: seconds, tables: [...selected], correct: g, errors: e });
}
function next() {
    if (!active)
        return;
    if (expired()) {
        finish();
        return;
    }
    ({ a, b } = randomQuestion(selected));
    $('question').className = '';
    $('question').innerHTML = `<span>${a} × ${b} =</span><span>?</span>`;
    $('answer').value = '';
    $('check').removeAttribute('aria-disabled');
    locked = false;
    if (document.activeElement !== $('answer')) $('answer').focus({ preventScroll: true });
}
function start() {
    stop();
    if (!selected.length)
        return;
    if (mode !== 'competition') {
        beginGame();
        return;
    }
    countdownTimer = countdown(beginGame);
}
function beginGame() {
    stop();
    if (!selected.length)
        return;
    g = e = 0;
    active = true;
    locked = false;
    show('game');
    $('gameTitle').textContent = mode === 'competition' ? '🏆 Misión Especial' : '✏️ Entrenamiento';
    $('clock').hidden = mode !== 'competition';
    $('medals').hidden = true;
    document.querySelector('#game .stats').hidden = false;
    $('rateBox').hidden = mode === 'competition';
    stats();
    if (mode === 'competition') {
        deadline = Date.now() + seconds * 1000;
        tick();
        clockTimer = setInterval(tick, 100);
    }
    next();
}
export function initGame() {
    $('practice').onclick = () => { boxes().forEach(x => x.checked = false); setup('practice'); };
    $('compete').onclick = () => { boxes().forEach(x => x.checked = false); setup('competition'); };
    $('change').onclick = () => setup(mode);
    $('options').onclick = () => setup('competition');
    $('start').onclick = () => { selected = boxes().filter(x => x.checked).map(x => Number(x.value)); seconds = Number(document.querySelector('input[name=time]:checked').value); start(); };
    $('again').onclick = start;
    $('reset').onclick = start;
    $('check').addEventListener('pointerdown', ev => ev.preventDefault());
    $('answer').addEventListener('input', () => { if (locked)
        $('answer').value = lastAnswer; });
    $('form').addEventListener('submit', ev => {
        ev.preventDefault();
        if (!active)
            return;
        if (expired()) {
            finish();
            return;
        }
        if (locked || !/^\d+$/.test($('answer').value.trim()))
            return;
        locked = true;
        lastAnswer = $('answer').value;
        const ok = Number(lastAnswer) === a * b;
        if (ok)
            g++;
        else
            e++;
        stats();
        $('question').innerHTML = `<span>${a} × ${b} =</span><span class="${ok ? 'ok' : 'bad'}">${a * b} ${ok ? '✓' : '✗'}</span>`;
        if (document.activeElement !== $('answer')) $('answer').focus({ preventScroll: true });
        $('check').setAttribute('aria-disabled', 'true');
        feedbackTimer = setTimeout(next, (mode === 'competition' ? competitionFeedback : practiceFeedback)[ok ? 'correct' : 'incorrect']);
    });
    document.addEventListener('visibilitychange', () => { if (active && mode === 'competition')
        tick(); });
    update();
}

export { active, seconds };
