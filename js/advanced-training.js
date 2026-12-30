// Entrenamiento Avanzado: tres vueltas independientes y un único reloj.
// No guarda récords ni modifica la clasificación de Misión Especial.
import { $ } from './dom.js?v=20261230.8';
import { isRestrictedPlayer } from './config.js?v=20261230.8';
import { state, completeSession } from './storage.js?v=20261230.8';
import { show } from './navigation.js?v=20261230.8';
import { focusAnswer } from './viewport.js?v=20261230.8';
import { shuffledFactors } from './basic-training.js?v=20261230.8';
import { feedback } from './competition.js?v=20261230.8';

const DURATION=120, MAX_FAILURES=2, LAPS=3;
const FACTORS=Array.from({length:10},(_,i)=>i+1);
const allowed=()=>completeSession(state.current)&&!isRestrictedPlayer(state.current);
let table=null, orders=[], progress=[], lap=0, step=0;
let correct=0, failures=0, deadline=0, active=false, locked=true;
let clockTimer, feedbackTimer, lastAnswer='';

export function stopAdvanced() {
    active=false;
    locked=true;
    clearInterval(clockTimer);
    clearTimeout(feedbackTimer);
}
function setTable(n) {
    table=Number.isInteger(n)&&n>=1&&n<=10?n:null;
    $('advancedTables').querySelectorAll('button').forEach(button=>
        button.setAttribute('aria-pressed',String(Number(button.value)===table)));
    $('advancedStart').disabled=table===null;
}
export function openAdvanced(preselected=null) {
    if(!allowed())return;
    stopAdvanced();
    setTable(preselected);
    show('advanced-setup');
}
function renderProgress(target) {
    const rows=progress.map((marks,i)=>{
        const row=document.createElement('div');
        row.className='advanced-lap'+(active&&lap===i?' is-current':'');
        const label=document.createElement('span');
        label.className='advanced-lap-label';
        label.textContent='Vuelta '+(i+1);
        const track=document.createElement('div');
        track.className='advanced-track';
        track.setAttribute('role','img');
        track.setAttribute('aria-label',marks.filter(Boolean).length+' de 10 operaciones respondidas');
        marks.forEach((mark,j)=>{
            const cell=document.createElement('span');
            cell.className='advanced-cell'+(mark?' is-'+mark:'')+
                (active&&lap===i&&step===j&&!mark?' is-current':'');
            track.append(cell);
        });
        const count=document.createElement('strong');
        count.textContent=marks.filter(Boolean).length+'/10';
        row.append(label,track,count);
        return row;
    });
    $(target).replaceChildren(...rows);
}
function remaining() {
    return Math.max(0,Math.ceil((deadline-Date.now())/1000));
}
function updateClock() {
    if(!active)return;
    const left=remaining();
    $('advancedClock').textContent=left+' s';
    $('advancedClock').classList.toggle('urgent',left<=10);
    if(Date.now()>=deadline)finish('time');
}
function finish(reason) {
    if(!active)return;
    const elapsed=reason==='time'?DURATION:Math.min(DURATION,Math.max(0,DURATION-Math.floor((deadline-Date.now())/1000)));
    stopAdvanced();
    $('advancedAnswer').blur();
    $('advancedResultTitle').textContent=reason==='success'?'🎉 ¡Enhorabuena!':'¡Sigue entrenando!';
    $('advancedResultMessage').textContent=reason==='success'
        ? 'Has completado las 3 vueltas de la tabla del '+table+'.'
        : reason==='time'?'Se han acabado los 120 segundos. ¡Vuelve a intentarlo!'
        : 'Has cometido más de 2 fallos. ¡Vuelve a intentarlo!';
    $('advancedResultCorrect').textContent=correct;
    $('advancedResultFailures').textContent=failures;
    $('advancedResultTime').textContent=elapsed+' s';
    renderProgress('advancedResultProgress');
    show('advanced-result');
}
function renderQuestion() {
    if(!active)return;
    if(Date.now()>=deadline){finish('time');return;}
    $('advancedQuestion').textContent=table+' × '+orders[lap][step]+' = ?';
    $('advancedQuestion').classList.remove('ok','bad');
    $('advancedAnswer').value=lastAnswer='';
    $('advancedCheck').removeAttribute('aria-disabled');
    locked=false;
    renderProgress('advancedProgress');
    focusAnswer('advancedAnswer');
}
function next() {
    if(!active)return;
    step++;
    if(step===FACTORS.length){lap++;step=0;}
    renderQuestion();
}
function start() {
    if(!allowed()||table===null)return;
    stopAdvanced();
    orders=Array.from({length:LAPS},()=>shuffledFactors(FACTORS));
    progress=Array.from({length:LAPS},()=>FACTORS.map(()=>null));
    lap=step=correct=failures=0;
    $('advancedDescription').textContent='Tabla del '+table;
    $('advancedFailures').textContent='0/'+MAX_FAILURES;
    active=true;
    deadline=Date.now()+DURATION*1000;
    show('advanced-game');
    updateClock();
    clockTimer=setInterval(updateClock,100);
    renderQuestion();
}
function submit(event) {
    event.preventDefault();
    if(!active||!allowed()||locked)return;
    if(Date.now()>=deadline){finish('time');return;}
    const value=$('advancedAnswer').value.trim();
    if(!/^\d+$/.test(value))return;
    locked=true;
    lastAnswer=$('advancedAnswer').value;
    const factor=orders[lap][step], solution=table*factor;
    const ok=Number(value)===solution;
    if(ok)correct++;else failures++;
    progress[lap][step]=ok?'ok':'failed';
    $('advancedFailures').textContent=failures+'/'+MAX_FAILURES;
    $('advancedQuestion').textContent=table+' × '+factor+' = '+solution+(ok?' ✓':' ✗');
    $('advancedQuestion').classList.toggle('ok',ok);
    $('advancedQuestion').classList.toggle('bad',!ok);
    $('advancedCheck').setAttribute('aria-disabled','true');
    renderProgress('advancedProgress');
    // La última respuesta válida cuenta aunque después haya vencido el reloj.
    if(failures>MAX_FAILURES){finish('failures');return;}
    if(lap===LAPS-1&&step===FACTORS.length-1){finish('success');return;}
    focusAnswer('advancedAnswer');
    feedbackTimer=setTimeout(next,ok?feedback.correct:feedback.incorrect);
}
export function initAdvancedTraining() {
    for(const n of FACTORS){
        const button=document.createElement('button');
        button.type='button';
        button.value=String(n);
        button.textContent=n;
        button.setAttribute('aria-label','Tabla del '+n);
        button.setAttribute('aria-pressed','false');
        button.onclick=()=>setTable(n);
        $('advancedTables').append(button);
    }
    $('advancedTraining').onclick=()=>openAdvanced();
    $('advancedStart').onclick=$('advancedAgain').onclick=start;
    $('advancedBack').onclick=()=>show('training-menu');
    $('advancedConfigure').onclick=$('advancedResultConfigure').onclick=()=>openAdvanced(table);
    $('advancedCheck').addEventListener('pointerdown',event=>event.preventDefault());
    $('advancedAnswer').addEventListener('input',()=>{if(locked)$('advancedAnswer').value=lastAnswer;});
    $('advancedForm').addEventListener('submit',submit);
    document.addEventListener('visibilitychange',updateClock);
}
