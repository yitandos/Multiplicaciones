// Aprender — lección guiada de multiplicación como suma repetida.
// El primer factor es el número que sumamos y el segundo las veces que lo sumamos.
import { $ } from './dom.js?v=20261225.8';
import { show } from './navigation.js?v=20261225.8';

const steps = [
    { number:8, times:10, title:'¿Qué es multiplicar?', intro:true,
        description:'Multiplicar es una forma rápida de sumar el mismo número varias veces.',
        sum:true, product:true },
    { times:2, number:3, title:'Primer reto',
        description:'Hay 2 cofres con 3 estrellas en cada uno. ¿Cuántas estrellas hay en total?' },
    { times:2, number:3, title:'Resolviendo…',
        description:'Sumamos las estrellas de cada cofre.',
        sum:true },
    { times:2, number:3, title:'Resolviendo MEJOR',
        description:'El 3 es el número que multiplicamos y el 2 las veces que lo hacemos.',
        note:'¡Tu primera multiplicación!',
        sum:true, product:true },
    { times:4, number:5, title:'Segundo reto',
        description:'Hay 4 cofres con 5 estrellas en cada uno. ¿Cuántas estrellas hay en total?' },
    { times:4, number:5, title:'Resolviendo…',
        description:'Sumamos las estrellas de cada cofre.',
        sum:true },
    { times:4, number:5, title:'Resolviendo MEJOR',
        description:'El 5 es el número que multiplicamos y el 4 las veces que lo hacemos.',
        note:'¡Multiplicar es más rápido!',
        sum:true, product:true },
    { title:'🎯 ¡Domina las tablas!', goal:true }
];
let step = 0;

// Grupos de igual tamaño: las estrellas se pueden contar sin depender del color.
function renderGroups(times, number) {
    const groups = Array.from({length:times}, (_, i) => {
        const chest = document.createElement('div');
        chest.className = 'lesson-chest';
        chest.setAttribute('role','img');
        chest.setAttribute('aria-label', 'Cofre ' + (i + 1) + ': ' + number + ' estrellas');
        const label = document.createElement('span');
        label.className = 'lesson-chest-label';
        label.textContent = 'Cofre ' + (i + 1);
        const stars = document.createElement('div');
        stars.className = 'lesson-stars';
        stars.setAttribute('aria-hidden','true');
        for (let j = 0; j < number; j++) {
            const star = document.createElement('span');
            star.textContent = '★';
            stars.append(star);
        }
        chest.append(label, stars);
        return chest;
    });
    $('learnGroups').classList.toggle('is-four', times === 4);
    $('learnGroups').replaceChildren(...groups);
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
    $('learnNote').textContent = lesson.note || '';
    $('learnNote').hidden = !lesson.note;
    // La introducción y el objetivo no necesitan grupos de estrellas.
    const hideGroups = Boolean(lesson.intro || lesson.goal);
    $('learnGroups').hidden = hideGroups;
    if (hideGroups) {
        $('learnGroups').classList.toggle('is-four', false);
        $('learnGroups').replaceChildren();
    } else {
        renderGroups(times, number);
    }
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
    // La medición es síncrona y no anuncia pasos intermedios al lector de pantalla.
    card.setAttribute('aria-live', 'off');
    try {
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
    // Aprovechar las mismas entradas del menú: las tablas y el entrenamiento
    // se inicializan exactamente como cuando el jugador pulsa sus botones.
    $('learnTables').onclick = () => $('consult').onclick();
    $('learnPractice').onclick = () => $('practice').onclick();
}
