// api — Multiplicaciones
import { API } from './config.js?v=20261225.11';

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
function endpoint(params) {
    return API + '?' + new URLSearchParams({ ...params, _:String(Date.now()) });
}
async function request(url, options = {}, timeout = 20000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
        const response = await fetch(url, {
            redirect:'follow',
            credentials:'omit',
            ...options,
            signal:controller.signal
        });
        if (options.mode === 'no-cors') return null; // No confirma la escritura.
        if (!response.ok) throw Error('HTTP ' + response.status);
        try {
            const out = await response.json();
            // Unificar la terminología visible sin cambiar el contrato de Apps Script.
            if (typeof out?.error === 'string') out.error = out.error.replace(/ID de acceso/gi, 'ID');
            return out;
        }
        catch { throw Error('La API no devolvió JSON. Comprueba la implementación de Apps Script.'); }
    } catch (error) {
        if (error.name === 'AbortError') throw Error('La API tardó demasiado en responder.');
        throw error;
    } finally { clearTimeout(timer); }
}
function query(params, timeout) {
    return request(endpoint(params), { cache:'no-store' }, timeout);
}
function post(data, mode = 'cors') {
    // POST simple: evita la solicitud OPTIONS previa y las credenciales de otro origen.
    return request(API, {
        method:'POST', mode,
        headers:{ 'Content-Type':'text/plain;charset=UTF-8' },
        body:JSON.stringify(data)
    });
}
export function fetchPlayers() { return query({ action:'players' }); }
export function fetchRanking(duration, period, group = null) { return query({ action:'ranking', duration, period, ...(group ? {group} : {}) }); }
export function fetchRecords(playerId, period, sessionToken) { return post({ action:'records', playerId, period, sessionToken }); }
export function createPlayer(name, accessId, group) { return post({ action:'createPlayer', name, accessId, group }); }
export function changePlayerGroup(playerId, sessionToken, group) { return post({ action:'changeGroup', playerId, sessionToken, group }); }
export function migrateLegacyPlayer(playerId) { return post({ action:'migrateLegacyPlayer', playerId }); }
export function assignAccessId(playerId, accessId) { return post({ action:'assignAccessId', playerId, accessId }); }
export function loginPlayer(playerId, accessId) { return post({ action:'login', playerId, accessId }); }
export function resumePlayer(playerId, sessionToken, previousAccessId) { return post({ action:'resume', playerId, sessionToken, previousAccessId }); }
export function updatePlayerProfile(playerId, sessionToken, name, accessId, group) {
    return post({ action:'updatePlayer', playerId, sessionToken, name, accessId, group });
}

export function newSubmissionId() {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');
}
async function receipt(id, delays) {
    for (const delay of delays) {
        if (delay) await wait(delay);
        try {
            const out = await query({ action:'receipt', submissionId:id }, 9000);
            if (out.ok && out.found && out.result?.submissionId === id) return out.result;
            // Una implementación antigua contesta a la acción desconocida sin found.
            if (out.ok && typeof out.found !== 'boolean') return null;
        } catch { /* Pérdida temporal de conexión; volver a consultar. */ }
    }
    return null;
}
export async function submitResult(data) {
    const payload = { ...data, action:'submitResult' };
    // La primera opción es el POST normal. Si la escritura se efectuó pero
    // Safari bloqueó la respuesta redirigida, consultar el acuse por GET.
    let firstError;
    try { return await post(payload); }
    catch (error) { firstError = error; }
    const accepted = await receipt(payload.submissionId, [0, 700]);
    if (accepted) return accepted;

    // Un único reenvío opaco con el MISMO ID. El backend devuelve el acuse
    // previamente guardado si ya había procesado la misión.
    try { await post(payload, 'no-cors'); }
    catch { /* No considerar guardado hasta recibir confirmación. */ }
    const confirmed = await receipt(payload.submissionId, [0, 1000, 1800]);
    if (confirmed) return confirmed;
    throw Error('No llegó la confirmación del servidor. ' + (firstError?.message || 'Revisa la conexión y la versión de Apps Script.'));
}
