// navigation — Multiplicaciones
import { $ } from './dom.js?v=20270102.1';
import { GROUPS, isRestrictedPlayer, reviewDelay, acknowledgeReview } from './config.js?v=20270102.1';
import { state } from './storage.js?v=20270102.1';
import { player } from './players.js?v=20270102.1';
import { setGameViewport, initViewport } from './viewport.js?v=20270102.1';
import { stop } from './game.js?v=20270102.1';
import { stopBasic } from './basic-training.js?v=20270102.1';
import { stopMonster, canUseTableMissions, updateTableMissionAccess, syncPendingTableMissions } from './monster-mission.js?v=20270102.1';
import { stopAdvanced } from './advanced-training.js?v=20270102.1';
import { syncPendingMissions } from './ranking.js?v=20270102.1';
import { prefetchRecords } from './records.js?v=20270102.1';
import { refreshScrolls } from './scroll-ui.js?v=20270102.1';
// La intro solo se utiliza en el primer arranque del documento.
let initialLoading = true;
// El control permanece completamente oculto durante toda la espera.
// Salir de la pantalla cancela su temporizador; nunca desbloquea otro perfil.
let reviewId = null, reviewDeadline = 0, reviewTimer;
function clearReviewTimer() {
    clearTimeout(reviewTimer);
    reviewId = null;
    reviewDeadline = 0;
    $('blockedUnlock').hidden = true;
    $('blockedUnlock').disabled = true;
}
function updateReviewTimer(view) {
    const id = state.current, delay = reviewDelay(id);
    if (view !== 'blocked-player' || delay === null) {
        clearReviewTimer();
        return;
    }
    if (reviewId === id) return;
    clearReviewTimer();
    reviewId = id;
    reviewDeadline = performance.now() + delay;
    const reveal = () => {
        if (reviewId !== id || state.current !== id || $('blocked-player').hidden) return;
        const remaining = reviewDeadline - performance.now();
        if (remaining > 0) { reviewTimer = setTimeout(reveal, Math.ceil(remaining)); return; }
        $('blockedUnlock').hidden = false;
        $('blockedUnlock').disabled = false;
    };
    reviewTimer = setTimeout(reveal, delay);
}
// Solo se reconoce un aviso de la misma cuenta, una vez cumplida la espera.
export function unlockReview() {
    if (reviewId === null || state.current !== reviewId || $('blocked-player').hidden ||
        $('blockedUnlock').hidden || performance.now() < reviewDeadline) return false;
    if (!acknowledgeReview(reviewId) && isRestrictedPlayer(reviewId)) return false;
    clearReviewTimer();
    return true;
}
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
    const trainingView = id === 'training-menu' || id.startsWith('basic-') || id.startsWith('advanced-') ||
        ['learning-menu','learning','lookup','tricks'].includes(id);
    if (trainingView && !canGoHome(player())) id = 'players';
    if (id.startsWith('monster-') && !canUseTableMissions())
        id = canGoHome(player())?'menu':'players';
    if (id !== 'monster-game') stopMonster();
    updateTableMissionAccess();
    if (id !== 'basic-game') stopBasic();
    if (id !== 'advanced-game') stopAdvanced();
    const playing = id === 'game' || id === 'basic-game' || id === 'advanced-game' || id === 'monster-game';
    for (const s of document.querySelectorAll('main>section'))
        s.hidden = s.id !== id;
    if (id !== 'loading') initialLoading = false;
    const intro = id === 'loading' && initialLoading;
    document.body.classList.toggle('startup-view', intro);
    $('startupIntro').hidden = !intro;
    $('sessionLoading').hidden = id !== 'loading' || intro;
    document.body.classList.toggle('playing', playing);
    const p = player();
    $('appTitle').hidden = id === 'loading';
    $('playerHeader').hidden = id === 'loading';
    $('switchPlayer').hidden = id === 'blocked-player';
    $('editPlayer').hidden = restricted || id !== 'players' || !canGoHome(p);
    $('topHome').hidden = restricted || id === 'menu' || id === 'loading' || !canGoHome(p);
    $('topNavigation').hidden = id !== 'game';
    $('gameActions').hidden = id !== 'game';
    setGameViewport(playing);
    updateReviewTimer(id);
    refreshScrolls();
    if (id === 'menu' && canGoHome(p)) { prefetchRecords(p); void syncPendingMissions(); if(canUseTableMissions())void syncPendingTableMissions(); }
}

export function home() {
    if (isRestrictedPlayer(state.current) || !canGoHome(player()) || $('topHome').disabled) return;
    stop();
    show('menu');
}
export function openTrainingMenu() {
    stop();
    show('training-menu');
}
export function initNavigation() {
    initViewport();
    document.querySelectorAll('[data-home]').forEach(x => x.onclick = home);
    document.querySelectorAll('[data-training-menu]').forEach(x => x.onclick = openTrainingMenu);
}
