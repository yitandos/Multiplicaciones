// navigation — Multiplicaciones
import { $ } from './dom.js?v=20261223.2';
import { player } from './players.js?v=20261223.2';
import { setGameViewport, initViewport } from './viewport.js?v=20261223.2';
import { stop } from './game.js?v=20261223.2';
export function show(id) {
    for (const s of document.querySelectorAll('main>section'))
        s.hidden = s.id !== id;
    document.body.classList.toggle('playing', id === 'game');
    document.body.classList.toggle('ranking-view', id === 'ranking');
    document.body.classList.toggle("players-view", id === "players");
    const playerScreen = ['players', 'new-player', 'login-player', 'edit-group','edit-profile'].includes(id);
    $('topNavigation').hidden = playerScreen;
    $('topHome').hidden = playerScreen;
    $('topHome').disabled = !player();
    $('gameActions').hidden = id !== 'game';
    setGameViewport(id === 'game');
}
export function home() {
    if (!player())
        return;
    stop();
    show('menu');
}
export function initNavigation() { initViewport(); document.querySelectorAll("[data-home]").forEach(x => x.onclick = home); }
