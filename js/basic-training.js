// Entrenamiento básico. Piloto local para el ID interno reservado de prueba.
import { $ } from './dom.js?v=20261229.8';
import { isTrainingTestPlayer, isRestrictedPlayer } from './config.js?v=20261229.8';
import { state, completeSession } from './storage.js?v=20261229.8';
import { show } from './navigation.js?v=20261229.8';
import { focusAnswer } from './viewport.js?v=20261229.8';

// 9 fases de aprendizaje y una de repaso completo. La introducción no cuenta
// como una pregunta: se muestra el resultado y después se pregunta sin él.
export function buildBasicPhases() {
    const phases = [];
    for (let n = 2; n <= 10; n++) {
        const first = n === 2 ? 0 : Math.max(1, n - 3);
        const steps = [];
        for (let b = first; b < n; b++) steps.push({ b, example:false });
        steps.push({ b:n, example:true }, { b:n, example:false });
        phases.push(steps);
    }
    phases.push(Array.from({ length:11 }, (_, b) => ({ b, example:false })));
    return phases;
}
const phases = buildBasicPhases();
let table = null, queue = [], marks = [], phaseIndex = 0, stepIndex = 0;
let phaseFailed = false, reviewing = false, locked = false, lastAnswer = "";
let helpTimer, nextTimer, helpAt = 0;
export let basicActive = false;
const allowed = () => isTrainingTestPlayer(state.current) && completeSession(state.current) && !isRestrictedPlayer(state.current);
const currentPhase = () => queue[phaseIndex];
const currentStep = () => phases[currentPhase()]?.[stepIndex];
const inGame = () => basicActive && allowed() && !$('basic-game').hidden;
const remaining = () => marks.flatMap((mark, i) => mark === 'failed' ? [i] : []);

function cancelTimers() {
    clearTimeout(helpTimer);
    clearTimeout(nextTimer);
    helpAt = 0;
}
export function stopBasic() {
    cancelTimers();
    basicActive = false;
    locked = true;
    $('basicHelp').hidden = true;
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
    $(target).replaceChildren(...phases.map((_, i) => {
        const mark = marks[i];
        const node = document.createElement('div');
        node.className = 'basic-phase' + (mark ? ' is-' + mark : '') + (i === current ? ' is-current' : '');
        node.setAttribute('role','listitem');
        node.setAttribute('aria-label', 'Fase ' + (i + 1) + ': ' +
            (mark === 'ok' ? 'superada' : mark === 'failed' ? 'pendiente de repaso' : 'pendiente') +
            (i === current ? ', en curso' : ''));
        if (i === current) node.setAttribute('aria-current','step');
        const number = document.createElement('span');
        number.textContent = i + 1;
        const icon = document.createElement('strong');
        icon.textContent = mark === 'ok' ? '✓' : mark === 'failed' ? '✗' : '·';
        node.append(number, icon);
        return node;
    }));
}

function start(review = false) {
    if (!allowed() || !Number.isInteger(table) || table < 1 || table > 10) return;
    stopBasic();
    reviewing = review;
    if (!review) marks = phases.map(() => null);
    queue = review ? remaining() : phases.map((_, i) => i);
    if (!queue.length) return;
    phaseIndex = stepIndex = 0;
    phaseFailed = locked = false;
    basicActive = true;
    $('basicTitle').textContent = '📘 Entrenamiento básico · Tabla del ' + table;
    show('basic-game');
    renderStep();
}

function updateHelp() {
    if (!inGame() || locked || currentStep()?.example || !helpAt) return;
    if (performance.now() < helpAt) {
        helpTimer = setTimeout(updateHelp, Math.ceil(helpAt - performance.now()));
        return;
    }
    $('basicHelp').hidden = false;
}
function renderStep() {
    cancelTimers();
    if (!inGame()) return;
    const phase = currentPhase(), step = currentStep();
    renderMarks('basicPhases', phase);
    $('basicPhaseLabel').textContent = (reviewing ? 'Repaso · ' : '') +
        'Fase ' + (phase + 1) + ' de ' + phases.length +
        (phase === 9 ? ' · Tabla completa' : '');
    $('basicQuestion').textContent = table + ' × ' + step.b + ' = ' + (step.example ? table * step.b : '?');
    $('basicQuestion').classList.toggle('ok', step.example);
    $('basicFeedback').textContent = '';
    $('basicFeedback').className = 'basic-status';
    $('basicHelp').hidden = true;
    $('basicExampleHint').hidden = !step.example;
    $('basicContinue').hidden = !step.example;
    $('basicForm').hidden = step.example;
    $('basicAnswer').value = '';
    lastAnswer = '';
    $('basicCheck').removeAttribute('aria-disabled');
    locked = false;
    if (!step.example) {
        helpAt = performance.now() + 10000;
        helpTimer = setTimeout(updateHelp, 10000);
        focusAnswer('basicAnswer');
    } else {
        $('basicAnswer').blur();
    }
}
function advance() {
    if (!inGame()) return;
    stepIndex++;
    if (stepIndex < phases[currentPhase()].length) { renderStep(); return; }
    marks[currentPhase()] = phaseFailed ? 'failed' : 'ok';
    phaseIndex++;
    stepIndex = 0;
    phaseFailed = false;
    if (phaseIndex < queue.length) renderStep();
    else finish();
}
function finish() {
    const pending = remaining().length;
    $('basicAnswer').blur();
    $('basicResultTitle').textContent = pending ? '¡Vamos a repasar!' : '🎉 ¡Tabla del ' + table + ' superada!';
    $('basicResultMessage').textContent = pending ?
        'Repite las fases marcadas con ✗ hasta responderlas sin fallos ni ayuda.' :
        'Has completado las 10 fases sin fallos ni ayuda en el último intento.';
    $('basicResultCount').textContent = (phases.length - pending) + ' de ' + phases.length + ' fases superadas';
    renderMarks('basicResultPhases');
    $('basicReview').hidden = pending === 0;
    show('basic-result');
}

function revealHelp() {
    if (!inGame() || locked || !helpAt || performance.now() < helpAt || $('basicHelp').hidden) return;
    phaseFailed = true;
    $('basicFeedback').className = 'basic-status ok';
    $('basicFeedback').textContent = 'Ayuda: ' + table + ' × ' + currentStep().b + ' = ' + table * currentStep().b;
    focusAnswer('basicAnswer');
}
function submit(event) {
    event.preventDefault();
    if (!inGame() || locked || currentStep().example) return;
    const answer = $('basicAnswer'), value = answer.value.trim();
    if (!/^\d+$/.test(value)) return;
    if (Number(value) !== table * currentStep().b) {
        phaseFailed = true;
        $('basicFeedback').className = 'basic-status bad';
        $('basicFeedback').textContent = '✗ Inténtalo otra vez.';
        answer.value = '';
        focusAnswer('basicAnswer');
        return;
    }
    locked = true;
    cancelTimers();
    $('basicHelp').hidden = true;
    $('basicQuestion').textContent = table + ' × ' + currentStep().b + ' = ' + table * currentStep().b + ' ✓';
    $('basicQuestion').classList.add('ok');
    $('basicFeedback').textContent = '¡Correcto!';
    $('basicFeedback').className = 'basic-status ok';
    $('basicCheck').setAttribute('aria-disabled','true');
    lastAnswer = answer.value;
    nextTimer = setTimeout(advance, 600);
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
    $('basicStart').onclick = () => start();
    $('basicRestart').onclick = $('basicAgain').onclick = () => start();
    $('basicConfigure').onclick = $('basicResultConfigure').onclick = () => configure();
    $('basicReview').onclick = () => start(true);
    $('basicContinue').onclick = () => { if (inGame() && currentStep().example) advance(); };
    $('basicHelp').onclick = revealHelp;
    for (const id of ['basicCheck','basicHelp']) $(id).addEventListener('pointerdown', event => event.preventDefault());
    $('basicAnswer').addEventListener('input', () => { if (locked) $('basicAnswer').value = lastAnswer; });
    $('basicForm').addEventListener('submit', submit);
    document.addEventListener('visibilitychange', updateHelp);
}
