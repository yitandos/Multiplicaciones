// app — Multiplicaciones
import { initNavigation } from './navigation.js?v=20261225.12';
import { initTables } from './tables.js?v=20261225.12';
import { initLearning } from './learning.js?v=20261225.12';
import { initGame } from './game.js?v=20261225.12';
import { initPlayers, openPlayers } from './players.js?v=20261225.12';
import { initRanking } from './ranking.js?v=20261225.12';
import { initRecords } from './records.js?v=20261225.12';
try {
initNavigation();
initTables();
initGame();
initLearning();
initPlayers();
initRanking();
initRecords();
openPlayers(true);
window.gameStartupReady = true;
} catch (error) {
    window.gameStartupError(error.message || String(error));
    console.error(error);
}
