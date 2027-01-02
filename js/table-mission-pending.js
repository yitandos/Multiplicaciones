// Cola separada de Misión Especial. Guarda solo datos de la partida; utiliza
// la sesión vigente del perfil al sincronizar, no una credencial duplicada.
const PREFIX='multiplicaciones.tableMission.pending.v1.';
const volatile=new Map();
const valid=data=>data?.playerId===1&&typeof data.submissionId==='string'&&/^[a-f0-9]{32}$/.test(data.submissionId)&&
    Number.isInteger(data.table)&&data.table>=1&&data.table<=10&&Number.isSafeInteger(data.finishedAt);
export function keepTableMission(data) {
    if(!valid(data))throw Error('Partida pendiente inválida.');
    try{
        localStorage.setItem(PREFIX+data.submissionId,JSON.stringify(data));
        volatile.delete(data.submissionId);
        return true;
    } catch {volatile.set(data.submissionId,data);return false;}
}
export function pendingTableMissions() {
    const entries=new Map(volatile);
    try {
        for(let i=0;i<localStorage.length;i++) {
            const key=localStorage.key(i);
            if(!key?.startsWith(PREFIX))continue;
            try {
                const data=JSON.parse(localStorage.getItem(key));
                if(valid(data))entries.set(data.submissionId,data);
            } catch { /* No borrar datos ilegibles. */ }
        }
    } catch { /* Sigue disponible la cola en memoria. */ }
    return [...entries.values()].sort((a,b)=>a.finishedAt-b.finishedAt);
}
export function removeTableMission(id) {
    volatile.delete(id);
    try{localStorage.removeItem(PREFIX+id);}catch{/* El servidor reconoce el mismo identificador. */}
}
