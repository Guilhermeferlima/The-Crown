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
        iniciarListenerCaixa();
        iniciarListenerNotificacoes();
    } else {
        // Usuário deslogado: mostra o login e esconde o painel
        loginScreen.classList.remove('hidden');
        adminContent.classList.add('hidden');
        // Para os listeners se o usuário deslogar
        if(unsubscribePedidos)      unsubscribePedidos();
        if(unsubscribeCardapio)     unsubscribeCardapio();
        if(unsubscribeCaixa)        unsubscribeCaixa();
        if(unsubscribeNotificacoes) unsubscribeNotificacoes();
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
let unsubscribePedidos       = null;
let unsubscribeCardapio      = null;
let unsubscribeCaixa         = null;
let unsubscribeNotificacoes  = null;

// ─── Cache global das mesas (para impressão) ─────────────────────────────────
let mesasCache = {};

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
                const imgEsc = (item.imagem || '').replace(/'/g, "\\'");
const ingEsc = (item.ingredientes || '').replace(/'/g, "\\'");

const imgHTML = item.imagem
    ? `<img src="${item.imagem}" class="w-12 h-12 rounded-xl object-cover border border-gray-100 mr-3 flex-shrink-0" onerror="this.style.display='none'">`
    : `<div class="w-12 h-12 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center mr-3 flex-shrink-0 text-orange-300"><i class="fas fa-image"></i></div>`;

                tbody.innerHTML += `
<tr class="border-t hover:bg-gray-50 transition-colors">
    <td class="p-4">
        <div class="flex items-center">
            ${imgHTML}
            <div>
                <p class="font-medium text-gray-800">${item.nome}</p>
                ${item.ingredientes ? `<p class="text-xs text-gray-400 mt-0.5 max-w-xs truncate">${item.ingredientes}</p>` : ''}
            </div>
        </div>
    </td>
    <td class="p-4"><span class="bg-orange-100 text-orange-700 text-xs font-bold px-2 py-1 rounded-full capitalize">${item.categoria}</span></td>
    <td class="p-4 font-mono font-semibold">R$ ${parseFloat(item.preco).toFixed(2)}</td>
    <td class="p-4 text-center">
        <div class="flex justify-center gap-2">
            <button onclick="abrirModalEdicao('${item.id}','${nomeEscapado}',${item.preco},'${imgEsc}','${ingEsc}')"
                    class="text-blue-500 hover:bg-blue-50 p-2 rounded-lg transition-colors">
                <i class="fas fa-edit"></i>
            </button>
            <button onclick="excluirProduto('${item.id}','${nomeEscapado}')"
                    class="text-red-400 hover:text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    </td>
</tr>`;
            });
        });
}

// 2. Novas funções para controlar o Modal
window.abrirModalEdicao = (id, nome, preco, imagem, ingredientes) => { // NOVO: +imagem, +ingredientes
    document.getElementById('edit-id').value = id;
    document.getElementById('edit-nome').value = nome;
    document.getElementById('edit-preco').value = preco;
    document.getElementById('edit-imagem').value = imagem || '';
    document.getElementById('edit-ingredientes').value = ingredientes || '';

    const preview = document.getElementById('edit-img-preview');
    if (imagem) { preview.src = imagem; preview.classList.remove('hidden'); }
    else { preview.classList.add('hidden'); }

    document.getElementById('modal-editar').classList.remove('hidden');
    document.getElementById('modal-editar').classList.add('flex');
};

window.previewImagemEdicao = () => {
    const url = document.getElementById('edit-imagem').value.trim();
    const preview = document.getElementById('edit-img-preview');
    if (url) { preview.src = url; preview.classList.remove('hidden'); preview.onerror = () => preview.classList.add('hidden'); }
    else { preview.classList.add('hidden'); }
};

window.salvarEdicao = async () => {
    const id               = document.getElementById('edit-id').value;
    const novoNome         = document.getElementById('edit-nome').value.trim();
    const novoPreco        = parseFloat(document.getElementById('edit-preco').value);
    const novaImagem       = document.getElementById('edit-imagem').value.trim();       // NOVO
    const novosIngredientes = document.getElementById('edit-ingredientes').value.trim(); // NOVO

    if (!novoNome || isNaN(novoPreco)) return alert("Dados inválidos!");

    try {
        await db.collection('cardapio').doc(id).update({
            nome: novoNome, preco: novoPreco,
            imagem: novaImagem, ingredientes: novosIngredientes // NOVO
        });
        fecharModalEdicao();
        mostrarToast("✨ Produto atualizado!", "green");
    } catch (err) {
        alert("Erro ao salvar alterações.");
    }
};

// Preview da imagem no formulário de adição
window.previewImagemAdicao = () => {
    const url = document.getElementById('add-imagem').value.trim();
    const preview = document.getElementById('add-img-preview');
    if (url) {
        preview.src = url;
        preview.classList.remove('hidden');
        preview.onerror = () => preview.classList.add('hidden');
    } else {
        preview.classList.add('hidden');
    }
};
// ─── Adicionar Produto ───────────────────────────────────────────────────────
window.adicionarProduto = async () => {
    const nome        = document.getElementById('add-nome').value.trim();
    const preco       = parseFloat(document.getElementById('add-preco').value);
    const categoria   = document.getElementById('add-categoria').value;
    const imagem      = document.getElementById('add-imagem').value.trim();       // NOVO
    const ingredientes = document.getElementById('add-ingredientes').value.trim(); // NOVO

    if (!nome || isNaN(preco) || preco <= 0) return alert("⚠️ Preencha nome e preço válidos!");

    const btn = document.querySelector('button[onclick="adicionarProduto()"]');
    btn.innerHTML = '<i class="fas fa-circle-notch fa-spin mr-1"></i> Salvando...';
    btn.disabled = true;

    try {
        await db.collection('cardapio').add({ nome, preco, categoria, imagem, ingredientes }); // NOVO: inclui imagem e ingredientes
        document.getElementById('add-nome').value = '';
        document.getElementById('add-preco').value = '';
        document.getElementById('add-imagem').value = '';
        document.getElementById('add-ingredientes').value = '';
        document.getElementById('add-img-preview').classList.add('hidden');
        mostrarToast('✅ Produto adicionado!', 'green');
    } catch (err) {
        alert("❌ Erro ao salvar. Verifique sua conexão.");
    } finally {
        btn.innerHTML = '<i class="fas fa-plus mr-1"></i> ADICIONAR';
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
    mesasCache = mesas; // espelhado globalmente para impressão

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
                    <div class="flex gap-2">
                        <button onclick="imprimirComanda('${numMesa}')"
                                class="flex-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold py-3 rounded-xl transition-colors flex items-center justify-center gap-2 border border-blue-200">
                            <i class="fas fa-print"></i> Imprimir Comanda
                        </button>
                        <button onclick="fecharMesa('${numMesa}')"
                                class="flex-1 bg-gray-800 hover:bg-gray-900 text-white font-bold py-3 rounded-xl transition-colors flex items-center justify-center gap-2">
                            <i class="fas fa-check-circle"></i> Fechar Mesa ${numMesa}
                        </button>
                    </div>
                </div>
            </div>`;
    });

    totalGeralEl.innerText = ``;  // gerenciado pelo listener do caixa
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
        // Busca apenas pela mesa — filtragem do status feita em JS
        // (evita exigência de índice composto no Firestore com operador !=)
        const snapshot = await db.collection('pedidos')
            .where('mesa', '==', mesa)
            .get();

        const batch = db.batch();
        let count = 0;
        snapshot.forEach(doc => {
            if (doc.data().status !== 'fechado') {
                batch.update(doc.ref, {
                    status: 'fechado',
                    fechadoEm: firebase.firestore.FieldValue.serverTimestamp()
                });
                count++;
            }
        });

        if (count === 0) {
            mostrarToast(`ℹ️ Nenhum pedido aberto na Mesa ${mesa}.`, 'gray');
            return;
        }

        await batch.commit();
        mostrarToast(`✅ Mesa ${mesa} fechada! (${count} pedido(s))`, 'green');
    } catch (err) {
        console.error("Erro ao fechar mesa:", err);
        alert("❌ Erro ao fechar mesa. Verifique o console.");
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
//  CAIXA — Listener acumulado do turno
// ══════════════════════════════════════════════════════════════════════════════
function iniciarListenerCaixa() {
    // Escuta TODOS os pedidos sem filtro de status para evitar índice composto.
    // Filtragem feita em JS: só considera pedidos que NÃO foram encerrados num fechamento de caixa.
    unsubscribeCaixa = db.collection('pedidos')
        .onSnapshot(snapshot => {
            let totalCaixa    = 0;
            let totalPedidos  = 0;
            let totalItens    = 0;
            const mesasAtivas   = new Set();
            const mesasFechadas = new Set();

            snapshot.forEach(doc => {
                const p = doc.data();
                // Ignora pedidos que já foram contabilizados em fechamentos anteriores
                if (p.turnoFechado === true) return;

                const valorPedido = (p.itens || []).reduce((acc, i) => acc + (i.preco * i.quantidade), 0);
                totalCaixa   += valorPedido;
                totalPedidos += 1;
                totalItens   += (p.itens || []).reduce((acc, i) => acc + i.quantidade, 0);

                if (p.status === 'fechado') {
                    mesasFechadas.add(p.mesa);
                } else {
                    mesasAtivas.add(p.mesa);
                    mesasFechadas.delete(p.mesa); // mesa reaberta não conta como fechada
                }
            });

            // Atualiza os cards da dashboard
            document.getElementById('total-geral-caixa').textContent    = `R$ ${totalCaixa.toFixed(2)}`;
            document.getElementById('caixa-mesas-ativas').textContent    = mesasAtivas.size;
            document.getElementById('caixa-mesas-fechadas').textContent  = mesasFechadas.size;
            document.getElementById('caixa-total-pedidos').textContent   = totalPedidos;
            document.getElementById('caixa-total-itens').textContent     = totalItens;
        });
}

// ─── Fechar Caixa — gera relatório .txt e marca pedidos do turno ──────────────
window.fecharCaixa = async () => {
    if (!confirm('Fechar o caixa do turno? Um relatório .TXT será gerado e o total será zerado.')) return;

    try {
        // Busca todos os pedidos do turno atual (turnoFechado != true)
        const snapshot = await db.collection('pedidos').get();

        const pedidosDoTurno = [];
        snapshot.forEach(doc => {
            const p = { id: doc.id, ...doc.data() };
            if (p.turnoFechado !== true) pedidosDoTurno.push(p);
        });

        if (pedidosDoTurno.length === 0) {
            mostrarToast('ℹ️ Nenhum movimento neste turno.', 'gray');
            return;
        }

        // ── Gerar relatório TXT ──────────────────────────────────────────────
        const agora         = new Date();
        const dataFormatada = agora.toLocaleDateString('pt-BR');
        const horaFormatada = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        const linha  = '='.repeat(44);
        const traço  = '-'.repeat(44);
        const pad    = (str, len) => String(str).padEnd(len);
        const money  = (val) => `R$ ${parseFloat(val).toFixed(2)}`;
        const linhaItem = (desc, val) => {
            const v = money(val);
            return `  ${desc}${'.'.repeat(Math.max(2, 44 - 2 - desc.length - v.length))}${v}`;
        };

        // Agrupando por mesa
        const mesas = {};
        let totalGeral = 0;
        let totalPedidosCount = 0;
        let totalItensCount = 0;

        pedidosDoTurno.forEach(p => {
            if (!mesas[p.mesa]) mesas[p.mesa] = { pedidos: [], total: 0 };
            const val = (p.itens || []).reduce((acc, i) => acc + (i.preco * i.quantidade), 0);
            mesas[p.mesa].pedidos.push({ ...p, totalPedido: val });
            mesas[p.mesa].total += val;
            totalGeral += val;
            totalPedidosCount++;
            totalItensCount += (p.itens || []).reduce((acc, i) => acc + i.quantidade, 0);
        });

        let txt = '';
        txt += `${linha}\n`;
        txt += `        ADM FOOD — FECHAMENTO DE CAIXA\n`;
        txt += `${linha}\n`;
        txt += `Data    : ${dataFormatada}   Hora: ${horaFormatada}\n`;
        txt += `Pedidos : ${totalPedidosCount}   Itens: ${totalItensCount}   Mesas: ${Object.keys(mesas).length}\n`;
        txt += `${traço}\n\n`;

        Object.keys(mesas).sort((a,b) => parseInt(a)-parseInt(b)).forEach(numMesa => {
            const dm = mesas[numMesa];
            txt += `MESA ${numMesa}\n`;
            txt += `${traço}\n`;
            dm.pedidos.forEach((p, idx) => {
                const statusLabel = { pendente:'Pendente', preparando:'Preparando', pronto:'Pronto', fechado:'Fechado' }[p.status] || p.status;
                txt += `  Pedido #${idx+1}  ·  ${p.data || ''}  ·  ${statusLabel}\n`;
                (p.itens || []).forEach(i => {
                    txt += `${linhaItem(`${i.quantidade}x ${i.nome}`, i.preco * i.quantidade)}\n`;
                });
                if (p.obs) txt += `  Obs: ${p.obs}\n`;
                txt += `  ${'-'.repeat(40)}\n`;
                txt += `${linhaItem('  Subtotal', p.totalPedido)}\n\n`;
            });
            txt += `${linhaItem(`TOTAL MESA ${numMesa}`, dm.total)}\n`;
            txt += `${traço}\n\n`;
        });

        txt += `${linha}\n`;
        txt += `${linhaItem('TOTAL GERAL DO TURNO', totalGeral)}\n`;
        txt += `${linha}\n\n`;
        txt += `  Fechamento realizado em ${dataFormatada} às ${horaFormatada}\n`;
        txt += `  © 2025 Guilherme Fernandes de Lima\n`;
        txt += `${linha}\n`;

        // Download do .txt
        const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
        const url  = URL.createObjectURL(blob);
        const a    = document.createElement('a');
        a.href     = url;
        a.download = `fechamento-caixa-${dataFormatada.replace(/\//g,'-')}-${horaFormatada.replace(':','-')}.txt`;
        a.click();
        URL.revokeObjectURL(url);

        // ── Marcar pedidos do turno como encerrados no Firestore ─────────────
        const batch = db.batch();
        pedidosDoTurno.forEach(p => {
            batch.update(db.collection('pedidos').doc(p.id), { turnoFechado: true });
        });
        await batch.commit();

        document.getElementById('caixa-turno-label').textContent = `Turno fechado às ${horaFormatada}`;
        mostrarToast(`✅ Caixa fechado! Relatório gerado.`, 'green');

    } catch (err) {
        console.error('Erro ao fechar caixa:', err);
        alert('❌ Erro ao fechar caixa. Verifique o console.');
    }
};

// ══════════════════════════════════════════════════════════════════════════════
//  IMPRESSÃO DE COMANDA — Gera arquivo .txt detalhado
// ══════════════════════════════════════════════════════════════════════════════
window.imprimirComanda = (numMesa) => {
    const dados = mesasCache[numMesa];
    if (!dados) return alert("Dados da mesa não encontrados.");

    const agora = new Date();
    const dataFormatada = agora.toLocaleDateString('pt-BR');
    const horaFormatada = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    const linha  = '='.repeat(40);
    const traço  = '-'.repeat(40);

    // Função auxiliar para alinhar texto e preço na mesma linha
    const linhaItem = (desc, valor) => {
        const maxDesc = 28;
        const valorStr = `R$ ${parseFloat(valor).toFixed(2)}`;
        const espacos  = Math.max(1, 40 - desc.length - valorStr.length);
        return `  ${desc}${'.'.repeat(espacos)}${valorStr}`;
    };

    let txt = '';
    txt += `${linha}\n`;
    txt += `         ADM FOOD — COMANDA\n`;
    txt += `${linha}\n`;
    txt += `Mesa   : ${numMesa}\n`;
    txt += `Data   : ${dataFormatada}   Hora: ${horaFormatada}\n`;
    txt += `${traço}\n\n`;

    dados.pedidos.forEach((pedido, idx) => {
        const statusLabel = {
            pendente:   'Pendente',
            preparando: 'Preparando',
            pronto:     'Pronto',
            fechado:    'Fechado',
        }[pedido.status] || pedido.status;

        txt += `PEDIDO #${idx + 1}`;
        if (pedido.data) txt += `  ·  ${pedido.data}`;
        txt += `  ·  ${statusLabel}\n`;
        txt += `${traço}\n`;

        pedido.itens.forEach(item => {
            const subtotalItem = item.preco * item.quantidade;
            const desc = `${item.quantidade}x ${item.nome}`;
            txt += `${linhaItem(desc, subtotalItem)}\n`;
        });

        if (pedido.obs) {
            txt += `\n  Obs: ${pedido.obs}\n`;
        }

        txt += `\n  Subtotal pedido${'.'.repeat(16)}R$ ${pedido.totalPedido.toFixed(2)}\n`;
        txt += `\n`;
    });

    txt += `${linha}\n`;
    txt += `TOTAL DA MESA ${numMesa}`.padEnd(28) + `R$ ${dados.total.toFixed(2)}\n`;
    txt += `${linha}\n\n`;
    txt += `  Obrigado pela preferência!\n`;
    txt += `  © 2025 Guilherme Fernandes de Lima\n`;
    txt += `${linha}\n`;

    // Faz o download do arquivo .txt
    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `comanda-mesa-${numMesa}-${dataFormatada.replace(/\//g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);

    mostrarToast(`🖨️ Comanda da Mesa ${numMesa} gerada!`, 'green');
};

// ══════════════════════════════════════════════════════════════════════════════
//  NOTIFICAÇÕES — Solicitações de conta em tempo real
// ══════════════════════════════════════════════════════════════════════════════
let notifAnteriorIds = new Set(); // controla quais já foram vistas para disparar som/toast

function iniciarListenerNotificacoes() {
    unsubscribeNotificacoes = db.collection('notificacoes')
        .where('tipo', '==', 'conta')
        .where('lida', '==', false)
        .onSnapshot(snapshot => {
            const badge = document.getElementById('badge-notif');
            const lista = document.getElementById('lista-notificacoes');
            const total = snapshot.size;

            // Badge
            if (total > 0) {
                badge.textContent = total;
                badge.classList.remove('hidden');
                badge.classList.add('badge-pulse');
                setTimeout(() => badge.classList.remove('badge-pulse'), 2500);
            } else {
                badge.classList.add('hidden');
            }

            // Toast para cada notificação nova que chegou agora
            snapshot.forEach(doc => {
                if (!notifAnteriorIds.has(doc.id)) {
                    const p = doc.data();
                    mostrarToastNotif(p.mesa, doc.id);
                }
            });

            // Atualiza set de ids vistos
            notifAnteriorIds = new Set(snapshot.docs.map(d => d.id));

            // Renderiza lista no painel
            if (total === 0) {
                lista.innerHTML = '<p class="text-center text-gray-400 text-sm italic py-8">Nenhuma notificação</p>';
                return;
            }

            lista.innerHTML = '';
            snapshot.forEach(doc => {
                const p    = doc.data();
                const hora = p.timestamp?.toDate
                    ? p.timestamp.toDate().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
                    : '--:--';

                lista.innerHTML += `
                <div class="notif-card flex items-start gap-3 px-4 py-3 hover:bg-gray-50 transition-colors">
                    <div class="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <i class="fas fa-file-invoice-dollar text-green-600 text-sm"></i>
                    </div>
                    <div class="flex-1 min-w-0">
                        <p class="font-bold text-gray-800 text-sm">Mesa ${p.mesa} pediu a conta</p>
                        <p class="text-xs text-gray-400 mt-0.5">Solicitado às ${hora}</p>
                    </div>
                    <button onclick="dispensarNotificacao('${doc.id}')"
                            class="flex-shrink-0 text-gray-300 hover:text-red-400 transition-colors p-1 mt-0.5"
                            title="Dispensar">
                        <i class="fas fa-times text-xs"></i>
                    </button>
                </div>`;
            });
        }, err => {
            // Firestore pode exigir índice composto para where+orderBy — cria automaticamente
            console.warn('Listener notificações:', err.message);
        });
}

// Fecha painel ao clicar fora — definido no admin.html (inline script)
// togglePainelNotificacoes — definido no admin.html (inline script)
// dispensarTodasNotificacoes — definido no admin.html (inline script)

function mostrarToastNotif(mesa, id) {
    // Som de alerta (beep via Web Audio API — sem arquivo externo)
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        [0, 120].forEach(delay => {
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.connect(g); g.connect(ctx.destination);
            o.frequency.value = 880;
            o.type = 'sine';
            g.gain.setValueAtTime(0.3, ctx.currentTime + delay / 1000);
            g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay / 1000 + 0.3);
            o.start(ctx.currentTime + delay / 1000);
            o.stop(ctx.currentTime + delay / 1000 + 0.3);
        });
    } catch (_) {}

    // Toast visual
    const toast = document.createElement('div');
    toast.className = 'fixed top-20 right-4 z-[999] bg-white border-l-4 border-green-500 rounded-2xl shadow-2xl p-4 flex items-center gap-4 min-w-[280px] transition-all';
    toast.innerHTML = `
        <div class="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
            <i class="fas fa-file-invoice-dollar text-green-600"></i>
        </div>
        <div class="flex-1">
            <p class="font-black text-gray-800">Mesa ${mesa}</p>
            <p class="text-sm text-gray-500">Está solicitando a conta!</p>
        </div>
        <button onclick="dispensarNotificacao('${id}'); this.closest('div[class*=fixed]').remove()"
                class="text-gray-300 hover:text-red-400 transition-colors p-1">
            <i class="fas fa-times"></i>
        </button>`;
    document.body.appendChild(toast);
    // Auto-remove após 8 segundos
    setTimeout(() => { if (toast.parentNode) toast.remove(); }, 8000);
}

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

// Adicione isso ao final do seu arquivo admin.js
window.importarExcel = async () => {
    const input = document.getElementById('input-excel');
    const file = input.files[0];

    if (!file) {
        alert("Por favor, selecione um arquivo Excel primeiro!");
        return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            
            // Converte para JSON
            const listaProdutos = XLSX.utils.sheet_to_json(worksheet);

            if (listaProdutos.length === 0) {
                alert("A planilha parece estar vazia.");
                return;
            }

            // Usando Firestore (db) que já está definido no seu admin.js
            let importados = 0;
            const batch = db.batch(); 

            listaProdutos.forEach(item => {
                if (item.nome && item.preco) {
                    const novoDocRef = db.collection('cardapio').doc();
                    batch.set(novoDocRef, {
                        nome: String(item.nome),
                        preco: parseFloat(item.preco),
                        categoria: String(item.categoria || 'entradas').toLowerCase(),
                        ingredientes: String(item.ingredientes || ''),
                        imagem: String(item.imagem || '')
                    });
                    importados++;
                }
            });

            await batch.commit();
            
            // Tenta usar a sua função de toast, se falhar usa alert
            if(typeof mostrarToast === 'function'){
                mostrarToast(`🚀 ${importados} produtos importados!`, 'green');
            } else {
                alert(`${importados} produtos importados com sucesso!`);
            }
            
            input.value = ''; 
            
        } catch (err) {
            console.error("Erro na importação:", err);
            alert("Erro ao processar o arquivo. Verifique o console.");
        }
    };

    reader.readAsArrayBuffer(file);
};