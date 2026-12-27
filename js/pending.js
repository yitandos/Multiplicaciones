// Cola local por misión: escribir antes de enviar, sin mezclar perfiles.
const PREFIX = 'multiplicaciones.pending.v1.';
const volatile = new Map(); // Solo si localStorage no está disponible.
const validId = id => typeof id === 'string' && /^[a-f0-9]{32}$/.test(id);
function valid(entry) {
    return validId(entry?.data?.submissionId) && Number.isSafeInteger(Number(entry.data.playerId)) &&
        typeof entry.data.sessionToken === 'string' && Number.isSafeInteger(entry.data.finishedAt);
}
export function keepMission(entry) {
    if (!valid(entry)) throw Error('Misión pendiente inválida.');
    const id=entry.data.submissionId;
    try {
        localStorage.setItem(PREFIX+id, JSON.stringify(entry));
        volatile.delete(id);
        return true;
    } catch {
        volatile.set(id,entry);
        return false;
    }
}
export function pendingMissions() {
    const found=new Map(volatile);
    try {
        for(let i=0;i<localStorage.length;i++) {
            const key=localStorage.key(i);
            if(!key?.startsWith(PREFIX)) continue;
            try {
                const entry=JSON.parse(localStorage.getItem(key));
                if(valid(entry)) found.set(entry.data.submissionId,entry);
            } catch { /* No descartar automáticamente datos ilegibles. */ }
        }
    } catch { /* La misión sigue en memoria si no pudo persistirse. */ }
    return [...found.values()].sort((a,b)=>a.data.finishedAt-b.data.finishedAt);
}
export function removeMission(id) {
    volatile.delete(id);
    try { localStorage.removeItem(PREFIX+id); }
    catch { /* El reenvío es idempotente por marca y fecha. */ }
}
export function isVolatile(id) { return volatile.has(id); }
