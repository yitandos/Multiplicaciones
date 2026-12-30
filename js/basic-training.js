// Entrenamiento Básico: cada bloque es una partida independiente.
// Los bloques cortos exigen una pasada perfecta; el final admite un fallo y una ayuda.
import { $ } from './dom.js?v=20261230.8';
import { isRestrictedPlayer } from './config.js?v=20261230.8';
import { state, completeSession } from './storage.js?v=20261230.8';
import { show } from './navigation.js?v=20261230.8';
import { focusAnswer } from './viewport.js?v=20261230.8';
import { openAdvanced } from './advanced-training.js?v=20261230.8';
import { openTricks } from './tricks.js?v=20261230.8';

const BLOCKS = [1,2,3];
const blockName = block => block === 1 ? 'Del 1 al 5' : block === 2 ? 'Del 6 al 10' : 'Prueba';
const blockRange = block => block === 1 ? '×1 al ×5' : block === 2 ? '×6 al ×10' : 'Prueba';
export function buildBasicPhases(block) {
    if (block === 3) return [{ label:'Prueba', factors:Array.from({length:10},(_,i)=>i+1), support:'none', random:false }];
    const first = block === 1 ? 1 : 6;
    const factors = Array.from({length:5},(_,i)=>first+i);
    return [
        {label:'Memorizar', factors, support:'visible', random:false},
        {label:'Recordar', factors, support:'reveal', random:false},
        {label:'Practicar', factors, support:'practice', random:true}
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

// El progreso solo vive durante esta selección de tabla. No se guarda.
const emptyProgress = () => ({1:[null,null,null],2:[null,null,null],3:[null]});
let progress = emptyProgress();
let table = null, block = null, phases = [], marks = [], order = [], phaseIndex = 0, stepIndex = 0;
let phaseIssue = null, failures = 0, helps = 0, reviewing = false, awaitingRetry = false, locked = false;
let lastAnswer = "", helpTimer, nextTimer, helpAt = 0;
export let basicActive = false;
const allowed = () => completeSession(state.current) && !isRestrictedPlayer(state.current);
const currentPhase = () => phases[phaseIndex];
const currentFactor = () => order[stepIndex];
const inGame = () => basicActive && allowed() && !$('basic-game').hidden;
const atLimit = () => failures>(block===3?1:0);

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
    if (resetSelection) { table = null; block = null; progress = emptyProgress(); }
    $('basicTables').querySelectorAll('button').forEach(button =>
        button.setAttribute('aria-pressed',String(Number(button.value) === table)));
    show('basic-setup');
}
function selectBlock(selected) {
    if (!allowed() || !BLOCKS.includes(selected) || table===null) return;
    // Evitar reiniciar por error el bloque que ya se está resolviendo.
    // El reintento solo se ofrece al fallar, o después de completar un bloque.
    if (basicActive && selected===block && !awaitingRetry) return;
    block=selected;
    start();
}
function renderMarks(target, current = null) {
    const container=$(target);
    // Fila de selección: se conservan los colores de todos los bloques.
    const selector=document.createElement('div');
    selector.className='basic-block-selector';
    selector.setAttribute('role','group');
    selector.setAttribute('aria-label','Elegir bloque');
    BLOCKS.forEach(n=>{
        const completed=progress[n].every(mark=>mark==='ok');
        const selected=n===block;
        const button=document.createElement('button');
        button.type='button';
        button.value=String(n);
        button.className='basic-block-button'+(completed?' is-ok':'')+(selected?' is-current':'');
        button.setAttribute('aria-label',('Bloque '+n)+', '+blockName(n)+(completed?', superado':''));
        button.setAttribute('aria-pressed',String(selected));
        button.onclick=()=>selectBlock(n);
        const title=document.createElement('strong');
        title.textContent='Bloque '+n;
        const range=document.createElement('small');
        range.textContent=blockRange(n);
        button.append(title,range);
        selector.append(button);
    });
    const detail=document.createElement('div');
    detail.className='basic-block-detail';
    const heading=document.createElement('h3');
    heading.className='basic-block-title';
    heading.textContent=('Bloque '+block)+' - '+blockRange(block);
    detail.append(heading);
    const steps=document.createElement('div');
    steps.className='basic-block-steps'+(block===3?' single':'');
    steps.setAttribute('role','list');
    steps.setAttribute('aria-label','Fases del bloque seleccionado');
    buildBasicPhases(block).forEach((phase,i)=>{
        const mark=progress[block][i];
        const selected=basicActive&&i===current;
        const node=document.createElement('div');
        node.className='basic-phase'+(mark?' is-'+mark:'')+(selected?' is-current':'');
        node.setAttribute('role','listitem');
        node.setAttribute('aria-label',phase.label+': '+
            (mark==='ok'?'superada':mark==='failed'?'fallo':mark==='helped'?'con ayuda':'pendiente')+
            (selected?', en curso':''));
        if(selected)node.setAttribute('aria-current','step');
        node.textContent=phase.label;
        steps.append(node);
    });
    detail.append(steps);
    container.replaceChildren(selector,detail);
}
function start(review = false) {
    if (!allowed() || !Number.isInteger(table) || table<1 || table>10 || !BLOCKS.includes(block)) return;
    stopBasic();
    reviewing=review;
    phases=buildBasicPhases(block);
    // Cada intento reinicia las subetapas de este bloque, no los demás.
    progress[block]=phases.map(()=>null);
    marks=progress[block];
    phaseIndex=failures=helps=0;
    phaseIssue=null;
    basicActive=true;
    $('basicTableDescription').textContent='Tabla del '+table+(reviewing?' - Revisión':'');
    $('basicRetry').hidden=true;
    $('basicForm').hidden=false;
    $('basicTricks').disabled=false;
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
    if (!inGame() || locked || awaitingRetry || block!==3 || helps>0 || !helpAt) return;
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
function renderSupport(answered = null) {
    const phase=currentPhase(),support=$('basicSupport');
    const visible=phase.support!=='none';
    support.hidden=!visible;
    $('basicExercise').classList.toggle('has-support',visible);
    support.replaceChildren();
    if (!visible) return;
    // La tabla permanece ordenada aunque Practicar presente los factores al azar.
    const previous=new Set(order.slice(0,stepIndex));
    phase.factors.forEach(factor=>{
        const row=document.createElement('div');
        const active=factor===currentFactor();
        const done=previous.has(factor)||(active&&answered===true);
        const wrong=active&&answered===false;
        // Practicar nunca enseña resultados acertados; solo la corrección del fallo.
        const revealed=phase.support==='visible'||(phase.support==='reveal'&&(done||wrong))||wrong;
        row.className='basic-support-row'+(active?' is-current':'')+
            (done?' is-revealed':'')+(wrong?' is-incorrect':'');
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
    // La tabla y los indicadores de fase muestran el avance sin un contador.
    const label=$('basicPhaseLabel');
    label.hidden=block!==3;
    label.textContent=block===3?'Fallos: '+failures+'/1 - Ayudas: '+helps+'/1':'';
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
    $('basicHelpRow').hidden=block!==3;
    $('basicHelp').hidden=true;
    $('basicHelpText').textContent='';
    $('basicAnswer').value='';
    lastAnswer='';
    $('basicCheck').removeAttribute('aria-disabled');
    $('basicTricks').disabled=false;
    locked=false;
    // La ayuda solicitada solo existe en el repaso de toda la tabla.
    if (block===3 && helps===0) {
        helpAt=performance.now()+4000;
        helpTimer=setTimeout(updateHelp,4000);
    }
    focusAnswer('basicAnswer');
}
function offerRetry() {
    if (!inGame() || awaitingRetry) return;
    cancelTimers();
    awaitingRetry=locked=true;
    $('basicAnswer').blur();
    $('basicForm').hidden=true;
    $('basicRetry').hidden=false;
    $('basicTricks').disabled=false;
    $('basicRetryMessage').textContent=block===3
        ? 'Has cometido dos fallos. Aprende bien la tabla y vuelve a intentarlo.'
        : 'Has cometido un fallo. Aprende bien la tabla y vuelve a intentarlo.';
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
// Avanzar al siguiente bloque pendiente, sin repetir los que ya están verdes.
function nextAvailableBlock() {
    return [...BLOCKS.filter(n=>n>block), ...BLOCKS.filter(n=>n<block)]
        .find(n=>!progress[n].every(mark=>mark==='ok')) ?? null;
}
function goToNextBlock() {
    if (!allowed() || $('basic-result').hidden || block===3) return;
    const next=nextAvailableBlock();
    if (next!==null) selectBlock(next);
}
function finish() {
    $('basicAnswer').blur();
    const final=block===3;
    const next=final?null:nextAvailableBlock();
    $('basicResultTitle').textContent=final?'🎉 ¡Enhorabuena!':'🎉 ¡Bloque superado!';
    $('basicResultMessage').textContent=final
        ? 'Has superado la prueba de la tabla del '+table+'.'+(failures||helps
            ? ' Con '+(failures?'un fallo':'')+(failures&&helps?' y ':'')+(helps?'una ayuda':'')+'.'
            : ' ¡Sin fallos ni ayuda!')
        : 'Has superado el bloque '+block+' sin fallos.';
    $('basicResultCount').textContent=final?'Prueba superada':'3 de 3 fases superadas';
    $('basicNextBlock').hidden=next===null;
    $('basicNextBlock').textContent=next===null?'Siguiente bloque':'Siguiente - Bloque '+next;
    $('basicAutoNext').hidden=next===null;
    $('basicAutoNext').textContent=next===null?'':'El siguiente bloque empezará en 5 segundos.';
    $('basicAgain').textContent=final?'Repetir':'Repetir bloque';
    $('basicGoAdvanced').hidden=!final;
    $('basicResultConfigure').hidden=final;
    show('basic-result');
    renderMarks('basicResultPhases');
    if(next!==null) nextTimer=setTimeout(goToNextBlock,5000);
}

// Los dos márgenes del repaso final son independientes; el rojo prevalece.
function markIssue(issue) {
    if(issue==='failed') failures++;
    else helps++;
    if (phaseIssue!=='failed') phaseIssue=issue;
    marks[phaseIndex]=phaseIssue;
    renderMarks('basicPhases',phaseIndex);
    renderPhaseLabel();
}
function revealHelp() {
    if (!inGame()||block!==3||helps>0||locked||!helpAt||performance.now()<helpAt||$('basicHelp').hidden) return;
    markIssue('helped');
    helpAt=0;
    clearTimeout(helpTimer);
    showHelpResult();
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
        if(block===3)showHelpResult();
    }
    renderSupport(correct);
    const shown=correct?table*currentFactor():(value.length<=3?value:'?');
    $('basicQuestion').textContent=table+' × '+currentFactor()+' = '+shown+(correct?' ✓':' ✗');
    $('basicQuestion').classList.toggle('ok',correct);
    $('basicQuestion').classList.toggle('bad',!correct);
    $('basicCheck').setAttribute('aria-disabled','true');
    $('basicTricks').disabled=true;
    lastAnswer=answer.value;
    if (!correct && atLimit()) { offerRetry(); return; }
    focusAnswer('basicAnswer');
    nextTimer=setTimeout(advance,correct?600:5000);
}

// Consultar trucos pausa el intento; volver conserva el bloque, pregunta y respuesta.
function openBasicTricks() {
    if(!inGame() || (locked && !awaitingRetry)) return;
    const wasRetry=awaitingRetry;
    const answer=$('basicAnswer').value;
    const visibleHelp=$('basicHelpText').textContent;
    const wasHelpVisible=!$('basicHelp').hidden;
    const remainingHelp=helpAt ? Math.max(0,helpAt-performance.now()) : 0;
    openTricks(table,()=>{
        if(!allowed())return;
        basicActive=true;
        show('basic-game');
        if(wasRetry) {
            if(block===3&&visibleHelp)showHelpResult();
            offerRetry(); return;
        }
        renderStep();
        $('basicAnswer').value=answer;
        // La ayuda ya solicitada no se contabiliza de nuevo por volver de Trucos.
        if(block===3&&visibleHelp) {
            cancelTimers();
            showHelpResult();
        } else if(block===3&&helps===0&&(wasHelpVisible||remainingHelp>0)) {
            cancelTimers();
            helpAt=Math.max(1,performance.now()+remainingHelp);
            if(wasHelpVisible) $('basicHelp').hidden=false;
            else helpTimer=setTimeout(updateHelp,remainingHelp);
        }
    });
}

export function initBasicTraining() {
    for(let n=1;n<=10;n++){
        const button=document.createElement('button');
        button.type='button';
        button.value=String(n);
        button.textContent=n;
        button.setAttribute('aria-label','Tabla del '+n);
        button.setAttribute('aria-pressed','false');
        button.onclick=()=>{if(allowed()){table=n;block=1;progress=emptyProgress();start();}};
        $('basicTables').append(button);
    }
    $('basicTraining').onclick=()=>configure(true);
    $('basicBack').onclick=()=>show('training-menu');
    $('basicAgain').onclick=()=>start();
    $('basicGoAdvanced').onclick=()=>openAdvanced(table);
    $('basicConfigure').onclick=$('basicResultConfigure').onclick=()=>configure();
    $('basicTricks').onclick=openBasicTricks;
    $('basicNextBlock').onclick=goToNextBlock;
    $('basicRetryButton').onclick=()=>{if(inGame()&&awaitingRetry)start(true);};
    $('basicHelp').onclick=revealHelp;
    for(const id of ['basicCheck','basicHelp'])$(id).addEventListener('pointerdown',event=>event.preventDefault());
    $('basicAnswer').addEventListener('input',()=>{if(locked)$('basicAnswer').value=lastAnswer;});
    $('basicForm').addEventListener('submit',submit);
    document.addEventListener('visibilitychange',updateHelp);
}
