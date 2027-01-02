// Motor de combate sin dependencias de interfaz. Cada vida permite afrontar
// un ataque; acertar resta exactamente un punto de resistencia al enemigo.
export const MONSTERS=Object.freeze([
    {name:'Gusano venenoso',hp:2,attack:24,animation:'wiggle'},
    {name:'Araña venenosa',hp:2,attack:23,animation:'jump'},
    {name:'Escorpión gigante',hp:3,attack:22,animation:'sting'},
    {name:'Fantasma',hp:3,attack:21,animation:'float'},
    {name:'Vampiro',hp:4,attack:20,animation:'swoop'},
    {name:'Trol gigante',hp:4,attack:19,animation:'slam'},
    {name:'Minotauro',hp:5,attack:18,animation:'charge'},
    {name:'Gólem de piedra',hp:5,attack:17,animation:'slam'},
    {name:'Hidra de tres cabezas',hp:6,attack:16,animation:'sting'},
    {name:'Dragón legendario',hp:6,attack:15,animation:'dragon'}
]);
export const TOTAL_HITS=MONSTERS.reduce((sum,m)=>sum+m.hp,0);
export const MAX_LIVES=3;
export const MONSTER_VERSION=1;
function shuffle(list,random) {
    const out=[...list];
    for(let i=out.length-1;i>0;i--) {
        const j=Math.floor(random()*(i+1));
        [out[i],out[j]]=[out[j],out[i]];
    }
    return out;
}
export function questionDeck(random=Math.random) {
    // Cuatro vueltas independientes: cada factor debe acertarse cuatro veces.
    return Array.from({length:4},()=>shuffle(Array.from({length:10},(_,i)=>i+1),random)).flat();
}
export function battleLevel(defeated) { return Math.min(5,Math.max(1,Math.floor(defeated/2))); }
export function chooseMedal(defeated,owned=[],pending=null,random=Math.random) {
    if(pending||!defeated)return null;
    const available=Array.from({length:defeated},(_,i)=>i+1).filter(id=>!owned.includes(id));
    return available.length?available[Math.floor(random()*available.length)]:null;
}
export class MonsterBattle {
    constructor(table,now=0,random=Math.random) {
        if(!Number.isInteger(table)||table<1||table>10)throw Error('Tabla inválida');
        this.table=table;this.deck=questionDeck(random);
        this.index=0;this.defeated=0;this.hp=MONSTERS[0].hp;this.lives=MAX_LIVES;
        this.correct=0;this.errors=0;this.status='fighting';
        this.deadline=now+MONSTERS[0].attack*1000;this.startedAt=now;
    }
    get factor(){return this.deck[0];}
    get monster(){return MONSTERS[this.index];}
    get level(){return battleLevel(this.defeated);}
    remaining(now){return Math.max(0,Math.min(this.monster.attack*1000,this.deadline-now));}
    tick(now) {
        if(this.status!=='fighting'||now<this.deadline)return 0;
        const period=this.monster.attack*1000;
        const hits=1+Math.floor((now-this.deadline)/period);
        this.lives=Math.max(0,this.lives-hits);
        this.deadline+=hits*period;
        if(!this.lives)this.status='lost';
        return hits;
    }
    answer(value,now) {
        const attacks=this.tick(now);
        if(this.status!=='fighting'||!Number.isSafeInteger(value)||value<0)return {accepted:false,attacks};
        const factor=this.deck.shift(),solution=this.table*factor,ok=value===solution;
        if(ok) {
            this.correct++;this.hp--;
            if(this.hp===0) {
                this.defeated++;
                this.status=this.defeated===MONSTERS.length?'won':'between';
            }
        } else {
            this.errors++;
            // Volver a preguntar el producto más adelante en lugar de
            // darlo por superado. No se pierde una vida por fallar.
            this.deck.push(factor);
        }
        return {accepted:true,attacks,ok,factor,solution,defeated:this.hp===0};
    }
    next(now) {
        if(this.status!=='between')return false;
        this.index++;
        this.hp=this.monster.hp;
        this.deadline=now+this.monster.attack*1000;
        this.status='fighting';
        return true;
    }
}
