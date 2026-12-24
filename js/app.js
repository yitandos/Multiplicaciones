// app — Multiplicaciones
import { initNavigation } from './navigation.js?v=20261224.3';
import { initTables } from './tables.js?v=20261224.3';
import { initGame } from './game.js?v=20261224.3';
import { initPlayers, openPlayers } from './players.js?v=20261224.3';
import { initRanking } from './ranking.js?v=20261224.3';
import { initRecords } from './records.js?v=20261224.3';
try {
initNavigation();
initTables();
initGame();
initPlayers();
initRanking();
initRecords();
openPlayers(true);
window.gameStartupReady = true;
} catch (error) {
    window.gameStartupError(error.message || String(error));
    console.error(error);
}
