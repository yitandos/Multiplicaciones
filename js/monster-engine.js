// Motor de combate sin dependencias de interfaz. Las diez especies conservan
// sus IDs de medalla aunque reaparezcan con distinta resistencia en una ronda.
export const MONSTERS=Object.freeze([
    {name:'Gusano venenoso',animation:'wiggle'},
    {name:'Araña venenosa',animation:'jump'},
    {name:'Escorpión gigante',animation:'sting'},
    {name:'Fantasma',animation:'float'},
    {name:'Vampiro',animation:'swoop'},
    {name:'Trol gigante',animation:'slam'},
    {name:'Minotauro',animation:'charge'},
    {name:'Gólem de piedra',animation:'slam'},
    {name:'Hidra de tres cabezas',animation:'sting'},
    {name:'Dragón legendario',animation:'dragon'}
]);
const enemy=(id,hp,attack,boss=false)=>Object.freeze({...MONSTERS[id-1],id,hp,attack,boss});
// Dos esbirros y un jefe por ronda. Los totales mantienen 4, 10, 18, 28
// y 40 aciertos acumulados; los esbirros avanzados atacan más rápido.
export const ROUNDS=Object.freeze([
    [enemy(1,1,7),enemy(1,1,6),enemy(2,2,10,true)],
    [enemy(1,1,6),enemy(3,2,9),enemy(4,3,11,true)],
    [enemy(2,2,7),enemy(5,2,7),enemy(6,4,10,true)],
    [enemy(3,2,6),enemy(7,3,7),enemy(8,5,8,true)],
    [enemy(5,3,5),enemy(9,3,5),enemy(10,6,7,true)]
].map(Object.freeze));
export const TOTAL_HITS=ROUNDS.flat().reduce((sum,m)=>sum+m.hp,0);
export const MAX_LIVES=5;
export const MONSTER_VERSION=3;
export const UNLOCK_LEVEL=3;
export const ROUND_REST_MS=3000;
function shuffle(list,random) {
    const out=[...list];
    for(let i=out.length-1;i>0;i--) {
        const j=Math.floor(random()*(i+1));
        [out[i],out[j]]=[out[j],out[i]];
    }
    return out;
}
export function questionDeck(random=Math.random) {
    return Array.from({length:4},()=>shuffle(Array.from({length:10},(_,i)=>i+1),random)).flat();
}
export function battleLevel(roundsCleared) {return Math.min(5,Math.max(1,roundsCleared));}
export function chooseMedal(defeatedIds,random=Math.random) {
    // Solo especies derrotadas, sin favorecer las que faltan ni repetir
    // el sorteo. El backend confirma si es nueva, repetida o pendiente.
    const pool=[...new Set(defeatedIds)];
    return pool.length?pool[Math.floor(random()*pool.length)]:null;
}
export class MonsterBattle {
    constructor(table,now=0,random=Math.random) {
        if(!Number.isInteger(table)||table<1||table>10)throw Error('Tabla inválida');
        this.table=table;this.deck=questionDeck(random);
        this.roundIndex=0;this.enemyIndex=0;this.roundsCleared=0;
        this.defeated=0;this.defeatedIds=new Set();this.hp=this.monster.hp;this.lives=MAX_LIVES;
        this.correct=0;this.errors=0;this.status='preview';
        this.deadline=null;this.startedAt=now;this.combatMs=0;this.enemyStartedAt=null;
    }
    get factor(){return this.deck[0];}
    get monster(){return ROUNDS[this.roundIndex][this.enemyIndex];}
    get level(){return battleLevel(this.roundsCleared);}
    remaining(now){return this.status==='fighting'?Math.max(0,Math.min(this.monster.attack*1000,this.deadline-now)):this.monster.attack*1000;}
    begin(now) {
        if(this.status!=='preview')return false;
        this.enemyStartedAt=now;this.deadline=now+this.monster.attack*1000;this.status='fighting';
        return true;
    }
    closeEnemy(now) {
        this.combatMs+=Math.max(0,now-this.enemyStartedAt);this.enemyStartedAt=null;
    }
    tick(now) {
        if(this.status!=='fighting'||now<this.deadline)return 0;
        const period=this.monster.attack*1000;
        const hits=Math.min(this.lives,1+Math.floor((now-this.deadline)/period));
        this.lives-=hits;
        this.deadline+=hits*period;
        if(!this.lives){this.status='lost';this.closeEnemy(now);}
        return hits;
    }
    answer(value,now) {
        const attacks=this.tick(now);
        if(this.status!=='fighting'||!Number.isSafeInteger(value)||value<0)return {accepted:false,attacks};
        const factor=this.deck.shift(),solution=this.table*factor,ok=value===solution;
        let recovered=false,roundCleared=false;
        if(ok) {
            this.correct++;this.hp--;
            if(this.hp===0) {
                this.closeEnemy(now);
                this.defeated++;this.defeatedIds.add(this.monster.id);
                recovered=this.lives<MAX_LIVES;
                this.lives=Math.min(MAX_LIVES,this.lives+1);
                roundCleared=this.monster.boss;
                if(roundCleared)this.roundsCleared++;
                this.status=this.roundsCleared===ROUNDS.length?'won':'between';
            }
        } else {
            this.errors++;
            this.deck.push(factor);
        }
        return {accepted:true,attacks,ok,factor,solution,defeated:this.hp===0,recovered,roundCleared};
    }
    next(now) {
        if(this.status!=='between')return false;
        const newRound=this.monster.boss;
        if(newRound){this.roundIndex++;this.enemyIndex=0;}
        else this.enemyIndex++;
        this.hp=this.monster.hp;this.status='preview';this.deadline=null;
        if(!newRound)this.begin(now);
        return true;
    }
}
