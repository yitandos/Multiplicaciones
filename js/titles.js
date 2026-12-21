// titles — Multiplicaciones
import { $ } from './dom.js?v=20261221.2';
import { THRESHOLDS } from './config.js?v=20261221.2';
export function goals(seconds) { return THRESHOLDS[seconds] || THRESHOLDS[60]; }
export function medal(g, seconds) {
    const [bronze, silver, gold, platinum] = goals(seconds);
    return g >= platinum ? '🌟 Leyenda' : g >= gold ? '⚡ Superhéroe' : g >= silver ? '🦸 Héroe' : g >= bronze ? '🛡️ Guardián' : '🌱 Aprendiz';
}
export function finalGraph(g, seconds) {
    const [b, s, o, p] = goals(seconds), edges = [0, b, s, o, p], colors = ['#cbd5e1', '#b87333', '#a8b5c5', '#eab308', '#67c9dc'], names = ['Aprendiz', 'Guardián', 'Héroe', 'Superhéroe', 'Leyenda'];
    const last = 11, usable = 100 - last, widths = edges.slice(0, 4).map((v, i) => usable * (edges[i + 1] - v) / p);
    widths.push(last);
    const pos = g >= p ? usable + last / 2 : usable * g / p;
    $('finalGraph').innerHTML = `<div class="rankwrap"><span class="rankarrow" style="left:${Math.max(1, pos)}%">▼</span><div class="rankbar">${colors.map((c, i) => `<i style="width:${widths[i]}%;background:${c}">${names[i]}</i>`).join('')}</div></div>`;
}
export function celebration(g, seconds) {
    const [guardian, hero, superhero, legend] = goals(seconds);
    return g >= legend ? '🌟 ¡ERES UNA LEYENDA!'
        : g >= superhero ? '⚡ ¡ERES UN SUPERHÉROE!'
            : g >= hero ? '🦸 ¡ERES UN HÉROE!'
                : g >= guardian ? '🛡️ ¡ERES UN GUARDIÁN!'
                    : '🌱 ¡ERES UN APRENDIZ!';
}
