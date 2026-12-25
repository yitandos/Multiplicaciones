// competition — Multiplicaciones
import { $ } from './dom.js?v=20261225.10';
import { show } from './navigation.js?v=20261225.10';
export function countdown(beginGame) {
    show('countdown');
    const readyAt = Date.now() + 3000;
    $('countdownNumber').textContent = '3';
    const countdownTimer = setInterval(() => {
        const remaining = Math.ceil((readyAt - Date.now()) / 1000);
        if (remaining <= 0) {
            clearInterval(countdownTimer);
            beginGame();
        }
        else {
            $('countdownNumber').textContent = String(remaining);
        }
    }, 50);
    return countdownTimer;
}
export function clockText(left) { return String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0'); }
export const feedback = { correct: 150, incorrect: 800 };
