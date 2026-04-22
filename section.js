// section.js — Menu Digital (Cliente + Painel Garçom)

let mesaAtual = null;
window.mesaAtual = null;
let carrinho = [];
let produtosCache = {};

// ─────────────────────────────────────────────────────────────────────────────
// INICIALIZAÇÃO — decide qual fluxo mostrar
// ─────────────────────────────────────────────────────────────────────────────
(function init() {
    const params = new URLSearchParams(window.location.search);
    const mesaParam = params.get('mesa');

    if (mesaParam && !isNaN(mesaParam) && parseInt(mesaParam) > 0) {
        // ── Fluxo CLIENTE: veio de um QR Code ──
        mesaAtual = mesaParam;
        window.mesaAtual = mesaAtual;
        abrirMenuCliente(mesaAtual);
    }
    // Caso contrário, permanece na tela de login (já visível por padrão)
})();

// ─────────────────────────────────────────────────────────────────────────────
// LOGIN DO GARÇOM
// ─────────────────────────────────────────────────────────────────────────────
document.getElementById('btn-login').addEventListener('click', realizarLogin);

document.getElementById('login-senha').addEventListener('keydown', e => {
    if (e.key === 'Enter') realizarLogin();
});

async function realizarLogin() {
    const usuario = document.getElementById('login-usuario').value.trim();
    const senha   = document.getElementById('login-senha').value.trim();
    const erroEl  = document.getElementById('login-erro');
    const erroMsg = document.getElementById('login-erro-msg');

    erroEl.classList.add('hidden');

    if (!usuario || !senha) {
        erroMsg.textContent = 'Preencha todos os campos.';
        erroEl.classList.remove('hidden');
        return;
    }

    const btn = document.getElementById('btn-login');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-circle-notch fa-spin mr-2"></i> Verificando...';

    try {
        // Busca na coleção "garcons" por usuario + senha
        const snap = await db.collection('garcons')
            .where('usuario', '==', usuario)
            .where('senha', '==', senha)
            .get();

        if (!snap.empty) {
            const garcom = snap.docs[0].data();
            erroEl.classList.add('hidden');
            document.getElementById('setup-login').classList.add('hidden');
            document.getElementById('waiter-dashboard').classList.remove('hidden');
            document.getElementById('label-garcom-logado').textContent =
                `Olá, ${garcom.nome || usuario}!`;
        } else {
            erroMsg.textContent = 'Usuário ou senha incorretos.';
            erroEl.classList.remove('hidden');
        }
    } catch (err) {
        console.error('Erro no login:', err);
        erroMsg.textContent = 'Erro de conexão. Tente novamente.';
        erroEl.classList.remove('hidden');
    } finally {
        btn.disabled = false;
        btn.innerHTML = 'ENTRAR';
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// LOGOUT
// ─────────────────────────────────────────────────────────────────────────────
document.getElementById('btn-logout').addEventListener('click', () => {
    if (!confirm('Deseja sair do painel?')) return;
    document.getElementById('waiter-dashboard').classList.add('hidden');
    document.getElementById('setup-login').classList.remove('hidden');
    document.getElementById('login-usuario').value = '';
    document.getElementById('login-senha').value = '';
    document.getElementById('qr-container').classList.add('hidden');
    document.getElementById('input-mesa-qr').value = '';
});

// ─────────────────────────────────────────────────────────────────────────────
// GERAÇÃO DO QR CODE
// ─────────────────────────────────────────────────────────────────────────────
document.getElementById('btn-gerar-qr').addEventListener('click', gerarQRCode);
document.getElementById('input-mesa-qr').addEventListener('keydown', e => {
    if (e.key === 'Enter') gerarQRCode();
});

function gerarQRCode() {
    const mesa = document.getElementById('input-mesa-qr').value.trim();

    if (!mesa || isNaN(mesa) || parseInt(mesa) <= 0) {
        alert('⚠️ Digite um número de mesa válido!');
        return;
    }

    // Monta a URL que o cliente vai acessar
    const url = `${window.location.origin}${window.location.pathname}?mesa=${mesa}`;

    // Limpa QR anterior
    const qrEl = document.getElementById('qrcode');
    qrEl.innerHTML = '';

    new QRCode(qrEl, {
        text: url,
        width: 220,
        height: 220,
        colorDark:  '#1f2937',
        colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.H
    });

    document.getElementById('label-mesa-qr').textContent = `Mesa ${mesa}`;
    document.getElementById('qr-container').classList.remove('hidden');

    // Scroll suave até o QR
    setTimeout(() => {
        document.getElementById('qr-container').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
}

// ─────────────────────────────────────────────────────────────────────────────
// IMPRIMIR COMANDA
// ─────────────────────────────────────────────────────────────────────────────
document.getElementById('btn-imprimir-qr').addEventListener('click', () => {
    const mesa = document.getElementById('input-mesa-qr').value.trim();
    const url  = `${window.location.origin}${window.location.pathname}?mesa=${mesa}`;

    // Gera QR na área de impressão
    const printQrEl = document.getElementById('print-qrcode');
    printQrEl.innerHTML = '';
    new QRCode(printQrEl, {
        text: url,
        width: 260,
        height: 260,
        colorDark:  '#000000',
        colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.H
    });

    document.getElementById('print-label-mesa').textContent = `Mesa ${mesa}`;
    document.getElementById('print-area').classList.remove('hidden');

    setTimeout(() => {
        window.print();
        document.getElementById('print-area').classList.add('hidden');
    }, 300);
});

// ─────────────────────────────────────────────────────────────────────────────
// BOTÃO "NOVA MESA" — limpa o QR e foca no input
// ─────────────────────────────────────────────────────────────────────────────
document.getElementById('btn-nova-mesa').addEventListener('click', () => {
    document.getElementById('qr-container').classList.add('hidden');
    document.getElementById('input-mesa-qr').value = '';
    document.getElementById('input-mesa-qr').focus();
});

// ─────────────────────────────────────────────────────────────────────────────
// FLUXO CLIENTE — abre o menu (chamado via QR ou diretamente)
// ─────────────────────────────────────────────────────────────────────────────
function abrirMenuCliente(mesa) {
    document.getElementById('setup-login').classList.add('hidden');
    document.getElementById('label-mesa').textContent = `Mesa ${mesa}`;
    document.getElementById('header-menu').classList.remove('hidden');
    document.getElementById('lista-produtos').classList.remove('hidden');
    document.getElementById('footer-menu').classList.remove('hidden');
    carregarCardapio();
}

// ─────────────────────────────────────────────────────────────────────────────
// CARREGAR CARDÁPIO DO FIRESTORE
// ─────────────────────────────────────────────────────────────────────────────
function carregarCardapio() {
    db.collection('cardapio').orderBy('nome').onSnapshot(snapshot => {
        produtosCache = {};
        snapshot.forEach(doc => {
            const item = { id: doc.id, ...doc.data() };
            if (!produtosCache[item.categoria]) produtosCache[item.categoria] = [];
            produtosCache[item.categoria].push(item);
        });
        const catAtiva = document.querySelector('.cat-btn.text-orange-600')?.dataset.cat || 'entradas';
        renderizarProdutos(catAtiva);
    });
}

// ─────────────────────────────────────────────────────────────────────────────
// RENDERIZAR PRODUTOS
// ─────────────────────────────────────────────────────────────────────────────
function renderizarProdutos(categoria) {
    const lista    = document.getElementById('lista-produtos');
    const produtos = produtosCache[categoria] || [];
    lista.innerHTML = '';

    if (produtos.length === 0) {
        lista.innerHTML = `<p class="text-center text-gray-400 italic py-12">Nenhum item nesta categoria.</p>`;
        return;
    }

    produtos.forEach(item => {
        const qtd = carrinho.find(c => c.id === item.id)?.quantidade || 0;

        const temImagem = item.imagem && item.imagem.trim() !== '';
        const imgTag = temImagem
            ? `<img src="${item.imagem}" alt="${item.nome}"
                    class="w-full h-40 object-cover"
                    onerror="this.style.display='none'">`
            : '';

        const ingTag = item.ingredientes
            ? `<p class="text-xs text-gray-400 mt-1 leading-snug">${item.ingredientes}</p>`
            : '';

        lista.innerHTML += `
        <div class="bg-white rounded-2xl shadow-sm overflow-hidden flex flex-col">
            ${imgTag}
            <div class="p-4 flex justify-between items-start gap-4 flex-1">
                <div class="flex-1 min-w-0">
                    <h3 class="font-bold text-gray-800">${item.nome}</h3>
                    ${ingTag}
                    <p class="text-orange-500 font-semibold mt-2">R$ ${parseFloat(item.preco).toFixed(2)}</p>
                </div>
                <div class="flex items-center gap-2 flex-shrink-0">
                    ${qtd > 0 ? `
                    <button onclick="alterarQtd('${item.id}', -1)"
                            class="w-8 h-8 rounded-full bg-orange-100 text-orange-600 font-bold flex items-center justify-center active:scale-90 transition-transform">−</button>
                    <span class="font-bold text-gray-800 w-4 text-center">${qtd}</span>
                    ` : ''}
                    <button onclick="alterarQtd('${item.id}', 1)"
                            class="w-8 h-8 rounded-full bg-orange-500 text-white font-bold flex items-center justify-center active:scale-90 transition-transform">+</button>
                </div>
            </div>
        </div>`;
    });
}

// ─────────────────────────────────────────────────────────────────────────────
// ALTERAR QUANTIDADE NO CARRINHO
// ─────────────────────────────────────────────────────────────────────────────
window.alterarQtd = (id, delta) => {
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
    const catAtiva = document.querySelector('.cat-btn.text-orange-600')?.dataset.cat || 'entradas';
    renderizarProdutos(catAtiva);
};

// ─────────────────────────────────────────────────────────────────────────────
// BADGE DO CARRINHO
// ─────────────────────────────────────────────────────────────────────────────
function atualizarBadge() {
    const total = carrinho.reduce((acc, i) => acc + i.quantidade, 0);
    document.getElementById('badge-carrinho').textContent = total;
}

// ─────────────────────────────────────────────────────────────────────────────
// NAVEGAÇÃO POR CATEGORIAS
// ─────────────────────────────────────────────────────────────────────────────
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

// ─────────────────────────────────────────────────────────────────────────────
// MODAL DO CARRINHO
// ─────────────────────────────────────────────────────────────────────────────
document.getElementById('btn-finalizar').addEventListener('click', () => {
    if (carrinho.length === 0) { alert('🛒 Seu carrinho está vazio!'); return; }
    renderizarCarrinho();
    document.getElementById('modal-carrinho').classList.remove('hidden');
});

document.getElementById('fechar-modal').addEventListener('click', () => {
    document.getElementById('modal-carrinho').classList.add('hidden');
});

document.getElementById('modal-carrinho').addEventListener('click', e => {
    if (e.target === document.getElementById('modal-carrinho'))
        document.getElementById('modal-carrinho').classList.add('hidden');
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

// ─────────────────────────────────────────────────────────────────────────────
// CONFIRMAR PEDIDO
// ─────────────────────────────────────────────────────────────────────────────
document.getElementById('confirmar-pedido').addEventListener('click', async () => {
    if (carrinho.length === 0) return;

    const btn = document.getElementById('confirmar-pedido');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-circle-notch fa-spin mr-2"></i> Enviando...';

    const obs          = document.getElementById('obs-pedido').value.trim();
    const agora        = new Date();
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