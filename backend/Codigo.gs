// Configuración y preparación de Google Sheets
const CONFIG = {sheet:'Ranking', players:'Jugadores', records:'Records', timezone:'Europe/Madrid', top:20};
const PERIODS = ['day','week','month','all'];
const MISSION_DURATION = 90;
const STORED_DURATIONS = [60,90,180,300]; // No perder marcas antiguas de otras duraciones.
const COMPETITION_DURATIONS = [60,90]; // Las de un minuto siguen siendo marcas a superar.
const MISSION_VERSION = 1;
const TEST_PLAYER_ID = 1; // usuario_prueba: récords personales y ranking simulado.
const GROUPS = ['Ninguno','Clase 2ºA','Clase 2ºB','Clase 2ºC','Clase 2ºD'];
const GROUPS_VERSION = 1;
const HEADERS = ['ID_JUGADOR','NOMBRE','FECHA_HORA','DURACION','NUM_TABLAS','TABLAS','ACIERTOS','FALLOS','PERIODO','CLAVE_PERIODO','PUNTOS'];
const PLAYER_HEADERS = ['ID','NOMBRE','ACTIVO','FECHA_CREACION','ID_ACCESO','GRUPO'];

// Validar siempre la estructura de las hojas definitivas antes de operar.
// Una hoja ausente o incompatible provoca un error; no se crea ni se borra
// ninguna hoja automáticamente desde la API.
function hasHeaders(sheet,headers) {
    if(!sheet || sheet.getLastRow()===0) return false;
    const values=sheet.getRange(1,1,1,headers.length).getValues()[0];
    return headers.every((header,index)=>values[index]===header);
}
function requiredSheet(ss,name,headers) {
    const sheet=ss.getSheetByName(name);
    if(!hasHeaders(sheet,headers))
        throw Error('La hoja '+name+' no existe o no tiene los encabezados esperados. Revisa Google Sheets.');
    return sheet;
}
function resultSheet(ss,name) {
    return requiredSheet(ss,name,HEADERS);
}
function playerSheet(ss=spreadsheet()) {
    return requiredSheet(ss,CONFIG.players,PLAYER_HEADERS);
}

// Instalación desde cero. Si la base de datos ya existe con el esquema actual,
// puede repetirse sin reiniciar jugadores, récords, sesiones ni rankings.
function setup() {
    return locked(()=>{
        const ss=SpreadsheetApp.getActiveSpreadsheet();
        if(!ss) throw Error('Abre Apps Script desde la hoja de cálculo del juego.');
        const props=PropertiesService.getScriptProperties();
        const sheets=[
            {name:CONFIG.sheet,headers:HEADERS,formats:{'C2:C':'yyyy-mm-dd hh:mm:ss','F2:F':'@','J2:J':'@'}},
            {name:CONFIG.records,headers:HEADERS,formats:{'C2:C':'yyyy-mm-dd hh:mm:ss','F2:F':'@','J2:J':'@'}},
            {name:CONFIG.players,headers:PLAYER_HEADERS,formats:{'D2:D':'yyyy-mm-dd hh:mm:ss','E2:E':'00'}}
        ];
        // Comprobar todas las hojas existentes antes de crear o modificar alguna.
        for(const {name,headers} of sheets) {
            const sheet=ss.getSheetByName(name);
            if(sheet && sheet.getLastRow()>0 && !hasHeaders(sheet,headers))
                throw Error('La hoja '+name+' tiene un esquema incompatible. Revísala o archívala antes de ejecutar setup.');
        }
        // No cambiar la base de datos de una instalación activa por accidente.
        const configuredId=props.getProperty('SPREADSHEET_ID');
        if(configuredId && configuredId!==ss.getId())
            throw Error('Este proyecto ya está asociado a otra hoja de cálculo.');
        ss.setSpreadsheetTimeZone(CONFIG.timezone);
        for(const {name,headers,formats} of sheets) {
            const sheet=ss.getSheetByName(name)||ss.insertSheet(name);
            if(sheet.getLastRow()===0) sheet.getRange(1,1,1,headers.length).setValues([headers]);
            sheet.setFrozenRows(1);
            for(const [range,format] of Object.entries(formats))
                sheet.getRange(range).setNumberFormat(format);
        }
        props.setProperty('SPREADSHEET_ID',ss.getId());
        const players=listPlayers(playerSheet(ss));
        const maxId=players.reduce((max,p)=>Math.max(max,p.id),Number(props.getProperty('LAST_PLAYER_ID'))||0);
        props.setProperty('LAST_PLAYER_ID',String(maxId));
        sessionSecret(); // Mantener la clave de firma existente.
        legacyRecoveryLimit(players);
        SpreadsheetApp.flush();
    });
}
function spreadsheet() {
    const id=PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
    if(!id) throw Error('La base de datos no está configurada. Ejecuta setup solo al instalar el juego.');
    return SpreadsheetApp.openById(id);
}
function listPlayers(sheet=playerSheet()) {
    const rows=sheet.getDataRange().getValues().slice(1);
    const ids = new Set(), names = new Set(), result = [];
    for (const [index,[rawId,rawName,active,,rawAccessId,rawGroup]] of rows.entries()) {
        if (rawId === '' && rawName === '') continue;
        const id = Number(rawId), name = String(rawName).normalize('NFC').trim().replace(/\s+/g,' ');
        if (!Number.isSafeInteger(id) || id < 1 || !name || ids.has(id) || names.has(name.toLowerCase())) throw Error('ID o nombre inválido o duplicado en Jugadores');
        ids.add(id); names.add(name.toLowerCase());
        result.push({id,name,row:index+2,group:GROUPS.includes(rawGroup)?rawGroup:null,accessId:normalizeAccessId(rawAccessId),active:active===true || String(active).toUpperCase()==='TRUE' || String(active).toUpperCase()==='VERDADERO'});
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
// Calcular las referencias de dificultad una sola vez por ejecución.
const MAX_MEAN = Array(TABLES.length+1).fill(0);
for(let mask=1;mask<(1<<TABLES.length);mask++) {
    const group=TABLES.filter((_,i)=>mask&(1<<i));
    MAX_MEAN[group.length]=Math.max(MAX_MEAN[group.length],weightedMean(group));
}
function calculateScore(correct,tables) {
    const factor=MAX_VALUE*weightedMean(tables)/MAX_MEAN[tables.length]*(1+BONUS*(tables.length-1));
    return Math.round(correct*factor+1e-9);
}
// Identificación: el ID permanente vincula los datos; ID_ACCESO es un código
// elegido por el jugador, de 0 a 99. No se publica en el listado ni el ranking.
const AUTH_VERSION = 1;
const ACCESS_VERSION = 2;
const SESSION_VERSION = 3;
const PROFILE_VERSION = 1;
function normalizeAccessId(value) {
    if(typeof value!=='string' && typeof value!=='number') return null;
    const raw=String(value).trim();
    return /^\d{1,2}$/.test(raw)?Number(raw):null;
}
function validateGroup(group) {
    if(!GROUPS.includes(group)) throw Error('Elige un grupo válido.');
    return group;
}
// Solo el jugador identificado puede cambiar su propio grupo desde la web.
// El ID interno y todas sus marcas permanecen inalterados.
function changeGroup(data) {
    const player=verifySession(listPlayers(),data);
    const group=validateGroup(data.group);
    const sheet=playerSheet();
    sheet.getRange(player.row,6,1,1).setValues([[group]]);
    SpreadsheetApp.flush();
    const updated={...player,group};
    return isModernSession(data.sessionToken)?sessionResponse(updated,data.sessionToken):issueSession(updated);
}
function authError(message,code='SESSION_INVALID') {
    const error=Error(message);
    error.code=code;
    throw error;
}
function sessionSecret() {
    const props=PropertiesService.getScriptProperties();
    let secret=props.getProperty('PLAYER_SESSION_SECRET');
    if(!secret) {
        secret=Utilities.getUuid()+Utilities.getUuid()+Utilities.getUuid();
        props.setProperty('PLAYER_SESSION_SECRET',secret);
    }
    return secret;
}
// Firma antigua: se conserva para actualizar sesiones firmadas v1.
function signature(player,nonce) {
    return Utilities.computeHmacSha256Signature(
        'v1:'+player.id+':'+player.accessId+':'+nonce,sessionSecret()
    ).map(b=>(b&255).toString(16).padStart(2,'0')).join('');
}
// Sesión v2: el ID interno es permanente; el código de acceso y el nombre
// pueden cambiar sin invalidar un dispositivo previamente autorizado.
function sessionSignature(player,nonce) {
    return Utilities.computeHmacSha256Signature(
        'v2:'+player.id+':'+nonce,sessionSecret()
    ).map(b=>(b&255).toString(16).padStart(2,'0')).join('');
}
function sameToken(a,b) {
    if(typeof a!=='string'||a.length!==b.length) return false;
    let diff=0;
    for(let i=0;i<a.length;i++) diff|=a.charCodeAt(i)^b.charCodeAt(i);
    return diff===0;
}
function sessionResponse(player,token) {
    return {ok:true,authVersion:AUTH_VERSION,groupsVersion:GROUPS_VERSION,player:{id:player.id,name:player.name,accessId:player.accessId,group:player.group},sessionToken:token};
}
// Los IDs reciclados reciben una identidad nueva. Ningún token de la
// cuenta eliminada ni una selección legada por número puede autorizarla.
function recycledGeneration(id) {
    return PropertiesService.getScriptProperties().getProperty('PLAYER_ID_GENERATION_'+id);
}
function recycledSignature(player,nonce,generation) {
    return Utilities.computeHmacSha256Signature(
        'v3:'+player.id+':'+generation+':'+nonce,sessionSecret()
    ).map(b=>(b&255).toString(16).padStart(2,'0')).join('');
}
function isModernSession(token) {
    return typeof token==='string' && (token.startsWith('v2.') || token.startsWith('v3.'));
}
function issueSession(player) {
    const nonce=Utilities.getUuid().replace(/-/g,'');
    const generation=recycledGeneration(player.id);
    const token=generation
        ? 'v3.'+nonce+'.'+recycledSignature(player,nonce,generation)
        : 'v2.'+nonce+'.'+sessionSignature(player,nonce);
    return sessionResponse(player,token);
}
function verifySession(players,data) {
    const player=players.find(p=>p.id===Number(data.playerId)&&p.active);
    const token=data.sessionToken;
    if(!player||typeof token!=='string') authError('Vuelve a entrar desde Jugadores para identificarte.');
    const modern=/^v2\.([a-f0-9]{32})\.([a-f0-9]{64})$/.exec(token);
    const legacy=/^([a-f0-9]{32})\.([a-f0-9]{64})$/.exec(token);
    const recycled=/^v3\.([a-f0-9]{32})\.([a-f0-9]{64})$/.exec(token);
    const generation=recycledGeneration(player.id);
    let valid=false;
    if(generation) valid=Boolean(recycled && sameToken(recycled[2],recycledSignature(player,recycled[1],generation)));
    else if(modern) valid=sameToken(modern[2],sessionSignature(player,modern[1]));
    else if(legacy) {
        // Verifica la firma anterior con el código vigente o, al recuperar
        // una sesión, con el código que ya estaba guardado en ese navegador.
        // Un código sin la firma válida no autoriza a nadie.
        if(player.accessId!==null)
            valid=sameToken(legacy[2],signature(player,legacy[1]));
        const previous=data.action==='resume'?normalizeAccessId(data.previousAccessId):null;
        if(!valid&&previous!==null)
            valid=sameToken(legacy[2],signature({...player,accessId:previous},legacy[1]));
    }
    if(!valid) authError('Tu sesión ya no es válida. Vuelve a entrar desde Jugadores.');
    return player;
}
function resumeSession(data) {
    const player=verifySession(listPlayers(),data);
    return isModernSession(data.sessionToken)?sessionResponse(player,data.sessionToken):issueSession(player);
}
function loginPlayer(data) {
    const player=listPlayers().find(p=>p.id===Number(data.playerId)&&p.active);
    if(!player) authError('Jugador no disponible.','LOGIN_INVALID');
    if(player.accessId===null) authError('Todavía no tienes un ID de acceso. Elige uno.','ID_NOT_CONFIGURED');
    const props=PropertiesService.getScriptProperties(), key='AUTH_FAIL_'+player.id;
    const now=Date.now();
    let attempts=JSON.parse(props.getProperty(key)||'null');
    if(!attempts||attempts.until<=now) attempts={count:0,until:now+5*60*1000};
    if(attempts.count>=5) authError('Demasiados intentos. Espera unos minutos antes de volver a probar.','LOGIN_LIMIT');
    if(normalizeAccessId(data.accessId)!==player.accessId) {
        attempts.count++;
        if(attempts.count===5) attempts.until=now+5*60*1000;
        props.setProperty(key,JSON.stringify(attempts));
        authError('ID incorrecto.','LOGIN_INVALID');
    }
    props.deleteProperty(key);
    return issueSession(player);
}
// Compatibilidad con navegadores anteriores a las sesiones firmadas.
// Una recuperación no se consume: cada navegador antiguo puede obtener su
// propio token. Aceptar una selección sin credencial es una excepción de
// compatibilidad, no una autenticación segura.
const LEGACY_RECOVERY_LIMIT = 'LEGACY_RECOVERY_MAX_ID';
const LEGACY_RECOVERY_CLOSED = 'LEGACY_AUTO_V3_CLOSED';

// Delimitar los perfiles existentes cuando se activa esta revisión, sin
// generar autorizaciones por jugador ni afectar a las cuentas creadas después.
// Se ejecuta dentro del bloqueo, antes de permitir nuevas altas.
function legacyRecoveryLimit(players) {
    const props=PropertiesService.getScriptProperties();
    const stored=props.getProperty(LEGACY_RECOVERY_LIMIT);
    if(stored!==null) {
        const limit=Number(stored);
        if(Number.isSafeInteger(limit)&&limit>=0) return limit;
        throw Error('Configuración de recuperación antigua inválida.');
    }
    const limit=(players||listPlayers()).reduce((max,p)=>Math.max(max,p.id),0);
    props.setProperty(LEGACY_RECOVERY_LIMIT,String(limit));
    return limit;
}
// El administrador puede cerrar esta excepción sin revocar ningún token
// válido, cuando ya no queden navegadores de la versión antigua por actualizar.
function habilitarMigracionLegada() {
    return locked(()=>{
        legacyRecoveryLimit();
        PropertiesService.getScriptProperties().deleteProperty(LEGACY_RECOVERY_CLOSED);
    });
}
function cerrarMigracionLegada() {
    return locked(()=>{
        legacyRecoveryLimit();
        PropertiesService.getScriptProperties().setProperty(LEGACY_RECOVERY_CLOSED,'1');
    });
}
function migrateLegacyPlayer(data) {
    const props=PropertiesService.getScriptProperties();
    if(props.getProperty(LEGACY_RECOVERY_CLOSED))
        authError('La recuperación de navegadores antiguos está cerrada. Identifícate.','LEGACY_UNAVAILABLE');
    const players=listPlayers();
    const player=players.find(p=>p.id===Number(data.playerId)&&p.active);
    if(!player||recycledGeneration(player.id)||player.id>legacyRecoveryLimit(players))
        authError('Este jugador no tiene compatibilidad con la selección antigua. Identifícate.','LEGACY_UNAVAILABLE');
    // Incluso un perfil sin código puede obtener la sesión: el navegador
    // le pedirá elegir el ID y el grupo pendiente, si procede.
    return issueSession(player);
}
// Alta del código de un jugador antiguo que nunca había elegido uno.
// doPost mantiene el bloqueo durante lectura y escritura: no se puede sustituir
// un ID ya asignado desde este endpoint, ni reclamar un jugador inactivo.
function assignAccessId(data) {
    const accessId=normalizeAccessId(data.accessId);
    if(accessId===null) throw Error('Introduce un ID entre 0 y 99.');
    const player=listPlayers().find(p=>p.id===Number(data.playerId)&&p.active);
    if(!player) authError('Jugador no disponible.','LOGIN_INVALID');
    if(player.accessId!==null) authError('Ya tienes un ID asignado. Utilízalo para entrar.','ID_ALREADY_ASSIGNED');
    const sheet=playerSheet();
    const existing=sheet.getRange(player.row,5,1,1).getValues()[0][0];
    if(existing!=='' && existing!==null) throw Error('Pide al administrador que revise el ID de acceso.');
    sheet.getRange(player.row,5,1,1).setValues([[accessId]]);
    SpreadsheetApp.flush();
    PropertiesService.getScriptProperties().deleteProperty('AUTH_FAIL_'+player.id);
    return issueSession({...player,accessId});
}
// El nombre es único incluso entre jugadores inactivos. Al editar, excluir
// únicamente el mismo ID interno de la comprobación de duplicados.
function validatePlayerName(rawName,players,exceptId=null) {
    if(typeof rawName!=='string') throw Error('Introduce un nombre válido');
    const name=rawName.normalize('NFC').trim().replace(/\s+/g,' ');
    if(name.length<2||name.length>30||!/^\p{L}[\p{L}\p{M}\p{N} _'’-]*$/u.test(name))
        throw Error('Usa de 2 a 30 caracteres: letras, números, espacios o guiones');
    if(players.some(p=>p.id!==exceptId&&p.name.toLowerCase()===name.toLowerCase()))
        throw Error('Ese nombre ya existe. Elige otro alias o selecciona el jugador existente.');
    return name;
}
// Actualiza solo el propio perfil. La operación se ejecuta bajo el bloqueo
// común de doPost y conserva ID interno, estado y fecha de creación.
function updatePlayer(data) {
    const players=listPlayers(), player=verifySession(players,data);
    const name=validatePlayerName(data.name,players,player.id);
    const accessId=normalizeAccessId(data.accessId);
    if(accessId===null) throw Error('Introduce un ID entre 0 y 99.');
    const group=validateGroup(data.group);
    const sheet=playerSheet();
    // Una sola escritura de B:F, preservando los valores de ACTIVO y FECHA_CREACION.
    const fields=sheet.getRange(player.row,2,1,5);
    const current=fields.getValues()[0];
    const formulas=typeof fields.getFormulas==='function'?fields.getFormulas()[0]:[];
    for(const i of [1,2]) if(formulas[i]) current[i]=formulas[i];
    current[0]=name;
    current[3]=accessId;
    current[4]=group;
    fields.setValues([current]);
    SpreadsheetApp.flush();
    if(accessId!==player.accessId) PropertiesService.getScriptProperties().deleteProperty('AUTH_FAIL_'+player.id);
    const updated={...player,name,accessId,group};
    return isModernSession(data.sessionToken)?sessionResponse(updated,data.sessionToken):issueSession(updated);
}
// Congelar los huecos actuales una sola vez. No reciclar futuras bajas.
// Se excluyen todos los jugadores (también inactivos), referencias en las
// hojas de resultados y el ID reservado de la cuenta de prueba.
const REUSABLE_IDS_KEY = 'REUSABLE_PLAYER_IDS_V1';
function referencedIds(ss=spreadsheet()) {
    const ids=new Set();
    for(const name of [CONFIG.records,CONFIG.sheet]) {
        const sheet=resultSheet(ss,name);
        if(sheet.getLastRow()>1) for(const [raw] of sheet.getRange(2,1,sheet.getLastRow()-1,1).getValues()) {
            const id=Number(raw);
            if(Number.isSafeInteger(id)&&id>0) ids.add(id);
        }
    }
    return ids;
}
function reusableIds(players,ss=spreadsheet()) {
    const props=PropertiesService.getScriptProperties();
    const stored=props.getProperty(REUSABLE_IDS_KEY);
    if(stored!==null) {
        const ids=JSON.parse(stored);
        if(!Array.isArray(ids)||ids.some(id=>!Number.isSafeInteger(id)||id<2)||new Set(ids).size!==ids.length)
            throw Error('Lista de huecos de ID inválida.');
        return ids;
    }
    const blocked=referencedIds(ss);
    blocked.add(TEST_PLAYER_ID);
    for(const p of players) blocked.add(p.id);
    const last=players.reduce((max,p)=>Math.max(max,p.id),Number(props.getProperty('LAST_PLAYER_ID'))||0);
    // El juego tiene pocos jugadores. En una instalación anormalmente grande
    // conservar la numeración incremental, sin crear una propiedad gigantesca.
    const ids=[];
    if(last<=1000) for(let id=2;id<=last;id++) if(!blocked.has(id)&&!recycledGeneration(id)) ids.push(id);
    props.setProperty(REUSABLE_IDS_KEY,JSON.stringify(ids));
    return ids;
}
// Alta bajo el mismo bloqueo de escritura que el ranking.
function createPlayer(rawName,rawAccessId,rawGroup) {
    const group=validateGroup(rawGroup);
    const accessId=normalizeAccessId(rawAccessId);
    if(accessId===null) throw Error('Introduce un ID entre 0 y 99');
    const sheet=playerSheet();
    const players=listPlayers();
    const name=validatePlayerName(rawName,players);
    const props=PropertiesService.getScriptProperties();
    const lastId=players.reduce((max,p)=>Math.max(max,p.id),Number(props.getProperty('LAST_PLAYER_ID'))||0);
    const blocked=referencedIds();
    for(const p of players) blocked.add(p.id);
    blocked.add(TEST_PLAYER_ID);
    const holes=reusableIds(players).filter(id=>id<=lastId&&!blocked.has(id)&&!recycledGeneration(id));
    const reused=holes.shift();
    const id=reused===undefined?lastId+1:reused;
    if(!Number.isSafeInteger(id)) throw Error('No se pudo asignar un ID');
    // Reservar primero: una alta fallida no devuelve el hueco al conjunto.
    props.setProperty(REUSABLE_IDS_KEY,JSON.stringify(holes));
    props.setProperty('LAST_PLAYER_ID',String(Math.max(lastId,id)));
    if(reused!==undefined) {
        props.setProperty('PLAYER_ID_GENERATION_'+id,Utilities.getUuid());
        props.deleteProperty('AUTH_FAIL_'+id);
    }
    const now=new Date();
    sheet.appendRow([id,name,true,now,accessId,group]);
    return issueSession({id,name,accessId,group});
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
    reusableIds(players);
    if(sheet.getLastRow()<2) return [];
    const names = new Map(players.map(p=>[String(p.id),p.name]));
    return sheet.getRange(2,1,sheet.getLastRow()-1,HEADERS.length).getValues()
        .filter(r=>names.has(String(r[0])) && PERIODS.includes(r[8]) && String(r[9])===keys[r[8]] && STORED_DURATIONS.includes(Number(r[3])))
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
// Selección de la mejor marca real de 60 o 90 s por jugador y periodo.
// La duración original se conserva y 180/300 s no compiten.
function competitiveRecords(records) {
    const best=new Map();
    for(const row of records) {
        if(!COMPETITION_DURATIONS.includes(Number(row[3]))) continue;
        const key=Number(row[0])+':'+row[8], old=best.get(key);
        if(!old||compare(row,old)<0) best.set(key,row);
    }
    return [...best.values()];
}
// Ranking es una proyección de Records, excluyendo inactivos y la cuenta de prueba.
function activeRankingRows(records,players) {
    const activeIds=new Set(players.filter(p=>p.active&&p.id!==TEST_PLAYER_ID).map(p=>p.id));
    const groups=new Map();
    for(const row of competitiveRecords(records)) {
        if(!activeIds.has(Number(row[0]))) continue;
        const period=row[8];
        if(!groups.has(period)) groups.set(period,[]);
        groups.get(period).push(row);
    }
    return [...groups.values()].flatMap(rows=>rows.sort(compare).slice(0,CONFIG.top));
}
function rankPosition(rows,period,id) {
    return rows.filter(r=>r[8]===period).findIndex(r=>Number(r[0])===id)+1;
}
function hypotheticalPosition(rows,period,candidate) {
    if(!candidate) return 0;
    const pool=rows.filter(r=>r[8]===period).concat([candidate]).sort(compare).slice(0,CONFIG.top);
    return rankPosition(pool,period,Number(candidate[0]));
}
function standing(position,previous=0) {
    return {position,classified:position>0,updated:position>0&&(!previous||position<previous)};
}
function rankingEntries(rows,period,players) {
    const groups=new Map(players.map(p=>[p.id,p.group]));
    return rows.filter(r=>r[8]===period).map((r,i)=>({
        position:i+1,playerId:r[0],name:r[1],group:groups.get(Number(r[0]))??null,date:new Date(r[2]).toISOString(),
        duration:Number(r[3]),tableCount:r[4],tables:String(r[5]),score:r[10],correct:r[6],errors:r[7]
    }));
}
// Fecha de fin estable incluso si el cliente reintenta días después.
// Los periodos caducados no se trasladan al día/semana/mes del envío.
// La fecha proviene del cliente; no es una prueba criptográfica de juego.
function playedAt(data,now) {
    if(data.finishedAt===undefined) return now;
    if(typeof data.finishedAt!=='number'||!Number.isSafeInteger(data.finishedAt)||data.finishedAt<0||data.finishedAt>now.getTime()+300000)
        throw Error('Fecha de misión inválida. Revisa el reloj del dispositivo.');
    return new Date(Math.min(data.finishedAt,now.getTime()));
}
// Opcional: ejecutar manualmente desde Apps Script para refrescar ambas hojas ahora.
// Las consultas y las nuevas misiones también aplican la escala automáticamente.
function recalcularPuntuaciones() {
    return locked(()=>{
        const ss=spreadsheet(), players=listPlayers(), keys=periodKeys(new Date());
        const recordSheet=resultSheet(ss,CONFIG.records), rankSheet=resultSheet(ss,CONFIG.sheet);
        const records=readRows(recordSheet,keys,players), rows=activeRankingRows(records,players);
        saveRows(recordSheet,records);
        saveRows(rankSheet,rows);
        SpreadsheetApp.flush();
        return records.length;
    });
}
// Acuse temporal de guardado para confirmar un POST cuya respuesta se perdió.
// No se crea un historial de partidas: la caché caduca y las marcas siguen en Records.
function validSubmissionId(id) { return typeof id==='string' && /^[a-f0-9]{32}$/.test(id); }
function getReceipt(id) {
    if(!validSubmissionId(id)) return null;
    try {
        const raw=CacheService.getScriptCache().get('mission:v'+SCORE_VERSION+':mission1:'+id);
        return raw ? JSON.parse(raw) : null;
    } catch(error) { console.warn('No se pudo leer el acuse: '+error.message); return null; }
}
function rememberReceipt(id,result) {
    if(!validSubmissionId(id)) return;
    try { CacheService.getScriptCache().put('mission:v'+SCORE_VERSION+':mission1:'+id,JSON.stringify(result),result.ok?21600:120); }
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
        if(q.action==='players') return locked(()=>{
            const players=listPlayers();
            legacyRecoveryLimit(players);
            return json({ok:true,authVersion:AUTH_VERSION,groupsVersion:GROUPS_VERSION,accessVersion:ACCESS_VERSION,sessionVersion:SESSION_VERSION,profileVersion:PROFILE_VERSION,players:players.filter(p=>p.active).map(({id,name,accessId,group})=>({id,name,group,hasAccessId:accessId!==null,...(recycledGeneration(id)?{recycledId:true}:{})}))});
        });
        if(q.action==='records') authError('Identifícate para consultar tus récords.');
        if(q.action!=='ranking'&&q.action!=='rankings') return json({ok:true,scoreVersion:SCORE_VERSION,missionVersion:MISSION_VERSION,duration:MISSION_DURATION,receiptVersion:1,authVersion:AUTH_VERSION,groupsVersion:GROUPS_VERSION,accessVersion:ACCESS_VERSION,legacyMigrationVersion:4,groupSelectionVersion:1,sessionVersion:SESSION_VERSION,profileVersion:PROFILE_VERSION});
        const bundle=q.action==='rankings';
        const duration=Number(q.duration||MISSION_DURATION), period=q.period||'all', group=q.group||null;
        if(duration!==MISSION_DURATION||!PERIODS.includes(period)) throw Error('Actualiza el juego: misión de 90 segundos.');
        if(group!==null && (period!=='all'||!GROUPS.slice(1).includes(group)))
            throw Error('Los rankings de clase son exclusivamente históricos.');
        return locked(()=>{
            const ss=spreadsheet(), sheet=resultSheet(ss,CONFIG.sheet), recordSheet=resultSheet(ss,CONFIG.records);
            const keys=periodKeys(new Date()), players=listPlayers();
            const records=readRows(recordSheet,keys,players);
            const rows=activeRankingRows(records,players);
            saveRows(recordSheet,records);
            saveRows(sheet,rows);
            const groupRows=group===null?[]:activeRankingRows(records,players.filter(p=>p.group===group));
            if(bundle) {
                const rankings=Object.fromEntries(PERIODS.map(p=>[p,rankingEntries(rows,p,players)]));
                if(group) rankings.group=rankingEntries(groupRows,'all',players);
                return json({ok:true,scoreVersion:SCORE_VERSION,missionVersion:MISSION_VERSION,duration,group,periodKeys:keys,rankings});
            }
            return json({ok:true,scoreVersion:SCORE_VERSION,missionVersion:MISSION_VERSION,duration,period,group,periodKey:keys[period],ranking:rankingEntries(group?groupRows:rows,period,players)});
        });
    } catch(error) { return json({ok:false,error:String(error.message),code:error.code}); }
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
            legacyRecoveryLimit();
            if(data.action==='createPlayer') return json(createPlayer(data.name,data.accessId,data.group));
            if(data.action==='changeGroup') return json(changeGroup(data));
            if(data.action==='updatePlayer') return json(updatePlayer(data));
            if(data.action==='login') return json(loginPlayer(data));
            if(data.action==='assignAccessId') return json(assignAccessId(data));
            if(data.action==='migrateLegacyPlayer') return json(migrateLegacyPlayer(data));
            if(data.action==='resume') return json(resumeSession(data));
            if(data.action==='records') {
                const players=listPlayers(), player=verifySession(players,data), period=data.period;
                if(!PERIODS.includes(period)) throw Error('Periodo inválido');
                const sheet=resultSheet(spreadsheet(),CONFIG.records), keys=periodKeys(new Date());
                const rows=readRows(sheet,keys,players);
                saveRows(sheet,rows);
                const records=competitiveRecords(rows).filter(r=>Number(r[0])===player.id&&r[8]===period).map(r=>({duration:Number(r[3]),tableCount:r[4],score:r[10],correct:r[6],errors:r[7],date:new Date(r[2]).toISOString()}));
                return json({ok:true,scoreVersion:SCORE_VERSION,missionVersion:MISSION_VERSION,period,periodKey:keys[period],records});
            }
            if(data.action && data.action!=='submitResult') throw Error('Acción inválida');
            if(data.scoreVersion!==SCORE_VERSION) throw Error('Actualiza el juego antes de enviar resultados');
            const players=listPlayers(), player=verifySession(players,data);
            const previousReceipt=getReceipt(submissionId);
            if(previousReceipt && previousReceipt.ok) return json(previousReceipt);
            const {duration,correct,errors}=data;
            const tables=Array.isArray(data.tables)?[...new Set(data.tables)].sort((a,b)=>a-b):[];
            if(!player||duration!==MISSION_DURATION||!tables.length||tables.some(n=>!Number.isInteger(n)||!TABLES.includes(n))||!Number.isInteger(correct)||!Number.isInteger(errors)||correct<0||errors<0||correct+errors>Math.ceil(duration/.15)+1)
                throw Error('Resultado inválido. Actualiza el juego para la misión de 90 segundos.');
            const points=calculateScore(correct,tables);
            const now=new Date(), keys=periodKeys(now), date=playedAt(data,now), playedKeys=periodKeys(date);
            const ss=spreadsheet(), sheet=resultSheet(ss,CONFIG.sheet), recordSheet=resultSheet(ss,CONFIG.records);
            let records=readRows(recordSheet,keys,players);
            const personal={}, recordScores={}, recordExists={}, results={}, candidates={};
            const previousBest=competitiveRecords(records), previousRanking=activeRankingRows(records,players);
            const classPlayers=GROUPS.slice(1).includes(player.group)?players.filter(p=>p.group===player.group):null;
            const previousGroup=classPlayers?activeRankingRows(records,classPlayers):[];
            for(const period of PERIODS) {
                const matches=r=>Number(r[0])===player.id&&r[8]===period;
                const previous=previousBest.find(matches);
                personal[period]=false;
                recordScores[period]=previous?previous[10]:0;
                recordExists[period]=Boolean(previous);
                // Solo los periodos vigentes en la fecha real del juego.
                if(playedKeys[period]!==keys[period]) continue;
                const candidate=[player.id,player.name,date,duration,tables.length,tables.join(','),correct,errors,period,playedKeys[period],points];
                candidates[period]=candidate;
                recordExists[period]=true;
                const matchesDuration=r=>matches(r)&&Number(r[3])===duration;
                const previousDuration=records.find(matchesDuration);
                if(!previousDuration||compare(candidate,previousDuration)<0) records=records.filter(r=>!matchesDuration(r)).concat([candidate]);
                personal[period]=!previous||compare(candidate,previous)<0;
                if(personal[period]) recordScores[period]=points;
            }
            const rows=activeRankingRows(records,players), simulatedRanking=player.id===TEST_PLAYER_ID;
            for(const period of PERIODS) {
                const position=simulatedRanking?hypotheticalPosition(rows,period,candidates[period]):rankPosition(rows,period,player.id);
                const previousPosition=simulatedRanking?0:rankPosition(previousRanking,period,player.id);
                results[period]=standing(position,previousPosition);
            }
            if(classPlayers) {
                const groupRows=activeRankingRows(records,classPlayers);
                const position=simulatedRanking?hypotheticalPosition(groupRows,'all',candidates.all):rankPosition(groupRows,'all',player.id);
                results.group=standing(position,simulatedRanking?0:rankPosition(previousGroup,'all',player.id));
            }
            saveRows(recordSheet,records);
            saveRows(sheet,rows);
            SpreadsheetApp.flush();
            const result={ok:true,scoreVersion:SCORE_VERSION,missionVersion:MISSION_VERSION,score:points,results,personal,recordScores,recordExists,simulatedRanking,group:classPlayers?player.group:null,finishedAt:date.getTime(),submissionId};
            rememberReceipt(submissionId,result);
            return json(result);
        });
    } catch(error) {
        const result={ok:false,error:String(error.message),code:error.code,submissionId};
        if(!getReceipt(submissionId)?.ok) rememberReceipt(submissionId,result);
        return json(result);
    }
}
