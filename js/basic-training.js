// Entrenamiento básico: dos bloques secuenciales y un repaso completo.
// Cada subfase es independiente y solo se supera sin ayuda ni fallos.
import { $ } from './dom.js?v=20261230.2';
import { isRestrictedPlayer } from './config.js?v=20261230.2';
import { state, completeSession } from './storage.js?v=20261230.2';
import { show } from './navigation.js?v=20261230.2';
import { focusAnswer } from './viewport.js?v=20261230.2';

export function buildBasicPhases() {
    const phases = [];
    for (const [block, first] of [[1,1],[2,6]]) {
        const factors = Array.from({ length:5 }, (_, i) => first+i);
        const range = 'Del ' + first + ' al ' + (first+4);
        for (const [i, label, support] of [[1,'Aprender','visible'],[2,'Recordar','reveal'],[3,'Memorizar','none']])
            phases.push({ block, number:i, label, range, factors, support, limit:i === 3 ? 2 : Infinity });
    }
    phases.push({ block:3, number:1, label:'Tabla completa', range:'Del 1 al 10',
        factors:Array.from({ length:10 }, (_, i) => i+1), support:'none', limit:Infinity });
    return phases;
}
const phases = buildBasicPhases();
let table = null, marks = [], phaseIndex = 0, stepIndex = 0;
let phaseIssue = null, incidents = 0, reviewing = false, awaitingRetry = false, locked = false;
let lastAnswer = "", helpTimer, nextTimer, helpAt = 0;
export let basicActive = false;
const allowed = () => completeSession(state.current) && !isRestrictedPlayer(state.current);
const currentPhase = () => phases[phaseIndex];
const currentFactor = () => currentPhase().factors[stepIndex];
const inGame = () => basicActive && allowed() && !$('basic-game').hidden;
const atLimit = () => incidents >= currentPhase().limit;

function cancelTimers() {
    clearTimeout(helpTimer);
    clearTimeout(nextTimer);
    helpAt = 0;
}
export function stopBasic() {
    cancelTimers();
    basicActive = false;
    locked = true;
    awaitingRetry = false;
    $('basicHelp').hidden = true;
    $('basicHelpText').textContent = '';
}
function configure(resetSelection = false) {
    if (!allowed()) return;
    if (resetSelection) table = null;
    $('basicTables').querySelectorAll('button').forEach(button =>
        button.setAttribute('aria-pressed', String(Number(button.value) === table)));
    $('basicStart').disabled = table === null;
    show('basic-setup');
}

function renderMarks(target, current = null) {
    $(target).replaceChildren(...phases.map((phase, i) => {
        const mark = marks[i];
        const node = document.createElement('div');
        node.className = 'basic-phase' + (mark ? ' is-' + mark : '') + (i === current ? ' is-current' : '');
        if (phase.number === 1 && i > 0) node.classList.add('new-block');
        node.setAttribute('role','listitem');
        const label = phase.block === 3 ? 'Repaso final' : phase.range + ', ' + phase.label;
        node.setAttribute('aria-label', label + ': ' +
            (mark === 'ok' ? 'superada' : mark === 'failed' ? 'fallo, pendiente de repetir' :
                mark === 'helped' ? 'con ayuda, pendiente de repetir' : 'pendiente') +
            (i === current ? ', en curso' : ''));
        if (i === current) node.setAttribute('aria-current','step');
        const number = document.createElement('span');
        number.textContent = phase.block === 3 ? 'Final' : phase.block + '.' + phase.number;
        const icon = document.createElement('strong');
        icon.textContent = mark === 'ok' ? '✓' : mark === 'failed' ? '✗' : mark === 'helped' ? '!' : '·';
        node.append(number, icon);
        return node;
    }));
}

function start() {
    if (!allowed() || !Number.isInteger(table) || table < 1 || table > 10) return;
    stopBasic();
    marks = phases.map(() => null);
    phaseIndex = 0;
    basicActive = true;
    show('basic-game');
    beginPhase();
}
function beginPhase() {
    reviewing = marks[phaseIndex] === 'helped' || marks[phaseIndex] === 'failed';
    stepIndex = incidents = 0;
    phaseIssue = null;
    awaitingRetry = false;
    $('basicRetry').hidden = true;
    $('basicExercise').hidden = false;
    $('basicTableDescription').textContent = 'Tabla del ' + table + (reviewing ? ' - Revisión' : '');
    renderStep();
}

function updateHelp() {
    if (!inGame() || locked || awaitingRetry || !helpAt) return;
    if (performance.now() < helpAt) {
        helpTimer = setTimeout(updateHelp, Math.ceil(helpAt - performance.now()));
        return;
    }
    $('basicHelp').hidden = false;
}
function showHelpResult() {
    $('basicHelp').hidden = true;
    $('basicHelpText').textContent = table + ' × ' + currentFactor() + ' = ' + table * currentFactor();
}
function renderSupport(revealCurrent = false) {
    const phase = currentPhase(), support = $('basicSupport');
    const visible = phase.support !== 'none';
    support.hidden = !visible;
    $('basicExercise').classList.toggle('has-support', visible);
    support.replaceChildren();
    if (!visible) return;
    phase.factors.forEach((factor,i) => {
        const row = document.createElement('div');
        const revealed = phase.support === 'visible' || i < stepIndex || (revealCurrent && i === stepIndex);
        row.className = 'basic-support-row' + (i === stepIndex ? ' is-current' : '') +
            (phase.support === 'reveal' && i < stepIndex ? ' is-revealed' : '');
        row.setAttribute('role','listitem');
        const expression = document.createElement('span');
        expression.textContent = table + ' × ' + factor + ' =';
        const result = document.createElement('strong');
        result.textContent = revealed ? table * factor : '?';
        row.append(expression, result);
        support.append(row);
    });
}
function renderPhaseLabel() {
    const phase = currentPhase();
    $('basicPhaseLabel').textContent = phase.range + ' · ' + phase.label +
        ' · ' + (stepIndex+1) + '/' + phase.factors.length +
        (Number.isFinite(phase.limit) ? ' · ' + incidents + '/' + phase.limit + ' incidencias' : '');
}
function renderStep() {
    cancelTimers();
    if (!inGame() || awaitingRetry) return;
    const phase = currentPhase(), factor = currentFactor();
    renderMarks('basicPhases', phaseIndex);
    renderPhaseLabel();
    renderSupport();
    $('basicQuestion').textContent = table + ' × ' + factor + ' = ?';
    $('basicQuestion').classList.remove('ok');
    $('basicQuestion').classList.remove('bad');
    $('basicHelp').hidden = true;
    $('basicHelpText').textContent = '';
    $('basicAnswer').value = '';
    lastAnswer = '';
    $('basicCheck').removeAttribute('aria-disabled');
    locked = false;
    // La tabla visible es parte del aprendizaje, no una ayuda solicitada.
    if (phase.support !== 'visible') {
        helpAt = performance.now() + 10000;
        helpTimer = setTimeout(updateHelp, 10000);
    }
    focusAnswer('basicAnswer');
}
function offerRetry() {
    if (!inGame() || awaitingRetry) return;
    cancelTimers();
    awaitingRetry = locked = true;
    $('basicAnswer').blur();
    $('basicExercise').hidden = true;
    $('basicRetry').hidden = false;
    $('basicRetryMessage').textContent = (atLimit() ? 'Has llegado al límite de dos incidencias. ' :
        phaseIssue === 'failed' ? 'Has tenido algún fallo. ' : 'Has pedido ayuda. ') +
        'Repite esta fase desde el principio sin fallos ni ayuda.';
}
function advance() {
    if (!inGame() || awaitingRetry) return;
    if (atLimit()) { offerRetry(); return; }
    if (stepIndex + 1 < currentPhase().factors.length) {
        stepIndex++;
        renderStep();
        return;
    }
    if (phaseIssue) { offerRetry(); return; }
    marks[phaseIndex] = 'ok';
    phaseIndex++;
    if (phaseIndex < phases.length) beginPhase();
    else finish();
}
function finish() {
    $('basicAnswer').blur();
    $('basicResultTitle').textContent = '🎉 ¡Tabla del ' + table + ' superada!';
    $('basicResultMessage').textContent = 'Has completado las dos etapas y el repaso final sin fallos ni pedir ayuda.';
    $('basicResultCount').textContent = phases.length + ' de ' + phases.length + ' fases superadas';
    renderMarks('basicResultPhases');
    show('basic-result');
}

// Un fallo tiene prioridad sobre el amarillo de esta misma pasada.
// La ayuda y el fallo cuentan cada uno como una incidencia.
function markIssue(issue) {
    incidents++;
    if (phaseIssue !== 'failed') phaseIssue = issue;
    marks[phaseIndex] = phaseIssue;
    renderMarks('basicPhases', phaseIndex);
    renderPhaseLabel();
}
function revealHelp() {
    if (!inGame() || locked || !helpAt || performance.now() < helpAt || $('basicHelp').hidden) return;
    markIssue('helped');
    helpAt = 0;
    clearTimeout(helpTimer);
    showHelpResult();
    renderSupport(true);
    if (atLimit()) {
        // La segunda incidencia revela el resultado antes de cerrar el intento.
        locked = true;
        lastAnswer = $('basicAnswer').value;
        $('basicCheck').setAttribute('aria-disabled','true');
        nextTimer = setTimeout(offerRetry, 5000);
    }
    focusAnswer('basicAnswer');
}
function submit(event) {
    event.preventDefault();
    if (!inGame() || locked || awaitingRetry) return;
    const answer = $('basicAnswer'), value = answer.value.trim();
    if (!/^\d+$/.test(value)) return;
    const correct = Number(value) === table * currentFactor();
    locked = true;
    cancelTimers();
    $('basicHelp').hidden = true;
    if (correct) $('basicHelpText').textContent = '';
    else {
        markIssue('failed');
        showHelpResult();
    }
    renderSupport(true);
    const shown = correct ? table * currentFactor() : (value.length <= 3 ? value : '?');
    $('basicQuestion').textContent = table + ' × ' + currentFactor() + ' = ' + shown + (correct ? ' ✓' : ' ✗');
    $('basicQuestion').classList.toggle('ok', correct);
    $('basicQuestion').classList.toggle('bad', !correct);
    $('basicCheck').setAttribute('aria-disabled','true');
    lastAnswer = answer.value;
    focusAnswer('basicAnswer');
    nextTimer = setTimeout(advance, correct ? 600 : 5000);
}

export function initBasicTraining() {
    for (let n = 1; n <= 10; n++) {
        const button = document.createElement('button');
        button.type = 'button';
        button.value = String(n);
        button.textContent = n;
        button.setAttribute('aria-label','Tabla del ' + n);
        button.setAttribute('aria-pressed','false');
        button.onclick = () => { if (allowed()) { table = n; configure(); } };
        $('basicTables').append(button);
    }
    $('basicTraining').onclick = () => configure(true);
    $('basicBack').onclick = () => show('training-menu');
    $('basicStart').onclick = start;
    $('basicRestart').onclick = $('basicAgain').onclick = start;
    $('basicConfigure').onclick = $('basicResultConfigure').onclick = () => configure();
    $('basicRetryButton').onclick = () => { if (inGame() && awaitingRetry) beginPhase(); };
    $('basicHelp').onclick = revealHelp;
    for (const id of ['basicCheck','basicHelp']) $(id).addEventListener('pointerdown', event => event.preventDefault());
    $('basicAnswer').addEventListener('input', () => { if (locked) $('basicAnswer').value = lastAnswer; });
    $('basicForm').addEventListener('submit', submit);
    document.addEventListener('visibilitychange', updateHelp);
}
