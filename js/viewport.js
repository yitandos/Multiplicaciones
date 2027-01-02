// Adaptación del juego al área visible real, incluso con el teclado de iOS.
import { $ } from './dom.js?v=20270102.5';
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
    alignTrainingViewport();
}
function alignTrainingViewport() {
    const monster=!$('monster-game')?.hidden;
    const advanced=!$('advanced-game')?.hidden;
    const prefix=monster?'monster':advanced?'advanced':'basic';
    const game=$(prefix+'-game'), answer=$(prefix+'Answer');
    if (!game || game.hidden || $(prefix+'Form')?.hidden ||
        (prefix==='basic'&&$('basicExercise')?.hidden) || document.activeElement!==answer) return;
    const main=game.closest('main'), title=game.querySelector('.game-description'), check=$(prefix+'Check');
    if (!main || !title || !check) return;
    const maxScroll=Math.max(0,main.scrollHeight-main.clientHeight);
    if (!maxScroll) return;
    // Alinear la caja del título con la parte visible del panel. Si el teclado
    // deja un espacio excepcionalmente pequeño, priorizar el campo y el botón.
    const mainTop=main.getBoundingClientRect().top;
    const titleTop=title.getBoundingClientRect().top-mainTop+main.scrollTop-4;
    const checkBottom=check.getBoundingClientRect().bottom-mainTop+main.scrollTop;
    const target=Math.min(maxScroll,Math.max(0,titleTop,checkBottom-main.clientHeight+4));
    if (Math.abs(main.scrollTop-target)>1) main.scrollTop=target;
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
export function focusAnswer(id = 'answer') {
    const answer = $(id);
    if (document.activeElement !== answer) {
        try { answer.focus({ preventScroll:true }); }
        catch { answer.focus(); }
    }
    scheduleViewport();
}
// En algunos Safari, overscroll-behavior no basta para evitar la recarga.
// Interceptar SOLO el arrastre descendente en el borde superior: no afecta
// a desplazamientos normales, listas con scroll, gestos laterales ni zoom.
function initPullToRefreshGuard() {
    let gesture = null;
    const clear = () => { gesture = null; };
    const canScrollUp = target => {
        const root = document.scrollingElement || document.documentElement;
        if (root.scrollTop > 1 || window.scrollY > 1) return true;
        for (let node = target; node && node !== root && node !== document.body; node = node.parentElement) {
            if (node.nodeType === 1 && node.scrollTop > 1 && node.scrollHeight > node.clientHeight + 1 &&
                /^(auto|scroll|overlay)$/.test(getComputedStyle(node).overflowY)) return true;
        }
        return false;
    };
    document.addEventListener('touchstart', event => {
        if (event.touches.length !== 1) { clear(); return; }
        // No interferir con la selección de texto en controles de edición.
        if (event.target?.closest?.('input,textarea,select,[contenteditable="true"]')) { clear(); return; }
        const touch = event.touches[0];
        gesture = { x:touch.clientX, y:touch.clientY, lastY:touch.clientY, target:event.target };
    }, {passive:true});
    document.addEventListener('touchmove', event => {
        if (!gesture || event.touches.length !== 1) { clear(); return; }
        const touch = event.touches[0], dx = touch.clientX - gesture.x, dy = touch.clientY - gesture.y;
        const movingDown = touch.clientY > gesture.lastY;
        gesture.lastY = touch.clientY;
        if (movingDown && dy > 0 && dy > Math.abs(dx) && !canScrollUp(gesture.target) && event.cancelable)
            event.preventDefault();
    }, {passive:false});
    document.addEventListener('touchend', clear, {passive:true});
    document.addEventListener('touchcancel', clear, {passive:true});
}

export function initViewport() {
    initPullToRefreshGuard();
    window.addEventListener('resize', scheduleViewport);
    window.visualViewport?.addEventListener('resize', scheduleViewport);
    window.visualViewport?.addEventListener('scroll', scheduleViewport);
    $('answer').addEventListener('focus', scheduleViewport);
    $('basicAnswer').addEventListener('focus', scheduleViewport);
    $('advancedAnswer').addEventListener('focus', scheduleViewport);
    $('monsterAnswer').addEventListener('focus', scheduleViewport);
}
