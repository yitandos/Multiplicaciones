// navigation — Multiplicaciones
import { $ } from './dom.js';
import { player } from './players.js';
import { stop } from './game.js';
export function show(id) {
    for (const s of document.querySelectorAll('main>section'))
        s.hidden = s.id !== id;
    document.body.classList.toggle('playing', id === 'game');
    document.body.classList.toggle('ranking-view', id === 'ranking');
    $('topHome').hidden = id === 'menu' || (id === 'players' && !player());
    $('gameActions').hidden = id !== 'game';
}
export function home() {
    if (!player())
        return;
    stop();
    show('menu');
}
export function initNavigation() { document.querySelectorAll("[data-home]").forEach(x => x.onclick = home); }
