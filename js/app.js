// app — Multiplicaciones
import { initNavigation } from './navigation.js?v=20270102.2';
import { initTables } from './tables.js?v=20270102.2';
import { initLearning } from './learning.js?v=20270102.2';
import { initTricks } from './tricks.js?v=20270102.2';
import { initGame } from './game.js?v=20270102.2';
import { initBasicTraining } from './basic-training.js?v=20270102.2';
import { initMonsterMission } from './monster-mission.js?v=20270102.2';
import { initAdvancedTraining } from './advanced-training.js?v=20270102.2';
import { initPlayers, openPlayers } from './players.js?v=20270102.2';
import { initRanking } from './ranking.js?v=20270102.2';
import { initRecords } from './records.js?v=20270102.2';
import { initScrollUi } from './scroll-ui.js?v=20270102.2';
try {
initScrollUi();
initNavigation();
initTables();
initGame();
initBasicTraining();
initAdvancedTraining();
initMonsterMission();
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
