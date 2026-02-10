const myMap = L.map('map').setView([-15.7801, -47.9292], 4);

L.tileLayer('https://api.maptiler.com/maps/openstreetmap/{z}/{x}/{y}.jpg?key=Svj2k0oorHi3xU38FcLv', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(myMap);

let markers = [];

function adicionarMarcador(latlng, opts) {
    const marker = L.marker(latlng).addTo(myMap);
    marker.bindPopup(`
        <div class="popup-content">
            <div style="margin-bottom:6px">
                <label style="display:block">Nome do local: <input class="marker-name" placeholder="Digite o nome do local"></label>
                <button class="save-marker-name">Salvar Nome</button>
            </div>
            <h4>Funcionários Atribuídos</h4>
            <div class="assigned-list"></div>
            <hr>
            <h4>Todos os Funcionários</h4>
            <div class="all-employees"></div>
            <hr>
            <button class="remove-marker">Remover Local</button>
        </div>
    `);

    const entry = { id: marker._leaflet_id, marker: marker, employees: [], name: `Local ${marker._leaflet_id || ''}`, lat: latlng.lat, lng: latlng.lng };
    if (opts) {
        if (opts.name) entry.name = opts.name;
        if (Array.isArray(opts.employees)) entry.employees = opts.employees.slice();
    }
    markers.push(entry);

    marker.on('popupopen', function () {
        const popupEl = marker.getPopup().getElement();
        if (!popupEl) return;
        const assignedEl = popupEl.querySelector('.assigned-list');
        const allEl = popupEl.querySelector('.all-employees');
        const nameInput = popupEl.querySelector('.marker-name');
        const saveNameBtn = popupEl.querySelector('.save-marker-name');

        function render() {
            if (nameInput) nameInput.value = entry.name || '';
            assignedEl.innerHTML = '';
            entry.employees.forEach(id => {
                const emp = window.GerenciadorFuncionarios.obterPorId(id);
                if (!emp) return;
                const d = document.createElement('div');
                d.innerHTML = `${emp.nome} (${emp.funcao}) <button class="remove-assigned" data-id="${emp.id}">Remover</button>`;
                assignedEl.appendChild(d);
            });

            allEl.innerHTML = '';
            window.GerenciadorFuncionarios.obterTodos().forEach(emp => {
                const assigned = entry.employees.includes(emp.id);
                const btnHtml = assigned
                    ? `<button class="unassign-emp" data-id="${emp.id}">Remover Atribuição</button>`
                    : `<button class="assign-emp" data-id="${emp.id}">Atribuir</button>`;
                const d = document.createElement('div');
                d.innerHTML = `${emp.nome} (${emp.funcao}) ${btnHtml}`;
                allEl.appendChild(d);
            });
        }

        const clickHandler = function (evt) {
            const btn = evt.target.closest('button');
            if (!btn) return;
            if (btn.classList.contains('assign-emp')) {
                const id = btn.dataset.id;
                if (!entry.employees.includes(id)) entry.employees.push(id);
                render();
            } else if (btn.classList.contains('unassign-emp') || btn.classList.contains('remove-assigned')) {
                const id = btn.dataset.id;
                entry.employees = entry.employees.filter(x => x !== id);
                render();
            } else if (btn.classList.contains('remove-marker')) {
                marker.remove();
                const idx = markers.findIndex(m => m.marker === marker);
                if (idx > -1) markers.splice(idx, 1);
            }
        };

        const nameSaveHandler = function (evt) {
            if (evt.target && evt.target.classList && evt.target.classList.contains('save-marker-name')) {
                const val = nameInput ? nameInput.value.trim() : '';
                entry.name = val || entry.name;
                render();
            }
        };

        popupEl.addEventListener('click', clickHandler);
        popupEl.addEventListener('click', nameSaveHandler);

        const updateListener = () => render();
        window.addEventListener('funcionariosAtualizados', updateListener);

        render();

        marker.once('popupclose', function () {
            try {
                popupEl.removeEventListener('click', clickHandler);
            } catch (e) { }
            try { popupEl.removeEventListener('click', nameSaveHandler); } catch (e) { }
            window.removeEventListener('funcionariosAtualizados', updateListener);
        });
    });
}

window.limparMarcadores = function () {
    markers.forEach(m => { try { m.marker.remove(); } catch (e) {} });
    markers = [];
};

window.importarMarcadores = function (dadosMarcadores) {
    window.limparMarcadores();
    if (!Array.isArray(dadosMarcadores)) return;
    dadosMarcadores.forEach(m => {
        try {
            const latlng = { lat: Number(m.lat), lng: Number(m.lng) };
            adicionarMarcador(latlng, { name: m.name, employees: Array.isArray(m.employees) ? m.employees : [] });
        } catch (e) { console.error('Falha ao importar marcador', e); }
    });
};

window.obterAtribuicoesMarcadores = function () {
    return markers.map(m => ({ id: m.id || (m.marker && m.marker._leaflet_id), name: m.name || '', employees: m.employees.slice(), lat: m.lat, lng: m.lng }));
};

myMap.on('dblclick', function(e) {
    const latlng = e.latlng;
    adicionarMarcador(latlng);
});
