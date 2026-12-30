// Trucos de las tablas: explicaciones breves y ejemplos verificables.
import { $ } from './dom.js?v=20261230.3';
import { show } from './navigation.js?v=20261230.3';

const tricks = [
    ['Siempre cero','Si multiplicas un número por 0, el resultado siempre es 0.','0 × 8 = 0'],
    ['El mismo número','Multiplicar por 1 deja el número igual.','1 × 7 = 7'],
    ['El doble','Suma el número consigo mismo.','2 × 7 = 7 + 7 = 14'],
    ['El doble y uno más','Calcula el doble y añade otra vez el número.','3 × 6 = 12 + 6 = 18'],
    ['Dos veces el doble','Duplica el número y después duplica el resultado.','4 × 7 = 2 × 14 = 28'],
    ['Acaba en 0 o 5','Los resultados de la tabla del 5 terminan en 0 o en 5. Alternan: 5, 10, 15, 20…','5 × 7 = 35'],
    ['Cinco y uno más','Multiplica por 5 y suma una vez más el número.','6 × 8 = 40 + 8 = 48'],
    ['Cinco más dos','Multiplica por 5 y suma el doble del número.','7 × 6 = 30 + 12 = 42'],
    ['El doble de cuatro','Calcula el resultado de la tabla del 4 y duplícalo.','8 × 6 = 2 × 24 = 48'],
    ['El truco de los dedos','Numera tus dedos del 1 al 10 de izquierda a derecha. Dobla el dedo del número que multiplicas. Los dedos a la izquierda son decenas y a la derecha unidades.','9 × 4: 3 decenas y 6 unidades = 36'],
    ['Añade un cero','Al multiplicar un número entero por 10, añade un cero a la derecha.','10 × 8 = 80']
];
let back = null;
function render(n) {
    const [title,text,example] = tricks[n];
    $('trickTitle').textContent = 'Tabla del ' + n + ' · ' + title;
    $('trickText').textContent = text;
    $('trickExample').textContent = example;
    $('trickChoices').querySelectorAll('button').forEach(button =>
        button.setAttribute('aria-pressed',String(Number(button.value) === n)));
}
export function openTricks(n = 0, returnTo = null) {
    back = returnTo;
    render(n);
    $('tricksBack').textContent = back ? 'Volver a Entrenamiento' : 'Volver a Aprendizaje';
    show('tricks');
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
    $('learningMenuButton').onclick=()=>show('learning-menu');
    $('tricksButton').onclick=()=>openTricks();
    $('tricksBack').onclick=()=>back ? back() : show('learning-menu');
}
