// Entrenamiento Básico: cada bloque es una partida independiente.
// Los bloques cortos exigen una pasada perfecta; el final admite una incidencia.
import { $ } from './dom.js?v=20261230.3';
import { isRestrictedPlayer } from './config.js?v=20261230.3';
import { state, completeSession } from './storage.js?v=20261230.3';
import { show } from './navigation.js?v=20261230.3';
import { focusAnswer } from './viewport.js?v=20261230.3';
import { openTricks } from './tricks.js?v=20261230.3';

const BLOCKS = [1,2,3];
const blockName = block => block === 1 ? 'Del 1 al 5' : block === 2 ? 'Del 6 al 10' : 'Tabla completa';
export function buildBasicPhases(block) {
    if (block === 3) return [{ label:'Repaso final', factors:Array.from({length:10},(_,i)=>i+1), support:'none', random:false }];
    const first = block === 1 ? 1 : 6;
    const factors = Array.from({length:5},(_,i)=>first+i);
    return [
        {label:'Aprender', factors, support:'visible', random:false},
        {label:'Recordar', factors, support:'reveal', random:false},
        {label:'Memorizar', factors, support:'none', random:true}
    ];
}
export function shuffledFactors(factors) {
    // Fisher-Yates: todos los factores aparecen exactamente una vez.
    const result = [...factors];
    for (let i=result.length-1;i>0;i--) {
        const j=Math.floor(Math.random()*(i+1));
        [result[i],result[j]]=[result[j],result[i]];
    }
    return result;
}

let table = null, block = null, phases = [], marks = [], order = [], phaseIndex = 0, stepIndex = 0;
let phaseIssue = null, incidents = 0, reviewing = false, awaitingRetry = false, locked = false;
let lastAnswer = "", helpTimer, nextTimer, helpAt = 0;
export let basicActive = false;
const allowed = () => completeSession(state.current) && !isRestrictedPlayer(state.current);
const currentPhase = () => phases[phaseIndex];
const currentFactor = () => order[stepIndex];
const inGame = () => basicActive && allowed() && !$('basic-game').hidden;
const permittedIncidents = () => block === 3 ? 1 : 0;
const atLimit = () => incidents > permittedIncidents();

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
    if (resetSelection) { table = null; block = null; }
    $('basicTables').querySelectorAll('button').forEach(button =>
        button.setAttribute('aria-pressed',String(Number(button.value) === table)));
    $('basicBlocks').querySelectorAll('button').forEach(button =>
        button.setAttribute('aria-pressed',String(Number(button.value) === block)));
    $('basicStart').disabled = table === null || block === null;
    $('basicTricks').disabled = table === null;
    show('basic-setup');
}
function renderMarks(target, current = null) {
    const container = $(target);
    container.setAttribute('data-phase-count',String(phases.length));
    container.replaceChildren(...phases.map((phase,i)=>{
        const mark=marks[i];
        const node=document.createElement('div');
        node.className='basic-phase'+(mark?' is-'+mark:'')+(i===current?' is-current':'');
        node.setAttribute('role','listitem');
        node.setAttribute('aria-label',phase.label+': '+
            (mark==='ok'?'superada':mark==='failed'?'fallo':mark==='helped'?'con ayuda':'pendiente')+
            (i===current?', en curso':''));
        if(i===current)node.setAttribute('aria-current','step');
        const name=document.createElement('span');
        name.textContent=phase.label;
        const icon=document.createElement('strong');
        icon.textContent=mark==='ok'?'✓':mark==='failed'?'✗':mark==='helped'?'!':'·';
        node.append(name,icon);
        return node;
    }));
}

function start(review = false) {
    if (!allowed() || !Number.isInteger(table) || table<1 || table>10 || !BLOCKS.includes(block)) return;
    stopBasic();
    reviewing=review;
    phases=buildBasicPhases(block);
    marks=phases.map(()=>null);
    phaseIndex=incidents=0;
    phaseIssue=null;
    basicActive=true;
    $('basicTableDescription').textContent='Tabla del '+table+' - '+blockName(block)+(reviewing?' - Revisión':'');
    $('basicRetry').hidden=true;
    $('basicExercise').hidden=false;
    show('basic-game');
    beginPhase();
}
function beginPhase() {
    stepIndex=0;
    const phase=currentPhase();
    order=phase.random?shuffledFactors(phase.factors):[...phase.factors];
    renderStep();
}

function updateHelp() {
    if (!inGame() || locked || awaitingRetry || block!==3 || !helpAt) return;
    if (performance.now()<helpAt) {
        helpTimer=setTimeout(updateHelp,Math.ceil(helpAt-performance.now()));
        return;
    }
    $('basicHelp').hidden=false;
}
function showHelpResult() {
    $('basicHelp').hidden=true;
    $('basicHelpText').textContent=table+' × '+currentFactor()+' = '+table*currentFactor();
}
function renderSupport(revealCurrent = false) {
    const phase=currentPhase(),support=$('basicSupport');
    const visible=phase.support!=='none';
    support.hidden=!visible;
    $('basicExercise').classList.toggle('has-support',visible);
    support.replaceChildren();
    if (!visible) return;
    phase.factors.forEach((factor,i)=>{
        const row=document.createElement('div');
        const revealed=phase.support==='visible'||i<stepIndex||(revealCurrent&&i===stepIndex);
        row.className='basic-support-row'+(i===stepIndex?' is-current':'')+
            (phase.support==='reveal'&&i<stepIndex?' is-revealed':'');
        row.setAttribute('role','listitem');
        const expression=document.createElement('span');
        expression.textContent=table+' × '+factor+' =';
        const result=document.createElement('strong');
        result.textContent=revealed?table*factor:'?';
        row.append(expression,result);
        support.append(row);
    });
}
function renderPhaseLabel() {
    const phase=currentPhase();
    $('basicPhaseLabel').textContent=phase.label+' · '+(stepIndex+1)+'/'+order.length+
        (block===3?' · Incidencias: '+incidents+'/1':'');
}
function renderStep() {
    cancelTimers();
    if (!inGame() || awaitingRetry) return;
    renderMarks('basicPhases',phaseIndex);
    renderPhaseLabel();
    renderSupport();
    $('basicQuestion').textContent=table+' × '+currentFactor()+' = ?';
    $('basicQuestion').classList.remove('ok');
    $('basicQuestion').classList.remove('bad');
    $('basicHelp').hidden=true;
    $('basicHelpText').textContent='';
    $('basicAnswer').value='';
    lastAnswer='';
    $('basicCheck').removeAttribute('aria-disabled');
    locked=false;
    // La ayuda solicitada solo existe en el repaso de toda la tabla.
    if (block===3) {
        helpAt=performance.now()+10000;
        helpTimer=setTimeout(updateHelp,10000);
    }
    focusAnswer('basicAnswer');
}
function offerRetry() {
    if (!inGame() || awaitingRetry) return;
    cancelTimers();
    awaitingRetry=locked=true;
    $('basicAnswer').blur();
    $('basicExercise').hidden=true;
    $('basicRetry').hidden=false;
    $('basicRetryMessage').textContent=block===3
        ? 'Has acumulado dos incidencias. Repite la tabla completa desde el principio.'
        : 'Has cometido un fallo. Reinicia el bloque desde Aprender para volver a intentarlo.';
}
function advance() {
    if (!inGame() || awaitingRetry) return;
    if (atLimit()) { offerRetry(); return; }
    if (stepIndex+1<order.length) {
        stepIndex++;
        renderStep();
        return;
    }
    marks[phaseIndex]='ok';
    phaseIndex++;
    if (phaseIndex<phases.length) beginPhase();
    else finish();
}
function finish() {
    $('basicAnswer').blur();
    $('basicResultTitle').textContent=block===3?'🎉 ¡Tabla del '+table+' superada!':'🎉 ¡Bloque superado!';
    $('basicResultMessage').textContent=block===3
        ? (incidents===0?'Has completado toda la tabla sin fallos ni ayuda.':
            phaseIssue==='helped'?'Has superado la tabla completa con una ayuda.':'Has superado la tabla completa con un fallo.')
        : 'Has superado el bloque '+blockName(block).toLowerCase()+' sin fallos. ¡Sigue así!';
    $('basicResultCount').textContent=block===3?'Repaso final superado':'3 de 3 fases superadas';
    $('basicNextBlock').hidden=block===3;
    renderMarks('basicResultPhases');
    show('basic-result');
}

// Un fallo tiene prioridad sobre la ayuda. Cada incidencia consume margen.
function markIssue(issue) {
    incidents++;
    if (phaseIssue!=='failed') phaseIssue=issue;
    marks[phaseIndex]=phaseIssue;
    renderMarks('basicPhases',phaseIndex);
    renderPhaseLabel();
}
function revealHelp() {
    if (!inGame()||block!==3||locked||!helpAt||performance.now()<helpAt||$('basicHelp').hidden) return;
    markIssue('helped');
    helpAt=0;
    clearTimeout(helpTimer);
    showHelpResult();
    if (atLimit()) {
        locked=true;
        lastAnswer=$('basicAnswer').value;
        $('basicCheck').setAttribute('aria-disabled','true');
        nextTimer=setTimeout(offerRetry,5000);
    }
    focusAnswer('basicAnswer');
}
function submit(event) {
    event.preventDefault();
    if (!inGame()||locked||awaitingRetry) return;
    const answer=$('basicAnswer'),value=answer.value.trim();
    if (!/^\d+$/.test(value)) return;
    const correct=Number(value)===table*currentFactor();
    locked=true;
    cancelTimers();
    $('basicHelp').hidden=true;
    if (correct) $('basicHelpText').textContent='';
    else {
        markIssue('failed');
        showHelpResult();
    }
    renderSupport(true);
    const shown=correct?table*currentFactor():(value.length<=3?value:'?');
    $('basicQuestion').textContent=table+' × '+currentFactor()+' = '+shown+(correct?' ✓':' ✗');
    $('basicQuestion').classList.toggle('ok',correct);
    $('basicQuestion').classList.toggle('bad',!correct);
    $('basicCheck').setAttribute('aria-disabled','true');
    lastAnswer=answer.value;
    focusAnswer('basicAnswer');
    nextTimer=setTimeout(advance,correct?600:5000);
}

export function initBasicTraining() {
    for(let n=1;n<=10;n++){
        const button=document.createElement('button');
        button.type='button';
        button.value=String(n);
        button.textContent=n;
        button.setAttribute('aria-label','Tabla del '+n);
        button.setAttribute('aria-pressed','false');
        button.onclick=()=>{if(allowed()){table=n;configure();}};
        $('basicTables').append(button);
    }
    $('basicBlocks').querySelectorAll('button').forEach(button=>{
        button.onclick=()=>{if(allowed()){block=Number(button.value);configure();}};
    });
    $('basicTraining').onclick=()=>configure(true);
    $('basicBack').onclick=()=>show('training-menu');
    $('basicStart').onclick=$('basicRestart').onclick=$('basicAgain').onclick=()=>start();
    $('basicConfigure').onclick=$('basicResultConfigure').onclick=()=>configure();
    $('basicTricks').onclick=()=>{if(allowed()&&table!==null)openTricks(table,()=>configure());};
    $('basicNextBlock').onclick=()=>{if(allowed()&&block<3){block++;start();}};
    $('basicRetryButton').onclick=()=>{if(inGame()&&awaitingRetry)start(true);};
    $('basicHelp').onclick=revealHelp;
    for(const id of ['basicCheck','basicHelp'])$(id).addEventListener('pointerdown',event=>event.preventDefault());
    $('basicAnswer').addEventListener('input',()=>{if(locked)$('basicAnswer').value=lastAnswer;});
    $('basicForm').addEventListener('submit',submit);
    document.addEventListener('visibilitychange',updateHelp);
}
