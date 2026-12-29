// Jugadores — lista, identificación, sesiones locales y edición del perfil.
import { $ } from './dom.js?v=20261229.11';
import { GROUPS, groupLabel, isRestrictedPlayer } from './config.js?v=20261229.11';
import { state, persist, storageOK, rememberPlayer, forgetPlayer, legacyPlayerId, resolveLegacyPlayer, cachedPlayers, completeSession, syncPublicProfiles } from './storage.js?v=20261229.11';
import { show, unlockReview } from './navigation.js?v=20261229.11';
import { refreshScroll } from './scroll-ui.js?v=20261229.11';
import { active, stop } from './game.js?v=20261229.11';
import { basicActive, stopBasic } from './basic-training.js?v=20261229.11';
import {
    fetchPlayers, createPlayer, loginPlayer, resumePlayer, changePlayerGroup,
    assignAccessId, migrateLegacyPlayer, updatePlayerProfile
} from './api.js?v=20261229.11';

let players = [], busy = false, loading = false, profileSupported = true;
let listLoaded = false, refreshToken = 0;
let directoryRequest = null, directoryRevision = 0, directoryUpdated = 0;
const DIRECTORY_TTL = 60000;
let loginTarget = null, loginIntent = 'menu', loginMode = 'login';
let groupEditDestination = 'menu';
const sortPlayers = list => [...list].sort((a,b) => a.name.localeCompare(b.name, 'es', { sensitivity:'base', numeric:true }));
const remembered = p => Boolean(state.sessions[String(p.id)]) || legacyPlayerId === String(p.id);
const restricted = () => isRestrictedPlayer(state.current);
function showReview(id = state.current) {
    state.current = String(id);
    persist();
    updateHeader();
    show('blocked-player');
    updateControls();
}
const searchText = text => String(text).normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('es').trim();
const formatCode = code => String(code).padStart(2, '0');
players = sortPlayers(cachedPlayers());

export function player() {
    // Una lista pública que excluya al jugador actual no interrumpe una
    // partida local en curso. El servidor comprueba sus permisos al guardar.
    const session = state.sessions[state.current];
    const p = players.find(p => String(p.id) === state.current) ||
        (session?.name ? {id:Number(state.current), name:session.name, group:session.group, hasAccessId:session.accessId !== null} : null);
    return p && session ? { ...p, sessionToken:session.sessionToken, accessId:session.accessId } : null;
}

// Copia de los grupos públicos, sin exponer códigos ni sesiones.
export function playerGroups() {
    return new Map(players.map(p => [String(p.id), p.group]));
}

// Cabecera compartida por todas las pantallas.
function updateHeader() {
    const p = player();
    $('currentPlayerName').textContent = p?.name || 'Sin jugador seleccionado';
    $('currentPlayerMeta').hidden = !p;
    $('currentPlayerMeta').textContent = p
        ? [Number.isInteger(p.accessId) ? 'ID ' + formatCode(p.accessId) : 'ID pendiente',
            groupLabel(p.group)].filter(Boolean).join(' - ')
        : '';
}

function status(message = '', success = false) {
    $('playerError').textContent = message;
    $('playerError').classList.toggle('is-success', success);
}

function updateControls() {
    const waiting = loading || busy;
    for (const id of ['switchPlayer','blockedChange','editPlayer','topHome','newPlayer','playerSearch','backToPlayers','createAnother'])
        $(id).disabled = waiting || (restricted() && !['switchPlayer','blockedChange'].includes(id));
    for (const id of ['knownPlayers','otherPlayers'])
        $(id).querySelectorAll('button').forEach(button => button.disabled = waiting);
    for (const id of ['savePlayer','loginButton','playerName','playerCode','loginCode','newPlayerGroup',
        'editPlayerGroup','saveGroup','editPlayerName','editPlayerCode','editProfileGroup','saveProfile'])
        $(id).disabled = waiting || restricted();
}

// Elimina la identificación local, nunca la cuenta ni las partidas pendientes.
function forgetLocalSession(p) {
    if (busy || loading || restricted() || $('players').hidden || !remembered(p)) return;
    if (!confirm('¿Quitar la sesión de ' + p.name + ' de este dispositivo? Tendrás que introducir su ID para volver a entrar. Sus récords se conservan.')) return;
    ++refreshToken;
    // Si era el jugador actual, la cabecera se queda sin jugador seleccionado.
    forgetPlayer(p.id);
    if (loginTarget && String(loginTarget.id) === String(p.id)) loginTarget = null;
    $('playerSearch').value = '';
    updateHeader();
    renderPlayers();
    show('players');
    updateControls();
    if (storageOK) status('Sesión de ' + p.name + ' eliminada de este dispositivo.', true);
    else status('No se pudo confirmar el cambio en el almacenamiento local.');
}

// Las dos listas comparten el mismo diseño. Solo se filtra la lista de otros jugadores.
function playerRow(p) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'player-row';
    row.value = String(p.id);
    row.disabled = busy || loading;
    const known = remembered(p), current = String(p.id) === state.current && Boolean(player());
    const name = document.createElement('span');
    name.className = 'player-row-name';
    const nameText = document.createElement('span');
    nameText.textContent = p.name;
    name.append(nameText);
    if (current) {
        const marker = document.createElement('span');
        marker.className = 'player-current';
        marker.textContent = 'Actual';
        name.append(marker);
    }
    const group = document.createElement('span');
    group.className = 'player-row-group';
    group.textContent = groupLabel(p.group);
    const lock = document.createElement('span');
    lock.className = 'player-lock ' + (known ? 'unlocked' : 'locked');
    lock.setAttribute('aria-hidden', 'true');
    // Mismo marco, grosor y cuerpo del candado; solo cambia el arco.
    lock.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
        + '<rect x="5" y="11" width="14" height="10" rx="2"/>'
        + (known ? '<path d="M8 11V7a4 4 0 0 1 8 0"/>' : '<path d="M8 11V7a4 4 0 0 1 8 0v4"/>')
        + '</svg>';
    const arrow = document.createElement('span');
    arrow.className = 'player-chevron';
    arrow.textContent = '›';
    arrow.setAttribute('aria-hidden','true');
    row.setAttribute('aria-label', [p.name, group.textContent, current ? 'Jugador actual' : '',
        known ? 'Jugador conocido' : p.hasAccessId ? 'Identificación necesaria' : 'Elegir ID'].filter(Boolean).join(', '));
    row.onclick = () => choosePlayer(p);
    if (known && !restricted()) {
        // Dos botones hermanos, para que pulsar la cruz nunca seleccione al jugador.
        const item = document.createElement('div');
        item.className = 'player-known-row';
        const forget = document.createElement('button');
        forget.type = 'button';
        forget.className = 'player-forget';
        forget.disabled = busy || loading;
        forget.textContent = '×';
        forget.setAttribute('aria-label', 'Quitar sesión de ' + p.name);
        forget.title = 'Quitar sesión local';
        forget.onclick = () => forgetLocalSession(p);
        row.append(name, group, lock);
        item.append(row, forget);
        return item;
    }
    row.append(name, group, lock, arrow);
    return row;
}
function renderList(id, list, emptyMessage) {
    const el = $(id);
    el.replaceChildren(...list.map(playerRow));
    if (!list.length && emptyMessage) {
        const empty = document.createElement('p');
        empty.className = 'player-empty';
        empty.textContent = emptyMessage;
        el.append(empty);
    }
    refreshScroll(id);
}
function renderPlayers() {
    const known = players.filter(remembered);
    // El jugador actual, si lo hay, va primero; los demás permanecen ordenados A-Z.
    known.sort((a,b) => Number(String(b.id) === state.current) - Number(String(a.id) === state.current));
    const limited = restricted();
    const others = limited ? [] : players.filter(p => !remembered(p));
    $('otherPlayersSection').hidden = limited;
    $('newPlayer').hidden = limited;
    $('playerChoiceHint').textContent = limited
        ? 'Solo puedes elegir jugadores ya guardados en este dispositivo.'
        : 'Toca tu nombre para empezar.';
    const query = searchText($('playerSearch').value);
    $('knownPlayersSection').hidden = false;
    renderList('knownPlayers', known, 'No se han encontrado jugadores guardados en este dispositivo.');
    renderList('otherPlayers', others.filter(p => searchText(p.name).includes(query)),
        !listLoaded ? (directoryRequest ? 'Cargando…' : 'Lista aún no disponible.') : query ? 'No hay coincidencias.' : 'No hay otros jugadores.');
}

// Solo una respuesta autenticada de la API confirma el perfil y la sesión.
function acceptSession(out, expectedId = null, destination = 'menu') {
    const p = out.player;
    const validCode = p && (p.accessId === null || (Number.isInteger(p.accessId) && p.accessId >= 0 && p.accessId <= 99));
    if (!out.ok || !p || !Number.isSafeInteger(Number(p.id)) || Number(p.id) < 1 ||
        (expectedId !== null && String(p.id) !== String(expectedId)) ||
        typeof p.name !== 'string' || typeof out.sessionToken !== 'string' || !out.sessionToken ||
        !validCode || (p.group !== null && !GROUPS.includes(p.group)))
        throw Error(out.error || 'Respuesta de identificación inválida. Actualiza Apps Script.');
    // No aplicar una respuesta de lista iniciada antes de un alta o edición.
    ++directoryRevision;
    const publicPlayer = { id:p.id, name:p.name, group:p.group, hasAccessId:p.accessId !== null };
    players = sortPlayers([...players.filter(x => String(x.id) !== String(p.id)), publicPlayer]);
    rememberPlayer(p.id, out.sessionToken, p.accessId, p.name, p.group);
    $('playerCode').value = $('loginCode').value = '';
    updateHeader();
    if (isRestrictedPlayer(p.id)) {
        showReview(p.id);
    } else if (p.accessId === null) {
        showLogin(publicPlayer, '', destination, 'assign');
    } else if (p.group === null) {
        groupEditDestination = destination;
        $('groupTitle').textContent = 'Elige tu grupo';
        $('editPlayerGroup').value = '';
        $('groupError').textContent = '';
        show('edit-group');
    } else if (destination === 'edit-profile') {
        $('editPlayerName').value = p.name;
        $('editPlayerCode').value = formatCode(p.accessId);
        $('editProfileGroup').value = p.group;
        $('editProfileError').textContent = '';
        show('edit-profile');
    } else {
        if (destination === 'players') renderPlayers();
        show(destination);
    }
}

function showLogin(p, message = '', intent = 'menu', mode = p.hasAccessId === false ? 'assign' : 'login') {
    // Una sesión bloqueada no puede añadir ni volver a identificar jugadores.
    if (restricted()) { showReview(); return; }
    loginTarget = p;
    loginIntent = intent;
    loginMode = mode;
    const assigning = mode === 'assign';
    $('loginHeading').textContent = assigning ? 'Elige un ID para ' : 'Entrar como ';
    $('loginHint').textContent = assigning
        ? 'Elige un número del 0 al 99 para acceder a tu jugador desde otros dispositivos. Puede ser tu número favorito o el día de tu cumpleaños. Podrás consultar el ID en la tarjeta del jugador, arriba del todo, cuando hayas iniciado sesión.'
        : 'Introduce el número que elegiste al crear tu jugador. Si tienes una sesión iniciada en otro dispositivo, encontrarás el ID en la tarjeta del jugador, arriba del todo.';
    $('assignCodeDescription').hidden = !assigning;
    $('loginCode').type = assigning ? 'text' : 'password';
    $('loginButton').textContent = assigning ? 'Guardar ID' : 'Entrar y jugar';
    $('forgotCode').hidden = $('forgotCodeHint').hidden = assigning;
    $('loginPlayerName').textContent = p.name;
    $('loginCode').value = '';
    $('loginPlayerError').textContent = message;
    show('login-player');
}

// Un perfil completo ya identificado no necesita una petición de arranque.
function enterCached(id) {
    if (!completeSession(id) || !players.some(p => String(p.id) === String(id))) return false;
    state.current = String(id);
    persist();
    updateHeader();
    show('menu');
    updateControls();
    return true;
}

// Solo una respuesta explícita de sesión inválida obliga a identificarse
// otra vez. Un error de red no borra el perfil guardado.
export function requestReidentification(p, destination = 'menu', message = '') {
    if (restricted() || !p || String(state.current) !== String(p.id) ||
        state.sessions[String(p.id)]?.sessionToken !== p.sessionToken) return false;
    ++refreshToken;
    ++directoryRevision;
    forgetPlayer(p.id);
    updateHeader();
    showLogin(p, message || 'Vuelve a introducir tu ID.', destination, 'login');
    updateControls();
    return true;
}

async function tryRemembered(p, intent = 'menu') {
    if (isRestrictedPlayer(p.id) && remembered(p)) { showReview(p.id); return; }
    const session = state.sessions[String(p.id)];
    if (!session) {
        if (legacyPlayerId === String(p.id)) {
            const out = await migrateLegacyPlayer(p.id);
            if (out.ok) { acceptSession(out, p.id, intent); return; }
            if (out.code !== 'LEGACY_UNAVAILABLE') throw Error(out.error || 'No se pudo recuperar el jugador.');
            showLogin(p, out.error, intent);
            return;
        }
        showLogin(p, '', intent);
        return;
    }
    const out = await resumePlayer(p.id, session.sessionToken, session.accessId);
    if (!out.ok && out.code === 'SESSION_INVALID') {
        ++directoryRevision;
        forgetPlayer(p.id);
        updateHeader();
        showLogin(p, p.hasAccessId === false ? '' : 'Vuelve a introducir tu ID para registrar este dispositivo.', intent);
        return;
    }
    acceptSession(out, p.id, intent);
}

// Aplicar únicamente el directorio válido. No contiene códigos ni tokens.
function applyDirectory(out) {
    if (!out.ok) throw Error(out.error);
    if (out.authVersion !== 1 || out.groupsVersion !== 1 || out.accessVersion !== 2)
        throw Error('Actualiza la implementación de Apps Script.');
    if (!Array.isArray(out.players)) throw Error('Respuesta de jugadores inválida.');
    profileSupported = out.profileVersion === 1;
    players = sortPlayers(out.players.map(p => ({...p,
        group: p.group !== undefined ? p.group : players.find(old => old.id === p.id)?.group ?? null
    })));
    listLoaded = true;
    directoryUpdated = Date.now();
    syncPublicProfiles(players);
}

function listStatus() {
    status(players.length ? (storageOK ? '' : 'No se pueden guardar datos locales.') : 'No hay jugadores activos. Crea uno para empezar.');
}

// Precarga compartida entre arranque y selector; no cambia de pantalla ni
// bloquea botones. Al abrir el selector se reutiliza el directorio reciente.
function refreshDirectory() {
    if (directoryRequest) return directoryRequest;
    if (listLoaded && Date.now() - directoryUpdated < DIRECTORY_TTL) return Promise.resolve();
    const revision = directoryRevision;
    directoryRequest = fetchPlayers().then(out => {
        if (revision !== directoryRevision) return;
        const wasCurrent=state.current;
        applyDirectory(out);
        updateHeader();
        // Únicamente al detectar un ID reciclado en una sesión obsoleta:
        // no dejar una pantalla de juego vinculada al perfil eliminado.
        if(wasCurrent && !state.current && $('players').hidden) {
            stop();
            show('players');
        }
        if (!$('players').hidden) {
            renderPlayers();
            listStatus();
        }
    }).catch(error => {
        if (revision === directoryRevision && !$('players').hidden && !listLoaded)
            status('No se pudo obtener la lista de otros jugadores. Pulsa Cambiar jugador para reintentar.');
        console.error(error);
    }).finally(() => {
        directoryRequest = null;
        if (!listLoaded && !$('players').hidden) renderPlayers();
    });
    if (!listLoaded && !$('players').hidden) renderPlayers();
    return directoryRequest;
}

export async function openPlayers(auto = false) {
    if (busy || loading) return;
    if (auto && restricted()) {
        showReview();
        void refreshDirectory();
        return;
    }
    if (auto && enterCached(state.current)) {
        // El menú se muestra antes de iniciar la petición de lista pública.
        void refreshDirectory();
        return;
    }
    if (!auto || (!state.current && players.length > 0)) {
        $('playerSearch').value = '';
        renderPlayers();
        show('players');
        if (listLoaded) listStatus(); else status();
        updateControls();
        void refreshDirectory();
        return;
    }
    // Primer acceso o perfil antiguo incompleto: completar los datos
    // necesarios antes de dejar jugar, sin mezclarlo con la precarga.
    const token = ++refreshToken;
    const stillCurrent = () => token === refreshToken;
    loading = true;
    $('playerSearch').value = '';
    show('loading');
    status();
    updateControls();
    try {
        const out = await fetchPlayers();
        if (!stillCurrent()) return;
        applyDirectory(out);
        resolveLegacyPlayer(players);
        if (state.current !== null && !players.some(p => String(p.id) === state.current)) {
            state.current = null;
            persist();
        }
        updateHeader();
        renderPlayers();
        listStatus();
        const current = players.find(p => String(p.id) === state.current);
        if (current && remembered(current)) await tryRemembered(current);
        else show('players');
    } catch (error) {
        if (!stillCurrent()) return;
        renderPlayers();
        show('players');
        status('No se pudo acceder: ' + (error.message || String(error)) + '. Pulsa Cambiar jugador para reintentar.');
        console.error(error);
    } finally {
        if (token === refreshToken) {
            loading = false;
            updateControls();
        }
    }
}

async function choosePlayer(p, intent = 'menu') {
    if (busy || loading || (restricted() && (intent !== 'menu' || !remembered(p)))) return;
    if (isRestrictedPlayer(p.id) && remembered(p)) { showReview(p.id); return; }
    ++refreshToken;
    status();
    if (intent === 'menu' && enterCached(p.id)) return;
    busy = true;
    if (remembered(p)) show('loading');
    updateControls();
    status();
    try { await tryRemembered(p, intent); }
    catch (error) {
        show('players');
        renderPlayers();
        status('No se pudo acceder: ' + (error.message || String(error)) + '.');
    } finally { busy = false; updateControls(); }
}

function codeValue(input) {
    const value = input.value.trim();
    return /^\d{1,2}$/.test(value) ? Number(value) : null;
}
function formProfile(nameId, codeId, groupId, errorId) {
    const name = $(nameId).value.normalize('NFC').trim().replace(/\s+/g, ' ');
    const code = codeValue($(codeId)), group = $(groupId).value;
    if (name.length < 2 || name.length > 30 || code === null || !GROUPS.includes(group)) {
        $(errorId).textContent = 'Introduce un nombre de 2 a 30 caracteres, un ID de 0 a 99 y tu grupo.';
        return null;
    }
    return { name, code, group };
}
function openCreate() {
    if (busy || loading || restricted()) return;
    ++refreshToken;
    $('playerName').value = $('playerCode').value = '';
    $('createPlayerError').textContent = '';
    $('newPlayerGroup').value = '';
    show('new-player');
}
function leaveGame(message) {
    if ((active || basicActive || !$('countdown').hidden) && !confirm(message)) return false;
    stop();
    stopBasic();
    return true;
}

export function initPlayers() {
    $('blockedUnlock').onclick = () => {
        if (busy || loading || !unlockReview()) return;
        // Reanudar el flujo normal: si faltan datos de un perfil antiguo se
        // recuperan igual que en un inicio ordinario, sin inventar una sesión.
        return openPlayers(true);
    };
    $('switchPlayer').onclick = $('blockedChange').onclick = () => {
        if (!leaveGame('¿Cambiar de jugador? Se perderá la partida actual.')) return;
        $('playerCode').value = $('loginCode').value = $('editPlayerCode').value = '';
        openPlayers();
    };
    $('editPlayer').onclick = () => {
        const p = player();
        if (!p || busy || loading || restricted() || $('players').hidden) return;
        if (!profileSupported) {
            alert('La edición requiere la nueva versión de Apps Script.');
            return;
        }
        if (!leaveGame('¿Editar tu perfil? Se perderá la partida actual.')) return;
        choosePlayer(p, 'edit-profile');
    };
    $('playerSearch').addEventListener('input', renderPlayers);
    $('newPlayer').onclick = $('createAnother').onclick = openCreate;
    $('backToPlayers').onclick = () => openPlayers();

    $('editGroupForm').onsubmit = async ev => {
        ev.preventDefault();
        const p = player(), group = $('editPlayerGroup').value;
        if (!p || busy || loading || restricted() || !GROUPS.includes(group)) return;
        busy = true;
        updateControls();
        $('groupError').textContent = 'Guardando grupo…';
        try {
            const out = await changePlayerGroup(p.id, p.sessionToken, group);
            if (!out.ok && out.code === 'SESSION_INVALID') {
                forgetPlayer(p.id);
                updateHeader();
                showLogin(p, 'Vuelve a introducir tu ID para guardar el grupo.', groupEditDestination);
                return;
            }
            if (out.ok && out.player?.group !== group) throw Error('El servidor no confirmó el grupo seleccionado.');
            acceptSession(out, p.id, groupEditDestination);
        } catch (error) {
            $('groupError').textContent = 'No se pudo confirmar el cambio: ' + (error.message || String(error)) + '.';
        } finally { busy = false; updateControls(); }
    };

    $('editProfileForm').onsubmit = async ev => {
        ev.preventDefault();
        const p = player();
        if (!p || busy || loading || restricted()) return;
        const data = formProfile('editPlayerName','editPlayerCode','editProfileGroup','editProfileError');
        if (!data) return;
        busy = true;
        updateControls();
        $('editProfileError').textContent = 'Guardando cambios…';
        try {
            const out = await updatePlayerProfile(p.id, p.sessionToken, data.name, data.code, data.group);
            if (!out.ok && out.code === 'SESSION_INVALID') {
                forgetPlayer(p.id);
                updateHeader();
                showLogin(p, 'Vuelve a introducir tu ID para editar tu perfil.', 'edit-profile');
                return;
            }
            if (out.ok && (out.player?.name !== data.name || out.player?.accessId !== data.code || out.player?.group !== data.group))
                throw Error('El servidor no confirmó los cambios.');
            acceptSession(out, p.id, 'players');
            status('Cambios guardados.', true);
        } catch (error) {
            $('editProfileError').textContent = 'No se pudo confirmar el cambio: ' + (error.message || String(error));
        } finally { busy = false; updateControls(); }
    };

    $('createPlayerForm').onsubmit = async ev => {
        ev.preventDefault();
        if (busy || loading || restricted()) return;
        const data = formProfile('playerName','playerCode','newPlayerGroup','createPlayerError');
        if (!data) return;
        busy = true;
        updateControls();
        $('createPlayerError').textContent = 'Creando jugador…';
        try { acceptSession(await createPlayer(data.name, data.code, data.group)); }
        catch (error) {
            $('createPlayerError').textContent = 'No se pudo confirmar el alta: ' + (error.message || String(error)) + '. Si ya se creó, entra desde Cambiar jugador.';
        } finally { busy = false; updateControls(); }
    };

    $('loginPlayerForm').onsubmit = async ev => {
        ev.preventDefault();
        if (!loginTarget || busy || loading || restricted()) return;
        const code = codeValue($('loginCode'));
        if (code === null) {
            $('loginPlayerError').textContent = 'Introduce un número del 0 al 99.';
            return;
        }
        busy = true;
        updateControls();
        $('loginPlayerError').textContent = loginMode === 'assign' ? 'Guardando ID…' : 'Comprobando ID…';
        try {
            const out = loginMode === 'assign'
                ? await assignAccessId(loginTarget.id, code)
                : await loginPlayer(loginTarget.id, code);
            if (!out.ok && out.code === 'ID_NOT_CONFIGURED') {
                showLogin(loginTarget, '', loginIntent, 'assign');
                return;
            }
            if (!out.ok && out.code === 'ID_ALREADY_ASSIGNED') {
                if (state.sessions[String(loginTarget.id)] || legacyPlayerId === String(loginTarget.id))
                    await tryRemembered({...loginTarget, hasAccessId:true}, loginIntent);
                else showLogin(loginTarget, out.error, loginIntent, 'login');
                return;
            }
            acceptSession(out, loginTarget.id, loginIntent);
        } catch (error) { $('loginPlayerError').textContent = error.message || String(error); }
        finally { busy = false; updateControls(); }
    };
}
