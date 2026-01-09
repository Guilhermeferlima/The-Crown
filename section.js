const cardapio = {
    entradas: [{ id: 1, nome: "Bruschetta", preco: 25.00, setor: "cozinha" }],
    pizzas: [{ id: 3, nome: "Margherita", preco: 45.00, setor: "cozinha" }],
    mexicana: [{ id: 5, nome: "Tacos", preco: 38.00, setor: "cozinha" }],
    bebidas: [{ id: 8, nome: "Chopp", preco: 12.00, setor: "bar" }]
};

let mesaAtual = null;
let carrinho = [];

// Seleção de elementos (feita uma única vez)
const dom = {
    setupMesa: document.getElementById('setup-mesa'),
    header: document.getElementById('header-menu'),
    lista: document.getElementById('lista-produtos'),
    footer: document.getElementById('footer-menu'),
    badge: document.getElementById('badge-carrinho'),
    modal: document.getElementById('modal-carrinho'),
    listaModal: document.getElementById('itens-carrinho'),
    totalModal: document.getElementById('total-carrinho'),
    campoObs: document.getElementById('obs-pedido')
};

// 1. Iniciar Comanda
document.getElementById('btn-abrir-comanda').addEventListener('click', () => {
    const mesa = document.getElementById('mesa-input').value;
    if (!mesa) return alert("Informe o número da mesa!");

    mesaAtual = mesa;
    dom.setupMesa.classList.add('hidden');
    dom.header.classList.remove('hidden');
    dom.lista.classList.remove('hidden');
    dom.footer.classList.remove('hidden');
    renderizarProdutos('entradas');
});

// 2. Renderizar Produtos
function renderizarProdutos(categoria) {
    dom.lista.innerHTML = `<h2 class="text-xl font-bold capitalize mb-4">${categoria}</h2>`;
    const itens = cardapio[categoria] || [];

    itens.forEach(item => {
        const div = document.createElement('div');
        div.className = "bg-white p-4 rounded-xl shadow-sm flex justify-between items-center mb-4";
        div.innerHTML = `
            <div>
                <h3 class="font-bold">${item.nome}</h3>
                <p class="text-orange-500 font-bold">R$ ${item.preco.toFixed(2)}</p>
            </div>
            <button onclick="adicionarAoCarrinho(${item.id}, '${item.nome}', ${item.preco})" 
                    class="bg-orange-500 text-white h-10 w-10 rounded-full font-bold shadow-md active:scale-90 transition-transform">+</button>
        `;
        dom.lista.appendChild(div);
    });
}

// 3. Adicionar ao Carrinho
window.adicionarAoCarrinho = (id, nome, preco) => {
    const itemExistente = carrinho.find(i => i.id === id);
    if (itemExistente) {
        itemExistente.quantidade++;
    } else {
        carrinho.push({ id, nome, preco, quantidade: 1 });
    }
    atualizarBadge();
};

function atualizarBadge() {
    const total = carrinho.reduce((acc, i) => acc + i.quantidade, 0);
    dom.badge.innerText = total;
}

// 4. Lógica do Modal (CONFERÊNCIA)
document.getElementById('btn-finalizar').addEventListener('click', (e) => {
    e.preventDefault();
    if (carrinho.length === 0) return alert("Seu carrinho está vazio!");
    
    atualizarModalUI();
    dom.modal.classList.remove('hidden');
});

document.getElementById('fechar-modal').onclick = () => dom.modal.classList.add('hidden');

function atualizarModalUI() {
    dom.listaModal.innerHTML = '';
    let somaTotal = 0;

    carrinho.forEach(item => {
        const subtotal = item.preco * item.quantidade;
        somaTotal += subtotal;

        const div = document.createElement('div');
        div.className = "flex justify-between items-center mb-4 bg-gray-50 p-3 rounded-xl";
        div.innerHTML = `
            <div class="flex-1">
                <p class="font-bold text-gray-800">${item.nome}</p>
                <p class="text-xs text-orange-500">R$ ${item.preco.toFixed(2)} un.</p>
            </div>
            <div class="flex items-center space-x-3">
                <button onclick="alterarQtd(${item.id}, -1)" class="bg-white border w-8 h-8 rounded-full shadow-sm font-bold">-</button>
                <span class="font-bold">${item.quantidade}</span>
                <button onclick="alterarQtd(${item.id}, 1)" class="bg-white border w-8 h-8 rounded-full shadow-sm font-bold text-orange-600">+</button>
            </div>
        `;
        dom.listaModal.appendChild(div);
    });
    dom.totalModal.innerText = `R$ ${somaTotal.toFixed(2)}`;
}

window.alterarQtd = (id, delta) => {
    const item = carrinho.find(i => i.id === id);
    if (item) {
        item.quantidade += delta;
        if (item.quantidade <= 0) {
            carrinho = carrinho.filter(i => i.id !== id);
        }
    }
    atualizarModalUI();
    atualizarBadge();
    if (carrinho.length === 0) dom.modal.classList.add('hidden');
};

// 5. Confirmar Envio Final
document.getElementById('confirmar-pedido').onclick = () => {
    const pedido = {
        mesa: mesaAtual,
        itens: carrinho,
        obs: dom.campoObs.value,
        data: new Date().toLocaleTimeString()
    };

    console.log("Pedido Enviado:", pedido);
    alert(`Pedido enviado para a cozinha! Mesa ${mesaAtual}`);
    
    // Resetar
    carrinho = [];
    dom.campoObs.value = '';
    atualizarBadge();
    dom.modal.classList.add('hidden');
};

// Navegação de categorias
document.querySelectorAll('.cat-btn').forEach(btn => {
    btn.onclick = (e) => {
        document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('text-orange-600'));
        e.target.classList.add('text-orange-600');
        renderizarProdutos(e.target.dataset.cat);
    };
});