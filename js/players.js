// players — Multiplicaciones
import { $ } from './dom.js?v=20261221.7';
import { state, persist, storageOK } from './storage.js?v=20261221.7';
import { show } from './navigation.js?v=20261221.7';
import { active, stop } from './game.js?v=20261221.7';
import { fetchPlayers, createPlayer } from './api.js?v=20261221.7';
import { TIMEZONE } from './config.js?v=20261221.7';

let players = [], requestToken = 0, creating = false, loading = false;
export const player = () => players.find(p => String(p.id) === String(state.current));
const sortPlayers = list => [...list].sort((a,b) => a.name.localeCompare(b.name, 'es', { sensitivity:'base', numeric:true }));
function selectPlayer(p) {
    state.current = String(p.id);
    persist();
    $('currentPlayer').textContent = '👤 ' + p.name;
    show('menu');
}
function selectedPlayer() {
    return players.find(p => String(p.id) === $('savedPlayers').value);
}
function updateCreatedDate() {
    const p = selectedPlayer(), date = p?.createdAt ? new Date(p.createdAt) : null;
    $('playerCreatedAt').hidden = !date || isNaN(date.getTime());
    $('playerCreatedAt').textContent = $('playerCreatedAt').hidden ? '' :
        'Jugador desde el ' + date.toLocaleDateString('es-ES', { timeZone:TIMEZONE, day:'numeric', month:'long', year:'numeric' });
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
    if (player()) list.value = state.current;
    updateCreatedDate();
}
function updateControls() {
    $('choosePlayer').disabled = loading || creating || !players.length;
    $('savedPlayers').disabled = loading || creating || !players.length;
    $('retryPlayers').disabled = loading || creating;
    $('newPlayer').disabled = loading || creating;
    $('savePlayer').disabled = creating;
    $('cancelPlayer').disabled = creating;
    $('switchPlayer').disabled = creating;
    $('playerName').disabled = creating;
}
function toggleForm(open) {
    $('newPlayer').hidden = open;
    $('createPlayerForm').hidden = !open;
    if (!open) $('playerName').value = '';
}
export async function openPlayers(auto = false) {
    if (creating) return;
    const token = ++requestToken;
    show('players');
    toggleForm(false);
    loading = true;
    updateControls();
    $('playerError').textContent = 'Cargando jugadores…';
    try {
        const out = await fetchPlayers();
        if (token !== requestToken) return;
        if (!out.ok) throw Error(out.error);
        if (!Array.isArray(out.players)) throw Error('Respuesta de jugadores inválida');
        players = sortPlayers(out.players);
        $('currentPlayer').textContent = player() ? '👤 ' + player().name : '👤 Sin jugador seleccionado';
        if (!player() && state.current !== null) {
            state.current = null;
            persist();
        }
        renderPlayers();
        $('playerError').textContent = players.length ? (storageOK ? '' : 'No se pueden guardar datos locales.') : 'No hay jugadores activos. Crea uno para empezar.';
        if (auto && player()) selectPlayer(player());
    } catch (error) {
        if (token !== requestToken) return;
        players = [];
        renderPlayers();
        $('playerError').textContent = 'No se pudo cargar la lista: ' + (error.message || String(error)) + '. Pulsa Actualizar.';
        console.error(error);
    } finally {
        if (token === requestToken) {
            loading = false;
            updateControls();
        }
    }
}
export function initPlayers() {
    $('switchPlayer').onclick = () => {
        if ((active || !$('countdown').hidden) && !confirm('¿Cambiar de jugador? Se perderá la partida actual.')) return;
        stop();
        openPlayers();
    };
    $('choosePlayer').onclick = () => { const p = selectedPlayer(); if (p) selectPlayer(p); };
    $('savedPlayers').onchange = updateCreatedDate;
    $('retryPlayers').onclick = () => openPlayers();
    $('newPlayer').onclick = () => {
        toggleForm(true);
        $('playerError').textContent = '';
        $('playerName').focus();
    };
    $('cancelPlayer').onclick = () => { toggleForm(false); $('playerError').textContent = ''; };
    $('createPlayerForm').onsubmit = async ev => {
        ev.preventDefault();
        if (creating || loading) return;
        const name = $('playerName').value.trim().replace(/\s+/g, ' ');
        if (name.length < 2 || name.length > 30) {
            $('playerError').textContent = 'Introduce un nombre o alias de 2 a 30 caracteres.';
            return;
        }
        creating = true;
        updateControls();
        $('playerError').textContent = 'Creando jugador…';
        try {
            const out = await createPlayer(name);
            if (!out.ok || !out.player?.id) throw Error(out.error || 'Backend pendiente de actualizar.');
            players = sortPlayers([...players.filter(p=>String(p.id)!==String(out.player.id)),out.player]);
            renderPlayers();
            toggleForm(false);
            selectPlayer(out.player);
        } catch (error) {
            $('playerError').textContent = 'No se pudo confirmar el alta: ' + (error.message || String(error)) + ' Actualiza la lista antes de reintentar si se perdió la conexión.';
        } finally {
            creating = false;
            updateControls();
        }
    };
}
