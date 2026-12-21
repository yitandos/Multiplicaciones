// titles — Multiplicaciones
import { $ } from './dom.js?v=20261221.7';
import { THRESHOLDS } from './config.js?v=20261221.7';
export const TITLES = [
    { name:'Aprendiz', icon:'📖', color:'#475569', text:'#ffffff', message:'¡ERES UN APRENDIZ!' },
    { name:'Guardián', icon:'🛡️', color:'#0f766e', text:'#ffffff', message:'¡ERES UN GUARDIÁN!' },
    { name:'Héroe', icon:'🦸', color:'#4338ca', text:'#ffffff', message:'¡ERES UN HÉROE!' },
    { name:'Superhéroe', icon:'⚡', color:'#be185d', text:'#ffffff', message:'¡ERES UN SUPERHÉROE!' },
    { name:'Leyenda', icon:'🌟', color:'#f59e0b', text:'#422006', message:'¡ERES UNA LEYENDA!' }
];
export function goals(seconds) { return THRESHOLDS[seconds] || THRESHOLDS[60]; }
export function level(g, seconds) { return goals(seconds).filter(n => g >= n).length; }
export function titleColor(g, seconds) { return level(g, seconds) === 4 ? '#92400e' : TITLES[level(g, seconds)].color; }
export function medal(g, seconds) {
    const t = TITLES[level(g, seconds)];
    return t.icon + ' ' + t.name;
}
export function finalGraph(g, seconds) {
    const [b, s, o, p] = goals(seconds), edges = [0, b, s, o, p];
    const last = 11, usable = 100 - last, widths = edges.slice(0, 4).map((v, i) => usable * (edges[i + 1] - v) / p);
    widths.push(last);
    const category = level(g, seconds);
    const left = widths.slice(0, category).reduce((sum, w) => sum + w, 0);
    const inset = Math.min(3, widths[category] / 2);
    const raw = g >= p ? usable + last / 2 : usable * g / p;
    const pos = Math.max(left + inset, Math.min(left + widths[category] - inset, raw));
    $('finalGraph').innerHTML = `<div class="rankwrap"><span class="rankarrow" style="left:${Math.max(1, pos)}%">▼</span><div class="rankbar">${TITLES.map((t, i) => `<i style="width:${widths[i]}%;background:${t.color};color:${t.text}"><span>${t.name}</span><span class="rank-icon">${t.icon}</span></i>`).join('')}</div></div>`;
}
export function celebration(g, seconds) {
    const t = TITLES[level(g, seconds)];
    return t.icon + ' ' + t.message;
}
