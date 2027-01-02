// Aprender — lección guiada de multiplicación como suma repetida.
// El primer factor es el número que sumamos y el segundo las veces que lo sumamos.
import { $ } from './dom.js?v=20270102.1';
import { show } from './navigation.js?v=20270102.1';
import { openTricks } from './tricks.js?v=20270102.1';

const steps = [
    { number:8, times:10, title:'¿Qué es multiplicar?', intro:true,
        description:'Multiplicar es una forma rápida de sumar el mismo número varias veces. Por ejemplo, sumar el número 8 diez veces.',
        sum:true, product:true },
    { times:2, number:3, title:'Primer reto',
        description:'Hay 2 cofres con 3 monedas en cada uno. ¿Cuántas monedas hay en total?' },
    { times:2, number:3, title:'Resolvemos sumando',
        description:'Sumamos las monedas de cada cofre.',
        sum:true },
    { times:2, number:3, title:'Resolvemos multiplicando',
        description:'3 monedas = número que multiplicamos\n2 cofres = veces que multiplicamos', data:true,
        note:'¡Tu primera multiplicación!',
        sum:true, product:true },
    { times:4, number:5, title:'Un reto más difícil',
        description:'Hay 4 cofres con 5 monedas en cada uno. ¿Cuántas monedas hay en total?' },
    { times:4, number:5, title:'Resolvemos sumando',
        description:'Sumamos las monedas de cada cofre.',
        sum:true },
    { times:4, number:5, title:'Resolvemos multiplicando',
        description:'5 monedas = número que multiplicamos\n4 cofres = veces que multiplicamos', data:true,
        note:'¡Multiplicar es más rápido!',
        sum:true, product:true },
    { times:100, number:2, title:'¡Un reto gigante!', giant:true,
        description:'Hay 100 cofres con 2 monedas en cada uno. ¿Cuántas monedas hay en total?\nPiensa cómo lo harías.', giantImage:true },
    { times:100, number:2, title:'Resolvemos multiplicando', giant:true,
        description:'2 monedas = número que multiplicamos\n100 cofres = veces que multiplicamos', data:true,
        product:true },
    { title:'¿Qué es una tabla de multiplicar?', table:5,
        description:'Una tabla de multiplicar enseña los resultados de multiplicar un número por cada uno de los números del 0 al 10.' },
    { title:'🎯 ¡Domina las tablas!', goal:true,
        description:'Aprende las tablas del 0 al 10.' }
];
let step = 0;

// Grupos de igual tamaño: las monedas se pueden contar sin depender del color.
function renderGroups(times, number) {
    const groups = Array.from({length:times}, (_, i) => {
        const chest = document.createElement('div');
        chest.className = 'lesson-chest';
        chest.setAttribute('role','img');
        chest.setAttribute('aria-label', 'Cofre ' + (i + 1) + ': ' + number + ' monedas');
        const label = document.createElement('span');
        label.className = 'lesson-chest-label';
        label.textContent = 'Cofre ' + (i + 1);
        const coins = document.createElement('div');
        coins.className = 'lesson-coins';
        coins.setAttribute('aria-hidden','true');
        for (let j = 0; j < number; j++) {
            const coin = document.createElement('span');
            coin.className = 'lesson-coin';
            coins.append(coin);
        }
        chest.append(label, coins);
        return chest;
    });
    $('learnGroups').classList.toggle('is-four', times === 4);
    $('learnGroups').replaceChildren(...groups);
}

// Cien cofres en diez filas: cada uno contiene las monedas del ejemplo.
function renderGiant(times, number) {
    $('learnGiantGrid').replaceChildren(...Array.from({length:times}, () => {
        const chest = document.createElement('span');
        chest.className = 'lesson-mini-chest';
        chest.setAttribute('aria-hidden', 'true');
        for (let j = 0; j < number; j++) {
            const coin = document.createElement('span');
            coin.className = 'lesson-mini-coin';
            chest.append(coin);
        }
        return chest;
    }));
}

// La tabla sigue el orden de lectura vertical: 0–5, después 6–10.
function renderExampleTable(number) {
    $('learnTableTitle').textContent = 'Tabla del ' + number;
    $('learnTableRows').replaceChildren(...Array.from({length:11}, (_, i) => {
        const row = document.createElement('div');
        row.setAttribute('role','listitem');
        row.textContent = number + ' × ' + i + ' = ' + number * i;
        return row;
    }));
}

function renderSum(times, number, intro = false) {
    const parts = [];
    function part(value, className) {
        const el = document.createElement('span');
        el.className = className;
        el.textContent = value;
        return el;
    }
    for (let i = 0; i < times; i++) {
        if (i) parts.push(part('+', 'lesson-symbol'));
        parts.push(part(String(number), 'lesson-sum-number'));
    }
    const result = [part('=', 'lesson-symbol'), part(String(times * number), 'lesson-answer')];
    if (intro) {
        // La introducción presenta una suma larga en dos filas equilibradas:
        // seis sumandos, y cuatro con el resultado al final.
        const row = nodes => {
            const el = document.createElement('div');
            el.className = 'lesson-sum-row';
            el.append(...nodes);
            return el;
        };
        $('learnSum').replaceChildren(row(parts.slice(0, 11)), row([...parts.slice(11), ...result]));
    } else {
        $('learnSum').replaceChildren(...parts, ...result);
    }
}

function render() {
    const lesson = steps[step], last = step === steps.length - 1;
    const {times, number} = lesson;
    $('learnProgress').max = steps.length;
    $('learnProgress').value = step + 1;
    $('learnStep').textContent = 'Paso ' + (step + 1) + ' de ' + steps.length;
    $('learnTitle').textContent = lesson.title;
    $('learnDescription').textContent = lesson.description || '';
    $('learnDescription').hidden = !lesson.description;
    $('learnDescription').classList.toggle('lesson-data', Boolean(lesson.data));
    $('learnNote').textContent = lesson.note || '';
    $('learnNote').hidden = !lesson.note;
    // Solo los dos retos pequeños muestran grupos de monedas.
    const hideGroups = Boolean(lesson.intro || lesson.goal || lesson.giant || lesson.table != null);
    $('learnGroups').hidden = hideGroups;
    if (hideGroups) {
        $('learnGroups').classList.toggle('is-four', false);
        $('learnGroups').replaceChildren();
    } else {
        renderGroups(times, number);
    }
    $('learnGiant').hidden = !lesson.giantImage;
    $('learnGiantNote').hidden = !(lesson.giant && lesson.product);
    if (lesson.giantImage) renderGiant(times, number);
    else $('learnGiantGrid').replaceChildren();
    $('learnTablePanel').hidden = lesson.table == null;
    if (lesson.table != null) renderExampleTable(lesson.table);
    else $('learnTableRows').replaceChildren();
    $('learnEquation').classList.toggle('is-intro', Boolean(lesson.intro));
    $('learnSum').classList.toggle('is-intro', Boolean(lesson.intro));
    $('learnProduct').classList.toggle('is-intro', Boolean(lesson.intro));
    if (lesson.sum) renderSum(times, number, lesson.intro);
    else $('learnSum').replaceChildren();
    $('learnEquation').hidden = !lesson.sum && !lesson.product;
    $('learnSum').hidden = !lesson.sum;
    $('learnArrow').hidden = !lesson.sum || !lesson.product;
    $('learnProduct').hidden = !lesson.product;
    $('learnTimes').textContent = lesson.product ? times : '';
    $('learnNumber').textContent = lesson.product ? number : '';
    $('learnAnswer').textContent = lesson.product ? times * number : '';
    $('learnNumberLabel').textContent = lesson.giant ? 'Monedas\npor cofre' : 'Número';
    $('learnTimesLabel').textContent = lesson.giant ? 'Cofres' : 'Veces';
    $('learnAnswerLabel').textContent = lesson.giant ? 'Monedas' : 'Resultado';
    $('learnGoal').hidden = !lesson.goal;
    $('learnFinish').hidden = !last;
    $('learnPrevious').disabled = step === 0;
    $('learnNext').textContent = last ? '↻ Repetir' : 'Siguiente ›';
}

// Reservar la altura del paso más alto para que los controles no salten.
// Se mide al ancho real del dispositivo, también al cambiar la orientación.
// La altura es mínima: si el usuario aumenta el texto, el contenido puede crecer.
function fitLesson() {
    const card = $('learnCard');
    if ($('learning').hidden || typeof card.getBoundingClientRect !== 'function') return;
    const savedStep = step;
    let height = 0;
    card.style.minHeight = '';
    const heading = $('learnHeading');
    heading.style.minHeight = '';
    // La medición es síncrona y no anuncia pasos intermedios al lector de pantalla.
    card.setAttribute('aria-live', 'off');
    try {
        // Medir primero el bloque de texto más alto, al ancho del dispositivo.
        // Después, todos los dibujos arrancan a la misma altura.
        // El objetivo final no tiene dibujos: su mensaje se sitúa en la
        // propia cabecera, sin aumentar la reserva de los demás pasos.
        if (typeof heading.getBoundingClientRect === 'function') {
            let textHeight = 0;
            for (step = 0; step < steps.length; step++) {
                if (steps[step].goal) continue;
                render();
                textHeight = Math.max(textHeight, heading.getBoundingClientRect().height);
            }
            heading.style.minHeight = Math.ceil(textHeight) + 'px';
        }
        for (step = 0; step < steps.length; step++) {
            render();
            height = Math.max(height, card.getBoundingClientRect().height);
        }
    } finally {
        step = savedStep;
        card.style.minHeight = Math.ceil(height) + 'px';
        render();
        card.setAttribute('aria-live', 'polite');
    }
}

export function initLearning() {
    $('learn').onclick = () => { step = 0; render(); show('learning'); fitLesson(); };
    window.addEventListener('resize', fitLesson);
    $('learnPrevious').onclick = () => { if (step > 0) { step--; render(); } };
    $('learnNext').onclick = () => { step = (step + 1) % steps.length; render(); };
    // Accesos de la lección a las otras opciones de Aprendizaje.
    $('learnTables').onclick = () => $('consult').onclick();
    $('learnTricks').onclick = () => openTricks(0, () => { show('learning'); fitLesson(); }, 'Volver a Aprender');
}
