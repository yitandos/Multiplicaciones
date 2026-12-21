// players — Multiplicaciones
import { $ } from './dom.js?v=20261221.4';
import { state, persist, storageOK } from './storage.js?v=20261221.4';
import { show } from './navigation.js?v=20261221.4';
import { active, stop } from './game.js?v=20261221.4';
import { fetchPlayers } from './api.js?v=20261221.4';
let players = [];
export const player = () => players.find(p => String(p.id) === String(state.current));
function selectPlayer(p) {
    state.current = String(p.id);
    persist();
    $('currentPlayer').textContent = '👤 ' + p.name;
    show('menu');
}
export async function openPlayers(auto = false) {
    show('players');
    $('choosePlayer').disabled = true;
    $('playerError').textContent = 'Cargando jugadores…';
    try {
        const out = await fetchPlayers();
        if (!out.ok)
            throw Error(out.error);
        if (!Array.isArray(out.players)) throw Error('Respuesta de jugadores inválida');
        players = [...out.players].sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base', numeric: true }));
        $('currentPlayer').textContent = player() ? '👤 ' + player().name : '👤 Sin jugador seleccionado';
        const list = $('savedPlayers');
        list.textContent = '';
        for (const p of players) {
            const option = document.createElement('option');
            option.value = String(p.id);
            option.textContent = p.name;
            list.append(option);
        }
        if (player()) {
            list.value = state.current;
        } else if (state.current !== null) {
            state.current = null;
            persist();
        }
        $('choosePlayer').disabled = !players.length;
        $('topHome').disabled = !player();
        $('playerError').textContent = players.length ? (storageOK ? '' : 'No se pueden guardar datos locales.') : 'No hay jugadores activos.';
        if (auto && player())
            selectPlayer(player());
    }
    catch (error) {
        $('playerError').textContent = 'No se pudo cargar la lista: ' + (error.message || String(error)) + '. Pulsa Actualizar.';
        console.error(error);
    }
}
export function initPlayers() {
    $('switchPlayer').onclick = () => {
        if ((active || !$('countdown').hidden) && !confirm('¿Cambiar de jugador? Se perderá la partida actual.'))
            return;
        stop();
        openPlayers();
    };
    $('choosePlayer').onclick = () => { const p = players.find(p => String(p.id) === $('savedPlayers').value); if (p)
        selectPlayer(p); };
    $('retryPlayers').onclick = () => openPlayers();
}
