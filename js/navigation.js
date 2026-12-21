// navigation — Multiplicaciones
import { $ } from './dom.js?v=20261221.6';
import { player } from './players.js?v=20261221.6';
import { stop } from './game.js?v=20261221.6';
export function show(id) {
    for (const s of document.querySelectorAll('main>section'))
        s.hidden = s.id !== id;
    document.body.classList.toggle('playing', id === 'game');
    document.body.classList.toggle('ranking-view', id === 'ranking');
    $('topNavigation').hidden = id === 'players';
    $('topHome').hidden = id === 'players';
    $('topHome').disabled = !player();
    $('gameActions').hidden = id !== 'game';
}
export function home() {
    if (!player())
        return;
    stop();
    show('menu');
}
export function initNavigation() { document.querySelectorAll("[data-home]").forEach(x => x.onclick = home); }
