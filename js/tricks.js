// Trucos de las tablas: patrones y comprobaciones sencillas.
import { $ } from './dom.js?v=20261230.4';
import { show } from './navigation.js?v=20261230.4';

const tricks = [
    ['Siempre cero','Si multiplicas un número por 0, el resultado siempre es 0.','0 × 8 = 0'],
    ['El mismo número','Multiplicar por 1 deja el número igual.','1 × 7 = 7'],
    ['Las unidades','Las unidades siguen siempre este patrón, empezando en 0. Después se vuelve a repetir.','0, 2, 4, 6, 8'],
    ['Suma las cifras','En las multiplicaciones del 1 al 10, suma las cifras del resultado hasta que quede una sola. Debe ser 3, 6 o 9.','3 × 8 = 24 → 2 + 4 = 6'],
    ['Las unidades','Las unidades siguen este patrón, empezando en 0. Después se vuelve a repetir.','0, 4, 8, 2, 6'],
    ['Acaba en 0 o 5','Si multiplicas por un número par, termina en 0. Si es impar, termina en 5.','5 × 6 = 30; 5 × 7 = 35'],
    ['Comprueba el resultado','El resultado es par. Si sumas sus cifras hasta obtener una sola, debe ser 3, 6 o 9 (del 1 al 10).','6 × 8 = 48 → 4 + 8 = 12 → 1 + 2 = 3'],
    ['Practica la tabla','No tiene un patrón tan sencillo. Aprovecha las multiplicaciones que ya conoces cambiando el orden de los números.','7 × 4 = 4 × 7'],
    ['Las unidades','Las unidades siguen este patrón, empezando en 0. Después se vuelve a repetir.','0, 8, 6, 4, 2'],
    ['Suma las cifras','En las multiplicaciones del 1 al 10, las cifras del resultado siempre suman 9.','9 × 8 = 72 → 7 + 2 = 9'],
    ['Añade un cero','Al multiplicar un número entero por 10, añade un cero a la derecha.','10 × 8 = 80']
];
let back = null;
function render(n) {
    const [title,text,example] = tricks[n];
    $('trickTitle').textContent = 'Tabla del ' + n + ' - ' + title;
    $('trickText').textContent = text;
    $('trickExample').textContent = example;
    $('trickNine').hidden = n !== 9;
    $('trickChoices').querySelectorAll('button').forEach(button =>
        button.setAttribute('aria-pressed',String(Number(button.value) === n)));
}
export function openTricks(n = 0, returnTo = null, returnLabel = 'Volver a Entrenamiento') {
    back = returnTo;
    render(n);
    $('tricksBack').textContent = back ? returnLabel : 'Volver a Aprendizaje';
    show('tricks');
}
function renderNineRows() {
    // Dos columnas de cinco operaciones, ordenadas verticalmente.
    const rows = $('trickNineRows');
    rows.replaceChildren();
    for(let n=1;n<=10;n++){
        const row=document.createElement('div');
        row.className='trick-nine-row';
        const expression=document.createElement('span');
        expression.textContent='9 × '+n+' =';
        const tens=document.createElement('strong');
        tens.className='trick-tens';
        tens.textContent=n-1;
        const units=document.createElement('strong');
        units.className='trick-units';
        units.textContent=10-n;
        row.append(expression,tens,units);
        rows.append(row);
    }
}
export function initTricks() {
    for(let n=0;n<=10;n++){
        const button=document.createElement('button');
        button.type='button';
        button.value=String(n);
        button.textContent=n;
        button.setAttribute('aria-label','Tabla del '+n);
        button.setAttribute('aria-pressed','false');
        button.onclick=()=>render(n);
        $('trickChoices').append(button);
    }
    renderNineRows();
    $('learningMenuButton').onclick=()=>show('learning-menu');
    $('tricksButton').onclick=()=>openTricks();
    $('tricksBack').onclick=()=>back ? back() : show('learning-menu');
}
