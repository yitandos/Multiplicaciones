// titles — Multiplicaciones
import { $ } from './dom.js?v=20261221.4';
import { THRESHOLDS } from './config.js?v=20261221.4';
export function goals(seconds) { return THRESHOLDS[seconds] || THRESHOLDS[60]; }
export function medal(g, seconds) {
    const [bronze, silver, gold, platinum] = goals(seconds);
    return g >= platinum ? '🌟 Leyenda' : g >= gold ? '⚡ Superhéroe' : g >= silver ? '🦸 Héroe' : g >= bronze ? '🛡️ Guardián' : '🌱 Aprendiz';
}
export function finalGraph(g, seconds) {
    const [b, s, o, p] = goals(seconds), edges = [0, b, s, o, p], colors = ['#cbd5e1', '#b87333', '#60a5fa', '#c084fc', '#67c9dc'], names = ['Aprendiz', 'Guardián', 'Héroe', 'Superhéroe', 'Leyenda'];
    const last = 11, usable = 100 - last, widths = edges.slice(0, 4).map((v, i) => usable * (edges[i + 1] - v) / p);
    widths.push(last);
    const category = g >= p ? 4 : g >= o ? 3 : g >= s ? 2 : g >= b ? 1 : 0;
    const left = widths.slice(0, category).reduce((sum, w) => sum + w, 0);
    const inset = Math.min(3, widths[category] / 2);
    const raw = g >= p ? usable + last / 2 : usable * g / p;
    const pos = Math.max(left + inset, Math.min(left + widths[category] - inset, raw));
    const icons = ['🌱', '🛡️', '🦸', '⚡', '🌟'];
    $('finalGraph').innerHTML = `<div class="rankwrap"><span class="rankarrow" style="left:${Math.max(1, pos)}%">▼</span><div class="rankbar">${colors.map((c, i) => `<i style="width:${widths[i]}%;background:${c}"><span>${names[i]}</span><span class="rank-icon">${icons[i]}</span></i>`).join('')}</div></div>`;
}
export function celebration(g, seconds) {
    const [guardian, hero, superhero, legend] = goals(seconds);
    return g >= legend ? '🌟 ¡ERES UNA LEYENDA!'
        : g >= superhero ? '⚡ ¡ERES UN SUPERHÉROE!'
            : g >= hero ? '🦸 ¡ERES UN HÉROE!'
                : g >= guardian ? '🛡️ ¡ERES UN GUARDIÁN!'
                    : '🌱 ¡ERES UN APRENDIZ!';
}
