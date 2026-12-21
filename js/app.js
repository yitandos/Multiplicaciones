// app — Multiplicaciones
import { initNavigation } from './navigation.js?v=20261221.5';
import { initTables } from './tables.js?v=20261221.5';
import { initGame } from './game.js?v=20261221.5';
import { initPlayers, openPlayers } from './players.js?v=20261221.5';
import { initRanking } from './ranking.js?v=20261221.5';
import { initRecords } from './records.js?v=20261221.5';
try {
initNavigation();
initTables();
initGame();
initPlayers();
initRanking();
initRecords();
openPlayers(true);
document.getElementById('startupStatus').hidden = true;
} catch (error) {
    window.gameStartupError(error.message || String(error));
    console.error(error);
}
