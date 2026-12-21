// Configuración y preparación de Google Sheets
const CONFIG = {sheet:'Ranking', players:'Jugadores', records:'Records', timezone:'Europe/Madrid', top:20};
const PERIODS = ['day','week','month','all'];
const DURATIONS = [60,180,300];
const HEADERS = ['ID_JUGADOR','NOMBRE','FECHA_HORA','DURACION','NUM_TABLAS','TABLAS','ACIERTOS','FALLOS','PERIODO','CLAVE_PERIODO'];
function setup() {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID',ss.getId());
    ss.setSpreadsheetTimeZone(CONFIG.timezone);
    for (const name of [CONFIG.sheet, CONFIG.records]) {
    const rank = ss.getSheetByName(name) || ss.insertSheet(name);
    rank.getRange(1,1,1,10).setValues([HEADERS]);
    rank.setFrozenRows(1);
    rank.getRange('C2:C').setNumberFormat('yyyy-mm-dd hh:mm:ss');
    rank.getRange('F2:F').setNumberFormat('@');
    rank.getRange('J2:J').setNumberFormat('@');
    }
    const players = ss.getSheetByName(CONFIG.players) || ss.insertSheet(CONFIG.players);
    players.getRange(1,1,1,3).setValues([['ID','NOMBRE','ACTIVO']]);
    players.setFrozenRows(1);
}
function spreadsheet() {
    return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID'));
}
function listPlayers() {
    const rows = spreadsheet().getSheetByName(CONFIG.players).getDataRange().getValues().slice(1);
    const ids = new Set(), names = new Set(), result = [];
    for (const [rawId,rawName,active] of rows) {
        if (rawId === '' && rawName === '') continue;
        const id = Number(rawId), name = String(rawName).normalize('NFC').trim().replace(/\s+/g,' ');
        if (!Number.isSafeInteger(id) || id < 1 || !name || ids.has(id) || names.has(name.toLowerCase())) throw Error('ID o nombre inválido o duplicado en Jugadores');
        ids.add(id); names.add(name.toLowerCase());
        result.push({id,name,active:active===true || String(active).toUpperCase()==='TRUE' || String(active).toUpperCase()==='VERDADERO'});
    }
    return result;
}
// Calendario y orden de clasificación
function periodKeys(now) {
    const day = Utilities.formatDate(now,CONFIG.timezone,'yyyy-MM-dd');
    const monday = new Date(day+'T12:00:00Z');
    monday.setUTCDate(monday.getUTCDate()-(monday.getUTCDay()+6)%7);
    return {day,week:monday.toISOString().slice(0,10),month:day.slice(0,7),all:'all'};
}
function compare(a,b) {
    return b[4]-a[4] || b[6]-a[6] || a[7]-b[7] || new Date(a[2])-new Date(b[2]);
}
function readRows(sheet,keys,players) {
    if(sheet.getLastRow()<2) return [];
    const names = new Map(players.map(p=>[String(p.id),p.name]));
    return sheet.getRange(2,1,sheet.getLastRow()-1,10).getValues().filter(r=>names.has(String(r[0])) && PERIODS.includes(r[8]) && String(r[9])===keys[r[8]] && DURATIONS.includes(Number(r[3]))).map(r=>{r[1]=names.get(String(r[0]));return r;});
}
function saveRows(sheet,rows) {
    const old = sheet.getLastRow()-1;
    if(rows.length) sheet.getRange(2,1,rows.length,10).setValues(rows);
    if(old>rows.length) sheet.getRange(rows.length+2,1,old-rows.length,10).clearContent();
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
        if(q.action==='players') return json({ok:true,players:listPlayers().filter(p=>p.active).map(({id,name})=>({id,name}))});
        if(q.action==='records') return locked(()=>{
            const players=listPlayers(), id=Number(q.playerId), period=q.period;
            if(!players.some(p=>p.id===id&&p.active)||!PERIODS.includes(period)) throw Error('Parámetros inválidos');
            const sheet=spreadsheet().getSheetByName(CONFIG.records), keys=periodKeys(new Date());
            const rows=readRows(sheet,keys,players);
            saveRows(sheet,rows);
            const records=rows.filter(r=>Number(r[0])===id&&r[8]===period).map(r=>({duration:Number(r[3]),tableCount:r[4],correct:r[6],errors:r[7],date:new Date(r[2]).toISOString()}));
            return json({ok:true,period,periodKey:keys[period],records});
        });
        if(q.action!=='ranking') return json({ok:true});
        const duration=Number(q.duration), period=q.period;
        if(!DURATIONS.includes(duration)||!PERIODS.includes(period)) throw Error('Parámetros inválidos');
        return locked(()=>{
            const sheet=spreadsheet().getSheetByName(CONFIG.sheet), keys=periodKeys(new Date());
            const rows=readRows(sheet,keys,listPlayers());
            saveRows(sheet,rows);
            const ranking=rows.filter(r=>Number(r[3])===duration&&r[8]===period).sort(compare).slice(0,CONFIG.top).map((r,i)=>({position:i+1,playerId:r[0],name:r[1],date:new Date(r[2]).toISOString(),duration,tableCount:r[4],tables:String(r[5]),correct:r[6],errors:r[7]}));
            return json({ok:true,duration,period,periodKey:keys[period],ranking});
        });
    } catch(error) { return json({ok:false,error:String(error.message)}); }
}
// API de resultados
function doPost(e) {
    try {
        const data=JSON.parse(e.postData.contents);
        return locked(()=>{
            const players=listPlayers(), player=players.find(p=>p.id===Number(data.playerId)&&p.active);
            const {duration,correct,errors}=data;
            const tables=Array.isArray(data.tables)?[...new Set(data.tables)].sort((a,b)=>a-b):[];
            if(!player||!DURATIONS.includes(duration)||!tables.length||tables.some(n=>!Number.isInteger(n)||n<0||n>10)||!Number.isInteger(correct)||!Number.isInteger(errors)||correct<0||errors<0||correct+errors>Math.ceil(duration/.15)+1) throw Error('Resultado inválido');
            const now=new Date(), keys=periodKeys(now), sheet=spreadsheet().getSheetByName(CONFIG.sheet);
            let rows=readRows(sheet,keys,players);
            const recordSheet=spreadsheet().getSheetByName(CONFIG.records);
            let records=readRows(recordSheet,keys,players);
            const personal={};
            const results={};
            for(const period of PERIODS) {
                let group=rows.filter(r=>Number(r[3])===duration&&r[8]===period);
                rows=rows.filter(r=>!(Number(r[3])===duration&&r[8]===period));
                const candidate=[player.id,player.name,now,duration,tables.length,tables.join(','),correct,errors,period,keys[period]];
                const matches=r=>Number(r[0])===player.id&&Number(r[3])===duration&&r[8]===period;
                const personalPrevious=records.find(matches);
                personal[period]=!personalPrevious||compare(candidate,personalPrevious)<0;
                if(personal[period]) records=records.filter(r=>!matches(r)).concat([candidate]);
                const previous=group.find(r=>Number(r[0])===player.id);
                const improved=!previous||compare(candidate,previous)<0;
                if(improved) group=group.filter(r=>Number(r[0])!==player.id).concat([candidate]);
                group.sort(compare); group=group.slice(0,CONFIG.top);
                const position=group.findIndex(r=>Number(r[0])===player.id)+1;
                results[period]={position,classified:position>0,updated:improved&&position>0};
                rows.push(...group);
            }
            saveRows(sheet,rows);
            saveRows(recordSheet,records);
            return json({ok:true,results,personal});
        });
    } catch(error) { return json({ok:false,error:String(error.message)}); }
}
