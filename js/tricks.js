// Trucos de las tablas: patrones visuales y comprobaciones sencillas.
import { $ } from './dom.js?v=20270102.4';
import { show } from './navigation.js?v=20270102.4';
import { openLookup } from './tables.js?v=20270102.4';

// Todas las fichas comparten el mismo título breve, explicación y ejemplo.
const tricks = [
    [
        ['Siempre cero','Si multiplicas un número por 0, el resultado siempre es 0.','0 × 8 = 0']
    ],
    [
        ['El mismo número','Multiplicar por 1 deja el número igual.','1 × 7 = 7']
    ],
    [
        ['El doble','Es lo mismo que sumar dos veces el mismo número.','2 × 7 = 7 + 7 = 14'],
        ['Patrón en las unidades','Las unidades siguen siempre este patrón y después se repiten.','0, 2, 4, 6, 8']
    ],
    [
        ['Suma las cifras','En las multiplicaciones del 1 al 10, suma las cifras del resultado hasta que quede una sola. Debe ser 3, 6 o 9.','3 × 8 = 24 → 2 + 4 = 6']
    ],
    [
        ['El doble de la tabla del 2','Calcula el resultado de la tabla del 2 y súmalo consigo mismo.',['4 × 6 = 24','2 × 6 = 12 → 12 + 12 = 24']],
        ['Patrón en las unidades','Las unidades siguen siempre este patrón y después se repiten.','0, 4, 8, 2, 6']
    ],
    [
        ['Acaba en 0 o 5','Si multiplicas por un número par, termina en 0. Si es impar, termina en 5.',['Par: 5 × 6 = 30','Impar: 5 × 7 = 35']]
    ],
    [
        ['El doble de la tabla del 3','Calcula el resultado de la tabla del 3 y súmalo consigo mismo.',['6 × 7 = 42','3 × 7 = 21 → 21 + 21 = 42']],
        ['Siempre es par','El resultado acaba en 0, 2, 4, 6 u 8.','6 × 4 = 24'],
        ['Suma las cifras','En las multiplicaciones del 1 al 10, suma las cifras hasta que quede una sola. Debe ser 3, 6 o 9.','6 × 8 = 48 → 4 + 8 = 12 → 1 + 2 = 3']
    ],
    [
        ['No tiene un truco sencillo','Aprovecha las multiplicaciones que ya conoces cambiando el orden de los números.','7 × 4 = 4 × 7']
    ],
    [
        ['El doble de la tabla del 4','Calcula el resultado de la tabla del 4 y súmalo consigo mismo.',['8 × 6 = 48','4 × 6 = 24 → 24 + 24 = 48']],
        ['Patrón en las unidades','Las unidades siguen siempre este patrón y después se repiten.','0, 8, 6, 4, 2']
    ],
    [
        ['Suma las cifras','En las multiplicaciones del 1 al 10, las cifras del resultado siempre suman 9.','9 × 8 = 72 → 7 + 2 = 9'],
        ['El truco de los dedos','Numera tus dedos del 1 al 10 de izquierda a derecha. Dobla el dedo del número que multiplicas: a la izquierda quedan las decenas y a la derecha las unidades.','9 × 4 = 36','fingers'],
        ['Las decenas suben y las unidades bajan','Empieza con 0 decenas y 9 unidades (9 × 1). En cada fila aumenta una decena y disminuye una unidad.','','nine']
    ],
    [
        ['Añade un cero','Al multiplicar un número entero por 10, añade un cero a la derecha.','10 × 8 = 80']
    ]
];
let back = null, selected = 0;

function element(tag, className = '', text = '') {
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text)node.textContent=text;
    return node;
}
function renderNineRows() {
    // Dos columnas de cinco operaciones, ordenadas verticalmente.
    const rows=element('div','trick-nine-rows');
    rows.setAttribute('aria-label','Secuencia de los resultados de la tabla del 9');
    for(let n=1;n<=10;n++){
        const row=element('div','trick-nine-row');
        row.append(element('span','','9 × '+n+' ='),
            element('strong','trick-tens',String(n-1)),
            element('strong','trick-units',String(10-n)));
        rows.append(row);
    }
    return rows;
}
function renderFingers() {
    // Diagrama exacto de 9 × 4: tres dedos a la izquierda,
    // el cuarto doblado y seis dedos a la derecha.
    const diagram=element('div','finger-diagram');
    diagram.setAttribute('role','img');
    diagram.setAttribute('aria-label','Dos manos con el cuarto dedo doblado; tres dedos azules a la izquierda y seis naranjas a la derecha.');
    const hands=element('div','finger-hands');
    for(let hand=0;hand<2;hand++){
        const palm=element('div','finger-hand '+(hand===0?'left-hand':'right-hand'));
        const fingers=element('div','finger-row');
        for(let i=1;i<=5;i++){
            const n=hand*5+i;
            const finger=element('div','finger-cell');
            const shape=element('span','finger-shape finger-'+i+' '+(n===4?'folded':n<4?'tens':'units'));
            shape.textContent=n===4?'↷':'';
            finger.append(shape,element('small','',String(n)));
            fingers.append(finger);
        }
        palm.append(fingers,element('div','finger-palm'));
        hands.append(palm);
    }
    const labels=element('div','finger-labels');
    labels.append(element('strong','trick-tens','3 decenas'),element('strong','trick-units','6 unidades'));
    diagram.append(hands,labels);
    return diagram;
}
function render(n) {
    selected=n;
    const card=$('trickCard');
    card.replaceChildren(...tricks[n].map(([title,text,example,visual])=>{
        const item=element('section','trick-item');
        item.append(element('h3','',title),element('p','',text));
        if(visual==='fingers')item.append(renderFingers());
        if(visual==='nine')item.append(renderNineRows());
        if(example)for(const line of Array.isArray(example)?example:[example])
            item.append(element('strong','trick-example',line));
        return item;
    }));
    $('trickChoices').querySelectorAll('button').forEach(button =>
        button.setAttribute('aria-pressed',String(Number(button.value)===n)));
}
export function openTricks(n = 0, returnTo = null, returnLabel = 'Volver a Entrenamiento') {
    back=returnTo;
    render(n);
    const fromTables=returnLabel==='Volver a Tablas';
    $('tricksBack').hidden=fromTables;
    $('tricksBack').textContent=back?returnLabel:'Volver a Aprendizaje';
    show('tricks');
}
export function initTricks() {
    for(let n=0;n<=10;n++){
        const button=element('button','',String(n));
        button.type='button';
        button.value=String(n);
        button.setAttribute('aria-label','Tabla del '+n);
        button.setAttribute('aria-pressed','false');
        button.onclick=()=>render(n);
        $('trickChoices').append(button);
    }
    $('learningMenuButton').onclick=()=>show('learning-menu');
    $('tricksButton').onclick=()=>openTricks();
    $('tricksTables').onclick=()=>openLookup(selected);
    $('tricksBack').onclick=()=>back?back():show('learning-menu');
}
