// admin.js

// Carregar cardápio inicial ou do localStorage
let cardapio = JSON.parse(localStorage.getItem('cardapio')) || {
    entradas: [{ id: 1, nome: "Bruschetta", preco: 25.00 }],
    pizzas: [{ id: 3, nome: "Margherita", preco: 45.00 }],
    mexicana: [{ id: 5, nome: "Tacos", preco: 38.00 }],
    bebidas: [{ id: 8, nome: "Chopp", preco: 12.00 }]
};

// Carregar vendas
let vendas = JSON.parse(localStorage.getItem('vendas')) || [];

const admin = {
    render: () => {
        const tbody = document.getElementById('tabela-cardapio-admin');
        tbody.innerHTML = '';

        Object.keys(cardapio).forEach(cat => {
            cardapio[cat].forEach(item => {
                tbody.innerHTML += `
                <tr class="border-t">
                    <td class="p-4 font-medium">${item.nome}</td>
                    <td class="p-4 text-gray-500">${cat}</td>
                    <td class="p-4">R$ ${item.preco.toFixed(2)}</td>
                    <td class="p-4 text-center">
                        <button onclick="admin.excluirProduto('${cat}', ${item.id})" class="text-red-500 hover:bg-red-50 p-2 rounded-lg">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>`;
            });
        });
        admin.renderVendas();
    },

    adicionarProduto: () => {
        const nome = document.getElementById('add-nome').value;
        const preco = parseFloat(document.getElementById('add-preco').value);
        const cat = document.getElementById('add-categoria').value;

        if(!nome || !preco) return alert("Preencha todos os campos!");

        const novoItem = { id: Date.now(), nome, preco };
        cardapio[cat].push(novoItem);
        
        localStorage.setItem('cardapio', JSON.stringify(cardapio));
        admin.render();
        alert("Produto adicionado!");
    },

    excluirProduto: (cat, id) => {
        if(confirm("Deseja excluir este item?")) {
            cardapio[cat] = cardapio[cat].filter(item => item.id !== id);
            localStorage.setItem('cardapio', JSON.stringify(cardapio));
            admin.render();
        }
    },

    renderVendas: () => {
        const container = document.getElementById('vendas-mesas');
        const totalGeralEl = document.getElementById('total-geral-caixa');
        container.innerHTML = '';
        
        // Agrupar vendas por mesa
        const mesas = {};
        let totalGeral = 0;

        vendas.forEach(v => {
            if(!mesas[v.mesa]) mesas[v.mesa] = 0;
            const totalPedido = v.itens.reduce((acc, i) => acc + (i.preco * i.quantidade), 0);
            mesas[v.mesa] += totalPedido;
            totalGeral += totalPedido;
        });

        Object.keys(mesas).forEach(m => {
            container.innerHTML += `
            <div class="flex justify-between items-center bg-gray-50 p-4 rounded-xl">
                <span class="font-bold text-lg">Mesa ${m}</span>
                <div class="flex items-center gap-4">
                    <span class="text-orange-600 font-bold text-xl">R$ ${mesas[m].toFixed(2)}</span>
                    <button onclick="admin.fecharMesa('${m}')" class="bg-gray-800 text-white px-4 py-2 rounded-lg text-sm">Fechar Mesa</button>
                </div>
            </div>`;
        });

        totalGeralEl.innerText = `R$ ${totalGeral.toFixed(2)}`;
    },

    fecharMesa: (mesa) => {
        if(confirm(`Confirmar recebimento e fechamento da mesa ${mesa}?`)) {
            vendas = vendas.filter(v => v.mesa !== mesa);
            localStorage.setItem('vendas', JSON.stringify(vendas));
            admin.renderVendas();
        }
    },

    limparVendas: () => {
        if(confirm("Isso apagará todo o histórico de hoje. Continuar?")) {
            localStorage.removeItem('vendas');
            vendas = [];
            admin.renderVendas();
        }
    }
};

admin.render();