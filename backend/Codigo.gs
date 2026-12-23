// Configuración y preparación de Google Sheets
const CONFIG = {sheet:'Ranking', players:'Jugadores', records:'Records', timezone:'Europe/Madrid', top:20};
const PERIODS = ['day','week','month','all'];
const DURATIONS = [60,180,300];
const GROUPS = ['Ninguno','Clase 2ºA','Clase 2ºB','Clase 2ºC','Clase 2ºD'];
const GROUPS_VERSION = 1;
const HEADERS = ['ID_JUGADOR','NOMBRE','FECHA_HORA','DURACION','NUM_TABLAS','TABLAS','ACIERTOS','FALLOS','PERIODO','CLAVE_PERIODO','PUNTOS'];
// Comprueba el esquema antes de tocar las hojas. Una hoja antigua (sin PUNTOS)
// no se puede utilizar como si contuviera las marcas del sistema actual.
function hasCurrentRankingHeaders(sheet) {
    if(!sheet || sheet.getLastRow()===0) return false;
    const columns=sheet.getRange(1,1,1,HEADERS.length).getValues()[0];
    return HEADERS.every((header,index)=>columns[index]===header);
}
// Compatibilidad durante la publicación: la API nueva puede funcionar tanto
// antes como después de ejecutar migrarHojasRanking. Las hojas _v2 tienen
// prioridad mientras existan: nunca escribir en las hojas antiguas por error.
function resultSheet(ss,name) {
    const sheet=ss.getSheetByName(name+'_v2') || ss.getSheetByName(name);
    if(!hasCurrentRankingHeaders(sheet))
        throw Error('La hoja de datos de '+name+' no existe o no tiene los encabezados actuales.');
    return sheet;
}
// Ejecutar MANUALMENTE una vez desde el editor de Apps Script.
// Conserva la misma hoja (ID, filas y formatos), no copia ni recalcula datos.
// Se comprueban las DOS hojas de origen antes de eliminar ninguna antigua.
// Si se interrumpe el proceso, se puede repetir sin borrar las ya migradas.
function migrarHojasRanking() {
    return locked(()=>{
        const ss=spreadsheet();
        const plan=[CONFIG.sheet,CONFIG.records].map(name=>{
            const source=ss.getSheetByName(name+'_v2');
            const destination=ss.getSheetByName(name);
            if(!hasCurrentRankingHeaders(source || destination))
                throw Error('Migración cancelada: falta una hoja actual válida para '+name+'. No se han eliminado hojas.');
            return {name,source,destination};
        });
        const renamed=[];
        for(const {name,source,destination} of plan) {
            if(!source) continue; // Ya migrada; conservar la hoja definitiva.
            if(destination) ss.deleteSheet(destination); // Solo la pestaña antigua.
            source.setName(name); // Mantener la hoja actual y sus datos intactos.
            SpreadsheetApp.flush();
            renamed.push(name);
        }
        const message=renamed.length
            ? 'Migración completada: '+renamed.join(', ')+'.'
            : 'Las hojas Ranking y Records ya están migradas.';
        console.log(message);
        return message;
    });
}
function setup() {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    // setup no sobreescribe una hoja del sistema antiguo ni crea una segunda
    // copia mientras exista una pestaña v2. Para versiones incompatibles,
    // archivar primero las hojas antiguas (por ejemplo, con sufijo _v1).
    for(const name of [CONFIG.sheet,CONFIG.records]) {
        if(ss.getSheetByName(name+'_v2'))
            throw Error('Ya existen datos v2. Ejecuta migrarHojasRanking, no setup.');
        const sheet=ss.getSheetByName(name);
        if(sheet && sheet.getLastRow()>0 && !hasCurrentRankingHeaders(sheet))
            throw Error('Archiva la hoja antigua '+name+' antes de ejecutar setup.');
    }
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
    prepararGrupos();
}
function spreadsheet() {
    return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID'));
}
function listPlayers() {
    const rows = spreadsheet().getSheetByName(CONFIG.players).getDataRange().getValues().slice(1);
    const ids = new Set(), names = new Set(), result = [];
    for (const [index,[rawId,rawName,active,createdAt,rawAccessId,rawGroup]] of rows.entries()) {
        if (rawId === '' && rawName === '') continue;
        const id = Number(rawId), name = String(rawName).normalize('NFC').trim().replace(/\s+/g,' ');
        if (!Number.isSafeInteger(id) || id < 1 || !name || ids.has(id) || names.has(name.toLowerCase())) throw Error('ID o nombre inválido o duplicado en Jugadores');
        ids.add(id); names.add(name.toLowerCase());
        result.push({id,name,row:index+2,group:GROUPS.includes(rawGroup)?rawGroup:null,accessId:normalizeAccessId(rawAccessId),createdAt:createdAt instanceof Date && !isNaN(createdAt.getTime()) ? createdAt.toISOString() : null,active:active===true || String(active).toUpperCase()==='TRUE' || String(active).toUpperCase()==='VERDADERO'});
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
// Identificación: el ID permanente vincula los datos; ID_ACCESO es un código
// elegido por el jugador, de 0 a 99. No se publica en el listado ni el ranking.
const AUTH_VERSION = 1;
const ACCESS_VERSION = 2;
const SESSION_VERSION = 2;
const PROFILE_VERSION = 1;
function normalizeAccessId(value) {
    if(typeof value!=='string' && typeof value!=='number') return null;
    const raw=String(value).trim();
    return /^\d{1,2}$/.test(raw)?Number(raw):null;
}
// Ejecutar una vez tras instalar la nueva versión. Conserva los IDs y las marcas.
function prepararIdentificacion() {
    return locked(()=>{
        const sheet=spreadsheet().getSheetByName(CONFIG.players);
        const header=sheet.getRange(1,5,1,1).getValues()[0][0];
        if(header!=='' && header!=='ID_ACCESO') throw Error('La columna E de Jugadores ya contiene otro encabezado.');
        const count=sheet.getLastRow()-1;
        if(count>0) {
            const rows=sheet.getRange(2,1,count,5).getValues();
            const codes=rows.map(([id,name,active,date,code])=>{
                if(id==='' && name==='') return [''];
                // No inventar el código de los jugadores antiguos: lo elegirán al entrar.
                if(code==='' || code===null) return [''];
                const normalized=normalizeAccessId(code);
                if(normalized===null) throw Error('ID_ACCESO inválido para '+name+'. Debe estar entre 0 y 99.');
                return [normalized];
            });
            sheet.getRange(2,5,count,1).setValues(codes);
        }
        sheet.getRange(1,5,1,1).setValues([['ID_ACCESO']]);
        sheet.getRange('E2:E').setNumberFormat('00');
        sessionSecret();
        SpreadsheetApp.flush();
    });
}
// Añade GRUPO a la pestaña Jugadores. Conserva los valores válidos y las marcas.
// También prepara la identificación si todavía no se había actualizado.
function prepararGrupos() {
    prepararIdentificacion();
    return locked(()=>{
        const sheet=spreadsheet().getSheetByName(CONFIG.players);
        const header=sheet.getRange(1,6,1,1).getValues()[0][0];
        if(header!=='' && header!=='GRUPO') throw Error('La columna F de Jugadores ya contiene otro encabezado.');
        const count=sheet.getLastRow()-1;
        if(count>0) {
            const rows=sheet.getRange(2,1,count,6).getValues();
            const groups=rows.map(([id,name,active,date,code,group])=>{
                if(id==='' && name==='') return [''];
                // La celda vacía indica que el jugador todavía debe elegir su grupo.
                if(group==='' || group===null) return [''];
                if(!GROUPS.includes(group)) throw Error('Grupo inválido para '+name+'. Revisa la columna GRUPO.');
                return [group];
            });
            sheet.getRange(2,6,count,1).setValues(groups);
        }
        sheet.getRange(1,6,1,1).setValues([['GRUPO']]);
        SpreadsheetApp.flush();
    });
}
function validateGroup(group) {
    if(!GROUPS.includes(group)) throw Error('Elige un grupo válido.');
    return group;
}
function requireGroupColumn(sheet) {
    if(sheet.getRange(1,6,1,1).getValues()[0][0]!=='GRUPO') throw Error('El administrador debe ejecutar prepararGrupos.');
}
// Solo el jugador identificado puede cambiar su propio grupo desde la web.
// El ID interno y todas sus marcas permanecen inalterados.
function changeGroup(data) {
    const player=verifySession(listPlayers(),data);
    const group=validateGroup(data.group);
    const sheet=spreadsheet().getSheetByName(CONFIG.players);
    requireGroupColumn(sheet);
    sheet.getRange(player.row,6,1,1).setValues([[group]]);
    SpreadsheetApp.flush();
    const updated={...player,group};
    return data.sessionToken.startsWith('v2.')?sessionResponse(updated,data.sessionToken):issueSession(updated);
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
// Firma antigua: se conserva para migrar sesiones v1 y autorizaciones pendientes.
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
function issueSession(player) {
    const nonce=Utilities.getUuid().replace(/-/g,'');
    const response=sessionResponse(player,'v2.'+nonce+'.'+sessionSignature(player,nonce));
    discardLegacyMigration(player.id);
    return response;
}
function verifySession(players,data) {
    const player=players.find(p=>p.id===Number(data.playerId)&&p.active);
    const token=data.sessionToken;
    if(!player||typeof token!=='string') authError('Vuelve a entrar desde Jugadores para identificarte.');
    const modern=/^v2\.([a-f0-9]{32})\.([a-f0-9]{64})$/.exec(token);
    const legacy=/^([a-f0-9]{32})\.([a-f0-9]{64})$/.exec(token);
    let valid=false;
    if(modern) valid=sameToken(modern[2],sessionSignature(player,modern[1]));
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
    discardLegacyMigration(player.id);
    return player;
}
function resumeSession(data) {
    const player=verifySession(listPlayers(),data);
    return data.sessionToken.startsWith('v2.')?sessionResponse(player,data.sessionToken):issueSession(player);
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
// Compatibilidad con la selección local anterior a la autenticación.
// Se activa automáticamente para los perfiles existentes en el primer uso
// de esta versión. No caduca, pero cada autorización se consume una vez.
// No se registran accesos ni se añaden columnas a Google Sheets.
// IMPORTANTE: el ID interno antiguo no era una credencial; no se puede
// verificar criptográficamente que la solicitud arranca en un navegador antiguo.
const LEGACY_AUTO_INITIALIZED = 'LEGACY_AUTO_V3_INITIALIZED';
const LEGACY_AUTO_CLOSED = 'LEGACY_AUTO_V3_CLOSED';
function legacyPendingKey(id) { return 'LEGACY_AUTO_V3_PENDING_'+id; }
function initializeLegacyMigration(players) {
    // Solo se llama dentro del bloqueo, antes de un alta o cualquier acceso.
    const props=PropertiesService.getScriptProperties();
    if(props.getProperty(LEGACY_AUTO_INITIALIZED)) return;
    const pending={};
    for(const player of players || listPlayers()) {
        if(player.active && player.accessId!==null && !props.getProperty('LEGACY_MIGRATED_'+player.id)) {
            // No guardar el código en las propiedades: vincular la autorización
            // al perfil y al ID de acceso que tenía en el momento de actualizar.
            pending[legacyPendingKey(player.id)] = signature(player,'legacy-auto-v3');
        }
    }
    pending[LEGACY_AUTO_INITIALIZED]='1';
    props.setProperties(pending);
}
function discardLegacyMigration(id) {
    const props=PropertiesService.getScriptProperties(), key=legacyPendingKey(id);
    if(props.getProperty(key)) props.deleteProperty(key);
}
// El administrador puede cerrar o reabrir las recuperaciones pendientes.
// Reabrir no vuelve a habilitar las ya consumidas ni los jugadores nuevos.
function habilitarMigracionLegada() {
    return locked(()=>{
        initializeLegacyMigration();
        PropertiesService.getScriptProperties().deleteProperty(LEGACY_AUTO_CLOSED);
    });
}
function cerrarMigracionLegada() {
    return locked(()=>{
        initializeLegacyMigration();
        PropertiesService.getScriptProperties().setProperty(LEGACY_AUTO_CLOSED,'1');
    });
}
function migrateLegacyPlayer(data) {
    const props=PropertiesService.getScriptProperties();
    if(props.getProperty(LEGACY_AUTO_CLOSED))
        authError('La recuperación de navegadores antiguos está cerrada. Introduce tu ID.','LEGACY_UNAVAILABLE');
    const player=listPlayers().find(p=>p.id===Number(data.playerId)&&p.active);
    if(!player||player.accessId===null)
        authError('No se puede recuperar esta selección antigua. Identifícate.','LEGACY_UNAVAILABLE');
    const pending=props.getProperty(legacyPendingKey(player.id));
    if(!pending || !sameToken(pending,signature(player,'legacy-auto-v3')))
        authError('Esta recuperación antigua ya no está disponible. Introduce tu ID.','LEGACY_UNAVAILABLE');
    // issueSession consume la autorización y devuelve la sesión normal.
    // Una vez verificada, el navegador conserva la sesión en localStorage.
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
    const sheet=spreadsheet().getSheetByName(CONFIG.players);
    if(sheet.getRange(1,5,1,1).getValues()[0][0]!=='ID_ACCESO') throw Error('El administrador debe ejecutar prepararGrupos.');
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
    const sheet=spreadsheet().getSheetByName(CONFIG.players);
    requireGroupColumn(sheet);
    if(sheet.getRange(1,5,1,1).getValues()[0][0]!=='ID_ACCESO') throw Error('El administrador debe ejecutar prepararGrupos.');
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
    return data.sessionToken.startsWith('v2.')?sessionResponse(updated,data.sessionToken):issueSession(updated);
}
// Alta de jugadores bajo el mismo bloqueo de escritura que el ranking.
// El ID no se recicla aunque se elimine manualmente el último jugador.
function createPlayer(rawName,rawAccessId,rawGroup) {
    const group=validateGroup(rawGroup);
    const accessId=normalizeAccessId(rawAccessId);
    if(accessId===null) throw Error('Introduce un ID entre 0 y 99');
    const sheet=spreadsheet().getSheetByName(CONFIG.players);
    if(sheet.getRange(1,5,1,1).getValues()[0][0]!=='ID_ACCESO') throw Error('El administrador debe ejecutar prepararIdentificacion');
    requireGroupColumn(sheet);
    const players=listPlayers();
    const name=validatePlayerName(rawName,players);
    const props=PropertiesService.getScriptProperties();
    const lastId=players.reduce((max,p)=>Math.max(max,p.id),Number(props.getProperty('LAST_PLAYER_ID'))||0);
    const id=lastId+1;
    if(!Number.isSafeInteger(id)) throw Error('No se pudo asignar un ID');
    const now=new Date();
    // Reservar el ID primero; si falla la escritura no se reutilizará.
    props.setProperty('LAST_PLAYER_ID',String(id));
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
// Records conserva las mejores marcas de todos los jugadores, incluso
// los inactivos. Ranking es una proyección del Top 20 de jugadores activos.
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
        const raw=CacheService.getScriptCache().get('mission:v'+SCORE_VERSION+':auth1:'+id);
        return raw ? JSON.parse(raw) : null;
    } catch(error) { console.warn('No se pudo leer el acuse: '+error.message); return null; }
}
function rememberReceipt(id,result) {
    if(!validSubmissionId(id)) return;
    try { CacheService.getScriptCache().put('mission:v'+SCORE_VERSION+':auth1:'+id,JSON.stringify(result),result.ok?21600:120); }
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
            requireGroupColumn(spreadsheet().getSheetByName(CONFIG.players));
            const players=listPlayers();
            initializeLegacyMigration(players);
            return json({ok:true,authVersion:AUTH_VERSION,groupsVersion:GROUPS_VERSION,accessVersion:ACCESS_VERSION,sessionVersion:SESSION_VERSION,profileVersion:PROFILE_VERSION,players:players.filter(p=>p.active).map(({id,name,accessId,group})=>({id,name,group,hasAccessId:accessId!==null}))});
        });
        if(q.action==='records') authError('Identifícate para consultar tus récords.');
        if(q.action!=='ranking') return json({ok:true,scoreVersion:SCORE_VERSION,receiptVersion:1,authVersion:AUTH_VERSION,groupsVersion:GROUPS_VERSION,accessVersion:ACCESS_VERSION,legacyMigrationVersion:3,groupSelectionVersion:1,sessionVersion:SESSION_VERSION,profileVersion:PROFILE_VERSION,sheetNamesVersion:2});
        const duration=Number(q.duration), period=q.period, group=q.group||null;
        if(!DURATIONS.includes(duration)||!PERIODS.includes(period)) throw Error('Parámetros inválidos');
        if(group!==null && (period!=='all'||!GROUPS.slice(1).includes(group)))
            throw Error('Los rankings de clase son exclusivamente históricos.');
        return locked(()=>{
            const ss=spreadsheet(), sheet=resultSheet(ss,CONFIG.sheet), recordSheet=resultSheet(ss,CONFIG.records);
            const keys=periodKeys(new Date()), players=listPlayers();
            // Nunca filtrar los récords personales por ACTIVO: deben poder recuperarse.
            const records=readRows(recordSheet,keys,players);
            const rows=activeRankingRows(records,players);
            saveRows(recordSheet,records);
            saveRows(sheet,rows);
            // Filtrar por clase ANTES de limitar al Top 20, usando todos los récords.
            const rankingRows=group===null?rows:activeRankingRows(records,players.filter(p=>p.group===group));
            const ranking=rankingRows.filter(r=>Number(r[3])===duration&&r[8]===period).sort(compare).slice(0,CONFIG.top).map((r,i)=>({position:i+1,playerId:r[0],name:r[1],date:new Date(r[2]).toISOString(),duration,tableCount:r[4],tables:String(r[5]),score:r[10],correct:r[6],errors:r[7]}));
            return json({ok:true,scoreVersion:SCORE_VERSION,duration,period,group,periodKey:keys[period],ranking});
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
            initializeLegacyMigration();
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
                const records=rows.filter(r=>Number(r[0])===player.id&&r[8]===period).map(r=>({duration:Number(r[3]),tableCount:r[4],score:r[10],correct:r[6],errors:r[7],date:new Date(r[2]).toISOString()}));
                return json({ok:true,scoreVersion:SCORE_VERSION,period,periodKey:keys[period],records});
            }
            if(data.action && data.action!=='submitResult') throw Error('Acción inválida');
            if(data.scoreVersion!==SCORE_VERSION) throw Error('Actualiza el juego antes de enviar resultados');
            const players=listPlayers(), player=verifySession(players,data);
            const previousReceipt=getReceipt(submissionId);
            if(previousReceipt && previousReceipt.ok) return json(previousReceipt);
            const {duration,correct,errors}=data;
            const tables=Array.isArray(data.tables)?[...new Set(data.tables)].sort((a,b)=>a-b):[];
            if(!player||!DURATIONS.includes(duration)||!tables.length||tables.some(n=>!Number.isInteger(n)||!TABLES.includes(n))||!Number.isInteger(correct)||!Number.isInteger(errors)||correct<0||errors<0||correct+errors>Math.ceil(duration/.15)+1) throw Error('Resultado inválido');
            const points=calculateScore(correct,tables);
            const now=new Date(), keys=periodKeys(now), sheet=resultSheet(spreadsheet(),CONFIG.sheet);
            const recordSheet=resultSheet(spreadsheet(),CONFIG.records);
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
        const result={ok:false,error:String(error.message),code:error.code,submissionId};
        if(!getReceipt(submissionId)?.ok) rememberReceipt(submissionId,result);
        return json(result);
    }
}
