// Primera misión experimental: un combate reutilizado para probar las tablas
// del 1 al 10, visible únicamente al perfil de prueba (ID interno 1).
import { $ } from './dom.js?v=20270102.5';
import { isRestrictedPlayer } from './config.js?v=20270102.5';
import { state, completeSession } from './storage.js?v=20270102.5';
import { show } from './navigation.js?v=20270102.5';
import { focusAnswer } from './viewport.js?v=20270102.5';
import { TITLES } from './titles.js?v=20270102.5';
import { fetchTableMissions, submitTableMission, resolveTableMedal, newSubmissionId } from './api.js?v=20270102.5';
import { keepTableMission, pendingTableMissions, removeTableMission } from './table-mission-pending.js?v=20270102.5';
import { MONSTERS, ROUNDS, TOTAL_HITS, MAX_LIVES, MONSTER_VERSION, UNLOCK_LEVEL, ROUND_REST_MS, MonsterBattle, chooseMedal } from './monster-engine.js?v=20270102.5';

const TEST_PLAYER_ID=1;
const TABLES=Array.from({length:10},(_,i)=>i+1);
const saved=new Map();
let selected=2, battle=null, active=false, locked=true, lastAnswer='';
let clockTimer, nextTimer, effectTimer, result=null, loading=null, syncing=null, resolving=false;
let notice='', known=false, stateRevision=0;
export function canUseTableMissions() {
    return Number(state.current)===TEST_PLAYER_ID&&completeSession(state.current)&&!isRestrictedPlayer(state.current);
}
function auth() {return {playerId:TEST_PLAYER_ID,sessionToken:state.sessions[String(TEST_PLAYER_ID)]?.sessionToken};}
const visible=id=>canUseTableMissions()&&!$(id).hidden;
const inGame=()=>active&&visible('monster-game');
function apiResponse(out) {
    if(!out?.ok)throw Error(out?.error||'No se pudo consultar la misión.');
    if(out.tableMissionApiVersion!==1||Number(out.playerId)!==TEST_PLAYER_ID)
        throw Error('La API de Misiones de Tablas no está actualizada.');
    return out;
}
function emptyMission(table) {return {table,played:false,attempts:0,best:null,last:null,medals:[],pendingMedal:null};}
function mission(table) {return saved.get(table)||emptyMission(table);}
function setSprite(node,id) {
    node.style.setProperty('--sprite-x',((id-1)%5)*25+'%');
    node.style.setProperty('--sprite-y',id<=5?'0%':'100%');
}
function element(tag,className='',text='') {
    const node=document.createElement(tag);node.className=className;
    if(text)node.textContent=text;return node;
}
function medal(id,table,large=false) {
    const coin=element('span','monster-coin'+(large?' large':''));
    if(!id){coin.classList.add('empty');coin.textContent='–';coin.setAttribute('aria-label','Medalla por conseguir');return coin;}
    const art=element('span','monster-medal-art');
    setSprite(art,id);art.setAttribute('aria-hidden','true');
    coin.append(art);
    coin.title=MONSTERS[id-1].name+' – Tabla del '+table;
    coin.setAttribute('role','img');
    coin.setAttribute('aria-label',coin.title);
    return coin;
}
function medalCollection(data) {
    const row=element('div','monster-medals');
    for(let i=0;i<3;i++)row.append(medal(data.medals[i],data.table));
    return row;
}
function renderNotice(id) {
    const node=$(id);node.textContent=notice;node.hidden=!notice;
}
function renderSetup() {
    if(!visible('monster-setup'))return;
    $('monsterTables').querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.value)===selected)));
    const data=mission(selected), record=$('monsterSetupRecord');
    const label=element('div','',data.best
        ? 'Tu mejor marca: '+data.best.points+'/'+(data.best.missionVersion>=5?TOTAL_HITS:data.best.missionVersion===4?60:40)+' aciertos - '+TITLES[data.best.level-1].name
        : known?'Todavía no has jugado esta tabla.':'Consulta tu progreso cuando haya conexión.');
    record.replaceChildren(label,medalCollection(data));
    if(data.best?.level>=UNLOCK_LEVEL)record.append(element('p','monster-mastered','✓ Tabla dominada'));
    if(data.pendingMedal)record.append(element('p','monster-notice','Tienes una medalla pendiente. Puedes resolverla en Mi progreso.'));
    renderNotice('monsterSetupStatus');
}
function renderProgress() {
    if(!visible('monster-progress'))return;
    renderNotice('monsterProgressStatus');
    const rows=TABLES.map(table=>{
        const data=mission(table), row=element('div','monster-progress-row');
        const line=element('div','monster-progress-main'), number=element('div','monster-progress-table');
        number.append(element('span','','Tabla'),element('strong','',String(table)));
        const info=element('div','monster-progress-info');
        if(data.best){
            const title=TITLES[data.best.level-1];
            info.append(element('strong','',title.icon+' '+title.name),
                element('span','',data.best.points+'/'+(data.best.missionVersion>=5?TOTAL_HITS:data.best.missionVersion===4?60:40)+' aciertos - '+data.attempts+' '+(data.attempts===1?'partida':'partidas')));
            if(data.best.level>=UNLOCK_LEVEL)info.append(element('span','monster-mastered','✓ Tabla dominada'));
        }else info.append(element('strong','',known?'Sin jugar':'Sin datos'));
        line.append(number,info,medalCollection(data));row.append(line);
        if(data.pendingMedal)row.append(offerPanel(data));
        return row;
    });
    $('monsterProgressList').replaceChildren(...rows);
}
function offerPanel(data) {
    const box=element('div','monster-reward');
    const offer=data.pendingMedal;
    box.append(element('h3','','¡Nueva medalla!'),medal(offer.medalId,data.table,true),
        element('strong','',MONSTERS[offer.medalId-1].name),
        element('p','monster-notice','Ya tienes tres. Elige cuál sustituir.'));
    const choices=element('div','monster-reward-choice');
    for(const id of data.medals) {
        const button=element('button','','');button.type='button';button.disabled=resolving;
        button.append(medal(id,data.table),element('span','','Cambiar'));
        button.setAttribute('aria-label','Sustituir '+MONSTERS[id-1].name);
        button.onclick=()=>void decideMedal(data.table,offer.submissionId,id);
        choices.append(button);
    }
    const discard=element('button','secondary','Conservar mis medallas');discard.type='button';discard.disabled=resolving;
    discard.onclick=()=>void decideMedal(data.table,offer.submissionId,null);
    box.append(choices,discard);
    return box;
}
async function decideMedal(table,id,replacement) {
    if(!canUseTableMissions()||resolving||mission(table).pendingMedal?.submissionId!==id)return;
    resolving=true;notice='Guardando tu elección…';renderViews();
    try{
        const {playerId,sessionToken}=auth();
        const out=apiResponse(await resolveTableMedal(playerId,sessionToken,table,id,replacement));
        saved.set(table,out.mission);stateRevision++;
        if(result?.payload.submissionId===id)result.response={...(result.response||{}),attempt:out.attempt,mission:out.mission,isBest:out.mission.best?.submissionId===id};
        notice=replacement===null?'Has conservado tus medallas.':'¡Medalla cambiada!';
    }catch(error){notice='No se pudo confirmar el cambio. '+error.message;}
    finally{resolving=false;renderViews();}
}
function renderResult() {
    if(!visible('monster-result')||!result)return;
    const message=$('monsterResultSave'), retry=$('monsterRetrySave'), reward=$('monsterReward');
    retry.hidden=Boolean(result.response)||Boolean(syncing);
    if(result.response) {
        message.textContent=result.response.isBest?'✅ ¡Nuevo récord personal confirmado!':'✅ Partida guardada.';
    }else{
        message.textContent=syncing?'Guardando partida…':(result.persistent
            ? 'Partida pendiente. Se guardará cuando vuelva la conexión.'
            : 'No se pudo guardar en el dispositivo. Reintenta antes de cerrar.');
        if(notice&&!syncing)message.textContent+=' '+notice;
    }
    const data=mission(result.payload.table), status=result.response?.attempt?.medalStatus;
    reward.replaceChildren();reward.hidden=true;
    const id=result.payload.medalId;
    const ownOffer=data.pendingMedal?.submissionId===result.payload.submissionId;
    // Mostrar el resultado real del sorteo en todos los casos, incluida
    // una medalla repetida o una oferta que no pueda incorporarse aún.
    if(id&&!ownOffer){
        const messages={
            earned:'¡Medalla conseguida!',replaced:'¡Medalla cambiada!',
            owned:'¡Ya tienes esta medalla!',discarded:'Has conservado tus medallas.',
            blocked:'Medalla sorteada',pending:'Medalla pendiente'
        };
        reward.append(element('h3','',result.response?(messages[status]||'Medalla sorteada'):'Medalla sorteada'),
            medal(id,data.table,true),element('strong','',MONSTERS[id-1].name));
        if(!result.response)reward.append(element('p','monster-notice','Pendiente de confirmación. La colección se actualizará al guardar.'));
        else if(status==='owned')reward.append(element('p','monster-notice','Tu colección no cambia.'));
        else if(status==='blocked')reward.append(element('p','monster-notice','Resuelve primero la medalla que tienes pendiente.'));
        reward.hidden=false;
    }else if(!id){
        reward.append(element('p','monster-notice','Derrota al menos a un monstruo para participar en el sorteo de medallas.'));
        reward.hidden=false;
    }
    if(data.pendingMedal){
        const panel=offerPanel(data);
        if(ownOffer)reward.replaceChildren(...panel.childNodes);
        else reward.append(panel);
        reward.hidden=false;
        if(resolving)reward.append(element('p','monster-notice','Guardando…'));
    }
    if(notice&&result.response&&resolving===false&&data.pendingMedal)message.textContent+=' '+notice;
}
function renderViews(){renderSetup();renderProgress();renderResult();}
function applySaved(out,payload) {
    saved.set(payload.table,out.mission);stateRevision++;
    if(result?.payload.submissionId===payload.submissionId)result.response=out;
}
export async function syncPendingTableMissions() {
    if(!canUseTableMissions())return;
    if(syncing)return syncing;
    syncing=(async()=>{
        const attempted=new Set();
        while(canUseTableMissions()) {
            const payload=pendingTableMissions().find(p=>!attempted.has(p.submissionId));
            if(!payload)break;
            attempted.add(payload.submissionId);
            try{
                const out=apiResponse(await submitTableMission({...payload,...auth()}));
                if(out.attempt?.submissionId!==payload.submissionId||out.mission?.table!==payload.table)
                    throw Error('El servidor no ha confirmado esta partida.');
                removeTableMission(payload.submissionId);applySaved(out,payload);notice='';
            }catch(error){notice=error.message;break;}
        }
    })();
    renderViews();
    try{await syncing;}finally{syncing=null;renderViews();}
}
async function refreshProgress() {
    if(!canUseTableMissions())return;
    if(loading)return loading;
    notice='Cargando progreso…';
    loading=(async()=>{
        await syncPendingTableMissions();
        if(!canUseTableMissions())return;
        try{
            const {playerId,sessionToken}=auth();
            const revision=stateRevision;
            const out=apiResponse(await fetchTableMissions(playerId,sessionToken));
            if(!Array.isArray(out.missions)||out.missions.length!==10)throw Error('Respuesta de progreso incompleta.');
            // No borrar estados que acaban de confirmarse mientras la consulta
            // estaba pendiente; las partidas se ordenan por contador creciente.
            if(revision===stateRevision){
                for(const data of out.missions)if(TABLES.includes(data.table))
                    if((saved.get(data.table)?.attempts??0)<=data.attempts)saved.set(data.table,data);
                known=true;
            }
            notice=pendingTableMissions().length?'Hay partidas pendientes de sincronizar.':'';
        }catch(error){notice='Progreso no disponible. '+error.message;}
    })();
    renderViews();
    try{await loading;}finally{loading=null;renderViews();}
}
export function updateTableMissionAccess() {
    const allowed=canUseTableMissions();
    $('tableMissions').disabled=!allowed;
    $('progressButton').disabled=!allowed;
    $('tableMissionsSubtitle').textContent=allowed?'La batalla de los monstruos':'Próximamente';
}
function openSetup() {
    if(!canUseTableMissions())return;
    show('monster-setup');renderSetup();void refreshProgress();
}
function openProgress() {
    if(!canUseTableMissions())return;
    show('monster-progress');renderProgress();void refreshProgress();
}
export function stopMonster() {
    active=false;locked=true;clearInterval(clockTimer);clearTimeout(nextTimer);clearTimeout(effectTimer);
}
function renderWaves(id,cleared) {
    // Solo se representan jefes que el jugador ya ha vencido. Ni arte
    // ni siluetas de futuras rondas se muestran en este marcador.
    const waves=ROUNDS.slice(0,cleared).map((round,i)=>{
        const wave=element('div','monster-wave done');
        const art=element('span','monster-portrait');setSprite(art,round.at(-1)[0].id);
        wave.append(art,element('span','monster-round-number',String(i+1)));
        wave.title='Ronda '+(i+1)+' - superada';wave.setAttribute('aria-label',wave.title);
        return wave;
    });
    $(id).replaceChildren(...waves);$(id).hidden=waves.length===0;
}
function renderStats() {
    $('monsterLives').textContent='❤️'.repeat(battle.lives)+'🖤'.repeat(MAX_LIVES-battle.lives);
    $('monsterLives').setAttribute('aria-label',battle.lives+' vidas');
    $('monsterNumber').textContent=(battle.roundIndex+1)+'/'+ROUNDS.length;
    $('monsterCorrect').textContent=battle.correct;
}
function toggleFight(fighting) {
    for(const id of ['monsterArena','monsterQuestion','monsterForm','monsterFeedback'])$(id).hidden=!fighting;
    $('monsterInterlude').hidden=fighting;
}
function showRoundPreview() {
    if(!inGame()||battle.status!=='preview')return;
    locked=true;lastAnswer='';$('monsterAnswer').value='';$('monsterAnswer').blur();
    toggleFight(false);renderStats();renderWaves('monsterWaves',battle.roundsCleared);
    $('monsterInterlude').classList.remove('rest');
    $('monsterInterludeTitle').textContent='Ronda '+(battle.roundIndex+1)+' - ¡Al combate!';
    $('monsterInterludeText').textContent='Derrota a los esbirros para descubrir al jefe.';
    const round=ROUNDS[battle.roundIndex], boss=round.at(-1)[0];
    const bossCard=element('div','monster-army-boss');
    const bossArt=element('span','monster-portrait shadow');setSprite(bossArt,boss.id);
    bossCard.append(bossArt,element('strong','','Jefe misterioso'));
    const formation=element('div','monster-formation');
    round.slice(0,-1).forEach(group=>{
        const platoon=element('div','monster-platoon');
        platoon.style.setProperty('--members',String(group.length));
        platoon.setAttribute('aria-label','Grupo de '+group.length+' monstruos');
        group.forEach(enemy=>{
            const art=element('span','monster-portrait');setSprite(art,enemy.id);
            art.title=enemy.name;platoon.append(art);
        });
        formation.append(platoon);
    });
    $('monsterArmy').replaceChildren(bossCard,formation);$('monsterArmy').hidden=false;
    $('monsterBeginRound').hidden=false;
}
function showRest() {
    if(!inGame()||battle.status!=='between')return;
    locked=true;lastAnswer='';$('monsterAnswer').value='';$('monsterAnswer').blur();
    toggleFight(false);renderStats();renderWaves('monsterWaves',battle.roundsCleared);
    $('monsterInterlude').classList.add('rest');
    $('monsterInterludeTitle').textContent='¡Ronda '+battle.roundsCleared+' superada!';
    const title=TITLES[battle.level-1];
    $('monsterInterludeText').textContent=title.icon+' '+title.name+' - Respira y recupera fuerzas.';
    $('monsterArmy').hidden=true;$('monsterBeginRound').hidden=true;
    nextTimer=setTimeout(()=>{
        if(!inGame()||battle.status!=='between')return;
        if(battle.next(performance.now()))showRoundPreview();
    },ROUND_REST_MS);
}
function beginRound() {
    if(!inGame()||!battle.begin(performance.now()))return;
    toggleFight(true);spawn();
}
let groupCards=[];
function renderGroup() {
    const group=$('monsterGroup');group.style.setProperty('--members',String(battle.group.length));group.classList.toggle('solo',battle.group.length===1);
    groupCards=battle.group.map((member,i)=>{
        const card=element('div','monster-group-card');
        const art=element('span','monster-portrait monster-group-fighter');setSprite(art,member.enemy.id);
        art.dataset.animation=member.enemy.animation;
        const health=element('div','monster-health');const hp=[];
        for(let j=0;j<member.enemy.hp;j++){const h=element('span','full');hp.push(h);health.append(h);}
        const clock=element('div','monster-individual-timer'),bar=element('div');clock.append(bar);
        card.append(art,health,clock);
        card.setAttribute('aria-label',member.enemy.name);
        return {card,art,hp,clock,bar};
    });
    group.replaceChildren(...groupCards.map(c=>c.card));renderGroupState(performance.now());
}
function renderGroupState(now) {
    let next=Infinity;
    for(let i=0;i<battle.group.length;i++){
        const m=battle.group[i], c=groupCards[i];
        if(!c)continue;
        c.card.classList.toggle('target',i===battle.targetIndex&&m.hp>0);
        c.card.classList.toggle('done',m.hp===0);
        c.card.setAttribute('aria-label',m.enemy.name+(m.hp===0?' - derrotado':i===battle.targetIndex?' - objetivo actual':''));
        c.hp.forEach((h,j)=>h.classList.toggle('full',j<m.hp));
        const remain=battle.remaining(i,now);
        c.bar.style.width=(100*remain/(m.enemy.attack*1000))+'%';
        c.clock.classList.toggle('urgent',m.hp>0&&remain<2000);
        if(m.hp>0)next=Math.min(next,remain);
    }
    const target=battle.monster;
    $('monsterName').textContent=target?(target.boss?'👑 Jefe - ':'Ataca a: ')+target.name:'¡Grupo superado!';
    $('monsterSeconds').textContent=Number.isFinite(next)?(next/1000).toFixed(1).replace('.',',')+' s':'–';
    $('monsterArena').classList.toggle('urgent',next<2000);
}
function animateEnemy(index,kind) {
    const art=groupCards[index]?.art;if(!art)return;
    art.classList.remove('hit','attack','defeated');void art.offsetWidth;art.classList.add(kind);
}
function flashEffect(effect) {
    const fx=$('monsterEffect');fx.classList.remove('flash');void fx.offsetWidth;fx.textContent=effect;fx.classList.add('flash');
    clearTimeout(effectTimer);effectTimer=setTimeout(()=>{fx.textContent='';},480);
}
function attackFeedback(hits) {
    for(const i of new Set(battle.lastAttackIndices))animateEnemy(i,'attack');
    flashEffect('💥');
    $('monsterFeedback').textContent=hits===1?'¡Te han atacado! Pierdes una vida.':'¡Ataque del grupo! Pierdes '+hits+' vidas.';
    renderStats();
}
function tick() {
    if(!inGame()||battle.status!=='fighting')return;
    const now=performance.now(), hits=battle.tick(now);
    if(hits)attackFeedback(hits);
    if(battle.status==='lost'){finishBattle();return;}
    renderGroupState(now);
}
function nextQuestion() {
    if(!inGame()||battle.status!=='fighting')return;
    $('monsterQuestion').textContent=battle.table+' × '+battle.factor+' = ?';
    $('monsterQuestion').classList.remove('ok','bad');
    $('monsterAnswer').value=lastAnswer='';
    $('monsterCheck').removeAttribute('aria-disabled');locked=false;
    focusAnswer('monsterAnswer');
}
function spawn() {
    $('monsterFeedback').textContent=battle.group.length>1?'¡Ataca al primero! Los demás también pueden atacarte.':'¡Ataca antes que él!';
    $('monsterEffect').textContent='';$('monsterArena').classList.remove('urgent');
    renderStats();renderGroup();renderWaves('monsterWaves',battle.roundsCleared);
    nextQuestion();tick();
}
function start() {
    if(!canUseTableMissions())return;
    stopMonster();
    result=null;
    battle=new MonsterBattle(selected,performance.now());
    $('monsterTableTitle').textContent='Tabla del '+selected;
    active=true;show('monster-game');showRoundPreview();
    clockTimer=setInterval(tick,80);
}
function finishBattle() {
    if(!active)return;
    const done=battle, win=done.status==='won';
    stopMonster();$('monsterAnswer').blur();
    const id=chooseMedal(done.defeatedIds);
    const payload={playerId:TEST_PLAYER_ID,table:done.table,submissionId:newSubmissionId(),missionVersion:MONSTER_VERSION,
        points:done.correct,level:done.level,correct:done.correct,errors:done.errors,
        durationMs:Math.round(done.combatMs),finishedAt:Date.now(),medalId:id};
    result={payload,response:null,persistent:keepTableMission(payload)};
    $('monsterResultTitle').textContent=win?'🏆 ¡Has vencido al dragón!':'¡Fin de la batalla!';
    $('monsterResultDescription').textContent='Tabla del '+done.table;
    const title=TITLES[done.level-1], rank=$('monsterResultRank');
    rank.textContent='Tu nivel es: '+title.icon+' '+title.name;rank.style.background=title.color;rank.style.color=title.text;
    $('monsterResultCorrect').textContent=done.correct;
    $('monsterResultDefeated').textContent=done.roundsCleared+'/'+ROUNDS.length;
    $('monsterResultLives').textContent=done.lives;
    renderWaves('monsterResultWaves',done.roundsCleared);
    show('monster-result');renderResult();
    void syncPendingTableMissions();
}
function submit(event) {
    event.preventDefault();
    if(!inGame()||locked)return;
    const value=$('monsterAnswer').value.trim();
    if(!/^\d+$/.test(value)||!Number.isSafeInteger(Number(value)))return;
    locked=true;lastAnswer=$('monsterAnswer').value;$('monsterCheck').setAttribute('aria-disabled','true');
    const previousLevel=battle.level;
    const out=battle.answer(Number(value),performance.now());
    if(out.attacks)attackFeedback(out.attacks);
    if(battle.status==='lost'){finishBattle();return;}
    if(!out.accepted){locked=false;return;}
    $('monsterQuestion').textContent=battle.table+' × '+out.factor+' = '+out.solution+(out.ok?' ✓':' ✗');
    $('monsterQuestion').classList.toggle('ok',out.ok);$('monsterQuestion').classList.toggle('bad',!out.ok);
    renderStats();renderGroupState(performance.now());
    if(out.ok) {
        animateEnemy(out.hitIndex,out.defeated?'defeated':'hit');
        flashEffect(out.defeated?(out.recovered?'❤️ +1':'✦'):'⚔️');
        const promoted=battle.level>previousLevel;
        $('monsterFeedback').textContent=out.defeated
            ? (promoted?'¡Nivel '+TITLES[battle.level-1].name+'!':out.groupCleared?'¡Grupo derrotado!':'¡Monstruo derrotado!')+(out.recovered?' +1 vida':'')
            : '¡Impacto!';
    }else $('monsterFeedback').textContent='¡Casi! Volverás a intentar esta multiplicación.';
    if(out.groupCleared){
        renderWaves('monsterWaves',battle.roundsCleared);
        // Los rivales del siguiente grupo aún no han aparecido.
        nextTimer=setTimeout(()=>{
            if(!inGame())return;
            if(battle.status==='won'){finishBattle();return;}
            if(out.roundCleared){showRest();return;}
            if(battle.next(performance.now()))spawn();
        },450);
        return;
    }
    nextTimer=setTimeout(nextQuestion,out.ok?180:800);
}
export function initMonsterMission() {
    for(const table of TABLES){
        const button=element('button','',String(table));button.type='button';button.value=String(table);
        button.setAttribute('aria-label','Tabla del '+table);
        button.onclick=()=>{if(canUseTableMissions()){selected=table;renderSetup();}};
        $('monsterTables').append(button);
    }
    $('tableMissions').onclick=openSetup;$('progressButton').onclick=openProgress;
    $('monsterStart').onclick=$('monsterRetry').onclick=start;
    $('monsterBeginRound').onclick=beginRound;
    $('monsterSetupProgress').onclick=$('monsterResultProgress').onclick=openProgress;
    $('monsterResultSetup').onclick=$('monsterProgressSetup').onclick=openSetup;
    $('monsterRetrySave').onclick=()=>void syncPendingTableMissions();
    $('monsterForm').addEventListener('submit',submit);
    $('monsterCheck').addEventListener('pointerdown',event=>event.preventDefault());
    $('monsterAnswer').addEventListener('input',()=>{if(locked)$('monsterAnswer').value=lastAnswer;});
    document.addEventListener('visibilitychange',tick);
    window.addEventListener('online',()=>{if(canUseTableMissions())void refreshProgress();});
    updateTableMissionAccess();
}
