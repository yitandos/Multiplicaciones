// Adaptación del juego al área visible real, incluso con el teclado de iOS.
import { $ } from './dom.js?v=20261221.9';
let playing = false, frame = 0;
function syncViewport() {
    if (!playing) return;
    const viewport = window.visualViewport;
    const height = Math.round(viewport ? viewport.height : window.innerHeight);
    const top = Math.max(0, Math.round(viewport?.offsetTop || 0));
    const left = Math.max(0, Math.round(viewport?.offsetLeft || 0));
    const width = Math.round(viewport ? viewport.width : window.innerWidth);
    const body = document.body;
    body.style.setProperty('--game-height', height + 'px');
    body.style.setProperty('--game-top', top + 'px');
    body.style.setProperty('--game-left', left + 'px');
    body.style.setProperty('--game-width', width + 'px');
    body.classList.toggle('compact-game', height < 510);
    body.classList.toggle('tiny-game', height < 320);
}
function scheduleViewport() {
    if (!playing || frame) return;
    frame = window.requestAnimationFrame(() => { frame = 0; syncViewport(); });
}
export function setGameViewport(enabled) {
    if (playing === enabled) return;
    playing = enabled;
    document.documentElement.classList.toggle('game-locked', enabled);
    if (enabled) {
        // Entrar en la partida desde una configuración larga sin arrastrar su scroll.
        window.scrollTo(0, 0);
        syncViewport();
    } else {
        document.body.classList.toggle('compact-game', false);
        document.body.classList.toggle('tiny-game', false);
        if (frame) window.cancelAnimationFrame(frame);
        frame = 0;
    }
}
export function focusAnswer() {
    const answer = $('answer');
    if (document.activeElement !== answer) {
        try { answer.focus({ preventScroll:true }); }
        catch { answer.focus(); }
    }
    scheduleViewport();
}
export function initViewport() {
    window.addEventListener('resize', scheduleViewport);
    window.visualViewport?.addEventListener('resize', scheduleViewport);
    window.visualViewport?.addEventListener('scroll', scheduleViewport);
    $('answer').addEventListener('focus', scheduleViewport);
}
