// app — Multiplicaciones
import { initNavigation } from './navigation.js?v=20261229.11';
import { initTables } from './tables.js?v=20261229.11';
import { initLearning } from './learning.js?v=20261229.11';
import { initGame } from './game.js?v=20261229.11';
import { initBasicTraining } from './basic-training.js?v=20261229.11';
import { initPlayers, openPlayers } from './players.js?v=20261229.11';
import { initRanking } from './ranking.js?v=20261229.11';
import { initRecords } from './records.js?v=20261229.11';
import { initScrollUi } from './scroll-ui.js?v=20261229.11';
try {
initScrollUi();
initNavigation();
initTables();
initGame();
initBasicTraining();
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
