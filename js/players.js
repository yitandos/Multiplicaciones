// players — Multiplicaciones
import { $ } from './dom.js?v=20261222.2';
import { GROUPS } from './config.js?v=20261222.2';
import { state, persist, storageOK, rememberPlayer, forgetPlayer } from './storage.js?v=20261222.2';
import { show } from './navigation.js?v=20261222.2';
import { active, stop } from './game.js?v=20261222.2';
import { fetchPlayers, createPlayer, loginPlayer, resumePlayer, changePlayerGroup } from './api.js?v=20261222.2';

let players = [], requestToken = 0, busy = false, loading = false, loginTarget = null, loginIntent = 'menu';
const sortPlayers = list => [...list].sort((a,b) => a.name.localeCompare(b.name, 'es', { sensitivity:'base', numeric:true }));
export function player() {
    const p = players.find(p => String(p.id) === state.current);
    const session = p && state.sessions[String(p.id)];
    return session ? { ...p, ...session } : null;
}
function updateHeader() {
    const p = player(), header = $('currentPlayer');
    header.replaceChildren();
    if (!p) { header.textContent = '👤 Sin jugador seleccionado'; return; }
    header.append(document.createTextNode('👤 ' + p.name + ' '));
    const code = document.createElement('span');
    code.className = 'player-access';
    code.textContent = '· ID ' + String(p.accessId).padStart(2, '0');
    header.append(code);
}
function acceptSession(out, expectedId = null, destination = 'menu') {
    const p = out.player;
    if (!out.ok || !p || !Number.isSafeInteger(Number(p.id)) || Number(p.id) < 1 ||
        (expectedId !== null && String(p.id) !== String(expectedId)) ||
        typeof p.name !== 'string' || typeof out.sessionToken !== 'string' || !out.sessionToken ||
        !Number.isInteger(p.accessId) || p.accessId < 0 || p.accessId > 99 || !GROUPS.includes(p.group))
        throw Error(out.error || 'Respuesta de identificación inválida. Actualiza Apps Script.');
    // El ID de acceso solo se conserva en las sesiones identificadas.
    const publicPlayer = { id:p.id, name:p.name, group:p.group };
    players = sortPlayers([...players.filter(x=>String(x.id)!==String(p.id)),publicPlayer]);
    rememberPlayer(p.id, out.sessionToken, p.accessId);
    $('playerCode').value = $('loginCode').value = '';
    updateHeader();
    if (destination === 'group') {
        $('groupPlayerName').textContent = p.name;
        $('editPlayerGroup').value = p.group;
        $('groupError').textContent = '';
        show('edit-group');
    } else {
        if (destination === 'players') renderPlayers();
        show(destination);
    }
}
function selectedPlayer() {
    return players.find(p => String(p.id) === $('savedPlayers').value);
}
function renderPlayers() {
    const list = $('savedPlayers');
    list.replaceChildren();
    for (const p of players) {
        const option = document.createElement('option');
        option.value = String(p.id);
        option.textContent = p.name;
        list.append(option);
    }
    if (state.current && players.some(p=>String(p.id)===state.current)) list.value = state.current;
}
function updateControls() {
    const waiting = loading || busy;
    $('choosePlayer').disabled = waiting || !players.length;
    $('savedPlayers').disabled = waiting || !players.length;
    $('configureGroup').disabled = waiting || !players.length;
    $('retryPlayers').disabled = waiting;
    $('newPlayer').disabled = waiting;
    $('switchPlayer').disabled = waiting;
    for (const id of ['savePlayer','loginButton','playerName','playerCode','loginCode','newPlayerGroup','editPlayerGroup','saveGroup'])
        $(id).disabled = busy;
}
function showLogin(p, message = '', intent = 'menu') {
    loginTarget = p;
    loginIntent = intent;
    $('loginButton').textContent = intent === 'group' ? 'Continuar' : 'Entrar y jugar';
    $('loginPlayerName').textContent = p.name;
    $('loginCode').value = '';
    $('loginPlayerError').textContent = message;
    show('login-player');
}
async function tryRemembered(p, intent = 'menu') {
    const session = state.sessions[String(p.id)];
    if (!session) { showLogin(p, '', intent); return; }
    const out = await resumePlayer(p.id, session.sessionToken);
    if (!out.ok && out.code === 'SESSION_INVALID') {
        forgetPlayer(p.id);
        updateHeader();
        showLogin(p, 'Vuelve a introducir tu ID para registrar este dispositivo.', intent);
        return;
    }
    acceptSession(out, p.id, intent);
}
export async function openPlayers(auto = false) {
    if (busy) return;
    const token = ++requestToken;
    show('players');
    loading = true;
    updateControls();
    $('playerError').textContent = 'Cargando jugadores…';
    try {
        const out = await fetchPlayers();
        if (token !== requestToken) return;
        if (!out.ok) throw Error(out.error);
        if (out.authVersion !== 1 || out.groupsVersion !== 1) throw Error('Actualiza la implementación de Apps Script para utilizar los grupos de jugadores.');
        if (!Array.isArray(out.players)) throw Error('Respuesta de jugadores inválida');
        players = sortPlayers(out.players);
        if (state.current !== null && !players.some(p=>String(p.id)===state.current)) {
            state.current = null;
            persist();
        }
        updateHeader();
        renderPlayers();
        $('playerError').textContent = players.length ? (storageOK ? '' : 'No se pueden guardar datos locales.') : 'No hay jugadores activos. Crea uno para empezar.';
        const remembered = players.find(p=>String(p.id)===state.current);
        // Las antiguas instalaciones solo conservaban un ID interno, no una sesión.
        // Solicitar el código una vez antes de permitir que jueguen con ese nombre.
        if (auto && remembered && state.sessions[String(remembered.id)]) await tryRemembered(remembered);
    } catch (error) {
        if (token !== requestToken) return;
        players = [];
        renderPlayers();
        updateHeader();
        $('playerError').textContent = 'No se pudo acceder: ' + (error.message || String(error)) + '. Pulsa Actualizar.';
        console.error(error);
    } finally {
        if (token === requestToken) {
            loading = false;
            updateControls();
        }
    }
}
function codeValue(input) {
    const value = input.value.trim();
    return /^\d{1,2}$/.test(value) ? Number(value) : null;
}
export function initPlayers() {
    $('switchPlayer').onclick = () => {
        if ((active || !$('countdown').hidden) && !confirm('¿Cambiar de jugador? Se perderá la partida actual.')) return;
        stop();
        $('playerCode').value = $('loginCode').value = '';
        openPlayers();
    };
    $('choosePlayer').onclick = async () => {
        const p = selectedPlayer();
        if (!p || busy || loading) return;
        busy = true;
        updateControls();
        $('playerError').textContent = '';
        try { await tryRemembered(p); }
        catch (error) { $('playerError').textContent = 'No se pudo entrar: ' + (error.message || String(error)); }
        finally { busy = false; updateControls(); }
    };
    $('configureGroup').onclick = async () => {
        const p = selectedPlayer();
        if (!p || busy || loading) return;
        busy = true;
        updateControls();
        $('playerError').textContent = '';
        try { await tryRemembered(p, 'group'); }
        catch (error) { $('playerError').textContent = 'No se pudo abrir la configuración: ' + (error.message || String(error)); }
        finally { busy = false; updateControls(); }
    };
    $('editGroupForm').onsubmit = async ev => {
        ev.preventDefault();
        const p = player(), group = $('editPlayerGroup').value;
        if (!p || busy || loading || !GROUPS.includes(group)) return;
        busy = true;
        updateControls();
        $('groupError').textContent = 'Guardando grupo…';
        try {
            const out = await changePlayerGroup(p.id, p.sessionToken, group);
            if (!out.ok && out.code === 'SESSION_INVALID') {
                forgetPlayer(p.id);
                updateHeader();
                showLogin(p, 'Vuelve a introducir tu ID para cambiar el grupo.', 'group');
                return;
            }
            if (out.ok && out.player?.group !== group) throw Error('El servidor no confirmó el grupo seleccionado.');
            acceptSession(out, p.id, 'players');
            $('playerError').textContent = 'Grupo actualizado: ' + group + '.';
        } catch (error) {
            $('groupError').textContent = 'No se pudo confirmar el cambio: ' + (error.message || String(error)) + '.';
        } finally { busy = false; updateControls(); }
    };
    $('retryPlayers').onclick = () => openPlayers();
    $('newPlayer').onclick = () => {
        $('playerName').value = $('playerCode').value = '';
        $('createPlayerError').textContent = '';
        $('newPlayerGroup').value = GROUPS[0];
        show('new-player');
        $('playerName').focus();
    };
    $('createPlayerForm').onsubmit = async ev => {
        ev.preventDefault();
        if (busy || loading) return;
        const name = $('playerName').value.trim().replace(/\s+/g, ' ');
        const code = codeValue($('playerCode')), group = $('newPlayerGroup').value;
        if (name.length < 2 || name.length > 30 || code === null || !GROUPS.includes(group)) {
            $('createPlayerError').textContent = 'Introduce un nombre de 2 a 30 caracteres y un ID entre 0 y 99 y elige tu grupo.';
            return;
        }
        busy = true;
        updateControls();
        $('createPlayerError').textContent = 'Creando jugador…';
        try { acceptSession(await createPlayer(name, code, group)); }
        catch (error) {
            $('createPlayerError').textContent = 'No se pudo confirmar el alta: ' + (error.message || String(error)) + '. Si ya se creó, entra desde Jugadores.';
        } finally { busy = false; updateControls(); }
    };
    $('loginPlayerForm').onsubmit = async ev => {
        ev.preventDefault();
        if (!loginTarget || busy || loading) return;
        const code = codeValue($('loginCode'));
        if (code === null) {
            $('loginPlayerError').textContent = 'Introduce un número del 0 al 99.';
            return;
        }
        busy = true;
        updateControls();
        $('loginPlayerError').textContent = 'Comprobando ID…';
        try { acceptSession(await loginPlayer(loginTarget.id, code), loginTarget.id, loginIntent); }
        catch (error) { $('loginPlayerError').textContent = error.message || String(error); }
        finally { busy = false; updateControls(); }
    };
}
