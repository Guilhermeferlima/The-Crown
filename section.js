// section.js - Lógica do Menu Digital para o Cliente

let mesaAtual = null;
let carrinho = [];

// ─── Produtos do cardápio (carregados do Firestore) ──────────────────────────
let produtosCache = {};

// ─── Setup da Mesa ───────────────────────────────────────────────────────────
document.getElementById('btn-abrir-comanda').addEventListener('click', () => {
    const input = document.getElementById('mesa-input').value.trim();
    if (!input || isNaN(input) || parseInt(input) <= 0) {
        alert('⚠️ Digite um número de mesa válido!');
        return;
    }
    mesaAtual = input;
    document.getElementById('label-mesa').textContent = `Mesa ${mesaAtual}`;
    document.getElementById('setup-mesa').classList.add('hidden');
    document.getElementById('header-menu').classList.remove('hidden');
    document.getElementById('lista-produtos').classList.remove('hidden');
    document.getElementById('footer-menu').classList.remove('hidden');
    carregarCardapio();
});

// ─── Carregar Cardápio do Firestore ──────────────────────────────────────────
function carregarCardapio() {
    db.collection('cardapio').orderBy('nome').onSnapshot(snapshot => {
        produtosCache = {};
        snapshot.forEach(doc => {
            const item = { id: doc.id, ...doc.data() };
            if (!produtosCache[item.categoria]) produtosCache[item.categoria] = [];
            produtosCache[item.categoria].push(item);
        });
        // Renderizar a primeira categoria ativa
        const catAtiva = document.querySelector('.cat-btn.text-orange-600')?.dataset.cat || 'entradas';
        renderizarProdutos(catAtiva);
    });
}

// ─── Renderizar Produtos por Categoria ───────────────────────────────────────
function renderizarProdutos(categoria) {
    const lista = document.getElementById('lista-produtos');
    const produtos = produtosCache[categoria] || [];
    lista.innerHTML = '';

    if (produtos.length === 0) {
        lista.innerHTML = `<p class="text-center text-gray-400 italic py-12">Nenhum item nesta categoria.</p>`;
        return;
    }

    produtos.forEach(item => {
        const qtd = carrinho.find(c => c.id === item.id)?.quantidade || 0;
        lista.innerHTML += `
        <div class="bg-white rounded-2xl shadow-sm p-4 flex justify-between items-center gap-4">
            <div class="flex-1">
                <h3 class="font-bold text-gray-800">${item.nome}</h3>
                <p class="text-orange-500 font-semibold mt-1">R$ ${parseFloat(item.preco).toFixed(2)}</p>
            </div>
            <div class="flex items-center gap-2">
                ${qtd > 0 ? `
                <button onclick="alterarQtd('${item.id}', -1)"
                        class="w-8 h-8 rounded-full bg-orange-100 text-orange-600 font-bold flex items-center justify-center active:scale-90 transition-transform">−</button>
                <span class="font-bold text-gray-800 w-4 text-center">${qtd}</span>
                ` : ''}
                <button onclick="alterarQtd('${item.id}', 1)"
                        class="w-8 h-8 rounded-full bg-orange-500 text-white font-bold flex items-center justify-center active:scale-90 transition-transform">+</button>
            </div>
        </div>`;
    });
}

// ─── Alterar Quantidade no Carrinho ──────────────────────────────────────────
window.alterarQtd = (id, delta) => {
    // Encontrar o item em qualquer categoria
    let itemInfo = null;
    for (const cat of Object.values(produtosCache)) {
        itemInfo = cat.find(p => p.id === id);
        if (itemInfo) break;
    }
    if (!itemInfo) return;

    const idx = carrinho.findIndex(c => c.id === id);
    if (idx === -1 && delta > 0) {
        carrinho.push({ id, nome: itemInfo.nome, preco: itemInfo.preco, quantidade: 1 });
    } else if (idx !== -1) {
        carrinho[idx].quantidade += delta;
        if (carrinho[idx].quantidade <= 0) carrinho.splice(idx, 1);
    }

    atualizarBadge();
    // Re-renderizar a categoria atual
    const catAtiva = document.querySelector('.cat-btn.text-orange-600')?.dataset.cat || 'entradas';
    renderizarProdutos(catAtiva);
};

// ─── Badge do Carrinho ───────────────────────────────────────────────────────
function atualizarBadge() {
    const total = carrinho.reduce((acc, i) => acc + i.quantidade, 0);
    document.getElementById('badge-carrinho').textContent = total;
}

// ─── Navegação por Categorias ────────────────────────────────────────────────
document.getElementById('menu-categorias').addEventListener('click', e => {
    const btn = e.target.closest('.cat-btn');
    if (!btn) return;

    document.querySelectorAll('.cat-btn').forEach(b => {
        b.classList.remove('text-orange-600');
        b.classList.add('text-gray-600');
    });
    btn.classList.add('text-orange-600');
    btn.classList.remove('text-gray-600');

    renderizarProdutos(btn.dataset.cat);
});

// ─── Modal do Carrinho ───────────────────────────────────────────────────────
document.getElementById('btn-finalizar').addEventListener('click', () => {
    if (carrinho.length === 0) {
        alert('🛒 Seu carrinho está vazio!');
        return;
    }
    renderizarCarrinho();
    document.getElementById('modal-carrinho').classList.remove('hidden');
});

document.getElementById('fechar-modal').addEventListener('click', () => {
    document.getElementById('modal-carrinho').classList.add('hidden');
});

document.getElementById('modal-carrinho').addEventListener('click', e => {
    if (e.target === document.getElementById('modal-carrinho')) {
        document.getElementById('modal-carrinho').classList.add('hidden');
    }
});

function renderizarCarrinho() {
    const container = document.getElementById('itens-carrinho');
    let total = 0;
    container.innerHTML = '';

    if (carrinho.length === 0) {
        container.innerHTML = '<p class="text-center text-gray-400 py-8 italic">Nenhum item adicionado.</p>';
    } else {
        carrinho.forEach(item => {
            const subtotal = item.preco * item.quantidade;
            total += subtotal;
            container.innerHTML += `
            <div class="flex justify-between items-center py-3 border-b last:border-0">
                <div class="flex items-center gap-3">
                    <div class="flex items-center gap-2">
                        <button onclick="alterarQtdModal('${item.id}', -1)" class="w-7 h-7 rounded-full bg-gray-100 text-gray-600 font-bold flex items-center justify-center">−</button>
                        <span class="font-bold w-5 text-center">${item.quantidade}</span>
                        <button onclick="alterarQtdModal('${item.id}', 1)" class="w-7 h-7 rounded-full bg-orange-500 text-white font-bold flex items-center justify-center">+</button>
                    </div>
                    <span class="text-gray-800 font-medium">${item.nome}</span>
                </div>
                <span class="font-bold text-orange-600 font-mono">R$ ${subtotal.toFixed(2)}</span>
            </div>`;
        });
    }

    document.getElementById('total-carrinho').textContent = `R$ ${total.toFixed(2)}`;
}

window.alterarQtdModal = (id, delta) => {
    alterarQtd(id, delta);
    renderizarCarrinho();
};

// ─── Confirmar Pedido ────────────────────────────────────────────────────────
document.getElementById('confirmar-pedido').addEventListener('click', async () => {
    if (carrinho.length === 0) return;

    const btn = document.getElementById('confirmar-pedido');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-circle-notch fa-spin mr-2"></i> Enviando...';

    const obs = document.getElementById('obs-pedido').value.trim();
    const agora = new Date();
    const horaFormatada = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    try {
        await db.collection('pedidos').add({
            mesa: mesaAtual,
            itens: carrinho.map(i => ({ id: i.id, nome: i.nome, preco: i.preco, quantidade: i.quantidade })),
            obs,
            status: 'pendente',
            data: horaFormatada,
            timestamp: firebase.firestore.FieldValue.serverTimestamp()
        });

        carrinho = [];
        atualizarBadge();
        document.getElementById('obs-pedido').value = '';
        document.getElementById('modal-carrinho').classList.add('hidden');

        // Re-renderizar a categoria atual para zerar quantidades
        const catAtiva = document.querySelector('.cat-btn.text-orange-600')?.dataset.cat || 'entradas';
        renderizarProdutos(catAtiva);

        alert('✅ Pedido enviado com sucesso! Aguarde.');
    } catch (err) {
        console.error('Erro ao enviar pedido:', err);
        alert('❌ Erro ao enviar pedido. Verifique sua conexão.');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-paper-plane mr-2"></i> ENVIAR PEDIDO';
    }
});