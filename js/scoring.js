// Puntuación v2 — mantener estos valores sincronizados con backend/Codigo.gs.
export const SCORE_VERSION = 2;
export const TABLES = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
export const DIFFICULTY = Object.freeze({1:2, 2:3, 3:5, 4:5, 5:4, 6:5, 7:5, 8:5, 9:5, 10:2});
export const OCCURRENCE = Object.freeze({1:1, 2:1, 3:1, 4:1, 5:1, 6:1, 7:1, 8:1, 9:1, 10:1});
export const BONUS = 0.10;
const MAX_VALUE = Math.max(...TABLES.map(n => DIFFICULTY[n]));

export function weightedMean(tables) {
    return tables.reduce((sum,n) => sum + DIFFICULTY[n] * OCCURRENCE[n], 0)
        / tables.reduce((sum,n) => sum + OCCURRENCE[n], 0);
}

// Mejor media ponderada posible para la misma cantidad de tablas.
// Se prueban las 1023 combinaciones no vacías; funciona aunque cambien los pesos.
const maxMean = Array(TABLES.length + 1).fill(0);
for (let mask = 1; mask < (1 << TABLES.length); mask++) {
    const group = TABLES.filter((_, i) => mask & (1 << i));
    maxMean[group.length] = Math.max(maxMean[group.length], weightedMean(group));
}
export function pointsPerCorrect(tables) {
    if (!tables.length) return 0;
    return MAX_VALUE * weightedMean(tables) / maxMean[tables.length] * (1 + BONUS * (tables.length - 1));
}
export function score(correct, tables) {
    // Redondear el total, no cada acierto por separado.
    return Math.round(correct * pointsPerCorrect(tables) + 1e-9);
}
