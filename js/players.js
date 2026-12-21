// players — Multiplicaciones
import { $ } from './dom.js';
import { state, persist, storageOK } from './storage.js';
import { show, home } from './navigation.js';
import { active, stop } from './game.js';
import { fetchPlayers } from './api.js';
let players = [];
export const player = () => players.find(p => String(p.id) === String(state.current));
function selectPlayer(p) {
    state.current = String(p.id);
    state.records[state.current] ||= {};
    persist();
    $('currentPlayer').textContent = '👤 ' + p.name;
    show('menu');
}
export async function openPlayers(auto = false) {
    show('players');
    $('choosePlayer').disabled = true;
    $('cancelPlayer').hidden = !player();
    $('playerError').textContent = 'Cargando jugadores…';
    try {
        const out = await fetchPlayers();
        if (!out.ok)
            throw Error(out.error);
        players = out.players;
        $('currentPlayer').textContent = player() ? '👤 ' + player().name : '👤 Sin jugador seleccionado';
        const list = $('savedPlayers');
        list.replaceChildren();
        for (const p of players) {
            const option = document.createElement('option');
            option.value = String(p.id);
            option.textContent = p.name;
            list.append(option);
        }
        if (player())
            list.value = state.current;
        $('choosePlayer').disabled = !players.length;
        $('cancelPlayer').hidden = !player();
        $('topHome').hidden = !player();
        $('playerError').textContent = players.length ? (storageOK ? '' : 'No se pueden guardar datos locales.') : 'No hay jugadores activos.';
        if (auto && player())
            selectPlayer(player());
    }
    catch (error) {
        $('playerError').textContent = 'No se pudo cargar la lista. Pulsa Actualizar.';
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
    $('cancelPlayer').onclick = home;
    $('choosePlayer').onclick = () => { const p = players.find(p => String(p.id) === $('savedPlayers').value); if (p)
        selectPlayer(p); };
    $('retryPlayers').onclick = () => openPlayers();
}
