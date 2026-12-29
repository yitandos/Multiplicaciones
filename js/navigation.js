// navigation — Multiplicaciones
import { $ } from './dom.js?v=20261229.1';
import { GROUPS, isRestrictedPlayer } from './config.js?v=20261229.1';
import { state } from './storage.js?v=20261229.1';
import { player } from './players.js?v=20261229.1';
import { setGameViewport, initViewport } from './viewport.js?v=20261229.1';
import { stop } from './game.js?v=20261229.1';
import { syncPendingMissions } from './ranking.js?v=20261229.1';
import { prefetchRecords } from './records.js?v=20261229.1';
// La intro solo se utiliza en el primer arranque del documento.
let initialLoading = true;
// El encabezado reúne el perfil y las acciones disponibles en cada pantalla.
function canGoHome(p) {
    return p && Number.isInteger(p.accessId) && GROUPS.includes(p.group);
}

export function show(id) {
    const restricted = isRestrictedPlayer(state.current);
    // El selector limitado es la única salida de la pantalla de revisión.
    if (restricted && id !== 'players') {
        id = 'blocked-player';
        stop();
    }
    for (const s of document.querySelectorAll('main>section'))
        s.hidden = s.id !== id;
    if (id !== 'loading') initialLoading = false;
    const intro = id === 'loading' && initialLoading;
    document.body.classList.toggle('startup-view', intro);
    $('startupIntro').hidden = !intro;
    $('sessionLoading').hidden = id !== 'loading' || intro;
    document.body.classList.toggle('playing', id === 'game');
    const p = player();
    $('appTitle').hidden = id === 'loading';
    $('playerHeader').hidden = id === 'loading';
    $('switchPlayer').hidden = id === 'blocked-player';
    $('editPlayer').hidden = restricted || id !== 'players' || !canGoHome(p);
    $('topHome').hidden = restricted || id === 'menu' || id === 'loading' || !canGoHome(p);
    $('topNavigation').hidden = id !== 'game';
    $('gameActions').hidden = id !== 'game';
    setGameViewport(id === 'game');
    if (id === 'menu' && canGoHome(p)) { prefetchRecords(p); void syncPendingMissions(); }
}

export function home() {
    if (isRestrictedPlayer(state.current) || !canGoHome(player()) || $('topHome').disabled) return;
    stop();
    show('menu');
}
export function initNavigation() { initViewport(); document.querySelectorAll("[data-home]").forEach(x => x.onclick = home); }
