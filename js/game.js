// game — Multiplicaciones
import { $ } from './dom.js?v=20261229.11';
import { show } from './navigation.js?v=20261229.11';
import { boxes, update, randomQuestion } from './tables.js?v=20261229.11';
import { finalGraph, celebration, titleColor } from './titles.js?v=20261229.11';
import { publishResult } from './ranking.js?v=20261229.11';
import { countdown, clockText, feedback as competitionFeedback } from './competition.js?v=20261229.11';
import { feedback as practiceFeedback } from './practice.js?v=20261229.11';
import { focusAnswer } from './viewport.js?v=20261229.11';
import { MISSION_DURATION, isRestrictedPlayer, isTrainingTestPlayer } from './config.js?v=20261229.11';
import { state } from './storage.js?v=20261229.11';
import { score, SCORE_VERSION } from './scoring.js?v=20261229.11';
let mode = 'practice', a, b, g = 0, e = 0, feedbackTimer, clockTimer, countdownTimer, deadline = 0, seconds = MISSION_DURATION, locked = false, active = false, selected = [], lastAnswer = '';
export function stop() { active = false; locked = true; clearTimeout(feedbackTimer); clearInterval(clockTimer); clearInterval(countdownTimer); }
function trainingTitle() {
    return isTrainingTestPlayer(state.current) ? '💪 Entrenamiento libre' : '💪 Entrenamiento';
}
function setup(m) {
    stop();
    if (isRestrictedPlayer(state.current)) { show('blocked-player'); return; }
    mode = m;
    $('setupTitle').textContent = m === 'competition' ? '🚀 Misión Especial' : trainingTitle();
    $('rankingHint').hidden = m !== 'competition';
    $('trainingHint').hidden = m === 'competition';
    show('setup');
    update();
}
function stats() {
    $('liveScore').textContent = score(g, selected);
    $('missionCorrect').textContent = g;
    $('good').textContent = g;
    $('bad').textContent = e;
    $('grade').textContent = (g + e ? 10 * g / (g + e) : 0).toFixed(1).replace('.', ',');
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
    $('clock').textContent = clockText(0);
    $('answer').blur();
    $('finalScore').textContent = score(g, selected);
    $('finalCorrect').textContent = g;
    $('finalMedal').textContent = celebration(g, seconds);
    $('finalMedal').style.color = titleColor(g, seconds);
    finalGraph(g, seconds);
    $('summary').textContent = `${g + e ? Math.round(100 * g / (g + e)) : 0}% de acierto`;
    $('resultTables').textContent = 'Tablas: ' + selected.join(', ');
    show('result');
    publishResult({ scoreVersion: SCORE_VERSION, duration: seconds, tables: [...selected], correct: g, errors: e, finishedAt: deadline });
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
    focusAnswer();
}
function start() {
    stop();
    if (isRestrictedPlayer(state.current)) { show('blocked-player'); return; }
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
    if (isRestrictedPlayer(state.current)) { show('blocked-player'); return; }
    if (!selected.length)
        return;
    g = e = 0;
    active = true;
    locked = false;
    show('game');
    $('gameTitle').textContent = mode === 'competition' ? '🚀 Misión Especial' : trainingTitle();
    $('change').textContent = mode === 'competition' ? 'Configurar Misión Especial' : 'Configurar Entrenamiento';
    $('clock').hidden = mode !== 'competition';
    $('medals').hidden = true;
    $('missionStats').hidden = mode !== 'competition';
    $('trainingStats').hidden = mode === 'competition';
    stats();
    if (mode === 'competition') {
        deadline = Date.now() + seconds * 1000;
        tick();
        clockTimer = setInterval(tick, 100);
    }
    next();
}
function openFreeTraining() { boxes().forEach(x => x.checked = false); setup('practice'); }
export function initGame() {
    $('practice').onclick = () => {
        if (isTrainingTestPlayer(state.current)) { stop(); show('training-menu'); }
        else openFreeTraining();
    };
    $('freeTraining').onclick = openFreeTraining;
    $('compete').onclick = () => { boxes().forEach(x => x.checked = false); setup('competition'); };
    $('change').onclick = () => setup(mode);
    $('options').onclick = () => setup('competition');
    $('start').onclick = () => { selected = boxes().filter(x => x.checked).map(x => Number(x.value)); start(); };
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
        focusAnswer();
        $('check').setAttribute('aria-disabled', 'true');
        feedbackTimer = setTimeout(next, (mode === 'competition' ? competitionFeedback : practiceFeedback)[ok ? 'correct' : 'incorrect']);
    });
    document.addEventListener('visibilitychange', () => { if (active && mode === 'competition')
        tick(); });
    update();
}

export { active, seconds };
