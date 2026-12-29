// Ranking, resultado y sincronización de misiones pendientes.
import { $ } from './dom.js?v=20261229.10';
import { show } from './navigation.js?v=20261229.10';
import { refreshScroll } from './scroll-ui.js?v=20261229.10';
import { player, requestReidentification } from './players.js?v=20261229.10';
import { state } from './storage.js?v=20261229.10';
import { periods, PERIOD_ORDER, RANK_ORDER, TIMEZONE, GROUPS, MISSION_DURATION, MISSION_VERSION, groupLabel, isRestrictedPlayer } from './config.js?v=20261229.10';
import { rankPeriodLabel, keys } from './periods.js?v=20261229.10';
import { SCORE_VERSION, score } from './scoring.js?v=20261229.10';
import { fetchRankings, submitResult, newSubmissionId } from './api.js?v=20261229.10';
import { refreshPersonalRecords } from './records.js?v=20261229.10';
import { keepMission, pendingMissions, removeMission, isVolatile } from './pending.js?v=20261229.10';

let resultId=null, syncing=null;
const blocked=new Map(); // Token rechazado: no insistir hasta que se identifique otra vez.
const online=()=>typeof navigator==='undefined'||navigator.onLine!==false;
const sameIdentity=(a,b)=>typeof a==='string'&&typeof b==='string'&&(a.startsWith('v3.')===b.startsWith('v3.'));
function isCurrent(entry) {
    const p=player();
    return resultId===entry.data.submissionId && !$('result').hidden && p && String(p.id)===String(entry.data.playerId) &&
        sameIdentity(p.sessionToken,entry.data.sessionToken);
}

function clearStanding() {
    $('rankCelebration').hidden=true;
    $('recordCelebration').hidden=true;
    $('rankingCelebration').hidden=true;
    $('rankCelebrationPlaces').replaceChildren();
    $('recordCelebrationPlaces').replaceChildren();
    $('rankCongratulations').textContent='';
    $('testRankingNotice').hidden=true;
    $('missionStanding').hidden=true;
    $('missionStanding').replaceChildren();
}
function pendingStatus(entry, text='') {
    if(!isCurrent(entry)) return;
    $('personalResult').textContent=isVolatile(entry.data.submissionId)
        ? 'No se pudo guardar en el dispositivo. No cierres el juego hasta sincronizar la misión.'
        : 'Partida guardada. Se sincronizará cuando vuelva la conexión.';
    $('globalResult').textContent=text;
    $('retrySave').hidden=false;
    $('retrySave').disabled=false;
}
function updatePendingNotice() {
    const entries=pendingMissions().filter(e=>!isRestrictedPlayer(e.data.playerId)), n=entries.length;
    $('offlineStatus').hidden=!n;
    $('offlineStatus').textContent=n
        ? (entries.some(e=>isVolatile(e.data.submissionId))?'No cierres el juego: ': '')+
            n+(n===1?' misión pendiente de sincronizar.':' misiones pendientes de sincronizar.')
        : '';
}
export function publishResult(result) {
    const p=player();
    if(!p || isRestrictedPlayer(p.id)) return;
    const entry={
        data:{playerId:p.id,sessionToken:p.sessionToken,...result,finishedAt:result.finishedAt??Date.now(),submissionId:newSubmissionId()},
        name:p.name,
        group:GROUPS.slice(1).includes(p.group)?p.group:null
    };
    resultId=entry.data.submissionId;
    clearStanding();
    keepMission(entry);
    $('retrySave').hidden=true;
    $('retrySave').disabled=true;
    $('personalResult').textContent='Guardando récord personal…';
    $('globalResult').textContent='Consultando ranking…';
    updatePendingNotice();
    if(!online()) pendingStatus(entry);
    return syncPendingMissions(false,true);
}
function validResponse(out,data) {
    const ranks=PERIOD_ORDER;
    return out?.ok&&out.scoreVersion===SCORE_VERSION&&out.missionVersion===MISSION_VERSION&&
        out.submissionId===data.submissionId&&out.score===score(data.correct,data.tables)&&
        out.personal&&out.results&&out.recordScores&&ranks.every(id=>
            Number.isSafeInteger(out.recordScores[id])&&out.recordScores[id]>=0&&typeof out.personal[id]==='boolean'&&
            typeof out.results[id]?.position==='number'&&typeof out.results[id]?.classified==='boolean'&&typeof out.results[id]?.updated==='boolean');
}
function refreshEntrySession(entry) {
    const session=state.sessions[String(entry.data.playerId)];
    // Una ID reutilizada utiliza v3: jamás asociar la cola antigua v2 al nuevo jugador.
    if(session?.sessionToken!==entry.data.sessionToken&&sameIdentity(session?.sessionToken,entry.data.sessionToken)) {
        entry.data.sessionToken=session.sessionToken;
        keepMission(entry);
    }
}
async function syncQueue(force=false) {
    // Procesar en orden de fecha, incluyendo otros jugadores conocidos.
    for(const entry of pendingMissions()) {
        const {data}=entry;
        // Conservar las partidas de un perfil en revisión hasta su desbloqueo.
        if(isRestrictedPlayer(data.playerId)) continue;
        if(!online()) { pendingStatus(entry); break; }
        refreshEntrySession(entry);
        if(!force&&blocked.get(data.submissionId)===data.sessionToken) continue;
        if(isCurrent(entry)) {
            $('personalResult').textContent='Sincronizando récord personal…';
            $('globalResult').textContent='Consultando ranking…';
            $('retrySave').disabled=true;
        }
        try {
            const out=await submitResult(data);
            if(out?.code==='SESSION_INVALID') {
                blocked.set(data.submissionId,data.sessionToken);
                pendingStatus(entry,'Identifícate de nuevo para sincronizar esta misión.');
                if(force&&isCurrent(entry)) requestReidentification(player(),'result','Vuelve a introducir tu ID para guardar la misión.');
                continue;
            }
            if(!validResponse(out,data)) {
                pendingStatus(entry,'Pendiente: '+(out?.error||'Actualiza Apps Script para sincronizar las misiones.'));
                // Otro jugador puede tener una misión válida; el registro no se borra.
                continue;
            }
            blocked.delete(data.submissionId);
            removeMission(data.submissionId);
            refreshPersonalRecords(data.playerId);
            invalidateRankings();
            if(isCurrent(entry)) {
                renderStanding(out);
                renderCelebration(out,entry.name);
                $('personalResult').textContent='';
                $('globalResult').textContent='';
                $('retrySave').hidden=true;
                $('retrySave').disabled=true;
            }
        } catch(error) {
            pendingStatus(entry,'No se pudo confirmar todavía. Se reintentará automáticamente.');
            console.warn('Sincronización pendiente:',error);
            break;
        } finally { updatePendingNotice(); }
    }
}
export function syncPendingMissions(force=false,newlyQueued=false) {
    updatePendingNotice();
    if(!online()) return Promise.resolve();
    if(syncing) return syncing.then(()=>force||newlyQueued?syncPendingMissions(force):undefined);
    if(!pendingMissions().length) return Promise.resolve();
    syncing=syncQueue(force).finally(()=>{
        syncing=null;
        updatePendingNotice();
        const current=pendingMissions().find(isCurrent);
        if(current&&/^(Guardando|Sincronizando)/.test($('personalResult').textContent)) pendingStatus(current);
    });
    return syncing;
}

function addNew(cell,label) {
    const badge=document.createElement('small');
    badge.className='standing-new';
    badge.textContent=label;
    cell.append(badge);
}
function displayRank(cell,result) {
    if(result?.classified&&result.position>0) {
        cell.textContent=result.position+'º';
        if(result.updated) addNew(cell,'Nuevo puesto');
    } else {
        const status=document.createElement('span');
        status.className='standing-unranked';
        status.textContent='Fuera del Top 20';
        cell.append(status);
    }
}
function renderStanding(out) {
    const table=document.createElement('table');
    table.className='standing-table';
    table.setAttribute('aria-label','Récord personal y puesto actual por periodo');
    const header=table.createTHead().insertRow();
    for(const label of ['Periodo','Récord personal',out.simulatedRanking?'Ranking simulado':'Ranking']) {
        const th=document.createElement('th');
        th.scope='col';
        th.textContent=label;
        header.append(th);
    }
    const body=table.createTBody();
    for(const id of RANK_ORDER) {
        if(id==='group'&&!out.group) continue;
        const row=body.insertRow(), name=row.insertCell(), record=row.insertCell(), rank=row.insertCell();
        name.textContent=id==='group'?out.group:periods[id];
        const recordId=id==='group'?'all':id;
        record.textContent=out.recordExists?.[recordId]===false?'—':out.recordScores[recordId]+' pts';
        if(id!=='group'&&out.personal[id]) addNew(record,'Nuevo récord');
        displayRank(rank,out.results[id]);
        if(id==='group') row.className='standing-group';
    }
    $('missionStanding').replaceChildren(table);
    $('missionStanding').hidden=false;
}
function groupAchievements(ids,valueFor) {
    const groups=new Map();
    for(const id of ids) {
        const value=valueFor(id);
        if(!groups.has(value)) groups.set(value,[]);
        groups.get(value).push(periods[id]);
    }
    return [...groups.entries()].sort((a,b)=>a[0]-b[0]);
}
function achievementRow(value,labels,type) {
    const row=document.createElement('div'), main=document.createElement('strong'), detail=document.createElement('span');
    row.className=type==='record'?'achievement-record':value===1?'achievement-first':'achievement-rank';
    main.textContent=type==='record'?value+' pts':value+'º';
    detail.textContent=labels.join(' - ');
    row.append(main,detail);
    return row;
}
function renderCelebration(out,name) {
    const records=groupAchievements(PERIOD_ORDER.filter(id=>out.personal[id]),id=>out.recordScores[id]);
    const places=groupAchievements(RANK_ORDER.filter(id=>out.results[id]?.classified&&out.results[id].updated&&out.results[id].position>0),id=>out.results[id].position);
    $('achievementIcon').hidden=!records.length&&!places.length;
    $('rankCongratulations').textContent=records.length||places.length?'¡Enhorabuena, '+name+'!':'';
    $('recordCelebrationPlaces').replaceChildren(...records.map(([value,labels])=>achievementRow(value,labels,'record')));
    $('rankCelebrationPlaces').replaceChildren(...places.map(([value,labels])=>achievementRow(value,labels,'rank')));
    $('recordCelebration').hidden=!records.length;
    $('rankingCelebration').hidden=!places.length;
    $('testRankingNotice').hidden=!out.simulatedRanking;
    $('rankCelebration').hidden=!records.length&&!places.length&&!out.simulatedRanking;
}
// En el ranking la clase aparece como segunda línea del nombre para conservar
// la anchura de las columnas. La fila propia se identifica por ID permanente.
function makeTable(rows, currentId, group) {
    const table = document.createElement('table');
    table.className = 'ranktable';
    const head = table.createTHead().insertRow();
    for (const h of ['Pos.', 'Jugador', 'Tablas', 'Puntos', 'Fecha y hora']) {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = h;
        head.append(th);
    }
    const body = table.createTBody();
    for (const entry of rows) {
        const tr = body.insertRow();
        if (currentId != null && String(entry.playerId) === String(currentId)) {
            tr.className = 'mine';
            tr.setAttribute('aria-current', 'true');
        }
        tr.insertCell().textContent = entry.position;
        const name = tr.insertCell(), nameText = document.createElement('span'), groupText = document.createElement('small');
        nameText.className = 'rank-player-name';
        nameText.textContent = entry.name;
        groupText.className = 'rank-player-group';
        name.append(nameText, groupText);
        groupText.textContent = groupLabel(entry.group || group);
        groupText.hidden = !groupText.textContent;
        tr.insertCell().textContent = entry.tableCount;
        tr.insertCell().textContent = entry.score;
        tr.insertCell().textContent = new Date(entry.date).toLocaleString('es-ES', { timeZone: TIMEZONE,
            day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit', year:'2-digit' });
    }
    return table;
}

// Una consulta de Apps Script devuelve los cuatro periodos y la clase.
// El cambio de filtro reutiliza la misma respuesta; los periodos caducan
// por fecha de Madrid y las misiones confirmadas invalidan la caché.
const rankingCache=new Map();
let rankToken=0;
function ownGroup() {
    const group=player()?.group;
    return GROUPS.slice(1).includes(group)?group:null;
}
function setRankPeriods(periodKeys=keys(), group=ownGroup()) {
    const select=$('rankPeriod'), previous=select.value;
    const entries=RANK_ORDER.filter(id=>id!=='group'||group);
    // Si solo cambia la fecha, actualizar las opciones sin sustituir el selector.
    if (select.children.length!==entries.length || entries.some((id,i)=>select.children[i].value!==id)) {
        select.replaceChildren(...entries.map(id=>{
            const option=document.createElement('option');
            option.value=id;
            return option;
        }));
    }
    for (let i=0;i<entries.length;i++)
        select.children[i].textContent=rankPeriodLabel(entries[i],periodKeys,group);
    select.value=entries.includes(previous)?previous:'all';
}
function rankStatus(message='') {
    const status=$('rankStatus');
    status.textContent=message;
    status.hidden=!message;
}
function rankingEntry(group) {
    const key=group||'', previous=rankingCache.get(key), currentKeys=keys();
    const valid=previous?.value&&PERIOD_ORDER.every(id=>previous.value.periodKeys[id]===currentKeys[id]);
    if(previous?.pending||valid&&Date.now()-previous.updated<60000) return previous;
    const entry={value:valid?previous.value:null,pending:null,updated:0,error:null};
    rankingCache.set(key,entry);
    entry.pending=fetchRankings(group).then(out=>{
        if(!out?.ok||out.scoreVersion!==SCORE_VERSION||out.missionVersion!==MISSION_VERSION||out.duration!==MISSION_DURATION||
            out.group!==group||!out.periodKeys||!out.rankings||
            [...PERIOD_ORDER,...(group?['group']:[])].some(id=>!Array.isArray(out.rankings[id])))
            throw Error(out?.error||'Actualiza Apps Script.');
        entry.value=out;entry.updated=Date.now();
    }).catch(error=>{entry.error=error;console.error(error);}).finally(()=>{entry.pending=null;});
    return entry;
}
function drawRanking(out,selection,group,currentId) {
    const rows=out.rankings[selection];
    setRankPeriods(out.periodKeys,group);
    rankStatus(rows.length?'':'Todavía no hay resultados');
    const viewport = $('rankContent');
    viewport.replaceChildren(makeTable(rows,currentId,selection==='group'?group:null));
    viewport.scrollTop = 0;
    viewport.scrollLeft = 0;
    refreshScroll('rankContent');
}
async function loadRanking() {
    if(isRestrictedPlayer(state.current)) { show('blocked-player'); return; }
    const token=++rankToken, group=ownGroup(), currentId=player()?.id, select=$('rankPeriod');
    setRankPeriods(keys(),group);
    const selection=select.value;
    $('rankTitle').textContent='🥇 Ranking';
    const entry=rankingEntry(group);
    if(entry.value) drawRanking(entry.value,selection,group,currentId);
    else { rankStatus('Cargando…'); $('rankContent').replaceChildren(); refreshScroll('rankContent'); }
    await entry.pending;
    if(token!==rankToken||$('ranking').hidden||String(player()?.id)!==String(currentId)||ownGroup()!==group) return;
    if(rankingCache.get(group||'')!==entry) return loadRanking();
    if(entry.value) drawRanking(entry.value,selection,group,currentId);
    else rankStatus('No se pudo cargar el ranking. Pulsa Actualizar.');
}
function invalidateRankings() {
    rankingCache.clear();
    if(!$('ranking').hidden) void loadRanking();
}
function openRanking() { show('ranking'); return loadRanking(); }
export function initRanking() {
    $('retrySave').onclick=()=>syncPendingMissions(true);
    $('rankingButton').onclick=openRanking;
    $('resultRank').onclick=openRanking;
    $('refreshRank').onclick=()=>{rankingCache.clear();return loadRanking();};
    $('rankPeriod').onchange=loadRanking;
    window.addEventListener('online',()=>void syncPendingMissions());
    window.addEventListener('storage',()=>updatePendingNotice());
    document.addEventListener('visibilitychange',()=>{if(!document.hidden) void syncPendingMissions();});
    // También reintenta si hay conexión a la red pero la API estaba caída.
    const retryTimer=setInterval(()=>{if(!document.hidden) void syncPendingMissions();},30000);
    retryTimer?.unref?.();
    void syncPendingMissions();
}
