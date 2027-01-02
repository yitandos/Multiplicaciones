// Combate por grupos: cada enemigo vivo ataca desde que aparece el grupo,
// aunque todavía no sea el objetivo. Se ataca de izquierda a derecha.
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
const g=(...enemies)=>Object.freeze(enemies);
const boss=(id,hp,attack)=>g(enemy(id,hp,attack,true));
// 5, 6, 7, 8 y 9 esbirros más su jefe. Cada grupo reúne entre 1 y 4
// rivales. Los esbirros veteranos pueden necesitar dos aciertos.
export const ROUNDS=Object.freeze([
    [g(enemy(1,2,7)),g(enemy(2,2,7)),g(enemy(1,2,6)),g(enemy(2,2,6)),g(enemy(1,2,5.5)),boss(3,3,10)],
    [g(enemy(1,1,6.5),enemy(2,1,8)),g(enemy(1,2,6)),g(enemy(3,1,6),enemy(2,1,7.5)),g(enemy(3,3,6)),boss(4,3,10)],
    [g(enemy(1,1,5),enemy(2,1,6.5)),g(enemy(3,1,5),enemy(4,1,6)),g(enemy(5,1,4.5),enemy(3,1,5),enemy(2,1,6)),boss(6,4,8)],
    [g(enemy(3,1,5),enemy(4,1,7)),g(enemy(5,1,5),enemy(6,2,9),enemy(2,1,11)),g(enemy(3,1,5),enemy(5,1,7),enemy(7,2,12)),boss(8,5,8)],
    [g(enemy(5,1,4.5),enemy(6,2,8)),g(enemy(4,1,4.5),enemy(7,2,7),enemy(3,1,9)),g(enemy(6,1,4),enemy(8,1,6),enemy(5,1,8),enemy(9,2,10)),boss(10,6,7)]
].map(Object.freeze));
export const TOTAL_HITS=ROUNDS.flat(2).reduce((sum,m)=>sum+m.hp,0);
export const MAX_LIVES=5;
export const MONSTER_VERSION=5;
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
    return Array.from({length:Math.ceil(TOTAL_HITS/10)},()=>shuffle(Array.from({length:10},(_,i)=>i+1),random)).flat().slice(0,TOTAL_HITS);
}
export function battleLevel(roundsCleared) {return Math.min(5,Math.max(1,roundsCleared));}
export function chooseMedal(defeatedIds,random=Math.random) {
    const pool=[...new Set(defeatedIds)];
    return pool.length?pool[Math.floor(random()*pool.length)]:null;
}
export class MonsterBattle {
    constructor(table,now=0,random=Math.random) {
        if(!Number.isInteger(table)||table<1||table>10)throw Error('Tabla inválida');
        this.table=table;this.deck=questionDeck(random);
        this.roundIndex=0;this.groupIndex=0;this.roundsCleared=0;
        this.defeated=0;this.defeatedIds=new Set();this.lives=MAX_LIVES;
        this.correct=0;this.errors=0;this.status='preview';
        this.startedAt=now;this.combatMs=0;this.groupStartedAt=null;
        this.group=[];this.targetIndex=-1;this.lastAttackIndices=[];
    }
    get factor(){return this.deck[0];}
    get monster(){return this.group[this.targetIndex]?.enemy;}
    get level(){return battleLevel(this.roundsCleared);}
    remaining(index,now){
        const m=this.group[index];
        return m?.hp>0?Math.max(0,Math.min(m.enemy.attack*1000,m.deadline-now)):0;
    }
    begin(now) {
        if(this.status!=='preview')return false;
        this.group=ROUNDS[this.roundIndex][this.groupIndex].map(enemy=>({enemy,hp:enemy.hp,deadline:now+enemy.attack*1000}));
        this.targetIndex=0;this.lastAttackIndices=[];this.groupStartedAt=now;this.status='fighting';
        return true;
    }
    closeGroup(now) {
        this.combatMs+=Math.max(0,now-this.groupStartedAt);this.groupStartedAt=null;
    }
    tick(now) {
        this.lastAttackIndices=[];
        if(this.status!=='fighting')return 0;
        // Orden cronológico; si coinciden ataques, se procesan de izquierda
        // a derecha. Como máximo cinco, incluso si se vuelve de otra app.
        while(this.lives>0) {
            let first=-1;
            this.group.forEach((m,i)=>{
                if(m.hp>0&&m.deadline<=now&&(first<0||m.deadline<this.group[first].deadline))first=i;
            });
            if(first<0)break;
            this.lives--;
            this.group[first].deadline+=this.group[first].enemy.attack*1000;
            this.lastAttackIndices.push(first);
        }
        if(!this.lives){this.status='lost';this.closeGroup(now);}
        return this.lastAttackIndices.length;
    }
    answer(value,now) {
        const attacks=this.tick(now);
        if(this.status!=='fighting'||!Number.isSafeInteger(value)||value<0)return {accepted:false,attacks};
        const factor=this.deck.shift(),solution=this.table*factor,ok=value===solution;
        const hitIndex=this.targetIndex, target=this.group[hitIndex];
        let recovered=false,roundCleared=false,defeated=false,groupCleared=false;
        if(ok) {
            this.correct++;target.hp--;
            if(target.hp===0) {
                defeated=true;this.defeated++;this.defeatedIds.add(target.enemy.id);
                this.targetIndex=this.group.findIndex(m=>m.hp>0);
                if(this.targetIndex<0){
                    groupCleared=true;this.closeGroup(now);
                    recovered=this.lives<MAX_LIVES;
                    this.lives=Math.min(MAX_LIVES,this.lives+1);
                    roundCleared=target.enemy.boss;
                    if(roundCleared)this.roundsCleared++;
                    this.status=this.roundsCleared===ROUNDS.length?'won':'between';
                }
            }
        } else {
            this.errors++;this.deck.push(factor);
        }
        return {accepted:true,attacks,ok,factor,solution,hitIndex,defeated,groupCleared,recovered,roundCleared};
    }
    next(now) {
        if(this.status!=='between')return false;
        const newRound=this.groupIndex===ROUNDS[this.roundIndex].length-1;
        if(newRound){this.roundIndex++;this.groupIndex=0;}
        else this.groupIndex++;
        this.status='preview';
        if(!newRound)this.begin(now);
        return true;
    }
}
