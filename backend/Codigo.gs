// Configuración y preparación de Google Sheets
const CONFIG = {sheet:'Ranking_v2', players:'Jugadores', records:'Records_v2', timezone:'Europe/Madrid', top:20};
const PERIODS = ['day','week','month','all'];
const DURATIONS = [60,180,300];
const HEADERS = ['ID_JUGADOR','NOMBRE','FECHA_HORA','DURACION','NUM_TABLAS','TABLAS','ACIERTOS','FALLOS','PERIODO','CLAVE_PERIODO','PUNTOS'];
function setup() {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID',ss.getId());
    ss.setSpreadsheetTimeZone(CONFIG.timezone);
    for (const name of [CONFIG.sheet, CONFIG.records]) {
    const rank = ss.getSheetByName(name) || ss.insertSheet(name);
    rank.getRange(1,1,1,HEADERS.length).setValues([HEADERS]);
    rank.setFrozenRows(1);
    rank.getRange('C2:C').setNumberFormat('yyyy-mm-dd hh:mm:ss');
    rank.getRange('F2:F').setNumberFormat('@');
    rank.getRange('J2:J').setNumberFormat('@');
    }
    const players = ss.getSheetByName(CONFIG.players) || ss.insertSheet(CONFIG.players);
    players.getRange(1,1,1,4).setValues([['ID','NOMBRE','ACTIVO','FECHA_CREACION']]);
    players.getRange('D2:D').setNumberFormat('yyyy-mm-dd hh:mm:ss');
    players.setFrozenRows(1);
    const props = PropertiesService.getScriptProperties();
    const maxId = listPlayers().reduce((max,p)=>Math.max(max,p.id), Number(props.getProperty('LAST_PLAYER_ID'))||0);
    props.setProperty('LAST_PLAYER_ID',String(maxId));
}
function spreadsheet() {
    return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID'));
}
function listPlayers() {
    const rows = spreadsheet().getSheetByName(CONFIG.players).getDataRange().getValues().slice(1);
    const ids = new Set(), names = new Set(), result = [];
    for (const [rawId,rawName,active,createdAt] of rows) {
        if (rawId === '' && rawName === '') continue;
        const id = Number(rawId), name = String(rawName).normalize('NFC').trim().replace(/\s+/g,' ');
        if (!Number.isSafeInteger(id) || id < 1 || !name || ids.has(id) || names.has(name.toLowerCase())) throw Error('ID o nombre inválido o duplicado en Jugadores');
        ids.add(id); names.add(name.toLowerCase());
        result.push({id,name,createdAt:createdAt instanceof Date && !isNaN(createdAt.getTime()) ? createdAt.toISOString() : null,active:active===true || String(active).toUpperCase()==='TRUE' || String(active).toUpperCase()==='VERDADERO'});
    }
    return result;
}
// Puntuación v3: mismos valores que js/scoring.js.
const SCORE_VERSION = 3;
const TABLES = [1,2,3,4,5,6,7,8,9,10];
const DIFFICULTY = {1:2,2:3,3:4,4:4,5:3,6:5,7:5,8:5,9:5,10:2};
const OCCURRENCE = {1:1,2:1,3:1,4:1,5:1,6:1,7:1,8:1,9:1,10:1};
const BONUS = 0.10;
const MAX_VALUE = Math.max(...TABLES.map(n=>DIFFICULTY[n]));
function weightedMean(tables) {
    return tables.reduce((sum,n)=>sum+DIFFICULTY[n]*OCCURRENCE[n],0)
        /tables.reduce((sum,n)=>sum+OCCURRENCE[n],0);
}
// Calcular las referencias una sola vez, también para recalcular marcas antiguas.
const MAX_MEAN = Array(TABLES.length+1).fill(0);
for(let mask=1;mask<(1<<TABLES.length);mask++) {
    const group=TABLES.filter((_,i)=>mask&(1<<i));
    MAX_MEAN[group.length]=Math.max(MAX_MEAN[group.length],weightedMean(group));
}
function calculateScore(correct,tables) {
    const factor=MAX_VALUE*weightedMean(tables)/MAX_MEAN[tables.length]*(1+BONUS*(tables.length-1));
    return Math.round(correct*factor+1e-9);
}
// Alta de jugadores bajo el mismo bloqueo de escritura que el ranking.
// El ID no se recicla aunque se elimine manualmente el último jugador.
function createPlayer(rawName) {
    if(typeof rawName!=='string') throw Error('Introduce un nombre válido');
    const name=rawName.normalize('NFC').trim().replace(/\s+/g,' ');
    if(name.length<2||name.length>30||!/^\p{L}[\p{L}\p{M}\p{N} _'’-]*$/u.test(name))
        throw Error('Usa de 2 a 30 caracteres: letras, números, espacios o guiones');
    const players=listPlayers();
    if(players.some(p=>p.name.toLowerCase()===name.toLowerCase()))
        throw Error('Ese nombre ya existe. Elige otro alias o selecciona el jugador existente.');
    const props=PropertiesService.getScriptProperties();
    const lastId=players.reduce((max,p)=>Math.max(max,p.id),Number(props.getProperty('LAST_PLAYER_ID'))||0);
    const id=lastId+1;
    if(!Number.isSafeInteger(id)) throw Error('No se pudo asignar un ID');
    const now=new Date();
    // Reservar el ID primero; si falla la escritura no se reutilizará.
    props.setProperty('LAST_PLAYER_ID',String(id));
    spreadsheet().getSheetByName(CONFIG.players).appendRow([id,name,true,now]);
    return {ok:true,player:{id,name,createdAt:now.toISOString()}};
}
// Calendario y orden de clasificación
function periodKeys(now) {
    const day = Utilities.formatDate(now,CONFIG.timezone,'yyyy-MM-dd');
    const monday = new Date(day+'T12:00:00Z');
    monday.setUTCDate(monday.getUTCDate()-(monday.getUTCDay()+6)%7);
    return {day,week:monday.toISOString().slice(0,10),month:day.slice(0,7),all:'all'};
}
function compare(a,b) {
    return b[10]-a[10] || a[7]-b[7] || new Date(a[2])-new Date(b[2]);
}
// Recalcular siempre los puntos desde los datos de la partida. Esto permite
// cambiar los pesos sin perder las marcas guardadas ni mezclar escalas.
function readRows(sheet,keys,players) {
    if(sheet.getLastRow()<2) return [];
    const names = new Map(players.map(p=>[String(p.id),p.name]));
    return sheet.getRange(2,1,sheet.getLastRow()-1,HEADERS.length).getValues()
        .filter(r=>names.has(String(r[0])) && PERIODS.includes(r[8]) && String(r[9])===keys[r[8]] && DURATIONS.includes(Number(r[3])))
        .map(r=>{
            const tables=String(r[5]).split(',').map(n=>Number(n.trim()));
            const correct=Number(r[6]), errors=Number(r[7]);
            if(!tables.length || tables.length!==Number(r[4]) || new Set(tables).size!==tables.length ||
               tables.some(n=>!TABLES.includes(n)) || r[6]==='' || r[7]==='' ||
               !Number.isSafeInteger(correct) || correct<0 || !Number.isSafeInteger(errors) || errors<0)
                throw Error('Marca guardada inválida en '+CONFIG.records+' (jugador '+r[0]+'). Revisa TABLAS, ACIERTOS y FALLOS.');
            r[1]=names.get(String(r[0]));
            r[3]=Number(r[3]);
            r[4]=tables.length;
            r[5]=tables.sort((a,b)=>a-b).join(',');
            r[6]=correct;
            r[7]=errors;
            r[10]=calculateScore(correct,tables);
            return r;
        });
}
function saveRows(sheet,rows) {
    const old = sheet.getLastRow()-1;
    if(rows.length) sheet.getRange(2,1,rows.length,HEADERS.length).setValues(rows);
    if(old>rows.length) sheet.getRange(rows.length+2,1,old-rows.length,HEADERS.length).clearContent();
}
// Records_v2 conserva las mejores marcas de todos los jugadores, incluso
// los inactivos. Ranking_v2 es una proyección del Top 20 de jugadores activos.
// Así, el siguiente jugador activo entra aunque antes estuviese fuera del Top 20.
function activeRankingRows(records,players) {
    const activeIds = new Set(players.filter(p=>p.active).map(p=>Number(p.id)));
    const groups = new Map();
    for(const row of records) {
        if(!activeIds.has(Number(row[0]))) continue;
        const key = Number(row[3]) + ':' + row[8];
        if(!groups.has(key)) groups.set(key,new Map());
        const group = groups.get(key), id = Number(row[0]), previous = group.get(id);
        if(!previous || compare(row,previous)<0) group.set(id,row);
    }
    const ranking=[];
    for(const group of groups.values()) ranking.push(...[...group.values()].sort(compare).slice(0,CONFIG.top));
    return ranking;
}
// Opcional: ejecutar manualmente desde Apps Script para refrescar ambas hojas ahora.
// Las consultas y las nuevas misiones también aplican la escala automáticamente.
function recalcularPuntuaciones() {
    return locked(()=>{
        const ss=spreadsheet(), players=listPlayers(), keys=periodKeys(new Date());
        const recordSheet=ss.getSheetByName(CONFIG.records), rankSheet=ss.getSheetByName(CONFIG.sheet);
        const records=readRows(recordSheet,keys,players), rows=activeRankingRows(records,players);
        saveRows(recordSheet,records);
        saveRows(rankSheet,rows);
        SpreadsheetApp.flush();
        return records.length;
    });
}
// Acuse temporal de guardado para confirmar un POST cuya respuesta se perdió.
// No se crea un historial de partidas: la caché caduca y las marcas siguen en Records_v2.
function validSubmissionId(id) { return typeof id==='string' && /^[a-f0-9]{32}$/.test(id); }
function getReceipt(id) {
    if(!validSubmissionId(id)) return null;
    try {
        const raw=CacheService.getScriptCache().get('mission:v'+SCORE_VERSION+':'+id);
        return raw ? JSON.parse(raw) : null;
    } catch(error) { console.warn('No se pudo leer el acuse: '+error.message); return null; }
}
function rememberReceipt(id,result) {
    if(!validSubmissionId(id)) return;
    try { CacheService.getScriptCache().put('mission:v'+SCORE_VERSION+':'+id,JSON.stringify(result),result.ok?21600:120); }
    catch(error) { console.warn('No se pudo guardar el acuse: '+error.message); }
}
function json(value) { return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON); }
function locked(fn) {
    const lock=LockService.getScriptLock();
    lock.waitLock(20000);
    try { return fn(); } finally { lock.releaseLock(); }
}
// API de consulta
function doGet(e) {
    try {
        const q=e.parameter || {};
        if(q.action==='receipt') {
            if(!validSubmissionId(q.submissionId)) throw Error('Identificador de misión inválido');
            const result=getReceipt(q.submissionId);
            return json({ok:true,scoreVersion:SCORE_VERSION,found:!!result,result});
        }
        if(q.action==='players') return json({ok:true,players:listPlayers().filter(p=>p.active).map(({id,name,createdAt})=>({id,name,createdAt}))});
        if(q.action==='records') return locked(()=>{
            const players=listPlayers(), id=Number(q.playerId), period=q.period;
            if(!players.some(p=>p.id===id&&p.active)||!PERIODS.includes(period)) throw Error('Parámetros inválidos');
            const sheet=spreadsheet().getSheetByName(CONFIG.records), keys=periodKeys(new Date());
            const rows=readRows(sheet,keys,players);
            saveRows(sheet,rows);
            const records=rows.filter(r=>Number(r[0])===id&&r[8]===period).map(r=>({duration:Number(r[3]),tableCount:r[4],score:r[10],correct:r[6],errors:r[7],date:new Date(r[2]).toISOString()}));
            return json({ok:true,scoreVersion:SCORE_VERSION,period,periodKey:keys[period],records});
        });
        if(q.action!=='ranking') return json({ok:true,scoreVersion:SCORE_VERSION,receiptVersion:1});
        const duration=Number(q.duration), period=q.period;
        if(!DURATIONS.includes(duration)||!PERIODS.includes(period)) throw Error('Parámetros inválidos');
        return locked(()=>{
            const ss=spreadsheet(), sheet=ss.getSheetByName(CONFIG.sheet), recordSheet=ss.getSheetByName(CONFIG.records);
            const keys=periodKeys(new Date()), players=listPlayers();
            // Nunca filtrar los récords personales por ACTIVO: deben poder recuperarse.
            const records=readRows(recordSheet,keys,players);
            const rows=activeRankingRows(records,players);
            saveRows(recordSheet,records);
            saveRows(sheet,rows);
            const ranking=rows.filter(r=>Number(r[3])===duration&&r[8]===period).sort(compare).slice(0,CONFIG.top).map((r,i)=>({position:i+1,playerId:r[0],name:r[1],date:new Date(r[2]).toISOString(),duration,tableCount:r[4],tables:String(r[5]),score:r[10],correct:r[6],errors:r[7]}));
            return json({ok:true,scoreVersion:SCORE_VERSION,duration,period,periodKey:keys[period],ranking});
        });
    } catch(error) { return json({ok:false,error:String(error.message)}); }
}
// API de resultados
function doPost(e) {
    let submissionId=null;
    try {
        const data=JSON.parse(e.postData.contents);
        if(data.submissionId!==undefined) {
            if(!validSubmissionId(data.submissionId)) throw Error('Identificador de misión inválido');
            submissionId=data.submissionId;
        }
        return locked(()=>{
            if(data.action==='createPlayer') return json(createPlayer(data.name));
            if(data.action && data.action!=='submitResult') throw Error('Acción inválida');
            if(data.scoreVersion!==SCORE_VERSION) throw Error('Actualiza el juego antes de enviar resultados');
            const previousReceipt=getReceipt(submissionId);
            if(previousReceipt && previousReceipt.ok) return json(previousReceipt);
            const players=listPlayers(), player=players.find(p=>p.id===Number(data.playerId)&&p.active);
            const {duration,correct,errors}=data;
            const tables=Array.isArray(data.tables)?[...new Set(data.tables)].sort((a,b)=>a-b):[];
            if(!player||!DURATIONS.includes(duration)||!tables.length||tables.some(n=>!Number.isInteger(n)||!TABLES.includes(n))||!Number.isInteger(correct)||!Number.isInteger(errors)||correct<0||errors<0||correct+errors>Math.ceil(duration/.15)+1) throw Error('Resultado inválido');
            const points=calculateScore(correct,tables);
            const now=new Date(), keys=periodKeys(now), sheet=spreadsheet().getSheetByName(CONFIG.sheet);
            const recordSheet=spreadsheet().getSheetByName(CONFIG.records);
            let records=readRows(recordSheet,keys,players);
            const personal={}, recordScores={}, results={};
            const previousRanking=activeRankingRows(records,players);
            for(const period of PERIODS) {
                const candidate=[player.id,player.name,now,duration,tables.length,tables.join(','),correct,errors,period,keys[period],points];
                const matches=r=>Number(r[0])===player.id&&Number(r[3])===duration&&r[8]===period;
                const personalPrevious=records.find(matches);
                personal[period]=!personalPrevious||compare(candidate,personalPrevious)<0;
                if(personal[period]) records=records.filter(r=>!matches(r)).concat([candidate]);
                // Si la misión no mejora la marca, devolver los puntos del récord anterior.
                recordScores[period]=personal[period]?points:personalPrevious[10];
            }
            // Clasificar de nuevo desde todos los récords vigentes: excluir a los
            // inactivos antes de ordenar y de aplicar el límite de veinte puestos.
            const rows=activeRankingRows(records,players);
            for(const period of PERIODS) {
                const group=rows.filter(r=>Number(r[3])===duration&&r[8]===period);
                const position=group.findIndex(r=>Number(r[0])===player.id)+1;
                const previousPosition=previousRanking.filter(r=>Number(r[3])===duration&&r[8]===period)
                    .findIndex(r=>Number(r[0])===player.id)+1;
                results[period]={position,classified:position>0,updated:position>0&&(!previousPosition||position<previousPosition)};
            }
            saveRows(recordSheet,records);
            saveRows(sheet,rows);
            SpreadsheetApp.flush();
            const result={ok:true,scoreVersion:SCORE_VERSION,score:points,results,personal,recordScores,submissionId};
            rememberReceipt(submissionId,result);
            return json(result);
        });
    } catch(error) {
        const result={ok:false,error:String(error.message),submissionId};
        if(!getReceipt(submissionId)?.ok) rememberReceipt(submissionId,result);
        return json(result);
    }
}
