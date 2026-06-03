// Cambiar entre modo claro y oscuro
function actualizarEtiquetaTema() {
    const themeToggle = document.getElementById('theme-toggle');
    const themeLabel = document.getElementById('theme-label');

    if (!themeLabel) return;
    themeLabel.textContent = themeToggle.checked ? 'Modo oscuro' : 'Modo claro';
}

document.addEventListener('DOMContentLoaded', function () {
    const themeToggle = document.getElementById('theme-toggle');
    const prefersDarkScheme = window.matchMedia('(prefers-color-scheme: dark)');
    const logo = document.getElementById('logo');
    const currentTheme = prefersDarkScheme.matches ? 'dark' : 'light';

    const logos = {
        light: '',
        dark: ''
    };

    fetch('glosario.json')
        .then(response => response.json())
        .then(data => {
            renderHeader(data);
            renderGlosario(data);
            createCategoryButtons(data);

            logos.light = data.logo || '';
            logos.dark = data.logo_dark || data.logo || '';

            if (currentTheme === 'dark') {
                document.body.classList.add('dark-mode');
                document.body.classList.remove('light-mode');
                themeToggle.checked = true;
                logo.src = logos.dark;
            } else {
                document.body.classList.add('light-mode');
                document.body.classList.remove('dark-mode');
                themeToggle.checked = false;
                logo.src = logos.light;
            }

            actualizarEtiquetaTema();
        })
        .catch(error => {
            console.error('Error al cargar el archivo JSON:', error);
        });

    themeToggle.addEventListener('change', function () {
        if (themeToggle.checked) {
            document.body.classList.add('dark-mode');
            document.body.classList.remove('light-mode');
            logo.src = logos.dark;
        } else {
            document.body.classList.add('light-mode');
            document.body.classList.remove('dark-mode');
            logo.src = logos.light;
        }

        actualizarEtiquetaTema();
    });
});

// Renderizar encabezado
function renderHeader(data) {
    document.getElementById('header-title').innerText = data.titulo || 'Glosario de términos';
    document.getElementById('header-description').innerText = data.descripcion || '';
    document.getElementById('dynamic-title').innerText = data.titulo || 'Glosario de términos';
    document.getElementById('logo').src = data.logo || '';
}

// Permite usar la nueva estructura y, temporalmente, la estructura anterior.
// Nueva estructura esperada:
// tematicas -> temática -> riesgos[] / oportunidades[]
// Estructura anterior compatible:
// tematicas -> temática -> terminos[] con campo opcional tipo: 'riesgo' u 'oportunidad'
function obtenerBloques(tematica) {
    if (Array.isArray(tematica.riesgos) || Array.isArray(tematica.oportunidades)) {
        return {
            riesgos: tematica.riesgos || [],
            oportunidades: tematica.oportunidades || []
        };
    }

    const riesgos = [];
    const oportunidades = [];
    const terminos = tematica.terminos || [];

    terminos.forEach(item => {
        const tipo = (item.tipo || item.categoria || '').toLowerCase();

        if (tipo.includes('oportunidad')) {
            oportunidades.push(item);
        } else {
            riesgos.push(item);
        }
    });

    return { riesgos, oportunidades };
}

// Renderizar términos de riesgos y oportunidades
function renderGlosario(data) {
    const glosarioSection = document.getElementById('glosario');
    glosarioSection.innerHTML = '';

    Object.keys(data.tematicas).forEach(tematicaNombre => {
        const tematica = data.tematicas[tematicaNombre];
        const { riesgos, oportunidades } = obtenerBloques(tematica);

        const tematicaDiv = document.createElement('div');
        tematicaDiv.className = 'tematica';
        tematicaDiv.dataset.tematica = tematicaNombre.toLowerCase();
        tematicaDiv.innerHTML = `<h2 style="color: ${tematica.color}">${tematicaNombre}</h2>`;

        const bloquesDiv = document.createElement('div');
        bloquesDiv.className = 'bloques-tematica';

        bloquesDiv.appendChild(crearBloqueTipo('Riesgos', riesgos, 'riesgo', tematicaNombre, tematica.color));
        bloquesDiv.appendChild(crearBloqueTipo('Oportunidades', oportunidades, 'oportunidad', tematicaNombre, tematica.color));

        tematicaDiv.appendChild(bloquesDiv);
        glosarioSection.appendChild(tematicaDiv);
    });
}

function crearBloqueTipo(titulo, terminos, tipo, tematicaNombre, tematicaColor) {
    const bloqueDiv = document.createElement('div');
    bloqueDiv.className = `bloque-tipo bloque-${tipo}`;
    bloqueDiv.dataset.tipo = tipo;

    const tituloBloque = document.createElement('h3');
    tituloBloque.className = 'subtitulo-bloque';
    tituloBloque.textContent = titulo;
    bloqueDiv.appendChild(tituloBloque);

    if (terminos.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'empty-message';
        empty.textContent = 'Sin términos registrados.';
        bloqueDiv.appendChild(empty);
        return bloqueDiv;
    }

    terminos.forEach(termino => {
        const termDiv = document.createElement('div');
        termDiv.className = 'term';
        termDiv.dataset.tematica = tematicaNombre.toLowerCase();
        termDiv.dataset.tipo = tipo;
        termDiv.style.borderLeftColor = tematicaColor;

        termDiv.innerHTML = `
            <span class="term-type-label ${tipo}">${tipo === 'riesgo' ? 'Riesgo' : 'Oportunidad'}</span>
            <div class="term-header" style="color: ${tematicaColor}">${termino.termino}</div>
            <p>${termino.descripcion}</p>
        `;

        termDiv.onclick = function () {
            openModal(
                termino.termino,
                termino.descripcion,
                tematicaNombre,
                tematicaColor,
                tipo === 'riesgo' ? 'Riesgo' : 'Oportunidad'
            );
        };

        bloqueDiv.appendChild(termDiv);
    });

    return bloqueDiv;
}

// Crear botones de temáticas
function createCategoryButtons(data) {
    const categoryNav = document.getElementById('category-nav');
    categoryNav.innerHTML = '';

    const allBtn = document.createElement('button');
    allBtn.className = 'category-btn active';
    allBtn.innerHTML = 'Todos';
    allBtn.addEventListener('click', () => filterByCategory(''));
    categoryNav.appendChild(allBtn);

    Object.keys(data.tematicas).forEach(tematicaNombre => {
        const tematica = data.tematicas[tematicaNombre];
        const categoryBtn = document.createElement('button');
        categoryBtn.className = 'category-btn';
        categoryBtn.style.borderColor = tematica.color;
        categoryBtn.innerHTML = tematicaNombre;
        categoryBtn.addEventListener('click', () => filterByCategory(tematicaNombre.toLowerCase()));
        categoryNav.appendChild(categoryBtn);
    });
}

// Filtrar términos por temática
function filterByCategory(category) {
    const categoryBtns = document.querySelectorAll('.category-btn');

    categoryBtns.forEach(btn => {
        btn.classList.remove('active');
        btn.style.backgroundColor = '';
    });

    categoryBtns.forEach(btn => {
        const btnText = btn.innerHTML.toLowerCase();
        const isActive = (category === '' && btnText === 'todos') || btnText === category;

        if (isActive) {
            btn.classList.add('active');
            if (category !== '') btn.style.backgroundColor = btn.style.borderColor;
        }
    });

    aplicarFiltros();
}

// Buscar términos
function filterTerms() {
    aplicarFiltros();
}

function aplicarFiltros() {
    const searchInput = document.getElementById('search').value.toLowerCase().trim();
    const activeCategoryBtn = document.querySelector('.category-btn.active');
    const selectedCategory = activeCategoryBtn && activeCategoryBtn.innerHTML.toLowerCase() !== 'todos'
        ? activeCategoryBtn.innerHTML.toLowerCase()
        : '';

    const tematicas = document.querySelectorAll('#glosario .tematica');

    tematicas.forEach(tematica => {
        const terms = tematica.querySelectorAll('.term');
        const bloques = tematica.querySelectorAll('.bloque-tipo');
        let hasVisibleTermsInTematica = false;

        terms.forEach(term => {
            const termText = term.innerText.toLowerCase();
            const termCategory = term.dataset.tematica.toLowerCase();
            const matchesCategory = selectedCategory === '' || termCategory === selectedCategory;
            const matchesSearch = searchInput === '' || termText.includes(searchInput);

            if (matchesCategory && matchesSearch) {
                term.style.display = 'block';
                term.classList.add('fade-in');
                hasVisibleTermsInTematica = true;
            } else {
                term.style.display = 'none';
            }
        });

        bloques.forEach(bloque => {
            const visibleTerms = bloque.querySelectorAll('.term[style*="display: block"]');
            const emptyMessage = bloque.querySelector('.empty-message');

            if (emptyMessage) {
                bloque.style.display = selectedCategory === '' || tematica.dataset.tematica === selectedCategory ? 'block' : 'none';
            } else {
                bloque.style.display = visibleTerms.length > 0 ? 'block' : 'none';
            }
        });

        tematica.style.display = hasVisibleTermsInTematica || (searchInput === '' && (selectedCategory === '' || tematica.dataset.tematica === selectedCategory))
            ? 'block'
            : 'none';
    });
}

// Abrir modal
function openModal(termTitle, termDescription, termTematica, tematicaColor, tipo) {
    const modal = document.getElementById('termModal');
    const modalTitle = document.getElementById('modal-term-title');
    const modalDescription = document.getElementById('modal-term-description');
    const modalTematica = document.getElementById('modal-term-tematica');
    const modalType = document.getElementById('modal-term-type');

    modalTitle.innerText = termTitle;
    modalDescription.innerText = termDescription;

    modalTematica.innerText = `Temática: ${termTematica}`;
    modalTematica.style.backgroundColor = tematicaColor;
    modalTematica.style.color = '#fff';

    modalType.innerText = tipo;
    modalType.className = `term-type ${tipo.toLowerCase() === 'riesgo' ? 'riesgo' : 'oportunidad'}`;

    modal.classList.add('open');
    modal.style.display = 'flex';
}

// Cerrar modal
function closeModal() {
    const modal = document.getElementById('termModal');
    modal.classList.remove('open');
    setTimeout(() => {
        modal.style.display = 'none';
    }, 300);
}

document.querySelector('.close').onclick = closeModal;

window.onclick = function (event) {
    const modal = document.getElementById('termModal');
    if (event.target === modal) {
        closeModal();
    }
};