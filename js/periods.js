// periods — Multiplicaciones
import { TIMEZONE } from './config.js?v=20261225.10';
export function keys(now = new Date()) {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
    const get = t => parts.find(p => p.type === t).value;
    const day = `${get('year')}-${get('month')}-${get('day')}`;
    const monday = new Date(day + 'T12:00:00Z');
    monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
    return { day, week: monday.toISOString().slice(0, 10), month: day.slice(0, 7), all: 'all' };
}
export function periodLabel(period, key) {
    if (period === 'all')
        return 'Todos los tiempos';
    const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const [year, month, day] = key.split('-').map(Number);
    if (period === 'day')
        return `${day} de ${months[month - 1]} del ${year}`;
    if (period === 'month')
        return months[month - 1][0].toUpperCase() + months[month - 1].slice(1);
    const thursday = new Date(Date.UTC(year, month - 1, day + 3));
    const week = Math.ceil(((thursday - Date.UTC(thursday.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7);
    return 'Semana ' + week;
}
