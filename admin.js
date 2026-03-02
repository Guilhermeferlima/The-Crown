// ─── Verificação de Autenticação ──────────────────────────────────────────
firebase.auth().onAuthStateChanged((user) => {
    const loginScreen = document.getElementById('login-screen');
    const adminContent = document.getElementById('admin-content');

    if (user) {
        // Usuário logado: mostra o painel e esconde o login
        loginScreen.classList.add('hidden');
        adminContent.classList.remove('hidden');
        iniciarListenerPedidos();
        iniciarListenerCardapio();
    } else {
        // Usuário deslogado: mostra o login e esconde o painel
        loginScreen.classList.remove('hidden');
        adminContent.classList.add('hidden');
        // Para os listeners se o usuário deslogar
        if(unsubscribePedidos) unsubscribePedidos();
        if(unsubscribeCardapio) unsubscribeCardapio();
    }
});

// ─── Função de Login ───────────────────────────────────────────────────────
// ─── Função de Login (Global) ───────────────────────────────────────────────
window.fazerLogin = async () => {
    const email = document.getElementById('login-email').value;
    const senha = document.getElementById('login-senha').value;

    if (!email || !senha) {
        alert("Por favor, preencha todos os campos.");
        return;
    }

    try {
        await firebase.auth().signInWithEmailAndPassword(email, senha);
        // O onAuthStateChanged cuidará de esconder a tela de login
    } catch (error) {
        console.error("Erro de login:", error);
        alert("E-mail ou senha inválidos.");
    }
};

// ─── Função de Logout (Opcional - adicione um botão se desejar) ─────────────
window.fazerLogout = () => {
    firebase.auth().signOut();
};

// admin.js - Painel Administrativo com Firebase em Tempo Real

// ─── Listeners em tempo real ────────────────────────────────────────────────
let unsubscribePedidos = null;
let unsubscribeCardapio = null;

// ─── Inicialização ───────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    iniciarListenerPedidos();
    iniciarListenerCardapio();
});

// ══════════════════════════════════════════════════════════════════════════════
//  CARDÁPIO — Listener em tempo real
// ══════════════════════════════════════════════════════════════════════════════
// admin.js - Adições para Edição de Produtos

// 1. Modifique o loop dentro de iniciarListenerCardapio para incluir o botão azul de editar
function iniciarListenerCardapio() {
    unsubscribeCardapio = db.collection('cardapio')
        .orderBy('nome')
        .onSnapshot(snapshot => {
            const tbody = document.getElementById('tabela-cardapio-admin');
            tbody.innerHTML = '';

            snapshot.forEach(doc => {
                const item = { id: doc.id, ...doc.data() };
                const nomeEscapado = item.nome.replace(/'/g, "\\'");
                tbody.innerHTML += `
                <tr class="border-t hover:bg-gray-50 transition-colors">
                    <td class="p-4 font-medium">${item.nome}</td>
                    <td class="p-4"><span class="bg-orange-100 text-orange-700 text-xs font-bold px-2 py-1 rounded-full capitalize">${item.categoria}</span></td>
                    <td class="p-4 font-mono font-semibold">R$ ${parseFloat(item.preco).toFixed(2)}</td>
                    <td class="p-4 text-center flex justify-center gap-2">
                        <button onclick="abrirModalEdicao('${item.id}', '${nomeEscapado}', ${item.preco})"
                                class="text-blue-500 hover:bg-blue-50 p-2 rounded-lg transition-colors">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button onclick="excluirProduto('${item.id}', '${nomeEscapado}')"
                                class="text-red-400 hover:text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>`;
            });
        });
}

// 2. Novas funções para controlar o Modal
window.abrirModalEdicao = (id, nome, preco) => {
    document.getElementById('edit-id').value = id;
    document.getElementById('edit-nome').value = nome;
    document.getElementById('edit-preco').value = preco;
    document.getElementById('modal-editar').classList.remove('hidden');
    document.getElementById('modal-editar').classList.add('flex');
};

window.fecharModalEdicao = () => {
    document.getElementById('modal-editar').classList.add('hidden');
    document.getElementById('modal-editar').classList.remove('flex');
};

window.salvarEdicao = async () => {
    const id = document.getElementById('edit-id').value;
    const novoNome = document.getElementById('edit-nome').value.trim();
    const novoPreco = parseFloat(document.getElementById('edit-preco').value);

    if (!novoNome || isNaN(novoPreco)) return alert("Dados inválidos!");

    try {
        await db.collection('cardapio').doc(id).update({
            nome: novoNome,
            preco: novoPreco
        });
        fecharModalEdicao();
        mostrarToast("✨ Produto atualizado!", "green");
    } catch (err) {
        console.error("Erro ao editar:", err);
        alert("Erro ao salvar alterações.");
    }
};
// ─── Adicionar Produto ───────────────────────────────────────────────────────
window.adicionarProduto = async () => {
    const nome = document.getElementById('add-nome').value.trim();
    const preco = parseFloat(document.getElementById('add-preco').value);
    const categoria = document.getElementById('add-categoria').value;

    if (!nome || isNaN(preco) || preco <= 0) {
        return alert("⚠️ Preencha nome e preço válidos!");
    }

    const btn = document.querySelector('button[onclick="adicionarProduto()"]');
    btn.textContent = 'Salvando...';
    btn.disabled = true;

    try {
        await db.collection('cardapio').add({ nome, preco, categoria });
        document.getElementById('add-nome').value = '';
        document.getElementById('add-preco').value = '';
        mostrarToast('✅ Produto adicionado com sucesso!', 'green');
    } catch (err) {
        console.error("Erro ao adicionar produto:", err);
        alert("❌ Erro ao salvar. Verifique sua conexão.");
    } finally {
        btn.textContent = 'ADICIONAR';
        btn.disabled = false;
    }
};

// ─── Excluir Produto ─────────────────────────────────────────────────────────
window.excluirProduto = async (id, nome) => {
    if (!confirm(`Deseja excluir "${nome}"?`)) return;

    try {
        await db.collection('cardapio').doc(id).delete();
        mostrarToast(`🗑️ "${nome}" removido.`, 'red');
    } catch (err) {
        console.error("Erro ao excluir:", err);
        alert("❌ Erro ao excluir produto.");
    }
};

// ══════════════════════════════════════════════════════════════════════════════
//  PEDIDOS — Listener em tempo real
// ══════════════════════════════════════════════════════════════════════════════
// admin.js - Linha 88 aproximadamente
function iniciarListenerPedidos() {
    unsubscribePedidos = db.collection('pedidos')
        .where('status', '!=', 'fechado')
        .orderBy('status')
        .orderBy('timestamp', 'asc')
        .onSnapshot(snapshot => {
            renderizarPedidos(snapshot);
        }, err => {
            console.error("Erro no listener: ", err);
            // Dica: O erro no console mostrará um link direto para criar o índice necessário.
        });
}

function renderizarPedidos(snapshot) {
    const container = document.getElementById('vendas-mesas');
    const totalGeralEl = document.getElementById('total-geral-caixa');
    const contadorEl = document.getElementById('contador-pedidos');
    container.innerHTML = '';

    let totalGeral = 0;
    const mesas = {}; // { mesa: { total, pedidos: [] } }

    snapshot.forEach(doc => {
        const pedido = { id: doc.id, ...doc.data() };
        const totalPedido = pedido.itens.reduce((acc, i) => acc + (i.preco * i.quantidade), 0);

        if (!mesas[pedido.mesa]) {
            mesas[pedido.mesa] = { total: 0, pedidos: [] };
        }
        mesas[pedido.mesa].total += totalPedido;
        mesas[pedido.mesa].pedidos.push({ ...pedido, totalPedido });
        totalGeral += totalPedido;
    });

    // Atualizar contador no header
    const totalPedidos = snapshot.size;
    if (contadorEl) {
        contadorEl.textContent = totalPedidos;
        contadorEl.className = totalPedidos > 0
            ? 'inline-flex items-center justify-center bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 ml-2'
            : 'hidden';
    }

    if (Object.keys(mesas).length === 0) {
        container.innerHTML = `
            <div class="flex flex-col items-center justify-center py-12 text-gray-400">
                <i class="fas fa-clipboard-list text-5xl mb-4 opacity-30"></i>
                <p class="italic">Nenhum pedido ativo no momento.</p>
            </div>`;
        totalGeralEl.innerText = 'R$ 0,00';
        return;
    }

    // Ordenar mesas numericamente
    const mesasOrdenadas = Object.keys(mesas).sort((a, b) => parseInt(a) - parseInt(b));

    mesasOrdenadas.forEach(numMesa => {
        const dadosMesa = mesas[numMesa];

        // Lista de itens de cada pedido da mesa
        let itensPedidosHTML = '';
        dadosMesa.pedidos.forEach((pedido, idx) => {
            const statusBadge = getStatusBadge(pedido.status);
            const itensHTML = pedido.itens.map(i =>
                `<span class="text-xs text-gray-600">• ${i.quantidade}x ${i.nome}</span>`
            ).join('<br>');

            const obsHTML = pedido.obs
                ? `<p class="text-xs text-blue-500 mt-1 italic">💬 ${pedido.obs}</p>`
                : '';

            itensPedidosHTML += `
                <div class="bg-gray-50 rounded-xl p-3 mb-2 border border-gray-100">
                    <div class="flex justify-between items-start mb-2">
                        <div>
                            <span class="text-xs text-gray-400 font-semibold">PEDIDO #${idx + 1} · ${pedido.data || ''}</span>
                            ${statusBadge}
                        </div>
                        <div class="flex gap-1">
                            ${pedido.status !== 'pronto' ? `
                            <button onclick="atualizarStatus('${pedido.id}', 'pronto')"
                                    class="text-xs bg-green-100 hover:bg-green-200 text-green-700 px-2 py-1 rounded-lg font-bold transition-colors"
                                    title="Marcar como pronto">
                                <i class="fas fa-check"></i> Pronto
                            </button>` : ''}
                            <button onclick="atualizarStatus('${pedido.id}', 'preparando')"
                                    class="text-xs bg-yellow-100 hover:bg-yellow-200 text-yellow-700 px-2 py-1 rounded-lg font-bold transition-colors"
                                    title="Marcar como preparando">
                                <i class="fas fa-fire"></i>
                            </button>
                        </div>
                    </div>
                    <div>${itensHTML}</div>
                    ${obsHTML}
                    <p class="text-xs font-bold text-orange-600 mt-1">Subtotal: R$ ${pedido.totalPedido.toFixed(2)}</p>
                </div>`;
        });

        container.innerHTML += `
            <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-4">
                <div class="flex justify-between items-center bg-gradient-to-r from-orange-500 to-orange-400 px-5 py-4">
                    <div class="flex items-center gap-3">
                        <div class="bg-white bg-opacity-20 rounded-full w-10 h-10 flex items-center justify-center">
                            <i class="fas fa-chair text-white text-lg"></i>
                        </div>
                        <div>
                            <span class="text-white text-xs font-semibold opacity-80 uppercase tracking-wide">Mesa</span>
                            <h4 class="text-2xl font-black text-white leading-none">${numMesa}</h4>
                        </div>
                    </div>
                    <div class="text-right">
                        <p class="text-white text-xs opacity-80">Total da mesa</p>
                        <p class="text-white font-black text-2xl font-mono">R$ ${dadosMesa.total.toFixed(2)}</p>
                    </div>
                </div>
                <div class="p-4">
                    <div class="mb-3">${itensPedidosHTML}</div>
                    <button onclick="fecharMesa('${numMesa}')"
                            class="w-full bg-gray-800 hover:bg-gray-900 text-white font-bold py-3 rounded-xl transition-colors flex items-center justify-center gap-2">
                        <i class="fas fa-check-circle"></i> Fechar Conta da Mesa ${numMesa}
                    </button>
                </div>
            </div>`;
    });

    totalGeralEl.innerText = `R$ ${totalGeral.toFixed(2)}`;
}

// ─── Atualizar Status do Pedido ───────────────────────────────────────────────
window.atualizarStatus = async (pedidoId, novoStatus) => {
    try {
        await db.collection('pedidos').doc(pedidoId).update({ status: novoStatus });
    } catch (err) {
        console.error("Erro ao atualizar status:", err);
    }
};

// ─── Fechar Mesa (marca pedidos como fechado) ────────────────────────────────
window.fecharMesa = async (mesa) => {
    if (!confirm(`Confirmar recebimento e fechar a conta da Mesa ${mesa}?`)) return;

    try {
        const snapshot = await db.collection('pedidos')
            .where('mesa', '==', mesa)
            .where('status', '!=', 'fechado')
            .get();

        const batch = db.batch();
        snapshot.forEach(doc => {
            batch.update(doc.ref, { status: 'fechado', fechadoEm: firebase.firestore.FieldValue.serverTimestamp() });
        });
        await batch.commit();

        mostrarToast(`✅ Mesa ${mesa} fechada com sucesso!`, 'green');
    } catch (err) {
        console.error("Erro ao fechar mesa:", err);
        alert("❌ Erro ao fechar mesa.");
    }
};

// ─── Limpar todos os pedidos fechados (histórico) ────────────────────────────
window.limparHistorico = async () => {
    if (!confirm("Isso apagará permanentemente todos os pedidos fechados. Continuar?")) return;

    try {
        const snapshot = await db.collection('pedidos').where('status', '==', 'fechado').get();
        const batch = db.batch();
        snapshot.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        mostrarToast(`🗑️ Histórico limpo (${snapshot.size} pedidos removidos).`, 'gray');
    } catch (err) {
        console.error("Erro ao limpar histórico:", err);
    }
};

// ══════════════════════════════════════════════════════════════════════════════
//  UTILITÁRIOS
// ══════════════════════════════════════════════════════════════════════════════
function getStatusBadge(status) {
    const badges = {
        pendente:   '<span class="ml-1 text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-bold">⏳ Pendente</span>',
        preparando: '<span class="ml-1 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-bold">🔥 Preparando</span>',
        pronto:     '<span class="ml-1 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold">✅ Pronto</span>',
        fechado:    '<span class="ml-1 text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-bold">🔒 Fechado</span>',
    };
    return badges[status] || '';
}

function mostrarToast(msg, cor = 'green') {
    const cores = {
        green: 'bg-green-500',
        red: 'bg-red-500',
        gray: 'bg-gray-600',
    };
    const toast = document.createElement('div');
    toast.className = `fixed bottom-6 left-1/2 -translate-x-1/2 ${cores[cor]} text-white font-semibold px-6 py-3 rounded-2xl shadow-xl z-[999] transition-all`;
    toast.textContent = msg;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}