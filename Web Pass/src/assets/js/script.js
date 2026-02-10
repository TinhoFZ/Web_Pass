const GerenciadorFuncionarios = {
    funcionarios: JSON.parse(localStorage.getItem('funcionarios') || '[]'),
    salvar() {
        localStorage.setItem('funcionarios', JSON.stringify(this.funcionarios));
    },
    adicionar(nome, funcao, turno) {
        const id = Date.now().toString();
        const f = { id, nome, funcao, turno };
        this.funcionarios.push(f);
        this.salvar();
        window.dispatchEvent(new CustomEvent('funcionariosAtualizados'));
        return f;
    },
    remover(id) {
        this.funcionarios = this.funcionarios.filter(e => e.id !== id);
        this.salvar();
        window.dispatchEvent(new CustomEvent('funcionariosAtualizados'));
    },
    obterTodos() {
        return this.funcionarios.slice();
    },
    obterPorId(id) {
        return this.funcionarios.find(e => e.id === id);
    }
};

// Handle global employee creation form (creates employees stored as JSON)
document.getElementById('employee-form').addEventListener('submit', function(event) {
    event.preventDefault();

    const nome = document.getElementById('employee-name').value.trim();
    const funcao = document.getElementById('employee-role').value.trim();
    const turno = document.getElementById('employee-shift').value.trim();

    if (!nome || !funcao) {
        alert('Nome e função são obrigatórios');
        return;
    }

    GerenciadorFuncionarios.adicionar(nome, funcao, turno);

    this.reset();

    console.log('Funcionário adicionado', { nome, funcao, turno });
});

window.GerenciadorFuncionarios = GerenciadorFuncionarios;

function encodeData(obj) {
    const str = JSON.stringify(obj);
    return btoa(unescape(encodeURIComponent(str)));
}

function decodeData(b64) {
    const str = decodeURIComponent(escape(atob(b64)));
    return JSON.parse(str);
}

// Export: gather employees and markers, encode as string into textarea
document.getElementById('export-btn').addEventListener('click', function () {
    const out = document.getElementById('data-code');
    const funcionarios = GerenciadorFuncionarios.obterTodos();
    const marcadores = (window.obterAtribuicoesMarcadores && window.obterAtribuicoesMarcadores()) || [];
    const payload = { funcionarios: funcionarios, marcadores: marcadores };
    try {
        const encoded = encodeData(payload);
        out.value = encoded;
        out.focus();
        out.select();
        alert('Dados exportados colocados na área de texto abaixo.');
    } catch (e) {
        alert('Falha ao codificar dados: ' + e.message);
    }
});

// Import: read textarea, decode and restore employees + markers
document.getElementById('import-btn').addEventListener('click', function () {
    const inp = document.getElementById('data-code').value.trim();
    if (!inp) { alert('Cole uma string de exportação codificada na textarea antes.'); return; }
    let data;
    try {
        data = decodeData(inp);
    } catch (e) {
        alert('Falha ao decodificar/importar dados. Verifique se a string é um export válido.');
        return;
    }

    if (!confirm('A importação irá sobrescrever funcionários e marcadores atuais na memória. Continuar?')) return;

    if (Array.isArray(data.funcionarios)) {
        GerenciadorFuncionarios.funcionarios = data.funcionarios.slice();
        GerenciadorFuncionarios.salvar();
        window.dispatchEvent(new CustomEvent('funcionariosAtualizados'));
    }

    if (Array.isArray(data.marcadores) && window.importarMarcadores) {
        window.importarMarcadores(data.marcadores);
    }

    alert('Importação concluída.');
});

// Render employees overview into the page (used by show and after deletions)
function renderEmployeesOverview() {
    const out = document.getElementById('employees-overview');
    const employees = GerenciadorFuncionarios.obterTodos();
    const assignments = (window.obterAtribuicoesMarcadores && window.obterAtribuicoesMarcadores()) || [];

    out.innerHTML = '';
    if (employees.length === 0) {
        out.textContent = 'Nenhum funcionário cadastrado.';
        return;
    }

    employees.forEach(emp => {
        const places = assignments.filter(a => a.employees.includes(emp.id)).map(a => a.name || `(lat:${a.lat.toFixed(4)},lng:${a.lng.toFixed(4)})`);
        const div = document.createElement('div');
        div.style.marginBottom = '6px';
        div.innerHTML = `<strong>${emp.nome}</strong> — ${emp.funcao} ${emp.turno ? ` — ${emp.turno}` : ''}<br><em>Atribuído a:</em> ${places.length ? places.join(', ') : '— nenhum —'} <button class="delete-employee" data-id="${emp.id}" style="margin-left:8px">Excluir</button>`;
        out.appendChild(div);
    });
}

// Show button
document.getElementById('show-employees-btn').addEventListener('click', function () {
    renderEmployeesOverview();
});

// Hide button
document.getElementById('hide-employees-btn').addEventListener('click', function () {
    const out = document.getElementById('employees-overview');
    out.innerHTML = '';
});

// Event delegation for delete buttons inside the overview
document.getElementById('employees-overview').addEventListener('click', function (evt) {
    const btn = evt.target.closest('button.delete-employee');
    if (!btn) return;
    const id = btn.dataset.id;
    if (!id) return;
    if (!confirm('Excluir este funcionário? Esta ação é irreversível.')) return;
    GerenciadorFuncionarios.remover(id);
    renderEmployeesOverview();
});
