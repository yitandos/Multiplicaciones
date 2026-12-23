// navigation — Multiplicaciones
import { $ } from './dom.js?v=20261223.3';
import { GROUPS } from './config.js?v=20261223.3';
import { player } from './players.js?v=20261223.3';
import { setGameViewport, initViewport } from './viewport.js?v=20261223.3';
import { stop } from './game.js?v=20261223.3';
// El encabezado reúne el perfil y las acciones disponibles en cada pantalla.
function canGoHome(p) {
    return p && Number.isInteger(p.accessId) && GROUPS.includes(p.group);
}

export function show(id) {
    for (const s of document.querySelectorAll('main>section'))
        s.hidden = s.id !== id;
    document.body.classList.toggle('playing', id === 'game');
    document.body.classList.toggle('players-view', id === 'players');
    const p = player();
    $('playerHeader').hidden = id === 'loading';
    $('playerHeader').classList.toggle('has-player', Boolean(p));
    $('editPlayer').hidden = id !== 'players' || !canGoHome(p);
    $('topHome').hidden = id === 'menu' || id === 'loading' || !canGoHome(p);
    $('topNavigation').hidden = id !== 'game';
    $('gameActions').hidden = id !== 'game';
    setGameViewport(id === 'game');
}

export function home() {
    if (!canGoHome(player()) || $('topHome').disabled) return;
    stop();
    show('menu');
}
export function initNavigation() { initViewport(); document.querySelectorAll("[data-home]").forEach(x => x.onclick = home); }
