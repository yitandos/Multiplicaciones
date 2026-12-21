// app — Multiplicaciones
import { initNavigation } from './navigation.js';
import { initTables } from './tables.js';
import { initGame } from './game.js';
import { initPlayers, openPlayers } from './players.js';
import { initRanking } from './ranking.js';
import { initRecords } from './records.js';
initNavigation();
initTables();
initGame();
initPlayers();
initRanking();
initRecords();
openPlayers(true);
