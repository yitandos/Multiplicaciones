// app — Multiplicaciones
import { initNavigation } from './navigation.js?v=20261230.7';
import { initTables } from './tables.js?v=20261230.7';
import { initLearning } from './learning.js?v=20261230.7';
import { initTricks } from './tricks.js?v=20261230.7';
import { initGame } from './game.js?v=20261230.7';
import { initBasicTraining } from './basic-training.js?v=20261230.7';
import { initPlayers, openPlayers } from './players.js?v=20261230.7';
import { initRanking } from './ranking.js?v=20261230.7';
import { initRecords } from './records.js?v=20261230.7';
import { initScrollUi } from './scroll-ui.js?v=20261230.7';
try {
initScrollUi();
initNavigation();
initTables();
initGame();
initBasicTraining();
initLearning();
initTricks();
initPlayers();
initRanking();
initRecords();
openPlayers(true);
window.gameStartupReady = true;
} catch (error) {
    window.gameStartupError(error.message || String(error));
    console.error(error);
}
