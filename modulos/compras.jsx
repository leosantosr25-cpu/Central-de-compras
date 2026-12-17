const { useState, useEffect, useMemo } = React;
const {
    CB, Icon, NavBtn, DesktopNavBtn, CardInd,
    fmtLocal, hojeISO, normalizar, slug, dinheiro,
    comprimirImagem, calcularDiasParaVencer, chamarGeminiJSON
} = window;

const INITIAL_CATEGORIES = [
    'Arroz e grãos', 'Massas', 'Mercearia', 'Biscoitos e snacks', 'Carnes', 'Frutas',
    'Verduras e legumes', 'Laticínios', 'Bebidas', 'Padaria', 'Congelados', 'Enlatados',
    'Temperos', 'Produtos de limpeza', 'Higiene pessoal', 'Produtos para casa', 'Outros'
];

const INITIAL_ESTABLISHMENTS = [
    'Supermercado Tatico',
    'Supermercado Pro Brazilian',
    'Supermercado Assaí Independência',
    'Supermercado Costa Atacadão',
    'Outro'
];

const CATALOGO = {
    'Arroz e grãos': [
        ['Arroz branco 5kg', 'pacote', 1, 1], ['Arroz integral 1kg', 'pacote', 1, 1], ['Feijão carioca 1kg', 'pacote', 2, 1],
        ['Feijão preto 1kg', 'pacote', 1, 1], ['Lentilha 500g', 'pacote', 1, 1], ['Grão-de-bico 500g', 'pacote', 1, 1],
        ['Aveia em flocos 200g', 'pacote', 1, 1], ['Farinha de mandioca 500g', 'pacote', 1, 1], ['Fubá 1kg', 'pacote', 1, 1],
        ['Milho de pipoca 500g', 'pacote', 1, 1], ['Granola 800g', 'pacote', 1, 1]
    ],
    'Massas': [
        ['Macarrão espaguete 500g', 'pacote', 3, 2], ['Macarrão parafuso 500g', 'pacote', 2, 1], ['Macarrão penne 500g', 'pacote', 2, 1],
        ['Miojo (macarrão instantâneo)', 'unidade', 5, 3], ['Massa de lasanha 500g', 'pacote', 1, 1], ['Macarrão cabelo de anjo 500g', 'pacote', 1, 1]
    ],
    'Mercearia': [
        ['Açúcar refinado 1kg', 'pacote', 2, 1], ['Sal refinado 1kg', 'pacote', 1, 1], ['Óleo de soja 900ml', 'unidade', 2, 1],
        ['Azeite de oliva 500ml', 'unidade', 1, 1], ['Vinagre 750ml', 'unidade', 1, 1], ['Farinha de trigo 1kg', 'pacote', 2, 1],
        ['Amido de milho 200g', 'unidade', 1, 1], ['Fermento em pó', 'unidade', 1, 1], ['Leite condensado', 'unidade', 2, 1],
        ['Creme de leite', 'unidade', 2, 1], ['Achocolatado em pó 400g', 'unidade', 1, 1], ['Mel 280g', 'unidade', 1, 1],
        ['Maionese 500g', 'unidade', 1, 1], ['Ketchup 400g', 'unidade', 1, 1], ['Mostarda 200g', 'unidade', 1, 1],
        ['Molho shoyu 150ml', 'unidade', 1, 1], ['Extrato de tomate', 'unidade', 2, 1], ['Molho de tomate sachê 340g', 'unidade', 3, 2],
        ['Doce de leite', 'unidade', 1, 1], ['Geleia', 'unidade', 1, 1], ['Gelatina em pó', 'unidade', 2, 1]
    ],
    'Biscoitos e snacks': [
        ['Bolacha recheada', 'pacote', 3, 1], ['Bolacha água e sal', 'pacote', 2, 1], ['Bolacha maisena', 'pacote', 2, 1],
        ['Cream cracker', 'pacote', 2, 1], ['Salgadinho de milho', 'pacote', 2, 1], ['Pipoca de micro-ondas', 'pacote', 3, 1],
        ['Chocolate em barra', 'unidade', 2, 1], ['Barra de cereal', 'unidade', 6, 2], ['Wafer', 'pacote', 2, 1],
        ['Biscoito de polvilho', 'pacote', 1, 1], ['Torrada', 'pacote', 1, 1]
    ],
    'Carnes': [
        ['Peito de frango', 'kg', 3, 1], ['Coxa e sobrecoxa', 'kg', 2, 1], ['Carne moída', 'kg', 2, 1],
        ['Bife (patinho)', 'kg', 1, 1], ['Linguiça toscana', 'kg', 1, 1], ['Salsicha', 'kg', 1, 1],
        ['Bacon', 'pacote', 1, 1], ['Filé de peixe', 'kg', 1, 1]
    ],
    'Frutas': [
        ['Banana', 'kg', 2, 1], ['Maçã', 'kg', 1, 1], ['Laranja', 'kg', 2, 1], ['Limão', 'kg', 1, 1],
        ['Mamão', 'unidade', 1, 1], ['Uva', 'kg', 1, 1], ['Abacaxi', 'unidade', 1, 1], ['Manga', 'kg', 1, 1], ['Abacate', 'unidade', 1, 1]
    ],
    'Verduras e legumes': [
        ['Tomate', 'kg', 1, 1], ['Cebola', 'kg', 1, 1], ['Alho (cabeça)', 'unidade', 3, 1], ['Batata', 'kg', 2, 1],
        ['Cenoura', 'kg', 1, 1], ['Alface', 'unidade', 1, 1], ['Cheiro-verde', 'maço', 1, 1], ['Pimentão', 'unidade', 2, 1],
        ['Abobrinha', 'kg', 1, 1], ['Brócolis', 'unidade', 1, 1], ['Mandioca', 'kg', 1, 1], ['Chuchu', 'kg', 1, 1],
        ['Couve', 'maço', 1, 1], ['Beterraba', 'kg', 1, 1]
    ],
    'Laticínios': [
        ['Leite integral 1L', 'unidade', 12, 4], ['Leite em pó 400g', 'unidade', 1, 1], ['Ovos (dúzia)', 'dúzia', 2, 1],
        ['Manteiga 200g', 'unidade', 1, 1], ['Margarina 500g', 'unidade', 1, 1], ['Queijo mussarela fatiado 200g', 'pacote', 2, 1],
        ['Presunto fatiado 200g', 'pacote', 2, 1], ['Requeijão cremoso', 'unidade', 1, 1], ['Iogurte', 'unidade', 6, 2],
        ['Queijo ralado', 'unidade', 1, 1], ['Cream cheese', 'unidade', 1, 1]
    ],
    'Bebidas': [
        ['Água mineral 1,5L', 'unidade', 6, 2], ['Refrigerante 2L', 'unidade', 2, 1], ['Suco de caixinha 1L', 'unidade', 3, 1],
        ['Suco em pó', 'unidade', 4, 2], ['Café torrado 500g', 'pacote', 2, 1], ['Chá (caixa)', 'caixa', 1, 1],
        ['Cerveja (lata)', 'unidade', 12, 0], ['Água de coco', 'unidade', 2, 0]
    ],
    'Padaria': [
        ['Pão de forma', 'pacote', 2, 1], ['Pão francês', 'unidade', 10, 0], ['Pão de hambúrguer', 'pacote', 1, 0],
        ['Pão de cachorro-quente', 'pacote', 1, 0], ['Bolo pronto', 'unidade', 1, 0], ['Goma de tapioca 500g', 'pacote', 1, 1]
    ],
    'Congelados': [
        ['Pão de queijo 400g', 'pacote', 2, 1], ['Hambúrguer', 'caixa', 1, 1], ['Nuggets', 'pacote', 1, 1],
        ['Pizza congelada', 'unidade', 2, 0], ['Polpa de fruta', 'pacote', 4, 1], ['Sorvete 2L', 'unidade', 1, 0],
        ['Legumes congelados', 'pacote', 2, 1], ['Batata palito congelada', 'pacote', 1, 0], ['Lasanha congelada', 'unidade', 1, 0]
    ],
    'Enlatados': [
        ['Milho verde (lata)', 'lata', 3, 1], ['Ervilha (lata)', 'lata', 2, 1], ['Atum (lata)', 'lata', 3, 1],
        ['Sardinha (lata)', 'lata', 3, 1], ['Seleta de legumes (lata)', 'lata', 1, 0], ['Palmito', 'unidade', 1, 0],
        ['Azeitona', 'unidade', 1, 0], ['Pêssego em calda', 'lata', 1, 0]
    ],
    'Temperos': [
        ['Pimenta-do-reino', 'unidade', 1, 1], ['Orégano', 'unidade', 1, 1], ['Colorau', 'unidade', 1, 1],
        ['Cominho', 'unidade', 1, 1], ['Louro', 'unidade', 1, 1], ['Tempero completo', 'unidade', 1, 1],
        ['Caldo de galinha', 'caixa', 2, 1], ['Caldo de carne', 'caixa', 1, 1], ['Páprica', 'unidade', 1, 0],
        ['Canela', 'unidade', 1, 0]
    ],
    'Produtos de limpeza': [
        ['Detergente líquido 500ml', 'unidade', 4, 2], ['Sabão em pó', 'caixa', 1, 1], ['Sabão em barra', 'pacote', 1, 1],
        ['Amaciante', 'unidade', 1, 1], ['Água sanitária', 'unidade', 2, 1], ['Desinfetante', 'unidade', 2, 1],
        ['Limpador multiuso', 'unidade', 1, 1], ['Esponja de cozinha', 'unidade', 3, 1], ['Saco de lixo', 'pacote', 2, 1],
        ['Álcool 70%', 'unidade', 1, 1], ['Desengordurante', 'unidade', 1, 0], ['Pano de chão', 'unidade', 2, 0],
        ['Limpa vidros', 'unidade', 1, 0], ['Sabão líquido para roupas', 'unidade', 1, 0], ['Palha de aço', 'pacote', 1, 1],
        ['Inseticida', 'unidade', 1, 0]
    ],
    'Higiene pessoal': [
        ['Sabonete (barra)', 'unidade', 6, 3], ['Sabonete líquido', 'unidade', 1, 1], ['Shampoo', 'unidade', 1, 1],
        ['Condicionador', 'unidade', 1, 1], ['Creme dental', 'unidade', 3, 1], ['Escova de dente', 'unidade', 2, 1],
        ['Enxaguante bucal', 'unidade', 1, 0], ['Fio dental', 'unidade', 1, 1], ['Desodorante', 'unidade', 2, 1],
        ['Papel higiênico (pacote)', 'pacote', 2, 1], ['Absorvente', 'pacote', 2, 1], ['Algodão', 'pacote', 1, 0],
        ['Cotonete', 'caixa', 1, 0], ['Lâmina de barbear', 'pacote', 1, 0], ['Hidratante corporal', 'unidade', 1, 0],
        ['Protetor solar', 'unidade', 1, 0]
    ],
    'Produtos para casa': [
        ['Papel toalha', 'pacote', 2, 1], ['Guardanapo', 'pacote', 2, 1], ['Filtro de café', 'caixa', 1, 1],
        ['Papel alumínio', 'unidade', 1, 1], ['Filme PVC', 'unidade', 1, 1], ['Pilha AA', 'pacote', 1, 0],
        ['Lâmpada LED', 'unidade', 2, 0], ['Fósforo', 'pacote', 1, 1], ['Vela', 'pacote', 1, 0],
        ['Saco para freezer', 'caixa', 1, 0], ['Papel manteiga', 'unidade', 1, 0], ['Palito de dente', 'caixa', 1, 0]
    ],
    'Outros': [
        ['Ração para pet', 'kg', 1, 1], ['Areia para gato', 'unidade', 1, 1]
    ]
};

const LOCAIS_ESTOQUE = [
    { id: 'geladeira', label: 'Geladeira', icon: '🧊', badgeCls: 'bg-sky-100 text-sky-800 border-sky-200' },
    { id: 'freezer',   label: 'Freezer',   icon: '❄️', badgeCls: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
    { id: 'frutas',    label: 'Frutas',     icon: '🍎', badgeCls: 'bg-rose-100 text-rose-800 border-rose-200' },
    { id: 'despensa',  label: 'Despensa',   icon: '🗄️', badgeCls: 'bg-amber-100 text-amber-800 border-amber-200' },
    { id: 'higiene',   label: 'Higiene',    icon: '🧴', badgeCls: 'bg-teal-100 text-teal-800 border-teal-200' }
];

// Migração de IDs antigos → novos
const MIGRAR_LOCAL = {
    'Itens no congelador': 'freezer',
    'Itens no armário': 'despensa',
    'Itens de higiene': 'higiene'
};

const LINKS_MERCADOS = {
    'Supermercado Tatico': 'https://taticobaratotododia.com.br/gyn/tabloide/',
    'Supermercado Pro Brazilian': 'https://www.probrazilian.com.br/ofertas',
    'Supermercado Assaí Independência': 'https://www.assai.com.br/ofertas/goias/assai-independencia',
    'Supermercado Costa Atacadão': 'https://costaatacadao.com.br/ofertas/'
};

function inferirLocalCategoria(categoria) {
    const c = normalizar(categoria);
    if (c.includes('congelad') || c.includes('carne')) return 'freezer';
    if (c.includes('fruta')) return 'frutas';
    if (c.includes('laticinio') || c.includes('bebida') || c.includes('verdura') || c.includes('legume')) return 'geladeira';
    if (c.includes('higiene') || c.includes('limpeza')) return 'higiene';
    return 'despensa';
}

function obterLocalEstoque(prod, lote) {
    let loc = (lote && lote.local_estoque) || (prod && prod.local_estoque);
    if (loc && MIGRAR_LOCAL[loc]) loc = MIGRAR_LOCAL[loc];
    if (loc && String(loc).trim()) return String(loc).trim();
    return inferirLocalCategoria(prod && prod.category);
}

function obterTodosLocais(produtosComEstoque) {
    const mapa = new Map(LOCAIS_ESTOQUE.map(l => [l.id, l]));
    (produtosComEstoque || []).forEach(p => {
        const loc = obterLocalEstoque(p, null);
        if (loc && !mapa.has(loc)) {
            mapa.set(loc, { id: loc, label: loc, icon: '🏷️', badgeCls: 'bg-purple-100 text-purple-800 border-purple-200' });
        }
        (p.lotes || []).forEach(l => {
            const ll = obterLocalEstoque(p, l);
            if (ll && !mapa.has(ll)) {
                mapa.set(ll, { id: ll, label: ll, icon: '🏷️', badgeCls: 'bg-purple-100 text-purple-800 border-purple-200' });
            }
        });
    });
    return Array.from(mapa.values());
}

function gerarOpsBaixaLotes(prod, qtd) {
    let restante = Number(qtd) || 0;
    const ops = [];
    const ordenados = [...(prod.lotes || [])].sort((a, b) => (a.expiration_date || '9999').localeCompare(b.expiration_date || '9999'));
    for (const lote of ordenados) {
        if (restante <= 0) break;
        const q = Number(lote.quantity);
        if (q <= restante) {
            restante = Number((restante - q).toFixed(3));
            ops.push({ type: 'delete', col: 'product_expiration', id: lote.id });
        } else {
            ops.push({ type: 'set', col: 'product_expiration', id: lote.id, data: { quantity: Number((q - restante).toFixed(3)) } });
            restante = 0;
        }
    }
    return ops;
}

function calcularPrecoNormalizado(nome, preco, pesoPorUnidadeG, unit) {
    const p = Number(preco);
    if (!(p > 0)) return null;
    const m = String(nome || '').match(/(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)\b/i);
    let gramasOuMl = 0;
    let tipo = 'kg';
    if (m) {
        const num = parseFloat(m[1].replace(',', '.'));
        const un = m[2].toLowerCase();
        if (un === 'kg') { gramasOuMl = num * 1000; tipo = 'kg'; }
        else if (un === 'g') { gramasOuMl = num; tipo = 'kg'; }
        else if (un === 'l') { gramasOuMl = num * 1000; tipo = 'L'; }
        else if (un === 'ml') { gramasOuMl = num; tipo = 'L'; }
    } else if (Number(pesoPorUnidadeG) > 0) {
        gramasOuMl = Number(pesoPorUnidadeG);
        const uNorm = normalizar(unit || '');
        tipo = (uNorm === 'l' || uNorm === 'litro' || uNorm === 'litros' || uNorm === 'ml') ? 'L' : 'kg';
    }
    if (!(gramasOuMl > 0)) return null;
    const valorPorUnidadeBase = p / (gramasOuMl / 1000);
    return { valor: valorPorUnidadeBase, unidade: tipo, texto: `R$ ${dinheiro(valorPorUnidadeBase)}/${tipo}` };
}

const MONITOR_STOP = new Set(['de', 'da', 'do', 'com', 'sem', 'para', 'em', 'e', 'a', 'o', 'un', 'und', 'unidade', 'pacote', 'pct', 'kg', 'g', 'l', 'ml', 'lata', 'caixa']);
function tokensNome(s) {
    return normalizar(s)
        .replace(/(\d)\s+(kg|g|ml|l)\b/g, '$1$2')
        .split(/[^a-z0-9]+/)
        .filter(t => t && !MONITOR_STOP.has(t));
}

function acharProdutoDaOferta(nomeOferta, produtos) {
    const tOf = tokensNome(nomeOferta);
    const setOf = new Set(tOf);
    let melhor = null, melhorN = 0;
    for (const p of produtos) {
        const tp = tokensNome(p.name);
        if (tp.length === 0 || !tp.every(t => setOf.has(t))) continue;
        if (tp.length / Math.max(tOf.length, 1) < 0.4) continue;
        if (tp.length > melhorN) { melhor = p; melhorN = tp.length; }
    }
    return melhor;
}

function ehOfertaVigente(item) {
    if (!item) return false;
    if (item.expired) return false;
    const hoje = hojeISO();
    if (item.validade && /^\d{4}-\d{2}-\d{2}$/.test(item.validade) && item.validade < hoje) return false;
    const dataRef = item.data || item.date;
    if (dataRef) {
        const d = calcularDiasParaVencer(dataRef);
        if (d !== null && d < -7) return false;
    }
    return true;
}

const COLECOES_BACKUP = [
    ['produtos', 'products'],
    ['lotesValidade', 'product_expiration'],
    ['compras', 'purchases'],
    ['historicoPrecos', 'price_history'],
    ['consumos', 'consumption'],
    ['listaCompras', 'shopping_list'],
    ['receitasPessoais', 'receitas_pessoais']
];

function ModuloCompras({ user, mostrarToast, executar, sair, subAbaInicial }) {
    const [loading, setLoading] = useState(true);
    const [syncStatus, setSyncStatus] = useState('conectando');
    const [erroNuvem, setErroNuvem] = useState('');

    const [produtos, setProdutos] = useState([]);
    const [compras, setCompras] = useState([]);
    const [lotesValidade, setLotesValidade] = useState([]);
    const [historicoPrecos, setHistoricoPrecos] = useState([]);
    const [consumos, setConsumos] = useState([]);
    const [listaCompras, setListaCompras] = useState([]);
    const [receitasPessoais, setReceitasPessoais] = useState([]);

    const [abaAtiva, setAbaAtiva] = useState('inicio');
    useEffect(() => {
        if (subAbaInicial && subAbaInicial.aba) setAbaAtiva(subAbaInicial.aba);
    }, [subAbaInicial]);
    const [ofertasSiteAtivas, setOfertasSiteAtivas] = useState([]);
    const [modalProduto, setModalProduto] = useState(null);
    const [modalCatalogo, setModalCatalogo] = useState(false);
    const [modalCompra, setModalCompra] = useState(null); // null, true (nova compra), 'nf' (cupom), ou objeto (editar)
    const [modalConsumo, setModalConsumo] = useState(null);
    const [modalBaixaChat, setModalBaixaChat] = useState(false);
    const [modalDetalheCompra, setModalDetalheCompra] = useState(null);
    const [modalBuscaGlobal, setModalBuscaGlobal] = useState(false);
    const [modalConfig, setModalConfig] = useState(false);
    const [fotoAmpliada, setFotoAmpliada] = useState(null);

    const uid = user ? user.uid : null;

    useEffect(() => {
        if (!uid) return;
        setLoading(true);
        setSyncStatus('sincronizando');
        setErroNuvem('');
        const carregados = new Set();
        const marcar = (nome) => {
            carregados.add(nome);
            if (carregados.size === 6) { setLoading(false); setSyncStatus('online'); }
        };
        const falha = (err) => {
            console.error(err);
            setSyncStatus('erro');
            setErroNuvem(err && err.code === 'permission-denied'
                ? 'Este e-mail não tem permissão para acessar os dados. Confira as regras do Firestore.'
                : 'Erro de sincronização: ' + ((err && err.message) || 'desconhecido'));
            setLoading(false);
        };
        const assinar = (nome, setter, ordenar) => CB.subscribeCollection(nome, (d) => {
            setter(ordenar ? d.sort(ordenar) : d);
            marcar(nome);
        }, falha);

        const unsubs = [
            assinar('products', setProdutos, (a, b) => (a.name || '').localeCompare(b.name || '')),
            assinar('purchases', setCompras, (a, b) => (b.purchase_date || '').localeCompare(a.purchase_date || '')),
            assinar('product_expiration', setLotesValidade, (a, b) => (a.expiration_date || '9999').localeCompare(b.expiration_date || '9999')),
            assinar('price_history', setHistoricoPrecos, (a, b) => (b.date || '').localeCompare(a.date || '')),
            assinar('consumption', setConsumos, (a, b) => (b.consumed_at || '').localeCompare(a.consumed_at || '')),
            assinar('shopping_list', setListaCompras, null),
            CB.subscribeCollection('receitas_pessoais', (d) => {
                setReceitasPessoais(d.sort((a, b) => (a.nome || '').localeCompare(b.nome || '')));
            }, (err) => console.warn('Erro receitas_pessoais:', err)),
            CB.subscribeCollection('settings', (docs) => {
                const ia = docs.find(x => x.id === 'ia');
                if (ia && ia.gemini_key && !localStorage.getItem('gemini_api_key')) {
                    localStorage.setItem('gemini_api_key', ia.gemini_key);
                }
            }, () => {})
        ];
        return () => unsubs.forEach(u => u());
    }, [uid]);

    const produtosComEstoque = useMemo(() => {
        return produtos.map(p => {
            const lotes = lotesValidade.filter(l => l.product_id === p.id);
            const stockTotal = Number(lotes.reduce((acc, l) => acc + Number(l.quantity || 0), 0).toFixed(3));
            return { ...p, stockTotal, lotes };
        });
    }, [produtos, lotesValidade]);

    const itensAbaixoMinimo = useMemo(() => {
        return produtosComEstoque.filter(p => p.essencial && p.stockTotal <= Number(p.minimum_stock || 0));
    }, [produtosComEstoque]);

    const pendentesLista = useMemo(() => {
        const manuais = listaCompras.filter(l => !l.purchased).length;
        const sugeridosNovos = itensAbaixoMinimo.filter(p => !listaCompras.some(l => !l.purchased && l.product_id === p.id)).length;
        return manuais + sugeridosNovos;
    }, [listaCompras, itensAbaixoMinimo]);

    const metricasGasto = useMemo(() => {
        const agora = new Date();
        const hojeZero = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
        const inicioSemana = new Date(hojeZero);
        inicioSemana.setDate(hojeZero.getDate() - 6);
        let semana = 0, mes = 0;
        compras.forEach(c => {
            if (!c.purchase_date) return;
            const [y, m, d] = c.purchase_date.split('-').map(Number);
            const dt = new Date(y, m - 1, d);
            const val = Number(c.total || 0);
            if (dt >= inicioSemana && dt <= agora) semana += val;
            if (dt.getMonth() === agora.getMonth() && dt.getFullYear() === agora.getFullYear()) mes += val;
        });
        return { semana, mes };
    }, [compras]);

    const ofertasEncontradas = useMemo(() => {
        return produtos.map(p => {
            const histValido = historicoPrecos.filter(h => h.product_id === p.id && Number(h.price) > 0 && (!h.from_site || ehOfertaVigente(h)));
            const histTodos = historicoPrecos.filter(h => h.product_id === p.id && Number(h.price) > 0);
            if (histValido.length === 0 || histTodos.length < 2) return null;
            const precos = histTodos.map(h => Number(h.price));
            const media = precos.reduce((a, b) => a + b, 0) / precos.length;
            const menor = Math.min(...precos);
            const atualReg = histValido[0];
            const precoAtual = Number(atualReg.price);
            if (precoAtual < media) {
                const estabelecimento = atualReg.source || 'Supermercado';
                return {
                    ...p,
                    brand: atualReg.brand || p.brand || '',
                    precoAtual, media, menor,
                    desconto: ((media - precoAtual) / media) * 100,
                    economia: media - precoAtual,
                    estabelecimento,
                    dataPreco: atualReg.date,
                    link: atualReg.link || LINKS_MERCADOS[estabelecimento] || ''
                };
            }
            return null;
        }).filter(Boolean).sort((a, b) => b.desconto - a.desconto);
    }, [produtos, historicoPrecos]);

    const estimativaProximaSemana = useMemo(() => {
        let total = 0, itensBase = 0;
        itensAbaixoMinimo.forEach(p => {
            const hist = historicoPrecos.find(h => h.product_id === p.id && Number(h.price) > 0);
            if (hist) {
                const qtd = Math.max(Number(p.default_quantity || 1), Number(p.minimum_stock || 1) - p.stockTotal);
                total += Number(hist.price) * (qtd > 0 ? qtd : 1);
                itensBase++;
            }
        });
        return { total, itensBase };
    }, [itensAbaixoMinimo, historicoPrecos]);

    const baixarDosLotes = async (prod, qtd) => {
        let restante = qtd;
        const ordenados = [...prod.lotes].sort((a, b) => (a.expiration_date || '9999').localeCompare(b.expiration_date || '9999'));
        for (const lote of ordenados) {
            if (restante <= 0) break;
            const q = Number(lote.quantity);
            if (q <= restante) {
                restante = Number((restante - q).toFixed(3));
                await CB.removeDoc('product_expiration', lote.id);
            } else {
                await CB.saveDoc('product_expiration', lote.id, { quantity: Number((q - restante).toFixed(3)) });
                restante = 0;
            }
        }
    };

    const ajustarEstoqueRapido = (prod, delta) => executar(async () => {
        if (delta < 0) {
            const qtd = Math.abs(delta);
            if (prod.stockTotal < qtd) { mostrarToast('Estoque insuficiente.', 'erro'); return; }
            await baixarDosLotes(prod, qtd);
            await CB.saveDoc('consumption', `cons_${Date.now()}`, {
                product_id: prod.id, product_name: prod.name, quantity: qtd,
                consumed_at: new Date().toISOString(), notes: 'Consumo rápido (-1)'
            });
            mostrarToast(`-1 ${prod.unit} de ${prod.name}`);
        } else {
            const semData = prod.lotes.find(l => !l.expiration_date);
            if (semData) {
                await CB.saveDoc('product_expiration', semData.id, { quantity: Number((Number(semData.quantity) + delta).toFixed(3)) });
            } else {
                await CB.saveDoc('product_expiration', `lote_${Date.now()}`, {
                    product_id: prod.id, quantity: delta, expiration_date: '',
                    local_estoque: obterLocalEstoque(prod, null)
                });
            }
            mostrarToast(`+1 ${prod.unit} em ${prod.name}`);
        }
    });

    const excluirProduto = async (prod) => {
        if (!confirm(`Excluir "${prod.name}"? O estoque e os itens da lista ligados a ele também serão removidos.`)) return;
        await executar(async () => {
            for (const l of lotesValidade.filter(x => x.product_id === prod.id)) await CB.removeDoc('product_expiration', l.id);
            for (const l of listaCompras.filter(x => x.product_id === prod.id)) await CB.removeDoc('shopping_list', l.id);
            await CB.removeDoc('products', prod.id);
            mostrarToast('Produto excluído.');
        });
    };

    const excluirCompra = async (compra) => {
        if (!confirm('Excluir esta compra? O que restar em estoque dela e os preços registrados nela serão removidos.')) return;
        await executar(async () => {
            for (const l of lotesValidade.filter(x => x.purchase_id === compra.id)) await CB.removeDoc('product_expiration', l.id);
            for (const h of historicoPrecos.filter(x => x.purchase_id === compra.id)) await CB.removeDoc('price_history', h.id);
            await CB.removeDoc('purchases', compra.id);
            setModalDetalheCompra(null);
            mostrarToast('Compra excluída.');
        });
    };

    const adicionarDoCatalogo = async (itens, jaTenho) => {
        await executar(async () => {
            await Promise.all(itens.map(async (it) => {
                const id = `cat_${slug(it.nome)}`;
                const localCat = inferirLocalCategoria(it.categoria);
                await CB.saveDoc('products', id, {
                    name: it.nome, category: it.categoria, brand: '', unit: it.unidade,
                    default_quantity: it.qtd, minimum_stock: it.min, default_price: 0,
                    local_estoque: localCat, image_url: '', notes: '', is_demo: false
                });
                if (jaTenho) {
                    await CB.saveDoc('product_expiration', `lote_${id}_ini`, {
                        product_id: id, quantity: it.qtd, expiration_date: '',
                        local_estoque: localCat, is_demo: false
                    });
                }
            }));
            mostrarToast(`${itens.length} produto(s) adicionado(s)!`);
            setModalCatalogo(false);
        }, 'Erro ao adicionar itens do catálogo.');
    };

    if (erroNuvem) {
        return (
            <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
                <div className="bg-white rounded-3xl shadow-lg p-8 max-w-sm w-full text-center space-y-4 border border-rose-200">
                    <h1 className="text-lg font-bold text-rose-700">Não foi possível sincronizar</h1>
                    <p className="text-xs text-slate-600">{erroNuvem}</p>
                    {user.email && <p className="text-[11px] text-slate-400">Conectado como {user.email}</p>}
                    <button onClick={() => CB.signOut()} className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 py-3 rounded-xl text-sm font-bold">Sair e trocar de conta</button>
                    <button onClick={() => window.location.reload()} className="w-full text-xs text-violet-700 font-bold">Tentar novamente</button>
                </div>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6">
                <div className="w-12 h-12 border-4 border-violet-600 border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-sm font-bold text-slate-700">Conectando à Central de Compras...</p>
                <p className="text-xs text-slate-400 mt-1">Sincronizando dados</p>
            </div>
        );
    }

    const modoLocal = CB.mode === 'local';
    const saudacao = (() => { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; })();

    const TITULOS_ABAS = {
        inicio: 'Painel da Casa', estoque: 'Estoque & Despensa', compras: 'Histórico de Compras',
        lista: 'Lista de Compras', comparativo: 'Onde Compensa', receitas: 'Receitas da Casa',
        ofertas: 'Ofertas Vigentes', monitor: 'Sites dos Mercados', ru: 'Cardápio RU',
        precos: 'Histórico de Preços', gastos: 'Controle de Gastos', relatorios: 'Relatórios'
    };


    return (
        <div className="min-h-screen pb-28 md:pb-10 md:pl-[264px]">

            {/* Sidebar Lateral Soft UI (Desktop) */}
            <aside className="hidden md:flex fixed top-4 bottom-4 left-4 w-[236px] z-40 rounded-[28px] neu-sidebar text-slate-700 p-4 flex-col justify-between overflow-y-auto no-scrollbar">
                <div>
                    <div className="flex flex-col items-center text-center pt-2 pb-4 border-b border-slate-300/60">
                        <div className="w-16 h-16 rounded-full neu-icon-btn flex items-center justify-center mb-2.5">
                            <div className="w-11 h-11 rounded-full neu-pill-lime flex items-center justify-center">
                                <Icon name="home" className="w-5 h-5" />
                            </div>
                        </div>
                        <p className="text-sm font-bold text-slate-800 tracking-tight">{saudacao}!</p>
                        <p className="text-[11px] text-slate-500 truncate max-w-full px-2">
                            {modoLocal ? 'Armazenamento Local' : (user.email || 'Nuvem Sincronizada')}
                        </p>
                        <span className={`mt-2 text-[10px] px-2.5 py-0.5 rounded-full font-semibold ${modoLocal ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                            {modoLocal ? '💾 Modo local' : '☁️ Nuvem ativa'}
                        </span>
                    </div>

                    <nav className="mt-4 space-y-1">
                        <DesktopNavBtn ativo={abaAtiva === 'inicio'} onClick={() => setAbaAtiva('inicio')} icon="home" label="Painel Geral" />
                        <DesktopNavBtn ativo={abaAtiva === 'estoque'} onClick={() => setAbaAtiva('estoque')} icon="layers" label="Estoque" />
                        <DesktopNavBtn ativo={abaAtiva === 'lista'} onClick={() => setAbaAtiva('lista')} icon="list-checks" label="Lista de Compras" badge={pendentesLista} />
                        <DesktopNavBtn ativo={abaAtiva === 'compras'} onClick={() => setAbaAtiva('compras')} icon="shopping-bag" label="Compras & Notas" />
                        <DesktopNavBtn ativo={abaAtiva === 'comparativo'} onClick={() => setAbaAtiva('comparativo')} icon="scale" label="Onde Compensa" />
                        <DesktopNavBtn ativo={abaAtiva === 'ofertas'} onClick={() => setAbaAtiva('ofertas')} icon="tag" label="Ofertas" />
                        <DesktopNavBtn ativo={abaAtiva === 'gastos'} onClick={() => setAbaAtiva('gastos')} icon="wallet" label="Gastos" />
                        <DesktopNavBtn ativo={abaAtiva === 'precos'} onClick={() => setAbaAtiva('precos')} icon="trending-up" label="Preços" />
                        <DesktopNavBtn ativo={abaAtiva === 'receitas'} onClick={() => setAbaAtiva('receitas')} icon="chef-hat" label="Receitas" />
                        <DesktopNavBtn ativo={abaAtiva === 'monitor'} onClick={() => setAbaAtiva('monitor')} icon="globe" label="Mercados" />
                        <DesktopNavBtn ativo={abaAtiva === 'ru'} onClick={() => setAbaAtiva('ru')} icon="utensils" label="Cardápio RU" />
                        <DesktopNavBtn ativo={abaAtiva === 'relatorios'} onClick={() => setAbaAtiva('relatorios')} icon="bar-chart-3" label="Relatórios" />
                    </nav>
                </div>

                <div className="mt-4 rounded-2xl neu-inset p-3.5 text-center space-y-2.5">
                    <div className="w-9 h-9 mx-auto rounded-xl neu-icon-btn flex items-center justify-center text-slate-700">
                        <Icon name="file-text" className="w-4 h-4" />
                    </div>
                    <div>
                        <p className="text-xs font-bold text-slate-800">Registro Rápido</p>
                        <p className="text-[10px] text-slate-500">Lance cupom fiscal ou nova compra</p>
                    </div>
                    <button onClick={() => setModalCompra(true)} className="w-full py-2 rounded-full text-xs font-bold neu-pill-lime transition">
                        + Nova Compra
                    </button>
                </div>
            </aside>

            {/* Barra Superior Compacta (Mobile) */}
            <header className="md:hidden px-4 pt-4 pb-2 flex justify-between items-center">
                <div className="min-w-0">
                    <h1 className="text-base font-bold text-slate-800 truncate">{TITULOS_ABAS[abaAtiva] || 'Central da Casa'}</h1>
                    <p className="text-[11px] text-slate-500">{modoLocal ? '💾 Modo local' : '☁️ Nuvem ativa'}</p>
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={() => setModalBuscaGlobal(true)} className="neu-icon-btn p-2.5 rounded-full text-slate-700" title="Pesquisa global"><Icon name="search" className="w-4 h-4" /></button>
                    <button onClick={() => setModalConfig(true)} className="neu-icon-btn p-2.5 rounded-full text-slate-700" title="Configurações e backup"><Icon name="settings" className="w-4 h-4" /></button>
                    {!modoLocal && (
                        <button onClick={sair} className="neu-icon-btn p-2.5 rounded-full text-slate-700" title="Sair"><Icon name="log-out" className="w-4 h-4" /></button>
                    )}
                    <button onClick={() => setModalCompra(true)} className="neu-pill-lime px-3.5 py-2 rounded-full text-xs font-bold">+ Compra</button>
                </div>
            </header>

            <main className="max-w-6xl mx-auto px-4 md:px-7 py-4 md:py-6">
                {/* Topbar Soft UI (Desktop) */}
                <div className="hidden md:flex items-center justify-between gap-4 mb-6">
                    <h1 className="text-2xl font-bold text-slate-800 tracking-tight">{TITULOS_ABAS[abaAtiva] || 'Dashboard'}</h1>

                    <button
                        onClick={() => setModalBuscaGlobal(true)}
                        className="neu-inset flex-1 max-w-md px-4 py-2.5 rounded-full flex items-center gap-2.5 text-xs text-slate-500 hover:text-slate-700 transition text-left"
                    >
                        <Icon name="search" className="w-4 h-4 text-slate-400" />
                        <span>Pesquisar produtos, marcas ou preços...</span>
                    </button>

                    <div className="flex items-center gap-2.5">
                        <button onClick={() => setAbaAtiva('estoque')} className="neu-icon-btn relative w-10 h-10 rounded-full flex items-center justify-center text-slate-700" title="Alertas de estoque">
                            <Icon name="alert-triangle" className="w-4 h-4" />
                            {itensAbaixoMinimo.length > 0 && (
                                <span className="absolute -top-1 -right-1 bg-amber-600 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center shadow">
                                    {itensAbaixoMinimo.length}
                                </span>
                            )}
                        </button>
                        <button onClick={() => setModalConfig(true)} className="neu-icon-btn w-10 h-10 rounded-full flex items-center justify-center text-slate-700" title="Configurações e Backup">
                            <Icon name="settings" className="w-4 h-4" />
                        </button>
                        {!modoLocal && (
                            <button onClick={sair} className="neu-icon-btn w-10 h-10 rounded-full flex items-center justify-center text-slate-700" title="Sair da conta">
                                <Icon name="log-out" className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </div>

                {abaAtiva === 'inicio' && (
                    <Dashboard
                        saudacao={saudacao}
                        compras={compras}
                        produtosComEstoque={produtosComEstoque}
                        itensAbaixoMinimo={itensAbaixoMinimo}
                        metricasGasto={metricasGasto}
                        estimativaProximaSemana={estimativaProximaSemana}
                        ofertas={ofertasEncontradas}
                        pendentesLista={pendentesLista}
                        setAbaAtiva={setAbaAtiva}
                        onNovaCompra={() => setModalCompra(true)}
                        onNovoProduto={() => setModalProduto(true)}
                        onConsumir={(p) => setModalConsumo(p)}
                        onFotoAmpliada={setFotoAmpliada}
                    />
                )}
                {abaAtiva === 'estoque' && (
                    <EstoqueView
                        produtosComEstoque={produtosComEstoque}
                        onConsumir={(p) => setModalConsumo(p)}
                        onBaixaChat={() => setModalBaixaChat(true)}
                        onAjusteRapido={ajustarEstoqueRapido}
                        onNovoProduto={() => setModalProduto(true)}
                        onCatalogo={() => setModalCatalogo(true)}
                        onEditarProduto={(p) => setModalProduto(p)}
                        onExcluirProduto={excluirProduto}
                        onAdicionarLote={(prodId, qtd, validade, localEstoque) => executar(async () => {
                            await CB.saveDoc('product_expiration', `lote_${Date.now()}`, {
                                product_id: prodId, quantity: Number(qtd), expiration_date: validade || '',
                                local_estoque: localEstoque || 'despensa'
                            });
                            mostrarToast('Lote adicionado ao estoque!');
                        })}
                        onAlterarLocalProduto={(prod, novoLocal) => executar(async () => {
                            const ops = [{ type: 'set', col: 'products', id: prod.id, data: { local_estoque: novoLocal } }];
                            prod.lotes.forEach(l => ops.push({ type: 'set', col: 'product_expiration', id: l.id, data: { local_estoque: novoLocal } }));
                            await CB.batchOps(ops);
                            mostrarToast(`Movido para ${LOCAIS_ESTOQUE.find(x => x.id === novoLocal)?.label || novoLocal}!`);
                        })}
                        onToggleEssencial={(prod) => executar(async () => {
                            const novoVal = !prod.essencial;
                            await CB.saveDoc('products', prod.id, { essencial: novoVal });
                            mostrarToast(novoVal ? `${prod.name} marcado como essencial ⭐` : `${prod.name} desmarcado`);
                        })}
                        onDescartarVencido={async (lote, prod) => {
                            if (!confirm(`Descartar ${lote.quantity} ${prod.unit} de ${prod.name}?`)) return;
                            await executar(async () => {
                                await CB.batchOps([
                                    { type: 'delete', col: 'product_expiration', id: lote.id },
                                    { type: 'set', col: 'consumption', id: `desc_${Date.now()}`, data: {
                                        product_id: prod.id, product_name: prod.name, quantity: Number(lote.quantity),
                                        consumed_at: new Date().toISOString(), notes: 'Descarte por vencimento'
                                    } }
                                ]);
                                mostrarToast('Item vencido descartado.');
                            });
                        }}
                        onFotoAmpliada={setFotoAmpliada}
                    />
                )}
                {abaAtiva === 'compras' && (
                    <ComprasView compras={compras} onNovaCompra={() => setModalCompra(true)} onUploadNF={() => setModalCompra('nf')} onVerDetalhes={(c) => setModalDetalheCompra(c)} />
                )}
                {abaAtiva === 'lista' && (
                    <ListaComprasView
                        listaCompras={listaCompras}
                        produtos={produtos}
                        historicoPrecos={historicoPrecos}
                        itensAbaixoMinimo={itensAbaixoMinimo}
                        onComprar={() => setModalCompra(true)}
                        onComparar={() => setAbaAtiva('comparativo')}
                        executar={executar}
                        mostrarToast={mostrarToast}
                    />
                )}
                {abaAtiva === 'comparativo' && (
                    <ComparativoMercadosView
                        listaCompras={listaCompras}
                        produtos={produtos}
                        historicoPrecos={historicoPrecos}
                        ofertasSiteAtivas={ofertasSiteAtivas}
                        establishments={INITIAL_ESTABLISHMENTS}
                        setAbaAtiva={setAbaAtiva}
                        onUploadNF={() => setModalCompra('nf')}
                        executar={executar}
                        mostrarToast={mostrarToast}
                    />
                )}
                {abaAtiva === 'receitas' && (
                    <ReceitasView
                        produtosComEstoque={produtosComEstoque}
                        receitasPessoais={receitasPessoais}
                        listaCompras={listaCompras}
                        executar={executar}
                        mostrarToast={mostrarToast}
                    />
                )}
                {abaAtiva === 'ofertas' && (
                    <OfertasView
                        ofertas={ofertasEncontradas}
                        ofertasSiteAtivas={ofertasSiteAtivas}
                        produtos={produtos}
                        onFotoAmpliada={setFotoAmpliada}
                    />
                )}
                <MonitorOfertas
                    visivel={abaAtiva === 'monitor'}
                    produtos={produtos}
                    historicoPrecos={historicoPrecos}
                    onOfertasAtualizadas={setOfertasSiteAtivas}
                    executar={executar}
                    mostrarToast={mostrarToast}
                />
                {abaAtiva === 'ru' && <CardapioRUView executar={executar} mostrarToast={mostrarToast} />}
                {abaAtiva === 'precos' && <PrecosView historicoPrecos={historicoPrecos} />}
                {abaAtiva === 'gastos' && <GastosView compras={compras} metricasGasto={metricasGasto} estimativaProximaSemana={estimativaProximaSemana} />}
                {abaAtiva === 'relatorios' && <RelatoriosView produtosComEstoque={produtosComEstoque} consumos={consumos} />}
            </main>

            {(abaAtiva === 'estoque' || abaAtiva === 'inicio') && (
                <button
                    onClick={() => setModalBaixaChat(true)}
                    className="fixed bottom-24 md:bottom-6 right-4 z-30 bg-violet-700 hover:bg-violet-600 text-white px-4 py-3 rounded-full shadow-lg flex items-center gap-2 transition hover:scale-105 active:scale-95"
                    title="Registrar consumo por voz ou texto"
                >
                    <Icon name="mic" className="w-4 h-4" />
                    <span className="text-xs font-bold hidden sm:inline">Registrar Consumo</span>
                </button>
            )}

            <nav className="fixed bottom-3 left-3 right-3 neu-mobile-nav rounded-[26px] py-2 px-1 z-30 md:hidden overflow-x-auto no-scrollbar">
                <div className="flex justify-around items-center min-w-max px-2 space-x-1">
                    <NavBtn ativo={abaAtiva === 'inicio'} onClick={() => setAbaAtiva('inicio')} icon="home" label="Início" />
                    <NavBtn ativo={abaAtiva === 'estoque'} onClick={() => setAbaAtiva('estoque')} icon="layers" label="Estoque" />
                    <NavBtn ativo={abaAtiva === 'compras'} onClick={() => setAbaAtiva('compras')} icon="shopping-bag" label="Compras" />
                    <NavBtn ativo={abaAtiva === 'lista'} onClick={() => setAbaAtiva('lista')} icon="list-checks" label="Lista" badge={pendentesLista} />
                    <NavBtn ativo={abaAtiva === 'comparativo'} onClick={() => setAbaAtiva('comparativo')} icon="scale" label="Compensa" />
                    <NavBtn ativo={abaAtiva === 'receitas'} onClick={() => setAbaAtiva('receitas')} icon="chef-hat" label="Receitas" />
                    <NavBtn ativo={abaAtiva === 'ofertas'} onClick={() => setAbaAtiva('ofertas')} icon="tag" label="Ofertas" />
                    <NavBtn ativo={abaAtiva === 'monitor'} onClick={() => setAbaAtiva('monitor')} icon="globe" label="Sites" />
                    <NavBtn ativo={abaAtiva === 'ru'} onClick={() => setAbaAtiva('ru')} icon="utensils" label="RU" />
                    <NavBtn ativo={abaAtiva === 'precos'} onClick={() => setAbaAtiva('precos')} icon="trending-up" label="Preços" />
                    <NavBtn ativo={abaAtiva === 'gastos'} onClick={() => setAbaAtiva('gastos')} icon="wallet" label="Gastos" />
                    <NavBtn ativo={abaAtiva === 'relatorios'} onClick={() => setAbaAtiva('relatorios')} icon="bar-chart-3" label="Relatórios" />
                </div>
            </nav>

            {modalCompra && (
                <ModalCompra
                    compraParaEditar={modalCompra && typeof modalCompra === 'object' ? modalCompra : null}
                    focoNF={modalCompra === 'nf'}
                    produtos={produtos}
                    lotesValidade={lotesValidade}
                    historicoPrecos={historicoPrecos}
                    listaCompras={listaCompras}
                    establishments={INITIAL_ESTABLISHMENTS}
                    onClose={() => setModalCompra(null)}
                    onSalvo={() => {
                        const editando = modalCompra && typeof modalCompra === 'object';
                        setModalCompra(null);
                        mostrarToast(editando ? 'Compra atualizada com sucesso!' : 'Compra salva e estoque atualizado!');
                    }}
                    onNovoProduto={() => setModalProduto(true)}
                    onCatalogo={() => setModalCatalogo(true)}
                    mostrarToast={mostrarToast}
                />
            )}

            {modalBaixaChat && (
                <ModalBaixaChat
                    produtosComEstoque={produtosComEstoque}
                    onClose={() => setModalBaixaChat(false)}
                    executar={executar}
                    mostrarToast={mostrarToast}
                />
            )}

            {modalConsumo && (
                <ModalConsumo
                    produto={modalConsumo}
                    baixarDosLotes={baixarDosLotes}
                    onClose={() => setModalConsumo(null)}
                    onSalvo={() => { setModalConsumo(null); mostrarToast('Consumo registrado!'); }}
                    mostrarToast={mostrarToast}
                />
            )}

            {modalDetalheCompra && (
                <ModalDetalheCompra
                    compra={modalDetalheCompra}
                    onClose={() => setModalDetalheCompra(null)}
                    onExcluir={() => excluirCompra(modalDetalheCompra)}
                    onEditar={(c) => {
                        setModalDetalheCompra(null);
                        setModalCompra(c);
                    }}
                    onFotoAmpliada={setFotoAmpliada}
                />
            )}

            {modalBuscaGlobal && (
                <ModalBuscaGlobal produtosComEstoque={produtosComEstoque} historicoPrecos={historicoPrecos} onClose={() => setModalBuscaGlobal(false)} />
            )}

            {modalConfig && (
                <ModalConfig
                    user={user}
                    modoLocal={modoLocal}
                    dados={{ produtos, lotesValidade, compras, historicoPrecos, consumos, listaCompras, receitasPessoais }}
                    onClose={() => setModalConfig(false)}
                    mostrarToast={mostrarToast}
                />
            )}

            {modalProduto !== null && (
                <ModalProduto
                    produto={typeof modalProduto === 'object' ? modalProduto : null}
                    produtosComEstoque={produtosComEstoque}
                    categories={INITIAL_CATEGORIES}
                    onClose={() => setModalProduto(null)}
                    onSalvo={() => { setModalProduto(null); mostrarToast('Produto salvo!'); }}
                    mostrarToast={mostrarToast}
                />
            )}

            {modalCatalogo && (
                <ModalCatalogo produtos={produtos} onClose={() => setModalCatalogo(false)} onAdicionar={adicionarDoCatalogo} />
            )}

            {fotoAmpliada && (
                <div onClick={() => setFotoAmpliada(null)} className="fixed inset-0 bg-black/80 flex items-center justify-center z-[70] p-4 cursor-pointer">
                    <div className="max-w-md w-full bg-white p-3 rounded-3xl shadow-2xl">
                        <img src={fotoAmpliada.url} alt={fotoAmpliada.nome} className="w-full h-auto rounded-2xl object-contain max-h-[75vh]" />
                        <p className="text-center text-xs font-bold text-slate-700 mt-2">{fotoAmpliada.nome}</p>
                    </div>
                </div>
            )}
        </div>
    );
}

function Dashboard({ saudacao, compras = [], produtosComEstoque, itensAbaixoMinimo, metricasGasto, estimativaProximaSemana, ofertas, pendentesLista, setAbaAtiva, onNovaCompra, onNovoProduto, onConsumir, onFotoAmpliada }) {
    const qtdAcabando = itensAbaixoMinimo.filter(p => p.stockTotal > 0).length;
    const qtdAcabados = itensAbaixoMinimo.filter(p => p.stockTotal <= 0).length;
    const emEstoque = produtosComEstoque.filter(p => p.stockTotal > 0).length;
    const lotesProximos = produtosComEstoque.flatMap(p => p.lotes).filter(l => {
        const d = calcularDiasParaVencer(l.expiration_date);
        return d !== null && d <= 7;
    });

    // Barras dos últimos 7 dias (verde-limão = teve compra, cinza = sem compra)
    const barrasSemana = useMemo(() => {
        const nomesDia = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
        const hoje = new Date();
        const dias = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - i);
            const iso = fmtLocal(d);
            const soma = compras
                .filter(c => c.purchase_date === iso)
                .reduce((acc, c) => acc + Number(c.total || 0), 0);
            dias.push({ label: nomesDia[d.getDay()], valor: soma });
        }
        const maxVal = Math.max(...dias.map(d => d.valor), 1);
        return dias.map((d) => ({
            ...d,
            altura: d.valor > 0 ? Math.max(22, Math.round((d.valor / maxVal) * 100)) : 12,
            cor: d.valor > 0 ? 'linear-gradient(180deg, #d6f84a, #b2db12)' : 'linear-gradient(180deg, #b9bfc7, #9ea5ae)'
        }));
    }, [compras]);

    // Rosca: divisão por local do estoque
    const divisaoLocais = useMemo(() => {
        const config = [
            { id: 'despensa', label: 'Despensa', cor: '#35605e' },
            { id: 'geladeira', label: 'Geladeira', cor: '#6d8299' },
            { id: 'freezer', label: 'Freezer', cor: '#9aa8b8' },
            { id: 'higiene', label: 'Higiene & Limp.', cor: '#b4dd1a' },
            { id: 'frutas', label: 'Hortifruti', cor: '#b5754f' }
        ];
        const contagem = {};
        produtosComEstoque.forEach(p => {
            const loc = obterLocalEstoque(p, null);
            const chave = config.some(c => c.id === loc) ? loc : 'despensa';
            contagem[chave] = (contagem[chave] || 0) + 1;
        });
        const total = Math.max(produtosComEstoque.length, 1);
        let acumulado = 0;
        return config.map(c => {
            const qtd = contagem[c.id] || 0;
            const pct = Math.round((qtd / total) * 100);
            const ini = acumulado;
            acumulado += (qtd / total) * 100;
            return { ...c, qtd, pct, ini, arco: (qtd / total) * 100 };
        });
    }, [produtosComEstoque]);

    return (
        <div className="space-y-6">
            {/* Banner principal */}
            <div className="neu-banner rounded-[26px] p-6 text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-5">
                <div className="flex items-center gap-5">
                    <div className="hidden sm:flex w-16 h-16 rounded-2xl neu-pill-lime items-center justify-center shrink-0">
                        <Icon name="package" className="w-8 h-8" />
                    </div>
                    <div>
                        <h2 className="text-lg sm:text-xl font-bold tracking-tight">{saudacao}! Visão geral da despensa</h2>
                        <p className="text-xs sm:text-sm text-slate-300 mt-1">
                            <strong className="text-amber-200">{qtdAcabando} acabando</strong> • <strong className="text-rose-200">{qtdAcabados} em falta</strong> • <strong className="text-lime-200">{lotesProximos.length} vencidos ou perto de vencer</strong>
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2.5 w-full md:w-auto">
                    <button onClick={onNovoProduto} className="flex-1 md:flex-initial bg-white/10 hover:bg-white/20 border border-white/15 text-slate-100 px-4 py-2.5 rounded-full text-xs font-semibold transition flex items-center justify-center gap-1.5">
                        <Icon name="plus" className="w-4 h-4" />
                        <span>Produto</span>
                    </button>
                    <button onClick={onNovaCompra} className="flex-1 md:flex-initial neu-pill-lime px-5 py-2.5 rounded-full text-xs font-bold transition flex items-center justify-center gap-1.5">
                        <Icon name="shopping-cart" className="w-4 h-4" />
                        <span>Nova Compra</span>
                    </button>
                </div>
            </div>

            {/* Cards de indicadores */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <CardInd
                    titulo="Em Estoque"
                    valor={emEstoque}
                    sub={`de ${produtosComEstoque.length} itens cadastrados`}
                    icone="package"
                    tom="linear-gradient(145deg, #d9f65c, #bfe621)"
                    onClick={() => setAbaAtiva('estoque')}
                />
                <CardInd
                    titulo="Lista Pendente"
                    valor={pendentesLista}
                    sub={`${qtdAcabando + qtdAcabados} abaixo do mínimo`}
                    icone="list-checks"
                    tom="linear-gradient(145deg, #f1f5f9, #dfe5eb)"
                    onClick={() => setAbaAtiva('lista')}
                />
                <CardInd
                    titulo="Gasto no Mês"
                    valor={`R$ ${dinheiro(metricasGasto.mes)}`}
                    sub={`7 dias: R$ ${dinheiro(metricasGasto.semana)}`}
                    icone="wallet"
                    tom="linear-gradient(145deg, #f1f5f9, #dfe5eb)"
                    onClick={() => setAbaAtiva('gastos')}
                />
                <CardInd
                    titulo="Validade & Alertas"
                    valor={lotesProximos.length}
                    sub={`${ofertas.length} ofertas detectadas`}
                    icone="clock"
                    tom="linear-gradient(145deg, #f1f5f9, #dfe5eb)"
                    onClick={() => setAbaAtiva('estoque')}
                />
            </div>

            {/* Gráficos: barras + rosca */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="neu-card rounded-[26px] p-5 flex flex-col justify-between">
                    <div className="flex justify-between items-center mb-4">
                        <div>
                            <h3 className="text-sm font-bold text-slate-800">Movimentação de Compras</h3>
                            <p className="text-[11px] text-slate-500">Últimos 7 dias • Previsão: {estimativaProximaSemana.itensBase > 0 ? `R$ ${dinheiro(estimativaProximaSemana.total)}` : '—'}</p>
                        </div>
                        <button onClick={() => setAbaAtiva('gastos')} className="neu-icon-btn px-3 py-1 rounded-full text-[11px] font-semibold text-slate-700">
                            Esta Semana
                        </button>
                    </div>
                    <div className="grid grid-cols-7 gap-3 items-end h-40 pt-4 px-2">
                        {barrasSemana.map((b, i) => (
                            <div key={i} className="flex flex-col items-center h-full justify-end gap-2" title={`R$ ${dinheiro(b.valor)}`}>
                                <div className="w-full max-w-[28px] h-28 rounded-full neu-inset p-1 flex items-end">
                                    <div
                                        style={{ height: `${b.altura}%`, background: b.cor }}
                                        className="w-full rounded-full shadow-md transition-all duration-300"
                                    />
                                </div>
                                <span className="text-[10px] font-semibold text-slate-500">{b.label}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="neu-card rounded-[26px] p-5 flex flex-col justify-between">
                    <div className="flex justify-between items-center mb-4">
                        <div>
                            <h3 className="text-sm font-bold text-slate-800">Divisão da Casa</h3>
                            <p className="text-[11px] text-slate-500">Itens por local de armazenamento</p>
                        </div>
                        <button onClick={() => setAbaAtiva('estoque')} className="neu-icon-btn px-3 py-1 rounded-full text-[11px] font-semibold text-slate-700">
                            Abrir Estoque
                        </button>
                    </div>
                    <div className="flex items-center justify-around gap-4 py-2">
                        <div className="relative w-32 h-32 shrink-0 flex items-center justify-center rounded-full neu-icon-btn p-2">
                            <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                                <circle cx="18" cy="18" r="14" fill="none" stroke="#cfd6de" strokeWidth="5.5" />
                                {divisaoLocais.map(seg => seg.arco > 0 && (
                                    <circle
                                        key={seg.id}
                                        cx="18" cy="18" r="14"
                                        fill="none"
                                        stroke={seg.cor}
                                        strokeWidth="5.5"
                                        strokeDasharray={`${(seg.arco * 0.88).toFixed(2)} 100`}
                                        strokeDashoffset={`-${(seg.ini * 0.88).toFixed(2)}`}
                                    />
                                ))}
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <span className="text-sm font-bold text-slate-800">{produtosComEstoque.length}</span>
                                <span className="text-[9px] text-slate-500">itens</span>
                            </div>
                        </div>
                        <div className="space-y-2 flex-1 max-w-[200px]">
                            {divisaoLocais.map(seg => (
                                <div key={seg.id} className="flex items-center justify-between text-xs">
                                    <span className="flex items-center gap-2 text-slate-700 font-medium">
                                        <span className="w-2.5 h-2.5 rounded-full shadow-sm" style={{ background: seg.cor }} />
                                        {seg.label}
                                    </span>
                                    <span className="font-bold text-slate-700">{seg.pct}%</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Listas inferiores: reposição + ofertas */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="neu-card rounded-[26px] p-5">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-sm font-bold text-slate-800">Atenção imediata</h3>
                        <button onClick={() => setAbaAtiva('lista')} className="neu-icon-btn px-3 py-1 rounded-full text-[11px] font-semibold text-slate-700">Ver Lista</button>
                    </div>
                    <div className="space-y-2.5">
                        {itensAbaixoMinimo.slice(0, 4).map(p => (
                            <div key={p.id} className="flex items-center justify-between p-3 rounded-2xl neu-inset">
                                <div className="flex items-center gap-3 min-w-0">
                                    {p.image_url ? (
                                        <img onClick={() => onFotoAmpliada({ url: p.image_url, nome: p.name })} src={p.image_url} alt="" className="w-10 h-10 object-cover rounded-xl cursor-pointer border border-white/60" />
                                    ) : (
                                        <div className="w-10 h-10 neu-icon-btn rounded-xl flex items-center justify-center text-slate-600">
                                            <Icon name="package" className="w-4 h-4" />
                                        </div>
                                    )}
                                    <div className="min-w-0">
                                        <p className="text-xs font-bold text-slate-800 truncate">{p.name}</p>
                                        <p className="text-[10px] text-slate-500">
                                            Atual: <strong className={p.stockTotal <= 0 ? 'text-rose-700' : 'text-amber-700'}>{p.stockTotal} {p.unit}</strong> (mín: {p.minimum_stock})
                                        </p>
                                    </div>
                                </div>
                                {p.stockTotal > 0 ? (
                                    <button onClick={() => onConsumir(p)} className="neu-icon-btn text-xs px-3 py-1.5 rounded-full font-semibold text-slate-700">Consumir</button>
                                ) : (
                                    <span className="text-[10px] font-bold bg-rose-200/70 text-rose-800 px-2.5 py-1 rounded-full whitespace-nowrap">🔴 Acabou</span>
                                )}
                            </div>
                        ))}
                        {itensAbaixoMinimo.length === 0 && <p className="text-xs text-slate-500 py-4 text-center">Nenhum item abaixo do mínimo! 🟢</p>}
                    </div>
                </div>

                <div className="neu-card rounded-[26px] p-5">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-sm font-bold text-slate-800">Melhores ofertas</h3>
                        <button onClick={() => setAbaAtiva('ofertas')} className="neu-icon-btn px-3 py-1 rounded-full text-[11px] font-semibold text-slate-700">Ver Todas</button>
                    </div>
                    <div className="space-y-2.5">
                        {ofertas.slice(0, 4).map(o => (
                            <div key={o.id} className="flex items-center justify-between p-3 rounded-2xl neu-inset">
                                <div className="min-w-0 pr-2">
                                    <p className="text-xs font-bold text-slate-800 truncate">{o.name}</p>
                                    <p className="text-[10px] text-slate-500">{o.estabelecimento} — média: <span className="line-through">R$ {dinheiro(o.media)}</span></p>
                                </div>
                                <div className="flex items-center gap-2.5 shrink-0">
                                    <div className="text-right">
                                        <span className="text-xs font-bold text-violet-800 block">R$ {dinheiro(o.precoAtual)}</span>
                                        <span className="text-[10px] font-bold text-emerald-800">-{o.desconto.toFixed(0)}%</span>
                                    </div>
                                    <button onClick={() => setAbaAtiva('comparativo')} className="w-8 h-8 rounded-full neu-pill-lime flex items-center justify-center" title="Comparar mercados">
                                        <Icon name="scale" className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                        ))}
                        {ofertas.length === 0 && <p className="text-xs text-slate-500 py-4 text-center">Registre 2 ou mais compras do mesmo item para detectar quedas de preço.</p>}
                    </div>
                </div>
            </div>
        </div>
    );
}

function EstoqueView({ produtosComEstoque, onConsumir, onBaixaChat, onAjusteRapido, onNovoProduto, onCatalogo, onEditarProduto, onExcluirProduto, onAdicionarLote, onAlterarLocalProduto, onToggleEssencial, onDescartarVencido, onFotoAmpliada }) {
    const [abaLocal, setAbaLocal] = useState('geral');
    const [filtro, setFiltro] = useState('todos');
    const [busca, setBusca] = useState('');
    const [expandidos, setExpandidos] = useState(new Set());
    const [modalLoteProd, setModalLoteProd] = useState(null);
    const [qtdLote, setQtdLote] = useState(1);
    const [validadeLote, setValidadeLote] = useState('');
    const [localLote, setLocalLote] = useState('despensa');

    const todosLocais = useMemo(() => obterTodosLocais(produtosComEstoque), [produtosComEstoque]);

    const toggleExpandir = (id) => setExpandidos(prev => {
        const next = new Set(prev);
        next.has(id) ? next.delete(id) : next.add(id);
        return next;
    });

    const contagensLocais = useMemo(() => {
        const map = { geral: produtosComEstoque.length };
        todosLocais.forEach(loc => {
            map[loc.id] = produtosComEstoque.filter(p =>
                obterLocalEstoque(p, null) === loc.id || p.lotes.some(l => obterLocalEstoque(p, l) === loc.id)
            ).length;
        });
        return map;
    }, [produtosComEstoque, todosLocais]);

    const selecionarOuCriarLocal = (valor, callback) => {
        if (valor === '__outro__') {
            const novo = (prompt('Nome do novo departamento/local:') || '').trim();
            if (novo) callback(novo);
        } else {
            callback(valor);
        }
    };

    const filtrados = produtosComEstoque.filter(p => {
        // Busca instantânea (nome + marca, ignora acento/maiúscula)
        if (busca) {
            const b = normalizar(busca);
            if (!normalizar(p.name).includes(b) && !normalizar(p.brand || '').includes(b)) return false;
        }
        // Filtro por local
        if (abaLocal !== 'geral') {
            const pertenceLocal = obterLocalEstoque(p, null) === abaLocal || p.lotes.some(l => obterLocalEstoque(p, l) === abaLocal);
            if (!pertenceLocal) return false;
        }
        // Filtro por status
        if (filtro === 'acabando') return p.stockTotal > 0 && p.stockTotal <= p.minimum_stock;
        if (filtro === 'acabou') return p.stockTotal <= 0;
        if (filtro === 'vencendo') return p.lotes.some(l => { const d = calcularDiasParaVencer(l.expiration_date); return d !== null && d <= 7; });
        if (filtro === 'essenciais') return p.essencial;
        return true;
    });

    return (
        <div className="space-y-5">
            {/* Header com ações */}
            <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div>
                        <h2 className="text-lg font-bold text-slate-800">📦 Estoque</h2>
                        <p className="text-xs text-slate-500">Cadastre, controle e organize todos os itens da casa.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {onBaixaChat && (
                            <button onClick={onBaixaChat} className="bg-indigo-100 hover:bg-indigo-200 text-indigo-800 text-xs font-bold px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5">
                                <Icon name="mic" className="w-3.5 h-3.5" />
                                <span>Baixa Voz/Texto</span>
                            </button>
                        )}
                        <button onClick={onCatalogo} className="bg-violet-100 hover:bg-violet-200 text-violet-800 text-xs font-bold px-3.5 py-2 rounded-xl transition">📋 Catálogo</button>
                        <button onClick={onNovoProduto} className="bg-violet-700 hover:bg-violet-600 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow transition flex items-center space-x-1.5">
                            <Icon name="plus" className="w-4 h-4" />
                            <span>Produto</span>
                        </button>
                    </div>
                </div>

                {/* Busca instantânea */}
                <div className="relative">
                    <span className="text-slate-400 absolute left-3.5 top-2.5"><Icon name="search" className="w-4 h-4" /></span>
                    <input type="text" placeholder="Buscar por nome ou marca..." value={busca} onChange={e => setBusca(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-10 pr-4 py-2.5 text-xs focus:ring-2 focus:ring-violet-200 focus:border-violet-400 transition" />
                    {busca && <button onClick={() => setBusca('')} className="absolute right-3.5 top-2.5 text-slate-400 hover:text-slate-600"><Icon name="x" className="w-4 h-4" /></button>}
                </div>

                {/* Filtros de status */}
                <div className="flex flex-wrap gap-1.5">
                    {[
                        ['todos', 'Todos', ''],
                        ['acabando', '🟡 Acabando', 'bg-amber-500'],
                        ['acabou', '🔴 Acabou', 'bg-rose-600'],
                        ['vencendo', '⏰ Validade', 'bg-purple-700'],
                        ['essenciais', '⭐ Essenciais', 'bg-yellow-600']
                    ].map(([key, label, activeBg]) => (
                        <button key={key} onClick={() => setFiltro(key)} className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${filtro === key ? (activeBg || 'bg-violet-700') + ' text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{label}</button>
                    ))}
                </div>

                {/* Abas de local */}
                <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
                    <button
                        onClick={() => setAbaLocal('geral')}
                        className={`px-3.5 py-2 rounded-2xl text-xs font-bold border transition ${abaLocal === 'geral' ? 'bg-violet-700 text-white border-violet-700 shadow-sm' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'}`}
                    >
                        📦 Geral ({contagensLocais.geral || 0})
                    </button>
                    {todosLocais.map(loc => (
                        <button
                            key={loc.id}
                            onClick={() => setAbaLocal(loc.id)}
                            className={`px-3.5 py-2 rounded-2xl text-xs font-bold border transition ${abaLocal === loc.id ? 'bg-violet-700 text-white border-violet-700 shadow-sm' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'}`}
                        >
                            {loc.icon} {loc.label} ({contagensLocais[loc.id] || 0})
                        </button>
                    ))}
                </div>
            </div>

            {/* Cards de itens */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filtrados.map(p => {
                    const statusBadge = p.stockTotal <= 0
                        ? { text: 'ACABOU', cls: 'bg-rose-100 text-rose-700', dot: '🔴' }
                        : p.stockTotal <= p.minimum_stock
                        ? { text: 'ACABANDO', cls: 'bg-amber-100 text-amber-800', dot: '🟡' }
                        : { text: 'OK', cls: 'bg-emerald-100 text-emerald-700', dot: '🟢' };
                    const localProd = obterLocalEstoque(p, null);
                    const locInfo = todosLocais.find(x => x.id === localProd) || LOCAIS_ESTOQUE[3];
                    const expandido = expandidos.has(p.id);
                    const diasMinValidade = p.lotes.reduce((acc, l) => {
                        const d = calcularDiasParaVencer(l.expiration_date);
                        return d === null ? acc : (acc === null ? d : Math.min(acc, d));
                    }, null);
                    const vencendoBreve = diasMinValidade !== null && diasMinValidade <= 7;

                    return (
                        <div key={p.id} className="bg-white rounded-3xl shadow-sm border border-slate-200 flex flex-col justify-between overflow-hidden">
                            {/* Cabeçalho compacto do card */}
                            <div className="p-4 pb-3">
                                <div className="flex justify-between items-start gap-2">
                                    <div className="flex items-center space-x-3 min-w-0 flex-1">
                                        {p.image_url ? (
                                            <img onClick={() => onFotoAmpliada({ url: p.image_url, nome: p.name })} src={p.image_url} alt="" className="w-11 h-11 object-cover rounded-xl border cursor-pointer shrink-0" />
                                        ) : (
                                            <div className="w-11 h-11 bg-violet-50 text-violet-500 rounded-xl flex items-center justify-center border border-violet-100 shrink-0">
                                                <Icon name="package" className="w-5 h-5" />
                                            </div>
                                        )}
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-1.5">
                                                <h4 className="text-sm font-bold text-slate-800 truncate">{p.name}</h4>
                                                <button onClick={() => onToggleEssencial(p)} className={`shrink-0 text-sm transition ${p.essencial ? 'opacity-100' : 'opacity-30 hover:opacity-60'}`} title={p.essencial ? 'Item essencial (clique para desmarcar)' : 'Marcar como essencial'}>⭐</button>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-1 mt-0.5">
                                                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${statusBadge.cls}`}>{statusBadge.dot} {statusBadge.text}</span>
                                                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${locInfo.badgeCls}`}>{locInfo.icon} {locInfo.label}</span>
                                                {vencendoBreve && (
                                                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${diasMinValidade < 0 ? 'bg-slate-800 text-white' : 'bg-rose-100 text-rose-700'}`}>
                                                        ⏰ {diasMinValidade < 0 ? 'Vencido' : diasMinValidade === 0 ? 'Vence hoje' : `Vence em ${diasMinValidade}d`}
                                                    </span>
                                                )}
                                                {p.brand && <span className="text-[10px] text-slate-400">{p.brand}</span>}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <span className="text-sm font-bold text-violet-800">{p.stockTotal}</span>
                                        <span className="text-[10px] text-slate-500 ml-0.5">{p.unit}</span>
                                        <p className="text-[10px] text-slate-400">mín: {p.minimum_stock}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Ações rápidas */}
                            <div className="flex items-center gap-1.5 px-4 pb-3">
                                <button onClick={() => onAjusteRapido(p, -1)} disabled={p.stockTotal < 1} className="bg-rose-50 hover:bg-rose-100 disabled:opacity-30 text-rose-700 px-2.5 py-1.5 rounded-lg text-xs font-bold">-1</button>
                                <button onClick={() => onAjusteRapido(p, 1)} className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-2.5 py-1.5 rounded-lg text-xs font-bold">+1</button>
                                <button onClick={() => onConsumir(p)} disabled={p.stockTotal <= 0} className="flex-1 bg-violet-700 hover:bg-violet-600 disabled:opacity-30 text-white py-1.5 rounded-lg text-xs font-bold">Consumir</button>
                                <button onClick={() => { setQtdLote(1); setValidadeLote(''); setLocalLote(localProd); setModalLoteProd(p); }} className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1.5 rounded-lg text-xs font-bold">+Lote</button>
                                <button onClick={() => toggleExpandir(p.id)} className={`bg-slate-100 hover:bg-slate-200 text-slate-600 px-2 py-1.5 rounded-lg text-xs transition ${expandido ? 'bg-violet-100 text-violet-700' : ''}`} title="Detalhes">
                                    <Icon name={expandido ? 'chevron-up' : 'chevron-down'} className="w-3.5 h-3.5" />
                                </button>
                            </div>

                            {/* Painel expandível (Progressive Disclosure) */}
                            {expandido && (
                                <div className="border-t border-slate-100 px-4 py-3 space-y-3 bg-slate-50/50">
                                    {/* Info detalhada */}
                                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
                                        <span>Categoria: <strong className="text-slate-700">{p.category}</strong></span>
                                        {Number(p.default_price) > 0 && <span>Preço padrão: <strong className="text-slate-700">R$ {dinheiro(p.default_price)}</strong></span>}
                                        {Number(p.peso_por_unidade) > 0 && <span>Peso/un: <strong className="text-slate-700">{p.peso_por_unidade}g</strong></span>}
                                        <span>Qtd padrão: <strong className="text-slate-700">{p.default_quantity} {p.unit}</strong></span>
                                    </div>

                                    {/* Mover local */}
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-semibold text-slate-500">Mover para:</span>
                                        <select
                                            value={localProd}
                                            onChange={e => selecionarOuCriarLocal(e.target.value, novoLoc => onAlterarLocalProduto(p, novoLoc))}
                                            className="text-[11px] font-bold text-violet-800 bg-white border border-slate-200 rounded-lg px-2 py-1 cursor-pointer"
                                        >
                                            {todosLocais.map(loc => <option key={loc.id} value={loc.id}>{loc.icon} {loc.label}</option>)}
                                            <option value="__outro__">+ Criar outro departamento...</option>
                                        </select>
                                    </div>

                                    {/* Lotes / validade */}
                                    {p.lotes.length > 0 && (
                                        <div className="space-y-1">
                                            <span className="text-[10px] font-bold text-slate-600 uppercase">Lotes em estoque</span>
                                            {p.lotes.map(l => {
                                                const dias = calcularDiasParaVencer(l.expiration_date);
                                                const vencido = dias !== null && dias < 0;
                                                return (
                                                    <div key={l.id} className="flex justify-between items-center p-2 bg-white rounded-lg text-xs gap-2 border border-slate-100">
                                                        <div>
                                                            <span className="font-semibold text-slate-700">{l.quantity} {p.unit}</span>
                                                            <span className="text-[10px] text-slate-500 ml-2">Val: {l.expiration_date || 'sem data'}</span>
                                                        </div>
                                                        <div className="flex items-center space-x-2">
                                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${vencido ? 'bg-slate-800 text-white' : dias !== null && dias <= 6 ? 'bg-rose-100 text-rose-700' : dias !== null && dias <= 14 ? 'bg-orange-100 text-orange-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                                                {dias !== null ? (vencido ? `⚫ ${Math.abs(dias)}d atrás` : `${dias}d`) : '🟢'}
                                                            </span>
                                                            {vencido && <button onClick={() => onDescartarVencido(l, p)} className="text-[10px] bg-rose-600 text-white px-2 py-0.5 rounded-lg font-bold">Descartar</button>}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}

                                    {/* Ações de edição */}
                                    <div className="flex gap-2 pt-1">
                                        <button onClick={() => onEditarProduto(p)} className="flex-1 text-xs text-violet-700 font-bold py-1.5 bg-violet-50 rounded-xl hover:bg-violet-100">✏️ Editar</button>
                                        <button onClick={() => onExcluirProduto(p)} className="px-3 text-xs text-rose-600 font-bold py-1.5 bg-rose-50 rounded-xl hover:bg-rose-100">Excluir</button>
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
            {filtrados.length === 0 && <p className="text-xs text-slate-400 text-center py-8">{busca ? 'Nenhum item encontrado para essa busca.' : 'Nenhum item neste agrupamento ou filtro.'}</p>}

            {/* Modal: adicionar lote */}
            {modalLoteProd && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4">
                        <h3 className="text-base font-bold text-slate-800">+ Lote: {modalLoteProd.name}</h3>
                        <div>
                            <label className="block text-xs font-semibold mb-1">Quantidade ({modalLoteProd.unit}):</label>
                            <input type="number" step="0.01" min="0.01" value={qtdLote} onChange={e => setQtdLote(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-xs" />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">Local de armazenamento:</label>
                            <select value={localLote} onChange={e => selecionarOuCriarLocal(e.target.value, setLocalLote)} className="w-full border rounded-xl px-3 py-2 text-xs bg-white">
                                {todosLocais.map(loc => <option key={loc.id} value={loc.id}>{loc.icon} {loc.label}</option>)}
                                {localLote && !todosLocais.some(x => x.id === localLote) && <option value={localLote}>🏷️ {localLote}</option>}
                                <option value="__outro__">+ Criar outro departamento...</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">Data de validade (opcional):</label>
                            <input type="date" value={validadeLote} onChange={e => setValidadeLote(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-xs" />
                        </div>
                        <div className="flex justify-end space-x-2 pt-2">
                            <button onClick={() => setModalLoteProd(null)} className="px-4 py-2 text-xs text-slate-600">Cancelar</button>
                            <button onClick={() => {
                                if (!(Number(qtdLote) > 0)) return;
                                onAdicionarLote(modalLoteProd.id, qtdLote, validadeLote, localLote);
                                setModalLoteProd(null);
                            }} className="bg-violet-700 text-white px-4 py-2 rounded-xl text-xs font-bold">Salvar lote</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function ComprasView({ compras, onNovaCompra, onUploadNF, onVerDetalhes }) {
    return (
        <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-2 bg-white p-5 rounded-3xl shadow-sm border border-slate-200">
                <div>
                    <h2 className="text-lg font-bold text-slate-800">🛒 Histórico de compras</h2>
                    <p className="text-xs text-slate-500">Notas fiscais e registros salvos.</p>
                </div>
                <div className="flex gap-2">
                    {onUploadNF && (
                        <button onClick={onUploadNF} className="bg-violet-100 hover:bg-violet-200 text-violet-800 text-xs font-bold px-3.5 py-2.5 rounded-xl transition flex items-center gap-1.5">
                            <Icon name="file-text" className="w-3.5 h-3.5" />
                            <span>Nota Fiscal (Foto/PDF)</span>
                        </button>
                    )}
                    <button onClick={onNovaCompra} className="bg-violet-700 hover:bg-violet-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow transition">+ Nova compra</button>
                </div>
            </div>
            <div className="space-y-3">
                {compras.map(c => (
                    <div key={c.id} className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 flex justify-between items-center gap-3">
                        <div>
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                                <span className="text-xs font-bold text-violet-700 bg-violet-50 px-2.5 py-1 rounded-lg">{c.purchase_date}</span>
                                <span className="text-xs font-bold text-slate-700">{c.notes || 'Supermercado'}</span>
                                {Array.isArray(c.photos) && c.photos.length > 0 && (
                                    <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">📷 {c.photos.length} foto(s)</span>
                                )}
                            </div>
                            <p className="text-xs text-slate-500">{(c.purchase_items || []).length} produto(s)</p>
                        </div>
                        <div className="flex items-center space-x-3">
                            <span className="text-sm font-bold text-slate-800">R$ {dinheiro(c.total)}</span>
                            <button onClick={() => onVerDetalhes(c)} className="bg-slate-100 hover:bg-slate-200 px-3 py-2 rounded-xl text-xs font-bold">Ver itens</button>
                        </div>
                    </div>
                ))}
                {compras.length === 0 && <p className="text-xs text-slate-400 text-center py-8">Nenhuma compra registrada ainda.</p>}
            </div>
        </div>
    );
}

function ListaComprasView({ listaCompras, produtos, historicoPrecos, itensAbaixoMinimo, onComprar, onComparar, executar, mostrarToast }) {
    const [novoItem, setNovoItem] = useState('');
    const [novoPrecoPadrao, setNovoPrecoPadrao] = useState('');

    const obterPrecoSugerido = (l) => {
        if (Number(l.default_price) > 0) return Number(l.default_price);
        const prod = l.product_id ? produtos.find(p => p.id === l.product_id) : acharProdutoDaOferta(l.product_name, produtos);
        if (prod && Number(prod.default_price) > 0) return Number(prod.default_price);
        if (prod) {
            const h = historicoPrecos.find(x => x.product_id === prod.id && Number(x.price) > 0);
            if (h) return Number(h.price);
        }
        return 0;
    };

    const adicionarManual = (e) => {
        e.preventDefault();
        if (!novoItem.trim()) return;
        const prod = acharProdutoDaOferta(novoItem.trim(), produtos);
        const pInformado = Number(novoPrecoPadrao) || (prod && Number(prod.default_price)) || 0;
        executar(async () => {
            await CB.saveDoc('shopping_list', `item_${Date.now()}`, {
                product_id: prod ? prod.id : '',
                product_name: novoItem.trim(),
                unit: prod ? prod.unit : 'unidade',
                quantity: 1,
                default_price: pInformado,
                purchased: false
            });
            setNovoItem('');
            setNovoPrecoPadrao('');
            mostrarToast('Item adicionado à lista!');
        });
    };

    const adicionarTodosCriticos = () => executar(async () => {
        let n = 0;
        for (const p of itensAbaixoMinimo) {
            if (listaCompras.some(l => !l.purchased && l.product_id === p.id)) continue;
            const qtd = Math.max(Number(p.default_quantity || 1), Number(p.minimum_stock || 1) - p.stockTotal);
            const h = historicoPrecos.find(x => x.product_id === p.id && Number(x.price) > 0);
            const precoBase = Number(p.default_price) > 0 ? Number(p.default_price) : (h ? Number(h.price) : 0);
            await CB.saveDoc('shopping_list', `auto_${p.id}`, {
                product_id: p.id, product_name: p.name, unit: p.unit,
                quantity: qtd > 0 ? qtd : 1, default_price: precoBase, purchased: false
            });
            n++;
        }
        mostrarToast(n > 0 ? `${n} item(ns) adicionado(s) à lista!` : 'Todos já estão na lista.');
    });

    const removerComprados = () => executar(async () => {
        for (const l of listaCompras.filter(x => x.purchased)) await CB.removeDoc('shopping_list', l.id);
        mostrarToast('Itens comprados removidos.');
    });

    const atualizarCampoLista = (l, campos) => executar(async () => {
        await CB.saveDoc('shopping_list', l.id, campos);
        if (l.product_id && campos.default_price !== undefined) {
            await CB.saveDoc('products', l.product_id, { default_price: Number(campos.default_price) || 0 });
        }
    });

    return (
        <div className="space-y-6">
            <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                    <h2 className="text-lg font-bold text-slate-800">📝 Lista de compras</h2>
                    <p className="text-xs text-slate-500">Defina quantidades e preços padrões para calcular onde compensa comprar.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button onClick={onComparar} className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow flex items-center space-x-1.5">
                        <Icon name="scale" className="w-4 h-4" />
                        <span>Onde compensa mais</span>
                    </button>
                    <button onClick={onComprar} className="bg-violet-700 hover:bg-violet-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow">Registrar compra</button>
                </div>
            </div>

            <form onSubmit={adicionarManual} className="flex flex-col sm:flex-row gap-2">
                <input type="text" placeholder="Adicionar item (ex: arroz 5kg, sabão em pó)..." value={novoItem} onChange={e => setNovoItem(e.target.value)} className="flex-1 bg-white border rounded-2xl px-4 py-3 text-xs shadow-sm" />
                <input type="number" step="0.01" min="0" placeholder="Preço padrão R$" value={novoPrecoPadrao} onChange={e => setNovoPrecoPadrao(e.target.value)} className="w-full sm:w-40 bg-white border rounded-2xl px-4 py-3 text-xs shadow-sm" />
                <button type="submit" className="bg-violet-700 text-white px-5 py-3 rounded-2xl text-xs font-bold">Adicionar</button>
            </form>

            {itensAbaixoMinimo.length > 0 && (
                <div className="bg-white rounded-3xl p-5 shadow-sm border border-amber-200 space-y-3">
                    <div className="flex flex-wrap justify-between items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-800">Recomendações do estoque ({itensAbaixoMinimo.length})</h3>
                        <button onClick={adicionarTodosCriticos} className="text-xs bg-amber-100 text-amber-900 font-bold px-3 py-1.5 rounded-xl hover:bg-amber-200">Adicionar todos à lista</button>
                    </div>
                    {itensAbaixoMinimo.map(p => (
                        <div key={p.id} className="flex justify-between items-center p-3 rounded-2xl bg-amber-50/50 border border-amber-100 text-xs">
                            <div>
                                <p className="font-bold text-slate-800">{p.name}</p>
                                <p className="text-[10px] text-slate-500">Restam: {p.stockTotal} {p.unit} (mín: {p.minimum_stock})</p>
                            </div>
                            <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${p.stockTotal <= 0 ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>
                                {p.stockTotal <= 0 ? '🔴 Acabou' : '🟡 Acabando'}
                            </span>
                        </div>
                    ))}
                </div>
            )}

            <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 space-y-2.5">
                <div className="flex justify-between items-center mb-1">
                    <h3 className="text-sm font-bold text-slate-800">Minha lista ({listaCompras.length})</h3>
                    {listaCompras.some(l => l.purchased) && <button onClick={removerComprados} className="text-xs text-rose-600 font-bold hover:underline">Limpar comprados</button>}
                </div>
                {listaCompras.map(l => {
                    const precoPad = obterPrecoSugerido(l);
                    return (
                        <div key={l.id} className={`flex flex-wrap sm:flex-nowrap justify-between items-center gap-2 p-3.5 rounded-2xl border ${l.purchased ? 'bg-slate-100 opacity-60' : 'bg-slate-50'}`}>
                            <label className="flex items-center space-x-3 cursor-pointer flex-1 min-w-[180px]">
                                <input type="checkbox" checked={Boolean(l.purchased)} onChange={() => executar(() => CB.saveDoc('shopping_list', l.id, { purchased: !l.purchased }))} className="w-4 h-4 accent-violet-700 rounded" />
                                <div>
                                    <span className={`text-xs font-bold text-slate-800 ${l.purchased ? 'line-through' : ''}`}>
                                        {l.product_name}
                                    </span>
                                    {l.unit && <span className="text-[10px] text-slate-400 ml-1.5">({l.unit})</span>}
                                </div>
                            </label>
                            {!l.purchased && (
                                <div className="flex items-center gap-2">
                                    <div className="flex items-center gap-1 bg-white border rounded-xl px-2 py-1">
                                        <span className="text-[10px] text-slate-400">Qtd:</span>
                                        <input
                                            type="number"
                                            step="0.5"
                                            min="0.1"
                                            defaultValue={l.quantity || 1}
                                            onBlur={e => {
                                                const v = Number(e.target.value);
                                                if (v > 0 && v !== Number(l.quantity)) atualizarCampoLista(l, { quantity: v });
                                            }}
                                            className="w-12 text-xs font-bold text-slate-700 focus:outline-none"
                                        />
                                    </div>
                                    <div className="flex items-center gap-1 bg-white border rounded-xl px-2 py-1" title="Preço padrão usado quando o item não está em oferta">
                                        <span className="text-[10px] text-slate-400">Padrão R$</span>
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            defaultValue={precoPad > 0 ? precoPad.toFixed(2) : ''}
                                            placeholder="0.00"
                                            onBlur={e => {
                                                const v = Number(e.target.value || 0);
                                                if (v >= 0 && v !== Number(l.default_price || 0)) atualizarCampoLista(l, { default_price: v });
                                            }}
                                            className="w-16 text-xs font-bold text-violet-800 focus:outline-none"
                                        />
                                    </div>
                                </div>
                            )}
                            <button onClick={() => executar(() => CB.removeDoc('shopping_list', l.id))} className="text-rose-600 text-xs font-semibold hover:underline ml-2">Remover</button>
                        </div>
                    );
                })}
                {listaCompras.length === 0 && <p className="text-xs text-slate-400 py-4 text-center">Nenhum item na lista ainda.</p>}
            </div>
        </div>
    );
}

// ---------- Correspondência item ↔ oferta (tolerante a nomes longos de tabloide) ----------
const MATCH_IGNORAR = new Set(['liquido', 'tradicional', 'comum', 'cremoso', 'refinado', 'tipo', 'sabor', 'unid', 'pct', 'pacote', 'duzia', 'lata', 'caixa', 'cabeca', 'maco']);
const MATCH_SINONIMOS = { bolacha: 'biscoito', bolachas: 'biscoito', biscoitos: 'biscoito', refri: 'refrigerante', pvc: 'pvc', higienico: 'higienico' };
function palavrasChave(s) {
    return tokensNome(String(s || '').replace(/\([^)]*\)/g, ' '))
        .filter(t => t.length > 1 && /^[a-z]/.test(t) && !MATCH_IGNORAR.has(t))
        .map(t => MATCH_SINONIMOS[t] || t);
}
const raizToken = t => (t.length > 4 ? t.replace(/(as|os|es|a|o|s)$/, '') : t);
const tokenBate = (a, b) => {
    if (a === b) return true;
    const ra = raizToken(a), rb = raizToken(b);
    return ra === rb || (ra.length >= 4 && rb.length >= 4 && (ra.startsWith(rb) || rb.startsWith(ra)));
};
function pontuarMatchOferta(nomeItem, nomeOferta) {
    const ti = palavrasChave(nomeItem);
    const to = palavrasChave(nomeOferta);
    if (ti.length === 0 || to.length === 0) return 0;
    // a palavra principal do item precisa estar no começo do nome da oferta
    if (!to.slice(0, 2).some(t => tokenBate(ti[0], t))) return 0;
    const bateram = ti.filter(t => to.some(o => tokenBate(t, o))).length;
    if (bateram < Math.ceil(ti.length * 0.67)) return 0;
    return (bateram / ti.length) * 0.6 + (bateram / to.length) * 0.4;
}

function ComparativoMercadosView({ listaCompras, produtos, historicoPrecos, ofertasSiteAtivas, establishments, setAbaAtiva, onUploadNF }) {
    const pendentes = useMemo(() => listaCompras.filter(l => !l.purchased), [listaCompras]);
    const [escopo, setEscopo] = useState(null);
    const escopoEfetivo = escopo || (pendentes.length > 0 ? 'lista' : 'produtos');
    const [mercadoAberto, setMercadoAberto] = useState(null);
    const [termometrosAbertos, setTermometrosAbertos] = useState({});

    const ofertasVigentes = useMemo(() => ofertasSiteAtivas.filter(ehOfertaVigente), [ofertasSiteAtivas]);
    const ofertasHist = useMemo(
        () => historicoPrecos.filter(h => h.from_site && !h.expired && ehOfertaVigente(h) && Number(h.price) > 0),
        [historicoPrecos]
    );

    const mercados = useMemo(() => {
        const setM = new Set(establishments.filter(e => e !== 'Outro'));
        ofertasVigentes.forEach(o => { if (o.mercado) setM.add(o.mercado); });
        return Array.from(setM);
    }, [establishments, ofertasVigentes]);

    const itens = useMemo(() => {
        if (escopoEfetivo === 'lista') {
            return pendentes.map(item => {
                const prod = item.product_id
                    ? produtos.find(p => p.id === item.product_id)
                    : acharProdutoDaOferta(item.product_name, produtos);
                const qtd = Number(item.quantity) > 0 ? Number(item.quantity) : 1;
                return { key: item.id, nome: item.product_name || (prod && prod.name) || '', qtd, prod, precoPadrao: Number(item.default_price) || 0 };
            });
        }
        return produtos.map(p => ({ key: p.id, nome: p.name, qtd: 1, prod: p, precoPadrao: 0 }));
    }, [escopoEfetivo, pendentes, produtos]);

    const precoReferencia = (it) => {
        if (it.precoPadrao > 0) return it.precoPadrao;
        if (it.prod && Number(it.prod.default_price) > 0) return Number(it.prod.default_price);
        if (it.prod) {
            const ps = historicoPrecos.filter(h => !h.from_site && h.product_id === it.prod.id && Number(h.price) > 0).map(h => Number(h.price));
            if (ps.length) return ps.reduce((a, b) => a + b, 0) / ps.length;
        }
        return 0;
    };

    const calcularTermometro = (prod, precoAtual) => {
        if (!prod || !(precoAtual > 0)) return null;
        const ps = historicoPrecos.filter(h => h.product_id === prod.id && Number(h.price) > 0).map(h => Number(h.price));
        if (ps.length === 0) return null;
        const min = Math.min(...ps), max = Math.max(...ps);
        const avg = ps.reduce((a, b) => a + b, 0) / ps.length;
        if (precoAtual <= min * 1.02) return { emoji: '🟢', cls: 'bg-emerald-100 text-emerald-800', label: 'No menor preço histórico', min, avg, max, count: ps.length };
        if (precoAtual <= avg * 1.02) return { emoji: '🟡', cls: 'bg-amber-100 text-amber-800', label: 'Na média ou abaixo', min, avg, max, count: ps.length };
        return { emoji: '🔴', cls: 'bg-rose-100 text-rose-700', label: 'Acima da média histórica', min, avg, max, count: ps.length };
    };

    const analise = useMemo(() => {
        const porMercado = new Map(mercados.map(m => [normalizar(m), []]));
        ofertasVigentes.forEach(o => { const k = normalizar(o.mercado); if (porMercado.has(k)) porMercado.get(k).push(o); });
        const histPorMercado = new Map();
        ofertasHist.forEach(h => {
            const k = normalizar(h.source);
            if (!histPorMercado.has(k)) histPorMercado.set(k, []);
            histPorMercado.get(k).push(h);
        });

        const melhorOferta = (it, mercado) => {
            const mk = normalizar(mercado);
            const cands = [];
            (porMercado.get(mk) || []).forEach(o => {
                const preco = Number(o.preco);
                if (!(preco > 0)) return;
                let score = 0;
                if (it.prod && (o.id_item_estoque === it.prod.id || (o.prod && o.prod.id === it.prod.id))) score = 2;
                else {
                    score = pontuarMatchOferta(it.nome, o.produto);
                    if (it.prod && it.prod.name && it.prod.name !== it.nome) score = Math.max(score, pontuarMatchOferta(it.prod.name, o.produto));
                }
                if (score > 0) cands.push({ score, preco, nome: o.produto, marca: o.marca || (it.prod && it.prod.brand) || '', link: o.link || LINKS_MERCADOS[mercado] || '' });
            });
            if (it.prod) {
                (histPorMercado.get(mk) || []).forEach(h => {
                    if (h.product_id !== it.prod.id) return;
                    cands.push({ score: 2, preco: Number(h.price), nome: h.product_name || it.prod.name, marca: h.brand || it.prod.brand || '', link: h.link || LINKS_MERCADOS[mercado] || '' });
                });
            }
            if (cands.length === 0) return null;
            const faixa = s => Math.round(s * 5) / 5;
            cands.sort((a, b) => (faixa(b.score) - faixa(a.score)) || (a.preco - b.preco));
            return cands[0];
        };

        const linhas = itens.map(it => {
            const ref = precoReferencia(it);
            const precos = {};
            mercados.forEach(m => { const of = melhorOferta(it, m); if (of) precos[m] = of; });
            const valores = Object.values(precos).map(o => o.preco);
            const menor = valores.length ? Math.min(...valores) : 0;
            return { ...it, ref, precos, menor, qtdMercados: valores.length };
        });

        const cards = mercados.map(mercado => {
            const itensEmOferta = [];
            let soma = 0, economia = 0;
            linhas.forEach(l => {
                const of = l.precos[mercado];
                if (!of) return;
                const subtotal = of.preco * l.qtd;
                const eco = l.ref > of.preco ? (l.ref - of.preco) * l.qtd : 0;
                soma += subtotal;
                economia += eco;
                itensEmOferta.push({
                    key: l.key, nome: l.nome, qtd: l.qtd, oferta: of, subtotal, economia: eco,
                    maisBarato: l.qtdMercados > 1 && of.preco <= l.menor,
                    normInfo: calcularPrecoNormalizado(of.nome || l.nome, of.preco, l.prod && l.prod.peso_por_unidade, l.prod && l.prod.unit),
                    termometro: calcularTermometro(l.prod, of.preco)
                });
            });
            const totalOfertasMercado = (porMercado.get(normalizar(mercado)) || []).length + (histPorMercado.get(normalizar(mercado)) || []).length;
            return {
                mercado,
                linkMercado: LINKS_MERCADOS[mercado] || '',
                qtd: itensEmOferta.length,
                maisBaratos: itensEmOferta.filter(i => i.maisBarato).length,
                soma: Number(soma.toFixed(2)),
                economia: Number(economia.toFixed(2)),
                itensEmOferta,
                temOfertasCarregadas: totalOfertasMercado > 0
            };
        });

        cards.sort((a, b) => (b.qtd - a.qtd) || (b.economia - a.economia) || (b.maisBaratos - a.maisBaratos) || (a.soma - b.soma));

        const linhasComOferta = linhas.filter(l => l.qtdMercados > 0);
        const linhasSemOferta = linhas.filter(l => l.qtdMercados === 0);

        // Rota mais barata: cada item no mercado com menor preço de oferta
        const grupos = {};
        let totalRota = 0;
        linhasComOferta.forEach(l => {
            const [merc, of] = Object.entries(l.precos).sort((a, b) => a[1].preco - b[1].preco)[0];
            if (!grupos[merc]) grupos[merc] = { itens: [], total: 0 };
            const sub = of.preco * l.qtd;
            grupos[merc].itens.push({ key: l.key, nome: l.nome, qtd: l.qtd, subtotal: sub });
            grupos[merc].total += sub;
            totalRota += sub;
        });
        const vencedor = cards[0] && cards[0].qtd > 0 ? cards[0] : null;
        let economiaExtraRota = 0;
        if (vencedor) {
            linhasComOferta.forEach(l => {
                const ofV = l.precos[vencedor.mercado];
                if (ofV) economiaExtraRota += (ofV.preco - l.menor) * l.qtd;
            });
        }

        return {
            cards,
            vencedor,
            linhasComOferta,
            linhasSemOferta,
            rota: { grupos, total: Number(totalRota.toFixed(2)), qtdMercados: Object.keys(grupos).length, economiaExtra: Number(economiaExtraRota.toFixed(2)) },
            mercadosSemDados: cards.filter(c => !c.temOfertasCarregadas).map(c => c.mercado),
            semNenhumaOferta: ofertasVigentes.length === 0 && ofertasHist.length === 0
        };
    }, [itens, mercados, ofertasVigentes, ofertasHist, historicoPrecos]);

    const cardsComDados = analise.cards.filter(c => c.temOfertasCarregadas);
    const mercadosTabela = cardsComDados.map(c => c.mercado);
    const nomeCurto = (m) => String(m || '').replace(/^Supermercado\s+/i, '');

    return (
        <div className="space-y-6">
            <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div>
                        <h2 className="text-lg font-bold text-slate-800">⚖️ Onde compensa mais comprar hoje</h2>
                        <p className="text-xs text-slate-500">Mostra qual supermercado tem mais dos seus produtos em oferta agora.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {onUploadNF && (
                            <button onClick={onUploadNF} className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow flex items-center gap-1.5">
                                <Icon name="file-text" className="w-3.5 h-3.5" />
                                <span>Nota Fiscal (Foto/PDF)</span>
                            </button>
                        )}
                        <button onClick={() => setAbaAtiva('lista')} className="bg-violet-100 hover:bg-violet-200 text-violet-800 text-xs font-bold px-3.5 py-2 rounded-xl">
                            Editar lista
                        </button>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                    <span className="text-[11px] font-bold text-slate-500">Comparar:</span>
                    <button
                        onClick={() => setEscopo('lista')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition border ${escopoEfetivo === 'lista' ? 'bg-violet-700 text-white border-violet-700 shadow-sm' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'}`}
                    >
                        🛒 Minha lista ({pendentes.length})
                    </button>
                    <button
                        onClick={() => setEscopo('produtos')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition border ${escopoEfetivo === 'produtos' ? 'bg-violet-700 text-white border-violet-700 shadow-sm' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'}`}
                    >
                        📦 Todos os meus produtos ({produtos.length})
                    </button>
                </div>
            </div>

            {analise.semNenhumaOferta && (
                <div className="bg-amber-50 border border-amber-200 rounded-3xl p-5 space-y-2">
                    <p className="text-sm font-bold text-amber-800">Nenhuma oferta carregada ainda.</p>
                    <p className="text-xs text-amber-700">As ofertas vêm do arquivo do coletor (./dados/ofertas.csv) ou do link CSV configurado na aba Sites dos Mercados.</p>
                    <button onClick={() => setAbaAtiva('monitor')} className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-xl text-xs font-bold">Abrir Sites dos Mercados</button>
                </div>
            )}

            {itens.length === 0 ? (
                <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 space-y-3">
                    <p className="text-sm font-bold text-slate-700">{escopoEfetivo === 'lista' ? 'Sua lista de compras está vazia!' : 'Nenhum produto cadastrado ainda.'}</p>
                    <p className="text-xs text-slate-500">{escopoEfetivo === 'lista' ? 'Adicione itens na Lista de Compras ou compare todos os seus produtos cadastrados.' : 'Cadastre produtos no estoque para comparar com as ofertas.'}</p>
                    {escopoEfetivo === 'lista' && produtos.length > 0 ? (
                        <button onClick={() => setEscopo('produtos')} className="bg-violet-700 text-white px-4 py-2 rounded-xl text-xs font-bold">Comparar todos os meus produtos</button>
                    ) : (
                        <button onClick={() => setAbaAtiva('lista')} className="bg-violet-700 text-white px-4 py-2 rounded-xl text-xs font-bold">Ir para Lista de Compras</button>
                    )}
                </div>
            ) : (
                <>
                    {analise.vencedor ? (
                        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-3xl p-5 shadow-md flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                            <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider bg-white/20 px-2.5 py-1 rounded-full">🏆 Mais produtos seus em oferta</span>
                                <h3 className="text-xl font-bold mt-2">{analise.vencedor.mercado}</h3>
                                <p className="text-xs text-emerald-100 mt-0.5">
                                    {analise.vencedor.qtd} de {itens.length} {escopoEfetivo === 'lista' ? 'itens da lista' : 'produtos'} em oferta
                                    {analise.vencedor.economia > 0 ? ` • Economia estimada: R$ ${dinheiro(analise.vencedor.economia)}` : ''}
                                </p>
                            </div>
                            <div className="text-left sm:text-right bg-black/15 px-4 py-3 rounded-2xl">
                                <p className="text-[11px] text-emerald-100">Total desses itens em oferta</p>
                                <p className="text-2xl font-bold">R$ {dinheiro(analise.vencedor.soma)}</p>
                            </div>
                        </div>
                    ) : !analise.semNenhumaOferta && (
                        <div className="bg-white rounded-3xl p-6 text-center border border-slate-200 space-y-1">
                            <p className="text-sm font-bold text-slate-700">Nenhum dos seus {escopoEfetivo === 'lista' ? 'itens da lista' : 'produtos'} está em oferta hoje.</p>
                            <p className="text-xs text-slate-500">{escopoEfetivo === 'lista' && produtos.length > 0 ? 'Tente comparar "Todos os meus produtos".' : 'Volte depois da próxima coleta de ofertas.'}</p>
                        </div>
                    )}

                    {/* Ranking de mercados */}
                    {cardsComDados.length > 0 && (
                        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 space-y-3">
                            <h3 className="text-sm font-bold text-slate-800">📊 Ranking: seus produtos em oferta por mercado</h3>
                            <div className="space-y-2">
                                {cardsComDados.map((card, idx) => {
                                    const pct = Math.round((card.qtd / Math.max(itens.length, 1)) * 100);
                                    const aberto = mercadoAberto === card.mercado;
                                    const ehMelhor = idx === 0 && card.qtd > 0;
                                    return (
                                        <div key={card.mercado} className={`rounded-2xl border-2 ${ehMelhor ? 'border-emerald-500 ring-2 ring-emerald-100' : 'border-slate-200'}`}>
                                            <button type="button" onClick={() => setMercadoAberto(aberto ? null : card.mercado)} className="w-full text-left p-3 space-y-2">
                                                <div className="flex justify-between items-center gap-2">
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-bold text-slate-800 truncate">{idx + 1}º {card.mercado}</p>
                                                        <p className="text-[11px] text-slate-500">
                                                            {card.qtd} em oferta ({pct}%)
                                                            {card.maisBaratos > 0 ? ` • ${card.maisBaratos} com o menor preço` : ''}
                                                            {card.economia > 0 ? ` • economia R$ ${dinheiro(card.economia)}` : ''}
                                                        </p>
                                                    </div>
                                                    <div className="text-right shrink-0">
                                                        <p className="text-sm font-bold text-emerald-700">R$ {dinheiro(card.soma)}</p>
                                                        <p className="text-[10px] text-violet-700 font-bold">{aberto ? 'Ocultar ▲' : 'Ver itens ▼'}</p>
                                                    </div>
                                                </div>
                                                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                                    <div className={`h-full ${ehMelhor ? 'bg-emerald-500' : 'bg-violet-400'}`} style={{ width: `${pct}%` }}></div>
                                                </div>
                                            </button>
                                            {aberto && (
                                                <div className="px-3 pb-3 space-y-1.5 border-t border-slate-100 pt-2">
                                                    {card.linkMercado && (
                                                        <a href={card.linkMercado} target="_blank" rel="noopener noreferrer" className="text-[11px] text-violet-700 font-bold hover:underline inline-flex items-center gap-1">
                                                            <span>Ver ofertas no site</span>
                                                            <Icon name="external-link" className="w-3 h-3" />
                                                        </a>
                                                    )}
                                                    {card.itensEmOferta.length === 0 ? (
                                                        <p className="text-[11px] text-slate-400 italic">Nenhum dos seus produtos em oferta aqui hoje.</p>
                                                    ) : (
                                                        <div className="space-y-1.5 max-h-72 overflow-y-auto">
                                                            {card.itensEmOferta.map(it => {
                                                                const tid = `${card.mercado}|${it.key}`;
                                                                const termoAberto = !!termometrosAbertos[tid];
                                                                return (
                                                                    <div key={it.key} className="p-2.5 bg-emerald-50/60 border border-emerald-100 rounded-xl text-xs space-y-1">
                                                                        <div className="flex justify-between items-center gap-2">
                                                                            <div className="min-w-0">
                                                                                <p className="font-bold text-slate-800 truncate">{it.qtd}x {it.nome} {it.maisBarato && <span className="text-[10px] bg-emerald-600 text-white px-1.5 py-0.5 rounded ml-1">menor preço</span>}</p>
                                                                                <p className="text-[10px] text-slate-500 truncate">🏷️ {it.oferta.nome}</p>
                                                                                <p className="text-[10px] text-slate-500 flex flex-wrap items-center gap-1.5">
                                                                                    <span>Un: R$ {dinheiro(it.oferta.preco)}</span>
                                                                                    {it.normInfo && <span className="bg-white border border-emerald-200 text-emerald-800 px-1.5 py-0.5 rounded font-semibold">{it.normInfo.texto}</span>}
                                                                                    {it.oferta.marca && <span>• {it.oferta.marca}</span>}
                                                                                    {it.economia > 0 && <span className="text-emerald-700 font-semibold">• economiza R$ {dinheiro(it.economia)}</span>}
                                                                                </p>
                                                                            </div>
                                                                            <div className="text-right shrink-0">
                                                                                <span className="font-bold text-emerald-700 block">R$ {dinheiro(it.subtotal)}</span>
                                                                                <div className="flex items-center justify-end gap-1.5">
                                                                                    {it.termometro && (
                                                                                        <button type="button" onClick={() => setTermometrosAbertos(prev => ({ ...prev, [tid]: !prev[tid] }))} className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${it.termometro.cls}`} title="Ver termômetro de preço histórico">
                                                                                            {it.termometro.emoji} Termômetro
                                                                                        </button>
                                                                                    )}
                                                                                    {it.oferta.link && <a href={it.oferta.link} target="_blank" rel="noopener noreferrer" className="text-[10px] text-violet-700 font-bold hover:underline">Fonte ↗</a>}
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                        {termoAberto && it.termometro && (
                                                                            <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-[10px] text-slate-600 flex flex-wrap justify-between gap-2">
                                                                                <span className="font-bold">{it.termometro.emoji} {it.termometro.label}</span>
                                                                                <span>Mín: R$ {dinheiro(it.termometro.min)} • Méd: R$ {dinheiro(it.termometro.avg)} • Máx: R$ {dinheiro(it.termometro.max)} ({it.termometro.count} reg.)</span>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                            {analise.mercadosSemDados.length > 0 && (
                                <p className="text-[11px] text-slate-400">Sem ofertas coletadas hoje: {analise.mercadosSemDados.map(nomeCurto).join(', ')}.</p>
                            )}
                        </div>
                    )}

                    {/* Comparação item a item */}
                    {analise.linhasComOferta.length > 0 && mercadosTabela.length > 0 && (
                        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 space-y-3">
                            <h3 className="text-sm font-bold text-slate-800">🔎 Preço de oferta item a item</h3>
                            <div className="overflow-x-auto">
                                <table className="w-full text-xs">
                                    <thead>
                                        <tr className="text-left text-slate-500 border-b">
                                            <th className="py-2 pr-3 font-semibold">Produto</th>
                                            {mercadosTabela.map(m => <th key={m} className="py-2 px-2 font-semibold text-right whitespace-nowrap">{nomeCurto(m)}</th>)}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {analise.linhasComOferta.map(l => (
                                            <tr key={l.key} className="border-b border-slate-100">
                                                <td className="py-2 pr-3 text-slate-700 font-semibold">{l.qtd > 1 ? `${l.qtd}x ` : ''}{l.nome}</td>
                                                {mercadosTabela.map(m => {
                                                    const of = l.precos[m];
                                                    const melhor = of && l.qtdMercados > 1 && of.preco <= l.menor;
                                                    return (
                                                        <td key={m} className="py-2 px-2 text-right whitespace-nowrap" title={of ? of.nome : ''}>
                                                            {of ? <span className={`font-bold px-1.5 py-0.5 rounded ${melhor ? 'bg-emerald-100 text-emerald-800' : 'text-slate-700'}`}>R$ {dinheiro(of.preco)}</span> : <span className="text-slate-300">—</span>}
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <p className="text-[10px] text-slate-400">Verde = menor preço entre os mercados. Passe o mouse no preço para ver o nome da oferta.</p>
                        </div>
                    )}

                    {/* Rota mais barata */}
                    {analise.rota.qtdMercados > 1 && (
                        <details className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200">
                            <summary className="cursor-pointer flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-slate-800">
                                <span>🛣️ Rota mais barata (dividindo entre mercados)</span>
                                {analise.rota.economiaExtra > 0 && (
                                    <span className="text-xs bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full">+R$ {dinheiro(analise.rota.economiaExtra)} vs. só {nomeCurto(analise.vencedor && analise.vencedor.mercado)}</span>
                                )}
                            </summary>
                            <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                                <p className="text-[11px] text-slate-500">Cada item no mercado onde a oferta está mais barata. Total: <strong>R$ {dinheiro(analise.rota.total)}</strong>.</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {Object.entries(analise.rota.grupos).map(([merc, g]) => (
                                        <div key={merc} className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-1.5">
                                            <p className="text-xs font-bold text-violet-800">🛒 {merc} ({g.itens.length} item(ns) • R$ {dinheiro(g.total)})</p>
                                            {g.itens.map(it => (
                                                <div key={it.key} className="flex justify-between text-[11px] text-slate-600">
                                                    <span className="truncate">{it.qtd}x {it.nome}</span>
                                                    <span className="font-semibold text-slate-800 ml-2">R$ {dinheiro(it.subtotal)}</span>
                                                </div>
                                            ))}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </details>
                    )}

                    {analise.linhasSemOferta.length > 0 && !analise.semNenhumaOferta && (
                        <details className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 text-xs">
                            <summary className="cursor-pointer text-sm font-bold text-slate-600">
                                {analise.linhasSemOferta.length} {escopoEfetivo === 'lista' ? 'item(ns)' : 'produto(s)'} sem oferta em nenhum mercado
                            </summary>
                            <div className="flex flex-wrap gap-1.5 mt-3">
                                {analise.linhasSemOferta.map(l => (
                                    <span key={l.key} className="bg-slate-100 text-slate-600 px-2 py-1 rounded-lg text-[11px]">{l.nome}</span>
                                ))}
                            </div>
                            <p className="text-[10px] text-slate-400 mt-2">Se algum desses aparece no tabloide com outro nome, use "Cruzar com IA" na aba Sites dos Mercados para vincular.</p>
                        </details>
                    )}
                </>
            )}
        </div>
    );
}

function OfertasView({ ofertas, ofertasSiteAtivas, produtos, onFotoAmpliada }) {
    const [mercadoFiltro, setMercadoFiltro] = useState('Todos');
    const [origemFiltro, setOrigemFiltro] = useState('todas');

    const todasOfertas = useMemo(() => {
        const mapa = new Map();

        ofertas.forEach(o => {
            const key = `${normalizar(o.estabelecimento)}|${normalizar(o.name)}`;
            mapa.set(key, {
                key,
                tipo: 'proprio',
                nome: o.name,
                marca: o.brand || '',
                estabelecimento: o.estabelecimento,
                precoAtual: o.precoAtual,
                media: o.media,
                desconto: o.desconto,
                economia: o.economia,
                data: o.dataPreco,
                image_url: o.image_url,
                link: o.link || LINKS_MERCADOS[o.estabelecimento] || ''
            });
        });

        ofertasSiteAtivas.filter(ehOfertaVigente).forEach(o => {
            const nomeRef = o.prod ? o.prod.name : o.produto;
            const key = `${normalizar(o.mercado)}|${normalizar(nomeRef)}`;
            if (mapa.has(key)) {
                const existente = mapa.get(key);
                if (!existente.marca && (o.marca || (o.prod && o.prod.brand))) {
                    existente.marca = o.marca || (o.prod && o.prod.brand) || '';
                }
                if (!existente.link && o.link) existente.link = o.link;
                return;
            }
            mapa.set(key, {
                key,
                tipo: o.prod ? 'proprio' : 'site',
                nome: o.produto,
                marca: o.marca || (o.prod && o.prod.brand) || '',
                estabelecimento: o.mercado,
                precoAtual: o.preco,
                media: null,
                desconto: o.vsMedia && o.vsMedia > 0 ? o.vsMedia : null,
                economia: null,
                data: o.data,
                image_url: o.prod ? o.prod.image_url : '',
                link: o.link || LINKS_MERCADOS[o.mercado] || ''
            });
        });

        return Array.from(mapa.values()).sort((a, b) => (b.desconto || 0) - (a.desconto || 0) || (b.data || '').localeCompare(a.data || ''));
    }, [ofertas, ofertasSiteAtivas]);

    const mercadosDisponiveis = useMemo(() => {
        const base = INITIAL_ESTABLISHMENTS.filter(m => m !== 'Outro');
        const setM = new Set(base);
        todasOfertas.forEach(o => { if (o.estabelecimento) setM.add(o.estabelecimento); });
        return Array.from(setM);
    }, [todasOfertas]);

    const filtradas = todasOfertas.filter(o =>
        (mercadoFiltro === 'Todos' || o.estabelecimento === mercadoFiltro) &&
        (origemFiltro === 'todas' || o.tipo === 'proprio')
    );

    return (
        <div className="space-y-6">
            <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                        <h2 className="text-lg font-bold text-slate-800">🏷️ Ofertas vigentes</h2>
                        <p className="text-xs text-slate-500">Apenas promoções ativas e não expiradas dos mercados e dos seus produtos.</p>
                    </div>
                    <div className="flex gap-1.5">
                        <button onClick={() => setOrigemFiltro('todas')} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${origemFiltro === 'todas' ? 'bg-violet-700 text-white' : 'bg-slate-100 text-slate-600'}`}>Todas ({todasOfertas.length})</button>
                        <button onClick={() => setOrigemFiltro('proprio')} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${origemFiltro === 'proprio' ? 'bg-violet-700 text-white' : 'bg-slate-100 text-slate-600'}`}>Só meus produtos</button>
                    </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                    <button onClick={() => setMercadoFiltro('Todos')} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${mercadoFiltro === 'Todos' ? 'bg-violet-700 text-white' : 'bg-slate-100 text-slate-600'}`}>Todos</button>
                    {mercadosDisponiveis.map(m => (
                        <button key={m} onClick={() => setMercadoFiltro(m)} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${mercadoFiltro === m ? 'bg-violet-700 text-white' : 'bg-slate-100 text-slate-600'}`}>{m.replace('Supermercado ', '')}</button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtradas.map(o => {
                    const tag = o.desconto >= 20 ? '🔥 GRANDE OPORTUNIDADE' : o.desconto >= 10 ? '✨ ÓTIMA OFERTA' : '🏷️ OFERTA ATIVA';
                    return (
                        <div key={o.key} className="rounded-3xl p-5 shadow-sm border border-fuchsia-200 bg-gradient-to-br from-white to-fuchsia-50/40 flex flex-col justify-between">
                            <div>
                                <div className="flex justify-between items-start gap-2 mb-2">
                                    <span className="text-[10px] font-bold bg-fuchsia-100 text-fuchsia-800 px-2.5 py-0.5 rounded-full">{tag}</span>
                                    {o.desconto !== null && <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">-{o.desconto.toFixed(1)}%</span>}
                                </div>
                                <div className="flex items-center space-x-3 my-2">
                                    {o.image_url && <img onClick={() => onFotoAmpliada({ url: o.image_url, nome: o.nome })} src={o.image_url} alt="" className="w-11 h-11 rounded-xl object-cover border cursor-pointer" />}
                                    <div className="min-w-0">
                                        <h4 className="text-sm font-bold text-slate-800">{o.nome}</h4>
                                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                            <span className="text-[11px] font-semibold text-violet-700">{o.estabelecimento}</span>
                                            {o.marca && (
                                                <span className="text-[10px] font-bold bg-violet-100 text-violet-800 px-2 py-0.5 rounded-full">
                                                    Marca: {o.marca}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-white p-3 rounded-2xl mt-3 border grid grid-cols-2 gap-2 text-center">
                                    <div>
                                        <p className="text-[10px] text-slate-400">{o.media ? 'Média histórica' : 'Data do encarte'}</p>
                                        <p className={`text-xs font-semibold ${o.media ? 'line-through text-slate-500' : 'text-slate-600'}`}>
                                            {o.media ? `R$ ${dinheiro(o.media)}` : (o.data || 'Recente')}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-slate-400">Preço atual</p>
                                        <p className="text-sm font-bold text-violet-800">R$ {dinheiro(o.precoAtual)}</p>
                                    </div>
                                </div>
                            </div>
                            <div className="mt-3 pt-2.5 border-t border-fuchsia-100 flex items-center justify-between gap-2">
                                {o.economia > 0 ? (
                                    <p className="text-[10px] text-emerald-700 font-bold">Economia: R$ {dinheiro(o.economia)}</p>
                                ) : <span className="text-[10px] text-slate-400">Promoção vigente</span>}
                                {/^https?:\/\//i.test(o.link) && (
                                    <a
                                        href={o.link}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-[11px] bg-violet-700 hover:bg-violet-800 text-white font-bold px-3 py-1.5 rounded-xl transition"
                                    >
                                        <span>Conferir na fonte</span>
                                        <Icon name="external-link" className="w-3 h-3" />
                                    </a>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
            {filtradas.length === 0 && <p className="text-xs text-slate-400 text-center py-8">Nenhuma oferta vigente encontrada neste filtro.</p>}
        </div>
    );
}

function PrecosView({ historicoPrecos }) {
    const [busca, setBusca] = useState('');

    const comparacao = useMemo(() => {
        const map = {};
        historicoPrecos.forEach(h => {
            const nome = h.product_name || 'Produto';
            if (!map[nome]) map[nome] = [];
            map[nome].push(h);
        });
        return Object.entries(map).map(([nome, lista]) => {
            const precos = lista.map(i => Number(i.price));
            const menor = Math.min(...precos);
            const maior = Math.max(...precos);
            const media = precos.reduce((a, b) => a + b, 0) / precos.length;
            const melhor = lista.find(i => Number(i.price) === menor);
            return { nome, lista, menor, maior, media, melhorMercado: (melhor && melhor.source) || 'N/A' };
        }).filter(item => normalizar(item.nome).includes(normalizar(busca)));
    }, [historicoPrecos, busca]);

    return (
        <div className="space-y-6">
            <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200">
                <h2 className="text-lg font-bold text-slate-800">📈 Comparação de preços entre mercados</h2>
                <p className="text-xs text-slate-500">Veja onde cada produto costuma ser mais barato, com base nas suas compras.</p>
            </div>
            <input type="text" placeholder="Pesquisar produto..." value={busca} onChange={e => setBusca(e.target.value)} className="w-full bg-white border rounded-2xl px-4 py-2.5 text-xs shadow-sm" />
            <div className="space-y-4">
                {comparacao.map(item => (
                    <div key={item.nome} className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-3">
                            <div>
                                <h4 className="text-sm font-bold text-slate-800">{item.nome}</h4>
                                <p className="text-[11px] text-emerald-700 font-bold">🏆 Menor preço: R$ {dinheiro(item.menor)} ({item.melhorMercado})</p>
                            </div>
                            <div className="flex space-x-3 text-xs bg-slate-50 px-3 py-1.5 rounded-xl border">
                                <span>Média: <strong>R$ {dinheiro(item.media)}</strong></span>
                                <span>Maior: <strong>R$ {dinheiro(item.maior)}</strong></span>
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            {item.lista.slice(0, 5).map(reg => (
                                <div key={reg.id} className="flex justify-between items-center text-xs p-2 bg-slate-50 rounded-xl">
                                    <span>{reg.date} — <strong>{reg.source}</strong></span>
                                    <span className="font-bold text-violet-700">R$ {dinheiro(reg.price)}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
                {comparacao.length === 0 && <p className="text-xs text-slate-400 text-center py-8">Nenhum registro de preço encontrado.</p>}
            </div>
        </div>
    );
}

function GastosView({ compras, metricasGasto, estimativaProximaSemana }) {
    const porMercado = useMemo(() => {
        const map = {};
        compras.forEach(c => {
            const m = c.notes || 'Outros';
            map[m] = (map[m] || 0) + Number(c.total || 0);
        });
        return Object.entries(map).sort((a, b) => b[1] - a[1]);
    }, [compras]);

    return (
        <div className="space-y-6">
            <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200">
                <h2 className="text-lg font-bold text-slate-800">💰 Controle financeiro & previsão</h2>
                <p className="text-xs text-slate-500">Gastos registrados e estimativa de reposição.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200">
                    <p className="text-xs text-slate-400">Últimos 7 dias</p>
                    <h3 className="text-2xl font-bold text-violet-800 mt-1">R$ {dinheiro(metricasGasto.semana)}</h3>
                </div>
                <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200">
                    <p className="text-xs text-slate-400">Mês atual</p>
                    <h3 className="text-2xl font-bold text-slate-800 mt-1">R$ {dinheiro(metricasGasto.mes)}</h3>
                </div>
                <div className="rounded-3xl p-5 shadow-sm border border-emerald-200 bg-emerald-50/30">
                    <p className="text-xs text-emerald-700 font-semibold">Previsão próxima semana</p>
                    <h3 className="text-2xl font-bold text-emerald-800 mt-1">{estimativaProximaSemana.itensBase > 0 ? `R$ ${dinheiro(estimativaProximaSemana.total)}` : 'Sem dados'}</h3>
                    <p className="text-[10px] text-slate-500 mt-1">Baseada nos itens abaixo do mínimo que já têm preço registrado</p>
                </div>
            </div>
            <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200">
                <h3 className="text-sm font-bold text-slate-800 mb-3">Gastos por supermercado</h3>
                <div className="space-y-2">
                    {porMercado.map(([mercado, total]) => (
                        <div key={mercado} className="flex justify-between items-center p-3 bg-slate-50 rounded-2xl text-xs">
                            <span className="font-bold text-slate-700">{mercado}</span>
                            <span className="font-bold text-violet-700">R$ {dinheiro(total)}</span>
                        </div>
                    ))}
                    {porMercado.length === 0 && <p className="text-xs text-slate-400">Nenhuma compra registrada.</p>}
                </div>
            </div>
        </div>
    );
}

function RelatoriosView({ produtosComEstoque, consumos }) {
    const topConsumidos = useMemo(() => {
        const map = {};
        consumos.forEach(c => {
            const n = c.product_name || 'Produto';
            map[n] = (map[n] || 0) + Number(c.quantity || 0);
        });
        return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5);
    }, [consumos]);

    const normal = produtosComEstoque.filter(p => p.stockTotal > p.minimum_stock).length;
    const acabando = produtosComEstoque.filter(p => p.stockTotal > 0 && p.stockTotal <= p.minimum_stock).length;
    const acabados = produtosComEstoque.filter(p => p.stockTotal <= 0).length;

    return (
        <div className="space-y-6">
            <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200">
                <h2 className="text-lg font-bold text-slate-800">📊 Relatórios e consumo</h2>
                <p className="text-xs text-slate-500">Movimentações e saúde do estoque.</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-center"><p className="text-xl font-bold text-emerald-700">{normal}</p><p className="text-[10px] text-emerald-800">Normais</p></div>
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-center"><p className="text-xl font-bold text-amber-700">{acabando}</p><p className="text-[10px] text-amber-800">Acabando</p></div>
                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-center"><p className="text-xl font-bold text-rose-700">{acabados}</p><p className="text-[10px] text-rose-800">Acabados</p></div>
            </div>
            <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200">
                <h3 className="text-sm font-bold text-slate-800 mb-3">Mais consumidos</h3>
                <div className="space-y-2">
                    {topConsumidos.map(([nome, qtd], i) => (
                        <div key={nome} className="flex justify-between items-center p-3 bg-slate-50 rounded-2xl text-xs">
                            <span className="font-bold text-slate-700">{i + 1}. {nome}</span>
                            <span className="font-bold text-violet-700">{Number(qtd.toFixed(2))}</span>
                        </div>
                    ))}
                    {topConsumidos.length === 0 && <p className="text-xs text-slate-400 py-2 text-center">Sem consumo registrado.</p>}
                </div>
            </div>
            <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200">
                <h3 className="text-sm font-bold text-slate-800 mb-3">Últimas baixas registradas</h3>
                <div className="space-y-2">
                    {consumos.slice(0, 15).map(c => (
                        <div key={c.id} className="flex justify-between items-center p-3 bg-slate-50 rounded-2xl text-xs">
                            <div>
                                <p className="font-bold text-slate-800">{c.product_name || 'Produto'}</p>
                                <p className="text-[10px] text-slate-500">{c.notes} • {c.consumed_at ? new Date(c.consumed_at).toLocaleDateString('pt-BR') : ''}</p>
                            </div>
                            <span className="font-bold text-rose-600">-{c.quantity}</span>
                        </div>
                    ))}
                    {consumos.length === 0 && <p className="text-xs text-slate-400 py-4 text-center">Nenhum consumo registrado ainda.</p>}
                </div>
            </div>
        </div>
    );
}

function ModalCatalogo({ produtos, onClose, onAdicionar }) {
    const [busca, setBusca] = useState('');
    const [selecionados, setSelecionados] = useState({});
    const [jaTenho, setJaTenho] = useState(false);
    const [salvando, setSalvando] = useState(false);

    const itens = useMemo(() => {
        const lista = [];
        Object.entries(CATALOGO).forEach(([categoria, arr]) => {
            arr.forEach(([nome, unidade, qtd, min]) => {
                lista.push({ id: `cat_${slug(nome)}`, nome, categoria, unidade, qtd, min });
            });
        });
        return lista;
    }, []);

    const nomesExistentes = useMemo(() => new Set(produtos.map(p => normalizar(p.name))), [produtos]);
    const idsExistentes = useMemo(() => new Set(produtos.map(p => p.id)), [produtos]);
    const jaCadastrado = (it) => idsExistentes.has(it.id) || nomesExistentes.has(normalizar(it.nome));

    const termo = normalizar(busca);
    const visiveis = itens.filter(it => !termo || normalizar(it.nome).includes(termo) || normalizar(it.categoria).includes(termo));
    const categorias = [...new Set(visiveis.map(i => i.categoria))];
    const totalSel = Object.keys(selecionados).filter(k => selecionados[k]).length;

    const alternar = (it) => setSelecionados(prev => ({ ...prev, [it.id]: !prev[it.id] }));
    const marcarCategoria = (cat) => {
        const doGrupo = visiveis.filter(i => i.categoria === cat && !jaCadastrado(i));
        const todosMarcados = doGrupo.every(i => selecionados[i.id]);
        setSelecionados(prev => {
            const novo = { ...prev };
            doGrupo.forEach(i => { novo[i.id] = !todosMarcados; });
            return novo;
        });
    };

    const confirmar = async () => {
        const escolhidos = itens.filter(i => selecionados[i.id] && !jaCadastrado(i));
        if (escolhidos.length === 0) return;
        setSalvando(true);
        await onAdicionar(escolhidos, jaTenho);
        setSalvando(false);
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[55] p-4">
            <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl">
                <div className="p-5 border-b space-y-3">
                    <div className="flex justify-between items-center">
                        <h3 className="text-base font-bold text-slate-800">📋 Catálogo de itens básicos</h3>
                        <button onClick={onClose} className="text-slate-400 font-bold px-2">✕</button>
                    </div>
                    <input type="text" placeholder="Buscar item (ex: sabonete, miojo, bolacha)..." value={busca} onChange={e => setBusca(e.target.value)} className="w-full border rounded-2xl px-4 py-2.5 text-xs" />
                    <label className="flex items-center space-x-2 text-xs text-slate-600 cursor-pointer">
                        <input type="checkbox" checked={jaTenho} onChange={e => setJaTenho(e.target.checked)} className="accent-violet-700" />
                        <span>Já tenho esses itens em casa (começa com a quantidade padrão no estoque)</span>
                    </label>
                    <p className="text-[10px] text-slate-400">Sem essa opção, os itens entram com estoque zero e aparecem na lista de compras.</p>
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-5">
                    {categorias.map(cat => (
                        <div key={cat}>
                            <div className="flex justify-between items-center mb-2">
                                <h4 className="text-xs font-bold uppercase tracking-wide text-violet-800">{cat}</h4>
                                <button onClick={() => marcarCategoria(cat)} className="text-[11px] text-violet-700 font-bold hover:underline">Marcar / desmarcar todos</button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                {visiveis.filter(i => i.categoria === cat).map(it => {
                                    const ja = jaCadastrado(it);
                                    return (
                                        <label key={it.id} className={`flex items-center space-x-2 p-2.5 rounded-xl border text-xs ${ja ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : selecionados[it.id] ? 'bg-violet-50 border-violet-300 cursor-pointer' : 'bg-white border-slate-200 cursor-pointer hover:bg-slate-50'}`}>
                                            <input type="checkbox" disabled={ja} checked={ja || !!selecionados[it.id]} onChange={() => alternar(it)} className="accent-violet-700" />
                                            <span className="flex-1">{it.nome}</span>
                                            <span className="text-[10px] text-slate-400">{ja ? 'já cadastrado' : it.unidade}</span>
                                        </label>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                    {categorias.length === 0 && <p className="text-xs text-slate-400 text-center py-8">Nenhum item encontrado. Você pode cadastrar um produto novo manualmente.</p>}
                </div>

                <div className="p-5 border-t flex justify-between items-center gap-3">
                    <span className="text-xs text-slate-500">{totalSel} selecionado(s)</span>
                    <div className="flex space-x-2">
                        <button onClick={onClose} className="px-4 py-2 text-xs text-slate-600">Cancelar</button>
                        <button onClick={confirmar} disabled={totalSel === 0 || salvando} className="bg-violet-700 disabled:opacity-40 text-white px-5 py-2 rounded-xl text-xs font-bold">
                            {salvando ? 'Adicionando...' : `Adicionar ${totalSel} item(ns)`}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

function ModalProduto({ produto, produtosComEstoque, categories, onClose, onSalvo, mostrarToast }) {
    const novo = !produto;
    const [name, setName] = useState(produto ? produto.name : '');
    const [category, setCategory] = useState(produto ? produto.category : categories[0]);
    const [brand, setBrand] = useState(produto ? (produto.brand || '') : '');
    const [unit, setUnit] = useState(produto ? produto.unit : 'unidade');
    const [defaultQty, setDefaultQty] = useState(produto ? produto.default_quantity : 1);
    const [minStock, setMinStock] = useState(produto ? produto.minimum_stock : 1);
    const [defaultPrice, setDefaultPrice] = useState(produto && Number(produto.default_price) > 0 ? produto.default_price : '');
    const [localEstoque, setLocalEstoque] = useState(() => obterLocalEstoque(produto, null));
    const todosLocais = useMemo(() => obterTodosLocais(produtosComEstoque), [produtosComEstoque]);
    const [essencial, setEssencial] = useState(produto ? !!produto.essencial : false);
    const [pesoPorUnidade, setPesoPorUnidade] = useState(produto && Number(produto.peso_por_unidade) > 0 ? produto.peso_por_unidade : '');
    const [estoqueInicial, setEstoqueInicial] = useState(0);
    const [validadeInicial, setValidadeInicial] = useState('');
    const [notes, setNotes] = useState(produto ? (produto.notes || '') : '');
    const [imageUrl, setImageUrl] = useState(produto ? (produto.image_url || '') : '');
    const [processandoFoto, setProcessandoFoto] = useState(false);
    const [salvando, setSalvando] = useState(false);

    const handleFoto = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setProcessandoFoto(true);
        try {
            setImageUrl(await comprimirImagem(file, 420, 0.72));
        } catch (err) {
            mostrarToast('Erro ao processar a imagem.', 'erro');
        } finally {
            setProcessandoFoto(false);
            e.target.value = '';
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!name.trim()) return;
        setSalvando(true);
        try {
            const id = produto ? produto.id : `prod_${Date.now()}`;
            await CB.saveDoc('products', id, {
                name: name.trim(), category, brand: brand.trim(), unit: unit.trim() || 'unidade',
                default_quantity: Number(defaultQty) || 1, minimum_stock: Number(minStock) || 0,
                default_price: Number(defaultPrice) || 0, local_estoque: localEstoque,
                essencial: essencial, peso_por_unidade: Number(pesoPorUnidade) || 0,
                image_url: imageUrl, notes: notes.trim(), is_demo: false
            });
            if (novo && Number(estoqueInicial) > 0) {
                await CB.saveDoc('product_expiration', `lote_${id}_ini`, {
                    product_id: id, quantity: Number(estoqueInicial), expiration_date: validadeInicial || '',
                    local_estoque: localEstoque, is_demo: false
                });
            }
            onSalvo();
        } catch (err) {
            console.error(err);
            mostrarToast('Erro ao salvar produto.', 'erro');
        } finally {
            setSalvando(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[56] p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl my-8 space-y-4">
                <h3 className="text-base font-bold text-slate-800">{produto ? 'Editar produto' : '+ Cadastrar produto'}</h3>
                <form onSubmit={handleSubmit} className="space-y-3">
                    <div className="flex items-center space-x-4 bg-slate-50 p-3 rounded-2xl border border-dashed border-violet-300">
                        <div className="w-20 h-20 bg-white rounded-2xl flex flex-col items-center justify-center overflow-hidden border shadow-sm shrink-0">
                            {imageUrl ? <img src={imageUrl} alt="Prévia" className="w-full h-full object-cover" /> : <Icon name="camera" className="w-7 h-7 text-violet-400" />}
                        </div>
                        <div className="flex-1 text-xs space-y-1.5">
                            <p className="font-bold text-slate-800">Foto do produto (opcional)</p>
                            <div className="flex flex-wrap gap-2">
                                <label className="bg-violet-700 text-white px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer">
                                    📷 Tirar foto
                                    <input type="file" accept="image/*" capture="environment" onChange={handleFoto} className="hidden" />
                                </label>
                                <label className="bg-white border border-violet-300 text-violet-800 px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer">
                                    🖼️ Galeria
                                    <input type="file" accept="image/*" onChange={handleFoto} className="hidden" />
                                </label>
                                {imageUrl && <button type="button" onClick={() => setImageUrl('')} className="text-[11px] text-rose-600 font-bold hover:underline">Remover</button>}
                            </div>
                        </div>
                    </div>
                    {processandoFoto && <p className="text-xs text-violet-700 font-semibold animate-pulse">Otimizando imagem...</p>}

                    <div>
                        <label className="block text-xs font-semibold mb-1">Nome do produto *</label>
                        <input type="text" required placeholder="Ex: Arroz 5kg, Leite integral 1L" value={name} onChange={e => setName(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-xs" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold mb-1">Categoria</label>
                            <select value={category} onChange={e => {
                                const novaCat = e.target.value;
                                setCategory(novaCat);
                                if (novo) setLocalEstoque(inferirLocalCategoria(novaCat));
                            }} className="w-full border rounded-xl px-3 py-2 text-xs">
                                {categories.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">Marca (opcional)</label>
                            <input type="text" placeholder="Ex: Tio João" value={brand} onChange={e => setBrand(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-xs" />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold mb-1">Local no estoque</label>
                            <select value={localEstoque} onChange={e => {
                                if (e.target.value === '__outro__') {
                                    const novoLoc = (prompt('Nome do novo departamento/local:') || '').trim();
                                    if (novoLoc) setLocalEstoque(novoLoc);
                                } else {
                                    setLocalEstoque(e.target.value);
                                }
                            }} className="w-full border rounded-xl px-3 py-2 text-xs bg-white">
                                {todosLocais.map(loc => <option key={loc.id} value={loc.id}>{loc.icon} {loc.label}</option>)}
                                {localEstoque && !todosLocais.some(x => x.id === localEstoque) && <option value={localEstoque}>🏷️ {localEstoque}</option>}
                                <option value="__outro__">+ Criar outro departamento...</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">Preço padrão (R$)</label>
                            <input type="number" step="0.01" min="0" placeholder="Ex: 24.90" value={defaultPrice} onChange={e => setDefaultPrice(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-xs" title="Usado no comparativo quando não estiver em oferta" />
                        </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                        <div>
                            <label className="block text-xs font-semibold mb-1">Unidade</label>
                            <input type="text" placeholder="un, kg, L" value={unit} onChange={e => setUnit(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-xs" />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">Qtd padrão</label>
                            <input type="number" step="0.01" min="0.01" value={defaultQty} onChange={e => setDefaultQty(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-xs" />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">Estoque mín.</label>
                            <input type="number" step="0.01" min="0" value={minStock} onChange={e => setMinStock(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-xs" />
                        </div>
                    </div>
                    {novo && (
                        <div className="grid grid-cols-2 gap-3 bg-violet-50/60 p-3 rounded-2xl">
                            <div>
                                <label className="block text-xs font-semibold mb-1">Quanto tenho agora</label>
                                <input type="number" step="0.01" min="0" value={estoqueInicial} onChange={e => setEstoqueInicial(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-xs bg-white" />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1">Validade (opcional)</label>
                                <input type="date" value={validadeInicial} onChange={e => setValidadeInicial(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-xs bg-white" />
                            </div>
                        </div>
                    )}
                    <div className="flex flex-wrap items-center gap-4 bg-slate-50 p-3 rounded-2xl">
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input type="checkbox" checked={essencial} onChange={e => setEssencial(e.target.checked)} className="w-4 h-4 accent-yellow-500 rounded" />
                            <span className="text-xs font-semibold text-slate-700">⭐ Item essencial</span>
                            <span className="text-[10px] text-slate-400">(vai para lista quando acabar)</span>
                        </label>
                    </div>
                    <details className="bg-slate-50/80 border border-slate-200 rounded-2xl p-3">
                        <summary className="cursor-pointer text-xs font-bold text-slate-600 hover:text-violet-700">
                            ⚙️ Detalhes opcionais (peso por unidade e observações)
                        </summary>
                        <div className="space-y-3 mt-3">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold mb-1">Peso por unidade (g)</label>
                                    <input type="number" step="1" min="0" placeholder="Ex: 500" value={pesoPorUnidade} onChange={e => setPesoPorUnidade(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-xs bg-white" title="Para conversão kg↔unidade no comparativo" />
                                </div>
                                <div className="flex items-end">
                                    <p className="text-[10px] text-slate-400 pb-2">Usado para converter R$/kg ↔ R$/un no comparativo.</p>
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1">Observações (opcional)</label>
                                <input type="text" value={notes} onChange={e => setNotes(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-xs bg-white" />
                            </div>
                        </div>
                    </details>
                    <div className="flex justify-end space-x-2 pt-3">
                        <button type="button" onClick={onClose} className="px-4 py-2 text-xs text-slate-600">Cancelar</button>
                        <button type="submit" disabled={salvando || processandoFoto} className="bg-violet-700 text-white px-5 py-2 rounded-xl text-xs font-bold disabled:opacity-50">{salvando ? 'Salvando...' : 'Salvar produto'}</button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ---------- Modal: Compra (Com Leitor de Notas Fiscais Foto/PDF por IA, Conferência Editável e WriteBatch) ----------
function ModalCompra({ compraParaEditar, focoNF, produtos, lotesValidade, historicoPrecos, listaCompras, establishments, onClose, onSalvo, onNovoProduto, onCatalogo, mostrarToast }) {
    const editando = Boolean(compraParaEditar && compraParaEditar.id);
    const itemVazio = () => ({ productId: '', isNew: false, newProductName: '', newProductBrand: '', quantity: 1, unitPrice: 0, expirationDate: '' });

    const [establishment, setEstablishment] = useState(() => {
        if (!compraParaEditar) return establishments[0];
        const achado = establishments.find(e => e === compraParaEditar.notes);
        return achado ? achado : 'Outro';
    });
    const [customEstablishment, setCustomEstablishment] = useState(() => {
        if (!compraParaEditar) return '';
        const achado = establishments.find(e => e === compraParaEditar.notes);
        return achado ? '' : (compraParaEditar.notes || '');
    });
    const [purchaseDate, setPurchaseDate] = useState(() => (compraParaEditar && compraParaEditar.purchase_date) || hojeISO());
    const [itens, setItens] = useState(() => {
        if (compraParaEditar && compraParaEditar.purchase_items && compraParaEditar.purchase_items.length > 0) {
            return compraParaEditar.purchase_items.map(it => ({
                productId: it.product_id,
                isNew: false,
                newProductName: '',
                newProductBrand: '',
                quantity: it.quantity,
                unitPrice: it.unit_price,
                expirationDate: it.expiration_date || ''
            }));
        }
        return [itemVazio()];
    });
    const [fotosCompra, setFotosCompra] = useState(() => {
        if (compraParaEditar && Array.isArray(compraParaEditar.photos)) {
            return compraParaEditar.photos.map((url, idx) => ({
                id: `saved_${idx}_${Date.now()}`,
                previewUrl: url,
                ocrB64: (url || '').split(',')[1] || '',
                mimeType: 'image/jpeg',
                isPdf: false,
                fileName: `Foto ${idx + 1}`
            }));
        }
        return [];
    });

    const [salvando, setSalvando] = useState(false);
    const [lendoNota, setLendoNota] = useState(false);
    const [preparandoFotos, setPreparandoFotos] = useState(false);

    const totalNota = itens.reduce((acc, i) => acc + (Number(i.quantity || 0) * Number(i.unitPrice || 0)), 0);

    const atualizar = (idx, campos) => setItens(prev => prev.map((it, i) => i === idx ? { ...it, ...campos } : it));

    const escolherProduto = (idx, valor) => {
        if (valor === '__novo__') {
            atualizar(idx, { isNew: true, productId: '__novo__' });
            return;
        }
        const prod = produtos.find(p => p.id === valor);
        const ultimo = historicoPrecos.find(h => h.product_id === valor && Number(h.price) > 0);
        atualizar(idx, {
            isNew: false,
            productId: valor,
            quantity: prod ? Number(prod.default_quantity || 1) : 1,
            unitPrice: ultimo ? Number(ultimo.price) : (prod && Number(prod.default_price) > 0 ? Number(prod.default_price) : 0)
        });
    };

    const lerArquivoBase64 = (file) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || '').split(',')[1] || '');
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });

    const adicionarFotosCompra = async (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;
        setPreparandoFotos(true);
        try {
            const novosArquivos = [];
            for (const file of files) {
                const ehPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
                if (ehPdf) {
                    const pdfB64 = await lerArquivoBase64(file);
                    novosArquivos.push({
                        id: `pdf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                        previewUrl: '',
                        ocrB64: pdfB64,
                        mimeType: 'application/pdf',
                        isPdf: true,
                        fileName: file.name || 'nota.pdf'
                    });
                } else {
                    const ocrDataUrl = await comprimirImagem(file, 1280, 0.84);
                    const previewUrl = await comprimirImagem(file, 640, 0.62);
                    novosArquivos.push({
                        id: `foto_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                        previewUrl,
                        ocrB64: ocrDataUrl.split(',')[1] || '',
                        mimeType: 'image/jpeg',
                        isPdf: false,
                        fileName: file.name || 'foto.jpg'
                    });
                }
            }
            setFotosCompra(prev => [...prev, ...novosArquivos]);
            mostrarToast(`${novosArquivos.length} arquivo(s) adicionado(s)! Clique em "Extrair itens com IA".`);
        } catch (err) {
            console.error(err);
            mostrarToast('Erro ao carregar arquivo(s).', 'erro');
        } finally {
            setPreparandoFotos(false);
            e.target.value = '';
        }
    };

    const removerFotoCompra = (idFoto) => {
        setFotosCompra(prev => prev.filter(f => f.id !== idFoto));
    };

    // ---- Leitor de Cupom Fiscal com IA (Fotos ou PDF + Match com Estoque sem gravar antes de confirmar) ----
    const analisarFotosComIA = async () => {
        if (fotosCompra.length === 0) {
            mostrarToast('Adicione pelo menos uma foto ou PDF primeiro.', 'erro');
            return;
        }

        let apiKey = localStorage.getItem('gemini_api_key') || '';
        if (!apiKey) {
            apiKey = prompt('Digite sua chave GEMINI_API_KEY do Google AI Studio para ler cupons fiscais:') || '';
            if (apiKey.trim()) {
                apiKey = apiKey.trim();
                localStorage.setItem('gemini_api_key', apiKey);
                CB.saveDoc('settings', 'ia', { gemini_key: apiKey });
            } else {
                return;
            }
        }

        setLendoNota(true);
        try {
            const listaEstoque = produtos.map(p => ({ id: p.id, name: p.name, unit: p.unit }));
            const promptTexto = "Você lê cupons e notas fiscais (fotos ou PDF) de supermercados do Brasil. " +
                "Uma compra pode estar dividida em vários arquivos; unifique tudo sem duplicar itens. " +
                "Faça também o match inteligente de cada item comprado com a lista de produtos já cadastrados no estoque abaixo (mesmo com abreviações de cupom fiscal, ex: 'ARR BRC T JOAO 5KG' -> produto de Arroz branco 5kg).\n\n" +
                "PRODUTOS DO ESTOQUE ATUAL (id, name, unit):\n" + JSON.stringify(listaEstoque) + "\n\n" +
                "Extraia supermercado, data (AAAA-MM-DD) e itens. Responda ESTRITAMENTE em JSON: " +
                '{"supermercado": "Nome do mercado", "data": "AAAA-MM-DD", "itens": [{"produto": "Nome legivel do item", "marca": "", "quantidade": 1, "preco_unitario": 10.50, "id_item_estoque": "id correspondente do estoque ou string vazia"}]}. ' +
                "Se não houver correspondência no estoque, deixe id_item_estoque vazio. Não invente produtos.";

            const partes = [{ text: promptTexto }];
            fotosCompra.forEach(f => {
                if (f.ocrB64) partes.push({ inline_data: { mime_type: f.mimeType || 'image/jpeg', data: f.ocrB64 } });
            });

            const resJson = await chamarGeminiJSON(apiKey, partes, { temperature: 0 });
            if (!resJson || !Array.isArray(resJson.itens) || resJson.itens.length === 0) {
                throw new Error('A IA não conseguiu identificar os itens. Tente arquivos mais nítidos.');
            }

            if (resJson.supermercado) {
                const achado = establishments.find(e => normalizar(e).includes(normalizar(resJson.supermercado)) || normalizar(resJson.supermercado).includes(normalizar(e)));
                if (achado && achado !== 'Outro') {
                    setEstablishment(achado);
                    setCustomEstablishment('');
                } else {
                    setEstablishment('Outro');
                    setCustomEstablishment(resJson.supermercado);
                }
            }

            if (resJson.data && /^\d{4}-\d{2}-\d{2}$/.test(resJson.data)) {
                setPurchaseDate(resJson.data);
            }

            const idsValidos = new Set(produtos.map(p => p.id));
            const novosItensForm = [];
            for (const it of resJson.itens) {
                const nomeLimpo = (it.produto || '').trim();
                const marcaLimpa = (it.marca || '').trim();
                const precoUn = Number(it.preco_unitario || 0);
                const qtd = Number(it.quantidade || 1);
                if (!nomeLimpo || precoUn <= 0) continue;

                let prodEncontrado = (it.id_item_estoque && idsValidos.has(it.id_item_estoque))
                    ? produtos.find(p => p.id === it.id_item_estoque)
                    : null;
                if (!prodEncontrado) {
                    prodEncontrado = produtos.find(p => normalizar(p.name) === normalizar(nomeLimpo));
                }
                if (!prodEncontrado) {
                    prodEncontrado = acharProdutoDaOferta(nomeLimpo, produtos);
                }

                novosItensForm.push({
                    productId: prodEncontrado ? prodEncontrado.id : '__novo__',
                    isNew: !prodEncontrado,
                    newProductName: nomeLimpo,
                    newProductBrand: marcaLimpa,
                    quantity: qtd > 0 ? qtd : 1,
                    unitPrice: precoUn,
                    expirationDate: ''
                });
            }

            if (novosItensForm.length > 0) {
                setItens(novosItensForm);
                const novosCount = novosItensForm.filter(x => x.isNew).length;
                mostrarToast(`${novosItensForm.length} item(ns) extraído(s) (${novosCount} novo(s)). Confira a tabela antes de confirmar!`);
            } else {
                mostrarToast('Nenhum item com preço legível foi encontrado.', 'erro');
            }
        } catch (err) {
            console.error(err);
            mostrarToast(err.message || 'Erro ao processar arquivo(s) com a IA.', 'erro');
        } finally {
            setLendoNota(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const validos = itens.filter(i => (i.productId || (i.isNew && (i.newProductName || '').trim())) && Number(i.quantity) > 0);
        if (validos.length === 0) { mostrarToast('Escolha ou nomeie pelo menos um produto válido.', 'erro'); return; }

        const nomeFinalMercado = (establishment === 'Outro' && customEstablishment.trim()) ? customEstablishment.trim() : establishment;

        setSalvando(true);
        try {
            const compraId = editando ? compraParaEditar.id : `comp_${Date.now()}`;
            const ops = [];

            if (editando) {
                lotesValidade.filter(x => x.purchase_id === compraId).forEach(l => ops.push({ type: 'delete', col: 'product_expiration', id: l.id }));
                historicoPrecos.filter(x => x.purchase_id === compraId).forEach(h => ops.push({ type: 'delete', col: 'price_history', id: h.id }));
            }

            const prodsMap = new Map(produtos.map(p => [p.id, p]));
            const itensFormatados = validos.map((item, idx) => {
                let prodId = item.productId;
                let prodObj = prodId && prodId !== '__novo__' ? prodsMap.get(prodId) : null;
                if (item.isNew || !prodObj) {
                    const nomeNovo = (item.newProductName || 'Item Nota Fiscal').trim();
                    prodId = `prod_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`;
                    prodObj = {
                        id: prodId, name: nomeNovo, category: 'Outros', brand: (item.newProductBrand || '').trim(),
                        unit: 'unidade', default_quantity: Number(item.quantity) || 1, minimum_stock: 1,
                        default_price: Number(item.unitPrice) || 0, local_estoque: 'despensa',
                        image_url: '', notes: 'Cadastrado via Nota Fiscal', is_demo: false
                    };
                    ops.push({ type: 'set', col: 'products', id: prodId, data: prodObj });
                    prodsMap.set(prodId, prodObj);
                }
                return {
                    product_id: prodId,
                    product_name: prodObj.name,
                    quantity: Number(item.quantity),
                    unit_price: Number(item.unitPrice) || 0,
                    total_price: Number((Number(item.quantity) * (Number(item.unitPrice) || 0)).toFixed(2)),
                    expiration_date: item.expirationDate || ''
                };
            });

            const total = Number(itensFormatados.reduce((a, i) => a + i.total_price, 0).toFixed(2));
            const fotosParaSalvar = fotosCompra.map(f => f.previewUrl).filter(Boolean);

            ops.push({
                type: 'set', col: 'purchases', id: compraId,
                data: {
                    purchase_date: purchaseDate,
                    total,
                    notes: nomeFinalMercado,
                    purchase_items: itensFormatados,
                    photos: fotosParaSalvar,
                    from_nota: true,
                    is_demo: false
                }
            });

            for (let idx = 0; idx < itensFormatados.length; idx++) {
                const it = itensFormatados[idx];
                const prodObj = prodsMap.get(it.product_id);
                ops.push({
                    type: 'set', col: 'product_expiration', id: `lote_${compraId}_${idx}`,
                    data: {
                        product_id: it.product_id, quantity: it.quantity, expiration_date: it.expiration_date,
                        local_estoque: obterLocalEstoque(prodObj, null),
                        purchase_id: compraId, is_demo: false
                    }
                });
                if (it.unit_price > 0) {
                    ops.push({
                        type: 'set', col: 'price_history', id: `ph_${compraId}_${idx}`,
                        data: {
                            product_id: it.product_id, product_name: it.product_name,
                            brand: (prodObj && prodObj.brand) || '',
                            price: it.unit_price,
                            date: purchaseDate, source: nomeFinalMercado, purchase_id: compraId,
                            from_nota: true, from_site: false, is_demo: false
                        }
                    });
                    ops.push({
                        type: 'set', col: 'products', id: it.product_id,
                        data: { default_price: it.unit_price }
                    });
                }
            }

            const idsComprados = new Set(itensFormatados.map(i => i.product_id));
            listaCompras.filter(x => !x.purchased && x.product_id && idsComprados.has(x.product_id)).forEach(l => {
                ops.push({ type: 'set', col: 'shopping_list', id: l.id, data: { purchased: true } });
            });

            await CB.batchOps(ops);
            onSalvo();
        } catch (err) {
            console.error(err);
            mostrarToast('Erro ao salvar a compra.', 'erro');
        } finally {
            setSalvando(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl my-8 space-y-4">
                <div className="flex flex-wrap justify-between items-center gap-2">
                    <h3 className="text-base font-bold text-slate-800">
                        {editando ? '✏️ Editar compra finalizada' : focoNF ? '🧾 Importar Nota Fiscal (Foto/PDF)' : '🛒 Registrar nova compra'}
                    </h3>
                    <div className="flex gap-2">
                        <button type="button" onClick={onCatalogo} className="text-xs bg-violet-100 text-violet-800 font-bold px-3 py-1.5 rounded-xl">📋 Catálogo</button>
                        <button type="button" onClick={onNovoProduto} className="text-xs bg-violet-100 text-violet-800 font-bold px-3 py-1.5 rounded-xl">+ Produto</button>
                    </div>
                </div>

                {/* Banner de Leitura de Cupom Fiscal com IA (Fotos ou PDF) */}
                <div className={`bg-gradient-to-r from-violet-700 via-purple-700 to-indigo-800 text-white p-4 rounded-2xl space-y-3 shadow-sm ${focoNF ? 'ring-4 ring-amber-300' : ''}`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center space-x-2.5">
                            <span className="text-xl">🧾</span>
                            <div>
                                <p className="text-xs font-bold">Enviar Nota Fiscal (Câmera, Galeria ou PDF)</p>
                                <p className="text-[10px] text-purple-200">A IA extrai os itens, vincula ao seu estoque e atualiza os preços reais por mercado</p>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <label className="bg-white text-violet-800 hover:bg-purple-50 text-xs font-bold px-3 py-2 rounded-xl cursor-pointer shadow transition flex items-center space-x-1.5 whitespace-nowrap">
                                <Icon name="camera" className="w-3.5 h-3.5" />
                                <span>Câmera</span>
                                <input type="file" accept="image/*" capture="environment" onChange={adicionarFotosCompra} disabled={lendoNota || preparandoFotos} className="hidden" />
                            </label>
                            <label className="bg-violet-950/50 border border-white/30 text-white hover:bg-violet-950/70 text-xs font-bold px-3 py-2 rounded-xl cursor-pointer transition flex items-center space-x-1.5 whitespace-nowrap">
                                <Icon name="file-text" className="w-3.5 h-3.5" />
                                <span>Fotos / PDF</span>
                                <input type="file" accept="image/*,application/pdf" multiple onChange={adicionarFotosCompra} disabled={lendoNota || preparandoFotos} className="hidden" />
                            </label>
                        </div>
                    </div>

                    {fotosCompra.length > 0 && (
                        <div className="bg-white/10 rounded-xl p-2.5 space-y-2.5">
                            <div className="flex flex-wrap gap-2">
                                {fotosCompra.map((foto, i) => (
                                    <div key={foto.id} className="relative group w-16 h-16 rounded-xl overflow-hidden border border-white/30 bg-black/20 flex items-center justify-center">
                                        {foto.isPdf ? (
                                            <div className="text-center px-1">
                                                <span className="text-lg block">📄</span>
                                                <span className="text-[9px] text-white font-bold truncate block max-w-[54px]">{foto.fileName}</span>
                                            </div>
                                        ) : (
                                            <img src={foto.previewUrl} alt={`Arquivo ${i + 1}`} className="w-full h-full object-cover" />
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => removerFotoCompra(foto.id)}
                                            className="absolute top-0.5 right-0.5 bg-rose-600 text-white w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shadow"
                                            title="Remover arquivo"
                                        >
                                            ✕
                                        </button>
                                    </div>
                                ))}
                            </div>
                            <button
                                type="button"
                                onClick={analisarFotosComIA}
                                disabled={lendoNota || preparandoFotos}
                                className="w-full bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold text-xs py-2 rounded-xl shadow flex items-center justify-center space-x-1.5 disabled:opacity-50"
                            >
                                <Icon name="sparkles" className="w-4 h-4" />
                                <span>{lendoNota ? 'Analisando nota com IA...' : `Extrair e cruzar itens com IA (${fotosCompra.length} arquivo${fotosCompra.length > 1 ? 's' : ''})`}</span>
                            </button>
                        </div>
                    )}
                </div>
                {(lendoNota || preparandoFotos) && (
                    <p className="text-xs text-violet-700 font-bold animate-pulse text-center">
                        {preparandoFotos ? '⏳ Preparando arquivos...' : '⏳ Analisando itens, preços e cruzando com o estoque...'}
                    </p>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold mb-1">Supermercado / local</label>
                            <select value={establishment} onChange={e => setEstablishment(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-xs">
                                {establishments.map(est => <option key={est} value={est}>{est}</option>)}
                            </select>
                            {establishment === 'Outro' && (
                                <input
                                    type="text"
                                    placeholder="Digite o nome do supermercado..."
                                    value={customEstablishment}
                                    onChange={e => setCustomEstablishment(e.target.value)}
                                    className="w-full border border-violet-300 bg-violet-50/50 rounded-xl px-3 py-2 text-xs mt-2 font-semibold text-violet-900"
                                    required
                                />
                            )}
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">Data da compra</label>
                            <input type="date" value={purchaseDate} onChange={e => setPurchaseDate(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-xs" required />
                        </div>
                    </div>

                    <div className="border-t pt-3">
                        <div className="flex justify-between items-center mb-2">
                            <h4 className="text-xs font-bold text-slate-700">Conferência dos itens ({itens.length})</h4>
                            <span className="text-sm font-bold text-violet-800">Total: R$ {dinheiro(totalNota)}</span>
                        </div>
                        <div className="space-y-2.5 max-h-64 overflow-y-auto">
                            {itens.map((item, idx) => (
                                <div key={idx} className={`p-3 rounded-2xl space-y-2 border ${item.isNew ? 'bg-amber-50/60 border-amber-200' : 'bg-slate-50 border-slate-100'}`}>
                                    <div className="flex flex-wrap sm:flex-nowrap gap-2 items-center">
                                        <select value={item.isNew ? '__novo__' : item.productId} onChange={e => escolherProduto(idx, e.target.value)} className="w-full sm:flex-1 border rounded-xl px-2.5 py-2 text-xs bg-white">
                                            <option value="">Selecione o produto...</option>
                                            <option value="__novo__">➕ Criar novo item no estoque</option>
                                            {produtos.map(p => <option key={p.id} value={p.id}>{p.name} ({p.unit})</option>)}
                                        </select>
                                        <input type="number" step="0.01" min="0.01" placeholder="Qtd" value={item.quantity} onChange={e => atualizar(idx, { quantity: e.target.value })} className="w-20 border rounded-xl px-2 py-2 text-xs bg-white" title="Quantidade" />
                                        <input type="number" step="0.01" min="0" placeholder="R$ un." value={item.unitPrice} onChange={e => atualizar(idx, { unitPrice: e.target.value })} className="w-24 border rounded-xl px-2 py-2 text-xs bg-white" title="Preço unitário" />
                                        <input type="date" title="Validade (opcional)" value={item.expirationDate} onChange={e => atualizar(idx, { expirationDate: e.target.value })} className="w-32 border rounded-xl px-2 py-2 text-xs bg-white" />
                                        {itens.length > 1 && <button type="button" onClick={() => setItens(itens.filter((_, i) => i !== idx))} className="text-rose-500 font-bold px-2">✕</button>}
                                    </div>
                                    {item.isNew && (
                                        <input
                                            type="text"
                                            placeholder="Nome do novo produto no estoque..."
                                            value={item.newProductName}
                                            onChange={e => atualizar(idx, { newProductName: e.target.value })}
                                            className="w-full border border-amber-300 rounded-xl px-3 py-1.5 text-xs bg-white font-semibold text-slate-800"
                                            required
                                        />
                                    )}
                                </div>
                            ))}
                        </div>
                        <button type="button" onClick={() => setItens([...itens, itemVazio()])} className="mt-2.5 text-xs text-violet-700 font-bold hover:underline">+ Adicionar outro item</button>
                    </div>

                    <div className="flex justify-end space-x-2 pt-3 border-t">
                        <button type="button" onClick={onClose} className="px-4 py-2 text-xs text-slate-600">Cancelar</button>
                        <button type="submit" disabled={salvando || lendoNota} className="bg-violet-700 text-white px-5 py-2 rounded-xl text-xs font-bold disabled:opacity-50">
                            {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Confirmar compra'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function ModalConsumo({ produto, baixarDosLotes, onClose, onSalvo, mostrarToast }) {
    const [qtdConsumir, setQtdConsumir] = useState(1);
    const [salvando, setSalvando] = useState(false);

    const handleConsumir = async (e) => {
        e.preventDefault();
        const qtd = Number(qtdConsumir);
        if (!(qtd > 0) || qtd > produto.stockTotal) {
            mostrarToast(`Quantidade inválida. Disponível: ${produto.stockTotal} ${produto.unit}`, 'erro');
            return;
        }
        setSalvando(true);
        try {
            await baixarDosLotes(produto, qtd);
            await CB.saveDoc('consumption', `cons_${Date.now()}`, {
                product_id: produto.id, product_name: produto.name, quantity: qtd,
                consumed_at: new Date().toISOString(), notes: 'Consumo registrado'
            });
            onSalvo();
        } catch (err) {
            console.error(err);
            mostrarToast('Erro ao registrar consumo.', 'erro');
        } finally {
            setSalvando(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4">
                <h3 className="text-base font-bold text-slate-800">Registrar consumo</h3>
                <p className="text-xs text-slate-500">{produto.name} (disponível: <strong>{produto.stockTotal} {produto.unit}</strong>)</p>
                <form onSubmit={handleConsumir} className="space-y-3">
                    <div>
                        <label className="block text-xs font-semibold mb-1">Quantidade consumida ({produto.unit}):</label>
                        <input type="number" step="0.01" min="0.01" max={produto.stockTotal} value={qtdConsumir} onChange={e => setQtdConsumir(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-sm" required />
                    </div>
                    <div className="flex justify-end space-x-2 pt-2">
                        <button type="button" onClick={onClose} className="px-4 py-2 text-xs text-slate-600">Cancelar</button>
                        <button type="submit" disabled={salvando} className="bg-violet-700 text-white px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-50">Dar baixa</button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ---------- Modal: Detalhe da Compra com Edição ----------
function ModalDetalheCompra({ compra, onClose, onExcluir, onEditar, onFotoAmpliada }) {
    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
                <div className="flex justify-between items-center">
                    <h3 className="text-base font-bold text-slate-800">{compra.notes || 'Supermercado'}</h3>
                    <span className="text-xs font-bold text-violet-700 bg-violet-50 px-3 py-1 rounded-xl">R$ {dinheiro(compra.total)}</span>
                </div>
                <p className="text-xs text-slate-500">Data: {compra.purchase_date}</p>
                {Array.isArray(compra.photos) && compra.photos.length > 0 && (
                    <div className="space-y-1.5">
                        <p className="text-[11px] font-bold text-slate-600">📷 Fotos da nota/compra ({compra.photos.length})</p>
                        <div className="flex gap-2 overflow-x-auto pb-1">
                            {compra.photos.map((foto, idx) => (
                                <img
                                    key={idx}
                                    src={foto}
                                    alt={`Foto ${idx + 1}`}
                                    onClick={() => onFotoAmpliada && onFotoAmpliada({ url: foto, nome: `${compra.notes || 'Compra'} — Foto ${idx + 1}` })}
                                    className="w-16 h-16 object-cover rounded-xl border border-slate-200 cursor-pointer hover:opacity-90 shrink-0"
                                />
                            ))}
                        </div>
                    </div>
                )}
                <div className="space-y-2 max-h-60 overflow-y-auto">
                    {(compra.purchase_items || []).map((item, idx) => (
                        <div key={idx} className="flex justify-between items-center p-2.5 bg-slate-50 rounded-xl text-xs">
                            <div>
                                <p className="font-semibold">{item.product_name || 'Produto'}</p>
                                <p className="text-[10px] text-slate-500">{item.quantity} x R$ {dinheiro(item.unit_price)}</p>
                            </div>
                            <span className="font-bold">R$ {dinheiro(item.total_price)}</span>
                        </div>
                    ))}
                </div>
                <div className="flex space-x-2 pt-2">
                    <button onClick={() => onEditar(compra)} className="flex-1 bg-violet-50 hover:bg-violet-100 text-violet-800 py-2.5 rounded-xl text-xs font-bold">✏️ Editar compra</button>
                    <button onClick={onExcluir} className="px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 py-2.5 rounded-xl text-xs font-bold">Excluir</button>
                    <button onClick={onClose} className="px-3 bg-slate-100 hover:bg-slate-200 py-2.5 rounded-xl text-xs font-bold">Fechar</button>
                </div>
            </div>
        </div>
    );
}

function ModalBuscaGlobal({ produtosComEstoque, historicoPrecos, onClose }) {
    const [termo, setTermo] = useState('');
    const t = normalizar(termo);
    const prodRes = t ? produtosComEstoque.filter(p => normalizar(p.name).includes(t)) : [];
    const precosRes = t ? historicoPrecos.filter(h => normalizar(h.product_name).includes(t)) : [];

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
                <div className="flex justify-between items-center">
                    <h3 className="text-base font-bold text-slate-800">🔍 Pesquisa global</h3>
                    <button onClick={onClose} className="text-slate-400 font-bold px-2">✕</button>
                </div>
                <input type="text" placeholder="Digite o nome do produto (ex: café, arroz)..." value={termo} onChange={e => setTermo(e.target.value)} className="w-full border rounded-2xl px-4 py-2.5 text-xs shadow-sm" autoFocus />
                <div className="space-y-3 max-h-72 overflow-y-auto">
                    {prodRes.map(p => (
                        <div key={p.id} className="p-3 bg-violet-50/60 border border-violet-100 rounded-xl text-xs flex justify-between gap-2">
                            <span className="font-bold text-slate-800">📦 {p.name}</span>
                            <span className="font-bold text-violet-700 whitespace-nowrap">Estoque: {p.stockTotal} {p.unit}</span>
                        </div>
                    ))}
                    {precosRes.slice(0, 8).map(h => (
                        <div key={h.id} className="p-3 bg-slate-50 rounded-xl text-xs flex justify-between gap-2">
                            <span>🏷️ {h.product_name} ({h.source})</span>
                            <span className="font-bold whitespace-nowrap">R$ {dinheiro(h.price)} ({h.date})</span>
                        </div>
                    ))}
                    {t && prodRes.length === 0 && precosRes.length === 0 && <p className="text-xs text-slate-400 text-center py-4">Nenhum resultado.</p>}
                </div>
            </div>
        </div>
    );
}

function ModalConfig({ user, modoLocal, dados, onClose, mostrarToast }) {
    const [apiKey, setApiKey] = useState(localStorage.getItem('gemini_api_key') || '');

    const salvarApiKey = () => {
        localStorage.setItem('gemini_api_key', apiKey.trim());
        CB.saveDoc('settings', 'ia', { gemini_key: apiKey.trim() });
        mostrarToast('Chave da IA salva com sucesso!');
    };

    const exportar = () => {
        const blob = new Blob([JSON.stringify({ ...dados, versao: 'central-compras-v2', exportadoEm: new Date().toISOString() }, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `backup-central-compras-${hojeISO()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        mostrarToast('Backup exportado!');
    };

    const importar = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (ev) => {
            try {
                const parsed = JSON.parse(ev.target.result);
                if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.produtos)) throw new Error('inválido');
                if (!confirm('Restaurar os dados deste backup? Itens com o mesmo código serão sobrescritos.')) return;
                const ops = [];
                for (const [chave, colecao] of COLECOES_BACKUP) {
                    for (const item of (parsed[chave] || [])) {
                        if (item && item.id) ops.push({ type: 'set', col: colecao, id: item.id, data: item });
                    }
                }
                if (ops.length > 0) await CB.batchOps(ops);
                mostrarToast('Backup restaurado!');
                onClose();
            } catch (err) {
                console.error(err);
                mostrarToast('Arquivo de backup inválido.', 'erro');
            }
        };
        reader.readAsText(file);
        e.target.value = '';
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
                <h3 className="text-base font-bold text-slate-800">⚙️ Configurações e backup</h3>
                
                <div className="bg-slate-50 border p-3.5 rounded-2xl space-y-2">
                    <label className="block text-xs font-bold text-slate-800">Chave GEMINI_API_KEY (IA):</label>
                    <div className="flex gap-2">
                        <input
                            type="password"
                            placeholder="AIzaSy..."
                            value={apiKey}
                            onChange={e => setApiKey(e.target.value)}
                            className="flex-1 border rounded-xl px-3 py-1.5 text-xs bg-white"
                        />
                        <button onClick={salvarApiKey} className="bg-violet-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold">Salvar</button>
                    </div>
                    <p className="text-[10px] text-slate-500">Usada na baixa por voz/texto, leitura de notas fiscais (foto/PDF), sugestão de receitas e cruzamento de ofertas.</p>
                </div>

                {modoLocal ? (
                    <div className="bg-amber-50 border border-amber-200 p-3 rounded-2xl text-xs text-amber-800">
                        <strong>Modo local:</strong> os dados ficam apenas neste navegador. Exporte backups com frequência ou configure o Firebase para sincronizar.
                    </div>
                ) : (
                    <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-2xl text-xs text-emerald-800">
                        <strong>Sincronização ativa</strong>{user.email ? ` (${user.email})` : ''}: produtos, fotos, compras e lotes ficam salvos na nuvem e aparecem em todos os aparelhos autorizados.
                    </div>
                )}
                <div className="space-y-2 pt-2">
                    <button onClick={exportar} className="w-full bg-violet-700 hover:bg-violet-600 text-white py-2.5 rounded-xl text-xs font-bold">Exportar backup completo (.json)</button>
                    <label className="block w-full text-center bg-slate-100 hover:bg-slate-200 text-slate-700 py-2.5 rounded-xl text-xs font-bold cursor-pointer">
                        Restaurar backup (.json)
                        <input type="file" accept=".json" onChange={importar} className="hidden" />
                    </label>
                </div>
                <button onClick={onClose} className="w-full text-xs text-slate-500 pt-2">Fechar</button>
            </div>
        </div>
    );
}

const MONITOR_INTERVALO_MS = 30 * 60 * 1000;

function parseCsv(texto) {
    const t = (texto || '').replace(/^/, '');
    const primeira = t.split(/\r?\n/)[0] || '';
    const sep = (primeira.match(/;/g) || []).length > (primeira.match(/,/g) || []).length ? ';' : ',';
    const linhas = [];
    let campo = '', linha = [], aspas = false;
    for (let i = 0; i < t.length; i++) {
        const c = t[i];
        if (aspas) {
            if (c === '"') { if (t[i + 1] === '"') { campo += '"'; i++; } else aspas = false; }
            else campo += c;
        } else if (c === '"') {
            aspas = true;
        } else if (c === sep) {
            linha.push(campo); campo = '';
        } else if (c === '\n' || c === '\r') {
            if (c === '\r' && t[i + 1] === '\n') i++;
            linha.push(campo); campo = '';
            if (linha.some(x => x.trim() !== '')) linhas.push(linha);
            linha = [];
        } else {
            campo += c;
        }
    }
    linha.push(campo);
    if (linha.some(x => x.trim() !== '')) linhas.push(linha);
    return linhas;
}

function parsePreco(v) {
    let s = String(v || '').replace(/R\$|\s/g, '');
    if (!s) return NaN;
    if (s.includes(',') && s.includes('.')) s = s.replace(/\./g, '').replace(',', '.');
    else if (s.includes(',')) s = s.replace(',', '.');
    return parseFloat(s);
}

function parseDataOferta(v) {
    const s = String(v || '').trim();
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    return hojeISO();
}

function parseValidadeOferta(v) {
    const s = String(v || '').trim();
    if (!s) return '';
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    return '';
}

function nomeMercadoPadrao(nome) {
    const n = normalizar(nome);
    if (!n) return nome;
    const achado = INITIAL_ESTABLISHMENTS.find(e => e !== 'Outro' && (normalizar(e).includes(n) || n.includes(normalizar(e))));
    return achado || nome.trim();
}

function linhasParaOfertas(texto) {
    const linhas = parseCsv(texto);
    if (linhas.length === 0) return [];
    const nomes = linhas[0].map(c => normalizar(c));
    const temCab = nomes.includes('produto') || nomes.includes('preco') || nomes.includes('data');
    let idx;
    if (temCab) {
        const achar = (...ops) => nomes.findIndex(n => ops.includes(n));
        idx = {
            data: achar('data'),
            mercado: achar('supermercado', 'mercado', 'loja'),
            produto: achar('produto', 'item', 'nome'),
            marca: achar('marca', 'brand'),
            preco: achar('preco', 'valor'),
            validade: achar('validade', 'vencimento', 'expira'),
            link: achar('link', 'url'),
            id_item_estoque: achar('id_item_estoque', 'product_id')
        };
    } else {
        const legado5 = parsePreco(linhas[0][3]) > 0;
        idx = legado5
            ? { data: 0, mercado: 1, produto: 2, marca: -1, preco: 3, validade: -1, link: 4, id_item_estoque: -1 }
            : { data: 0, mercado: 1, produto: 2, marca: 3, preco: 4, validade: 5, link: 6, id_item_estoque: 7 };
    }
    const saida = [];
    (temCab ? linhas.slice(1) : linhas).forEach(l => {
        const produto = (l[idx.produto] || '').trim();
        const mercado = (l[idx.mercado] || '').trim();
        const preco = parsePreco(l[idx.preco]);
        if (!produto || !mercado || !(preco > 0)) return;
        const item = {
            data: idx.data >= 0 ? parseDataOferta(l[idx.data]) : hojeISO(),
            mercado: nomeMercadoPadrao(mercado),
            produto,
            marca: idx.marca >= 0 ? (l[idx.marca] || '').trim() : '',
            preco,
            validade: idx.validade >= 0 ? parseValidadeOferta(l[idx.validade]) : '',
            link: idx.link >= 0 ? (l[idx.link] || '').trim() : '',
            id_item_estoque: idx.id_item_estoque >= 0 ? (l[idx.id_item_estoque] || '').trim() : ''
        };
        if (ehOfertaVigente(item)) saida.push(item);
    });
    return saida;
}

function resolverProdutoOferta(o, prods) {
    if (o && o.id_item_estoque) {
        const pId = prods.find(p => p.id === o.id_item_estoque);
        if (pId) return pId;
    }
    return acharProdutoDaOferta(o.produto, prods);
}

function MonitorOfertas({ visivel, produtos, historicoPrecos, onOfertasAtualizadas, executar, mostrarToast }) {
    const [csvUrl, setCsvUrl] = useState('');
    const [desativadoManual, setDesativadoManual] = useState(false);
    const [urlInput, setUrlInput] = useState('');
    const [ofertas, setOfertas] = useState([]);
    const [status, setStatus] = useState('inativo');
    const [erro, setErro] = useState('');
    const [ultimaLeitura, setUltimaLeitura] = useState(null);
    const [filtroMercado, setFiltroMercado] = useState('Todos');
    const [soMeus, setSoMeus] = useState(false);
    const [busca, setBusca] = useState('');
    const [textoManual, setTextoManual] = useState('');
    const [cruzandoIA, setCruzandoIA] = useState(false);

    const dadosRef = React.useRef({});
    dadosRef.current = { produtos, historicoPrecos };

    const processar = async (texto, mesclar) => {
        const lista = linhasParaOfertas(texto).filter(ehOfertaVigente);
        const { produtos: prods, historicoPrecos: hist } = dadosRef.current;
        const mercadosCarregados = new Set(lista.map(o => normalizar(o.mercado)));

        const idsNovosAtivos = new Set();
        const matchedParaGravar = [];
        for (const o of [...lista].sort((a, b) => a.data.localeCompare(b.data))) {
            const prod = resolverProdutoOferta(o, prods);
            if (!prod) continue;
            const id = `site_${slug(o.mercado)}_${slug(o.produto)}_${o.data}`;
            idsNovosAtivos.add(id);
            matchedParaGravar.push({ o, prod, id });
        }

        const paraExpirar = new Set();
        for (const h of hist) {
            if (!h.from_site || h.expired) continue;
            const vencida = !ehOfertaVigente(h);
            const removidaDoMercado = mercadosCarregados.has(normalizar(h.source)) && !idsNovosAtivos.has(h.id);
            if (vencida || removidaDoMercado) {
                paraExpirar.add(h.id);
                await CB.saveDoc('price_history', h.id, { expired: true });
            }
        }

        const ultimoPreco = {};
        [...hist]
            .filter(h => !h.expired && !paraExpirar.has(h.id) && ehOfertaVigente(h))
            .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
            .forEach(h => {
                ultimoPreco[`${h.product_id}|${normalizar(h.source)}`] = Number(h.price);
            });
        const existentesAtivos = new Set(hist.filter(h => !h.expired && !paraExpirar.has(h.id)).map(h => h.id));
        let gravados = 0;
        for (const { o, prod, id } of matchedParaGravar) {
            const chave = `${prod.id}|${normalizar(o.mercado)}`;
            const linkEfetivo = /^https?:\/\//i.test(o.link || '') ? o.link : (LINKS_MERCADOS[o.mercado] || '');
            const marcaEfetiva = o.marca || prod.brand || '';
            if (existentesAtivos.has(id)) { ultimoPreco[chave] = o.preco; continue; }
            if (ultimoPreco[chave] === o.preco) continue;
            await CB.saveDoc('price_history', id, {
                product_id: prod.id,
                product_name: prod.name,
                brand: marcaEfetiva,
                price: o.preco,
                date: o.data,
                validade: o.validade || '',
                link: linkEfetivo,
                source: o.mercado,
                from_site: true,
                expired: false,
                is_demo: false
            });
            existentesAtivos.add(id);
            ultimoPreco[chave] = o.preco;
            gravados++;
        }
        setOfertas(prev => mesclar ? [...prev.filter(p => ehOfertaVigente(p) && !mercadosCarregados.has(normalizar(p.mercado))), ...lista] : lista);
        return { total: lista.length, gravados };
    };

    useEffect(() => {
        return CB.subscribeCollection('settings', (docs) => {
            const d = docs.find(x => x.id === 'ofertas');
            const url = (d && d.csv_url) || '';
            setCsvUrl(url);
            setDesativadoManual(!!(d && d.desativado));
            setUrlInput(prev => prev || url);
        }, (e) => console.error(e));
    }, []);

    const urlPadraoRepo = (typeof window !== 'undefined' && /^https?:$/i.test(window.location.protocol)) ? './dados/ofertas.csv' : '';
    const urlEfetiva = desativadoManual ? '' : (csvUrl || urlPadraoRepo);

    useEffect(() => {
        if (!urlEfetiva) { setStatus('inativo'); return; }
        let cancelado = false;
        const buscar = async () => {
            setStatus('lendo');
            try {
                const res = await fetch(urlEfetiva + (urlEfetiva.includes('?') ? '&' : '?') + '_=' + Date.now());
                if (!csvUrl && res.status === 404) {
                    if (!cancelado) { setErro(''); setStatus('inativo'); }
                    return;
                }
                if (!res.ok) throw new Error('HTTP ' + res.status);
                const texto = await res.text();
                if (/^\s*<(!doctype|html)/i.test(texto)) throw new Error('A resposta não é um CSV. A planilha está publicada na web?');
                if (cancelado) return;
                await processar(texto, false);
                if (cancelado) return;
                setErro(''); setStatus('ok'); setUltimaLeitura(new Date());
            } catch (e) {
                if (cancelado) return;
                console.error(e);
                setErro(e.message || 'Falha ao ler a planilha.');
                setStatus('erro');
            }
        };
        buscar();
        const t = setInterval(buscar, MONITOR_INTERVALO_MS);
        return () => { cancelado = true; clearInterval(t); };
    }, [urlEfetiva, csvUrl]);

    const atuais = useMemo(() => {
        const mapa = {};
        ofertas.filter(ehOfertaVigente).forEach(o => {
            const k = `${normalizar(o.mercado)}|${normalizar(o.produto)}`;
            if (!mapa[k] || o.data >= mapa[k].data) mapa[k] = o;
        });
        return Object.values(mapa).map(o => {
            const prod = resolverProdutoOferta(o, produtos);
            let vsMedia = null;
            if (prod) {
                const ps = historicoPrecos.filter(h => h.product_id === prod.id && !h.expired).map(h => Number(h.price)).filter(v => v > 0);
                if (ps.length > 1) {
                    const media = ps.reduce((a, b) => a + b, 0) / ps.length;
                    vsMedia = ((media - o.preco) / media) * 100;
                }
            }
            const marca = o.marca || (prod && prod.brand) || '';
            const link = /^https?:\/\//i.test(o.link || '') ? o.link : (LINKS_MERCADOS[o.mercado] || '');
            return { ...o, prod, vsMedia, marca, link };
        });
    }, [ofertas, produtos, historicoPrecos]);

    useEffect(() => {
        if (onOfertasAtualizadas) onOfertasAtualizadas(atuais);
    }, [atuais, onOfertasAtualizadas]);

    const cruzarOfertasComIA = async () => {
        const semMatch = atuais.filter(o => !o.prod);
        if (semMatch.length === 0) {
            mostrarToast('Todas as ofertas ativas já estão vinculadas ao seu estoque!');
            return;
        }
        if (produtos.length === 0) {
            mostrarToast('Cadastre itens no estoque primeiro para cruzar com as ofertas.', 'erro');
            return;
        }
        const apiKey = localStorage.getItem('gemini_api_key') || '';
        setCruzandoIA(true);
        try {
            const itensEst = produtos.map(p => ({ id: p.id, nome: p.name }));
            const nomesOf = [...new Set(semMatch.slice(0, 80).map(o => o.produto))];
            const prompt = 'Vincule nomes abreviados de ofertas de supermercado aos itens do estoque doméstico.\n\n' +
                'ESTOQUE (id e nome):\n' + JSON.stringify(itensEst) + '\n\n' +
                'OFERTAS SEM VÍNCULO:\n' + JSON.stringify(nomesOf) + '\n\n' +
                'Responda JSON: {"matches": [{"produto_oferta": "...", "id_item_estoque": "id ou string vazia"}]}';
            const res = await chamarGeminiJSON(apiKey, [{ text: prompt }], { temperature: 0 });
            const matches = Array.isArray(res?.matches) ? res.matches : (Array.isArray(res) ? res : []);
            const validIds = new Set(produtos.map(p => p.id));
            const mapa = new Map();
            matches.forEach(m => {
                if (m && m.produto_oferta && m.id_item_estoque && validIds.has(m.id_item_estoque)) {
                    mapa.set(m.produto_oferta, m.id_item_estoque);
                }
            });
            if (mapa.size === 0) {
                mostrarToast('Nenhuma nova correspondência encontrada pela IA.');
                return;
            }
            const ops = [];
            semMatch.forEach(o => {
                const prodId = mapa.get(o.produto);
                const prod = prodId ? produtos.find(p => p.id === prodId) : null;
                if (!prod) return;
                const id = `site_${slug(o.mercado)}_${slug(o.produto)}_${o.data}`;
                const linkEfetivo = /^https?:\/\//i.test(o.link || '') ? o.link : (LINKS_MERCADOS[o.mercado] || '');
                ops.push({
                    type: 'set', col: 'price_history', id,
                    data: {
                        product_id: prod.id, product_name: prod.name, brand: o.marca || prod.brand || '',
                        price: o.preco, date: o.data, validade: o.validade || '', link: linkEfetivo,
                        source: o.mercado, from_site: true, expired: false, is_demo: false
                    }
                });
            });
            if (ops.length > 0) await CB.batchOps(ops);
            setOfertas(prev => prev.map(o => mapa.has(o.produto) ? { ...o, id_item_estoque: mapa.get(o.produto) } : o));
            mostrarToast(`${mapa.size} oferta(s) vinculada(s) ao estoque com IA!`);
        } catch (err) {
            console.error(err);
            mostrarToast(err.message || 'Erro ao cruzar ofertas com IA.', 'erro');
        } finally {
            setCruzandoIA(false);
        }
    };

    if (!visivel) return null;

    const salvarUrl = () => executar(async () => {
        const u = urlInput.trim();
        if (u && !/^https?:\/\//i.test(u) && !u.startsWith('./')) {
            mostrarToast('Cole um link que comece com https:// ou use ./dados/ofertas.csv', 'erro');
            return;
        }
        await CB.saveDoc('settings', 'ofertas', { csv_url: u, desativado: false });
        setDesativadoManual(false);
        mostrarToast(u ? 'Link salvo. Leitura automática ativada!' : 'Usando leitura automática de ./dados/ofertas.csv.');
    });

    const importarManual = () => executar(async () => {
        if (!textoManual.trim()) return;
        const r = await processar(textoManual, true);
        setUltimaLeitura(new Date());
        setTextoManual('');
        mostrarToast(`${r.total} oferta(s) lida(s); ${r.gravados} preço(s) novo(s) no histórico.`);
    });

    const cadastrar = (o) => executar(async () => {
        const id = `site_${slug(o.produto)}`;
        const linkEfetivo = /^https?:\/\//i.test(o.link || '') ? o.link : (LINKS_MERCADOS[o.mercado] || '');
        await CB.saveDoc('products', id, {
            name: o.produto, category: 'Outros', brand: o.marca || '', unit: 'unidade',
            default_quantity: 1, minimum_stock: 1, default_price: o.preco,
            local_estoque: 'Itens no armário', image_url: '',
            notes: 'Cadastrado pelo monitor de ofertas', is_demo: false
        });
        await CB.saveDoc('price_history', `site_${slug(o.mercado)}_${slug(o.produto)}_${o.data}`, {
            product_id: id, product_name: o.produto, brand: o.marca || '', price: o.preco,
            date: o.data, validade: o.validade || '', link: linkEfetivo,
            source: o.mercado, from_site: true, expired: false, is_demo: false
        });
        mostrarToast('Produto cadastrado e preço registrado!');
    });

    const mercados = [...new Set(atuais.map(o => o.mercado))].sort();
    const t = normalizar(busca);
    const filtradas = atuais
        .filter(o => (filtroMercado === 'Todos' || o.mercado === filtroMercado)
            && (!soMeus || o.prod)
            && (!t || normalizar(o.produto + ' ' + (o.marca || '')).includes(t)))
        .sort((a, b) => (b.prod ? 1 : 0) - (a.prod ? 1 : 0)
            || (b.vsMedia === null ? -999 : b.vsMedia) - (a.vsMedia === null ? -999 : a.vsMedia)
            || a.produto.localeCompare(b.produto));

    const rotuloStatus = {
        inativo: { txt: 'Desativado', cls: 'bg-slate-100 text-slate-600' },
        lendo: { txt: 'Lendo...', cls: 'bg-amber-100 text-amber-800' },
        ok: { txt: 'Ativo', cls: 'bg-emerald-100 text-emerald-700' },
        erro: { txt: 'Erro', cls: 'bg-rose-100 text-rose-700' }
    }[status];

    return (
        <div className="space-y-6">
            <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 space-y-3">
                <div className="flex flex-wrap justify-between items-start gap-2">
                    <div>
                        <h2 className="text-lg font-bold text-slate-800">🌐 Ofertas dos sites dos supermercados</h2>
                        <p className="text-xs text-slate-500">Lê os encartes/planilha do coletor (colunas: data, supermercado, produto, marca, preco, validade, link) ao abrir e a cada 30 min, limpando ofertas expiradas automaticamente.</p>
                    </div>
                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${rotuloStatus.cls}`}>{rotuloStatus.txt}</span>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                    <input type="url" placeholder={urlPadraoRepo && !desativadoManual ? 'Automático: ./dados/ofertas.csv (ou cole outra URL CSV https://...)' : 'https://docs.google.com/spreadsheets/d/e/.../pub?output=csv'} value={urlInput} onChange={e => setUrlInput(e.target.value)} className="flex-1 border rounded-xl px-3 py-2 text-xs" />
                    <button onClick={salvarUrl} className="bg-violet-700 hover:bg-violet-600 text-white px-4 py-2 rounded-xl text-xs font-bold">{urlEfetiva ? 'Atualizar link' : 'Salvar e ativar'}</button>
                    {urlEfetiva && <button onClick={() => { setUrlInput(''); executar(async () => { await CB.saveDoc('settings', 'ofertas', { csv_url: '', desativado: true }); setDesativadoManual(true); setOfertas([]); mostrarToast('Monitoramento desativado.'); }); }} className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-bold">Desativar</button>}
                </div>
                {ultimaLeitura && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[11px] text-slate-500">Última leitura: {ultimaLeitura.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} • {atuais.length} oferta(s) vigente(s) • {atuais.filter(o => o.prod).length} nos seus produtos</p>
                        {atuais.some(o => !o.prod) && (
                            <button onClick={cruzarOfertasComIA} disabled={cruzandoIA} className="text-[11px] bg-violet-100 hover:bg-violet-200 text-violet-800 font-bold px-3 py-1.5 rounded-xl flex items-center gap-1 disabled:opacity-50">
                                <Icon name="sparkles" className="w-3.5 h-3.5" />
                                <span>{cruzandoIA ? 'Cruzando...' : 'Cruzar ofertas com IA'}</span>
                            </button>
                        )}
                    </div>
                )}
                {erro && <p className="text-xs text-rose-600">⚠️ {erro}</p>}
                <details className="text-xs text-slate-600">
                    <summary className="cursor-pointer font-bold text-violet-700">Testar colando linhas manualmente</summary>
                    <textarea value={textoManual} onChange={e => setTextoManual(e.target.value)} placeholder={'data,supermercado,produto,marca,preco,validade,link\n2026-11-18,Tatico,Arroz Branco 5kg,Tio João,26.90,2026-11-25,https://taticobaratotododia.com.br/gyn/tabloide/'} className="w-full h-24 border rounded-xl p-3 text-xs font-mono mt-2" />
                    <button onClick={importarManual} className="mt-2 bg-violet-100 text-violet-800 px-4 py-2 rounded-xl text-xs font-bold">Importar linhas</button>
                </details>
            </div>

            {atuais.length > 0 && (
                <div className="space-y-3">
                    <div className="flex flex-wrap gap-1.5 items-center">
                        <button onClick={() => setFiltroMercado('Todos')} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${filtroMercado === 'Todos' ? 'bg-violet-700 text-white' : 'bg-slate-100 text-slate-600'}`}>Todos</button>
                        {mercados.map(m => (
                            <button key={m} onClick={() => setFiltroMercado(m)} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${filtroMercado === m ? 'bg-violet-700 text-white' : 'bg-slate-100 text-slate-600'}`}>{m.replace('Supermercado ', '')}</button>
                        ))}
                        <label className="flex items-center space-x-1.5 text-xs text-slate-600 ml-2 cursor-pointer">
                            <input type="checkbox" checked={soMeus} onChange={e => setSoMeus(e.target.checked)} className="accent-violet-700" />
                            <span>Só meus produtos</span>
                        </label>
                    </div>
                    <input type="text" placeholder="Buscar produto ou marca nas ofertas..." value={busca} onChange={e => setBusca(e.target.value)} className="w-full bg-white border rounded-2xl px-4 py-2.5 text-xs shadow-sm" />
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtradas.map(o => {
                    const dias = calcularDiasParaVencer(o.data);
                    const antiga = dias !== null && dias < -7;
                    return (
                        <div key={`${o.mercado}|${o.produto}`} className={`bg-white rounded-3xl p-5 shadow-sm border flex flex-col justify-between ${o.prod ? 'border-violet-200' : 'border-slate-200'} ${antiga ? 'opacity-60' : ''}`}>
                            <div>
                                <div className="flex justify-between items-start gap-2 mb-2">
                                    <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full">{o.mercado.replace('Supermercado ', '')}</span>
                                    {o.vsMedia !== null && o.vsMedia > 0 && <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">-{o.vsMedia.toFixed(0)}% vs sua média</span>}
                                </div>
                                <h4 className="text-sm font-bold text-slate-800">{o.produto}</h4>
                                {o.marca && (
                                    <span className="inline-block mt-1 text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">🏷️ {o.marca}</span>
                                )}
                                <p className="text-[11px] text-slate-500 mt-1">
                                    {o.data}{o.validade ? ` • válido até ${o.validade}` : ''}{antiga ? ' • possivelmente desatualizada' : ''}
                                </p>
                                {o.prod && <p className="text-[11px] text-violet-700 font-semibold mt-1">✅ Seu produto: {o.prod.name}</p>}
                            </div>
                            <div className="flex justify-between items-center mt-3 pt-3 border-t">
                                <span className="text-base font-bold text-violet-800">R$ {dinheiro(o.preco)}</span>
                                <div className="flex gap-2 items-center">
                                    {/^https?:\/\//i.test(o.link) && (
                                        <a href={o.link} target="_blank" rel="noopener noreferrer" className="text-[11px] text-violet-700 font-bold hover:underline inline-flex items-center gap-1">
                                            <Icon name="external-link" className="w-3 h-3" />
                                            <span>Conferir na fonte</span>
                                        </a>
                                    )}
                                    {!o.prod && <button onClick={() => cadastrar(o)} className="text-[11px] bg-violet-100 text-violet-800 font-bold px-2.5 py-1 rounded-lg hover:bg-violet-200">+ Monitorar</button>}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
            {atuais.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-8">{urlEfetiva ? 'Nenhuma oferta vigente lida ainda. Confira se o arquivo CSV tem ofertas válidas.' : 'Cole acima o link CSV da planilha do coletor ou ative ./dados/ofertas.csv para começar.'}</p>
            )}
            {atuais.length > 0 && filtradas.length === 0 && <p className="text-xs text-slate-400 text-center py-6">Nenhuma oferta neste filtro.</p>}
        </div>
    );
}

function CardapioRUView({ executar, mostrarToast }) {
    const [config, setConfig] = useState({
        unidade: 'Colemar Natal e Silva',
        titulo: '',
        dias: [],
        fonte_pagina_url: 'https://ru-ufg.web.ufg.br/tabs/cardapio',
        atualizado_em: '',
        palavras_chave: [
            { termo: 'strogonoff', ativo: true },
            { termo: 'lasanha', ativo: true },
            { termo: 'feijoada', ativo: false },
            { termo: 'frango assado', ativo: true }
        ]
    });
    const [novoTermo, setNovoTermo] = useState('');
    const [diaFiltro, setDiaFiltro] = useState('todos');

    useEffect(() => {
        return CB.subscribeCollection('settings', (docs) => {
            const doc = docs.find(d => d.id === 'cardapio_ru');
            if (doc) {
                setConfig(prev => ({
                    ...prev,
                    ...doc,
                    fonte_pagina_url: doc.fonte_pagina_url || prev.fonte_pagina_url,
                    palavras_chave: Array.isArray(doc.palavras_chave) ? doc.palavras_chave : prev.palavras_chave,
                    dias: Array.isArray(doc.dias) ? doc.dias : []
                }));
            }
        });
    }, []);

    const salvarConfig = (parcial) => executar(async () => {
        const proximo = { ...config, ...parcial };
        setConfig(proximo);
        await CB.saveDoc('settings', 'cardapio_ru', {
            unidade: proximo.unidade,
            palavras_chave: proximo.palavras_chave
        });
    });

    const adicionarTermo = (e) => {
        e.preventDefault();
        const termo = novoTermo.trim();
        if (!termo) return;
        if (config.palavras_chave.some(p => normalizar(p.termo) === normalizar(termo))) {
            mostrarToast('Esse item já está na lista.', 'erro');
            return;
        }
        const lista = [...config.palavras_chave, { termo, ativo: true }];
        setNovoTermo('');
        salvarConfig({ palavras_chave: lista });
        mostrarToast('Alerta adicionado!');
    };

    const alternarTermo = (idx) => {
        const lista = config.palavras_chave.map((p, i) => i === idx ? { ...p, ativo: !p.ativo } : p);
        salvarConfig({ palavras_chave: lista });
    };

    const removerTermo = (idx) => {
        const lista = config.palavras_chave.filter((_, i) => i !== idx);
        salvarConfig({ palavras_chave: lista });
    };

    const diasSemanaNomes = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
    const hojeNome = diasSemanaNomes[new Date().getDay()];
    const termosAtivos = config.palavras_chave.filter(p => p.ativo).map(p => normalizar(p.termo)).filter(Boolean);
    const diasExibidos = config.dias.filter(d => {
        if (diaFiltro === 'todos') return true;
        if (diaFiltro === 'hoje') return normalizar(d.dia_semana) === normalizar(hojeNome);
        return normalizar(d.dia_semana) === normalizar(diaFiltro);
    });

    const temFavorito = (ref) => {
        if (!ref || termosAtivos.length === 0) return false;
        const texto = normalizar(typeof ref === 'string' ? ref : Object.values(ref).join(' '));
        return termosAtivos.some(t => texto.includes(t));
    };

    const renderRefeicao = (titulo, ref) => {
        if (!ref || (typeof ref === 'object' && !Object.values(ref).some(v => String(v || '').trim()))) {
            return <p className="text-[11px] text-slate-400 italic">Sem {titulo.toLowerCase()}</p>;
        }
        const destaque = temFavorito(ref);
        const campos = typeof ref === 'string'
            ? [['Cardápio', ref]]
            : [
                ['Principal', ref.principal],
                ['Vegetariano', ref.vegetariano],
                ['Vegano', ref.vegano],
                ['Guarnição', ref.guarnicao],
                ['Acompanhamentos', ref.acompanhamentos],
                ['Salada', ref.salada],
                ['Sobremesa', ref.sobremesa],
                ['Suco', ref.suco]
            ].filter(([, v]) => String(v || '').trim());

        return (
            <div className={`rounded-2xl p-3 border ${destaque ? 'bg-amber-50 border-amber-300' : 'bg-slate-50 border-slate-100'}`}>
                <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-slate-800">{titulo}</span>
                    {destaque && <span className="text-[10px] font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full">⭐ Tem item favorito!</span>}
                </div>
                <div className="space-y-1">
                    {campos.map(([rotulo, valor]) => (
                        <p key={rotulo} className="text-[11px] text-slate-600 leading-snug">
                            <strong className="text-slate-700">{rotulo}:</strong> {valor}
                        </p>
                    ))}
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h2 className="text-base font-bold text-slate-800">🍽️ Cardápio RU — UFG</h2>
                        <p className="text-xs text-slate-500">
                            {config.titulo || 'Aguardando primeira coleta semanal do App RU pela Action'}
                            {config.atualizado_em ? ` • Atualizado em ${config.atualizado_em.slice(0, 10)}` : ''}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            value={config.unidade}
                            onChange={e => salvarConfig({ unidade: e.target.value })}
                            className="border rounded-xl px-3 py-1.5 text-xs bg-slate-50 font-semibold text-slate-700"
                        >
                            <option value="Colemar Natal e Silva">RU Colemar Natal e Silva</option>
                            <option value="Samambaia">RU Samambaia</option>
                        </select>
                        <a href={config.fonte_pagina_url || 'https://ru-ufg.web.ufg.br/tabs/cardapio'} target="_blank" rel="noopener noreferrer" className="text-xs bg-violet-50 text-violet-700 font-bold px-3 py-1.5 rounded-xl hover:bg-violet-100 inline-flex items-center gap-1">
                            <Icon name="external-link" className="w-3.5 h-3.5" />
                            <span>Abrir App RU (UFG)</span>
                        </a>
                    </div>
                </div>

                {config.dias.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                        <button onClick={() => setDiaFiltro('todos')} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${diaFiltro === 'todos' ? 'bg-violet-700 text-white' : 'bg-slate-100 text-slate-600'}`}>Todos ({config.dias.length})</button>
                        <button onClick={() => setDiaFiltro('hoje')} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${diaFiltro === 'hoje' ? 'bg-violet-700 text-white' : 'bg-slate-100 text-slate-600'}`}>Hoje</button>
                        {config.dias.map((d, i) => (
                            <button key={i} onClick={() => setDiaFiltro(d.dia_semana)} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${normalizar(diaFiltro) === normalizar(d.dia_semana) ? 'bg-violet-700 text-white' : 'bg-slate-100 text-slate-600'}`}>
                                {String(d.dia_semana || '').split('-')[0]}
                            </button>
                        ))}
                    </div>
                )}

                <details className="border-t pt-3">
                    <summary className="cursor-pointer text-xs font-bold text-slate-700 hover:text-violet-700 flex items-center justify-between">
                        <span>🔔 Alertas no WhatsApp ({termosAtivos.length} palavra(s)-chave ativa(s))</span>
                    </summary>
                    <div className="space-y-3 mt-3">
                        <p className="text-[11px] text-slate-500">Marque ou desmarque abaixo os pratos que você quer receber aviso às 07h30 no dia em que forem servidos.</p>

                        <form onSubmit={adicionarTermo} className="flex gap-2">
                            <input
                                type="text"
                                placeholder="Ex.: strogonoff, lasanha, frango assado, peixe..."
                                value={novoTermo}
                                onChange={e => setNovoTermo(e.target.value)}
                                className="flex-1 border rounded-xl px-3 py-2 text-xs bg-slate-50"
                            />
                            <button type="submit" className="bg-violet-700 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-violet-800">
                                + Adicionar
                            </button>
                        </form>

                        <div className="flex flex-wrap gap-2">
                            {config.palavras_chave.map((item, idx) => (
                                <div
                                    key={`${item.termo}-${idx}`}
                                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs transition ${item.ativo ? 'bg-violet-50 border-violet-300 text-violet-900 font-semibold' : 'bg-slate-50 border-slate-200 text-slate-400'}`}
                                >
                                    <label className="flex items-center gap-1.5 cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            checked={!!item.ativo}
                                            onChange={() => alternarTermo(idx)}
                                            className="accent-violet-700 w-3.5 h-3.5"
                                        />
                                        <span>{item.termo}</span>
                                    </label>
                                    <button type="button" onClick={() => removerTermo(idx)} className="text-slate-400 hover:text-rose-600 font-bold ml-1" title="Remover">✕</button>
                                </div>
                            ))}
                        </div>
                    </div>
                </details>
            </div>

            {config.dias.length === 0 ? (
                <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 text-xs text-slate-500">
                    Nenhum cardápio carregado ainda. Assim que você configurar as Secrets e rodar a Action <strong>Notificações Diárias (Vencimentos + Cardápio RU)</strong> no GitHub, a semana inteira aparecerá aqui automaticamente.
                </div>
            ) : diasExibidos.length === 0 ? (
                <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 text-xs text-slate-500">
                    Nenhuma refeição encontrada para este filtro de dia.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {diasExibidos.map((d, idx) => {
                        const ehHoje = normalizar(d.dia_semana) === normalizar(hojeNome);
                        return (
                            <div key={idx} className={`bg-white rounded-3xl p-5 shadow-sm border space-y-3 ${ehHoje ? 'border-violet-500 ring-2 ring-violet-100' : 'border-slate-200'}`}>
                                <div className="flex items-center justify-between">
                                    <h3 className="text-sm font-bold text-slate-800">{d.dia_semana}</h3>
                                    <div className="flex items-center gap-1.5">
                                        {d.data && <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">{d.data}</span>}
                                        {ehHoje && <span className="text-[10px] font-bold bg-violet-700 text-white px-2 py-0.5 rounded-full">HOJE</span>}
                                    </div>
                                </div>
                                {d.cafe_manha && renderRefeicao('Café da Manhã', d.cafe_manha)}
                                {renderRefeicao('Almoço', d.almoco)}
                                {renderRefeicao('Jantar', d.jantar)}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

// ---------- Módulo 1f: Modal Baixa Múltipla por Voz / Texto (Gemini API + Trava de Confirmação) ----------
function ModalBaixaChat({ produtosComEstoque, onClose, mostrarToast, executar }) {
    const [etapa, setEtapa] = useState('input');
    const [texto, setTexto] = useState('');
    const [gravando, setGravando] = useState(false);
    const [carregando, setCarregando] = useState(false);
    const [itensConfirmar, setItensConfirmar] = useState([]);
    const recognitionRef = React.useRef(null);

    useEffect(() => {
        return () => {
            if (recognitionRef.current) {
                recognitionRef.current.abort();
                recognitionRef.current = null;
            }
        };
    }, []);

    const toggleGravacao = () => {
        if (gravando) {
            if (recognitionRef.current) {
                recognitionRef.current.stop();
                recognitionRef.current = null;
            }
            setGravando(false);
            return;
        }
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            mostrarToast('Reconhecimento de voz não suportado neste navegador.', 'erro');
            return;
        }
        const recognition = new SpeechRecognition();
        recognition.lang = 'pt-BR';
        recognition.interimResults = false;
        recognition.continuous = true;
        recognition.onresult = (event) => {
            let transcript = '';
            for (let i = event.resultIndex; i < event.results.length; i++) {
                if (event.results[i].isFinal) transcript += event.results[i][0].transcript;
            }
            if (transcript) {
                setTexto(prev => prev ? `${prev} ${transcript.trim()}` : transcript.trim());
            }
        };
        recognition.onerror = (event) => {
            if (event.error !== 'aborted') mostrarToast('Erro no microfone: ' + event.error, 'erro');
            setGravando(false);
            recognitionRef.current = null;
        };
        recognition.onend = () => {
            setGravando(false);
            recognitionRef.current = null;
        };
        recognitionRef.current = recognition;
        recognition.start();
        setGravando(true);
    };

    const analisar = async () => {
        const apiKey = localStorage.getItem('gemini_api_key') || '';
        if (!apiKey) {
            mostrarToast('Configure sua chave GEMINI_API_KEY nas Configurações.', 'erro');
            return;
        }
        if (!texto.trim()) {
            mostrarToast('Digite ou fale o que você consumiu.', 'erro');
            return;
        }
        setCarregando(true);
        try {
            const itensEstoque = produtosComEstoque
                .filter(p => p.stockTotal > 0)
                .map(p => ({ id: p.id, name: p.name, unit: p.unit || 'unidade', quantity: p.stockTotal, peso_por_unidade: p.peso_por_unidade || 0 }));
            const prompt = `Você controla o estoque doméstico. O usuário descreveu o que consumiu.\n\n` +
                `ITENS EM ESTOQUE ATUALMENTE:\n${JSON.stringify(itensEstoque)}\n\n` +
                `TEXTO DO USUÁRIO: "${texto.trim()}"\n\n` +
                `Retorne APENAS um JSON array no formato: [{"id": "id_do_produto", "nome": "nome_do_produto", "quantidade": numero}].\n` +
                `Regras:\n` +
                `- Associe cada item mencionado ao produto mais provável do estoque (usando sua unidade e peso_por_unidade para converter se precisar).\n` +
                `- Se um item não existir no estoque com saldo > 0, use id "__nao_encontrado__" e o nome descrito.\n` +
                `- Se não houver quantidade explícita, use 1.`;

            const parsed = await chamarGeminiJSON(apiKey, [{ text: prompt }], { temperature: 0 });
            const lista = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.itens) ? parsed.itens : []);
            const processados = lista.map((item, idx) => {
                const prodMatch = produtosComEstoque.find(p => p.id === item.id);
                return {
                    _key: `${item.id}_${idx}`,
                    id: item.id,
                    nome: (prodMatch && prodMatch.name) || item.nome || 'Desconhecido',
                    quantidade: Math.max(0, Number(item.quantidade) || 1),
                    encontrado: !!prodMatch && item.id !== '__nao_encontrado__',
                    prodRef: prodMatch || null,
                    estoqueDisponivel: prodMatch ? prodMatch.stockTotal : 0,
                    unidade: prodMatch ? (prodMatch.unit || 'un') : 'un'
                };
            });
            setItensConfirmar(processados);
            setEtapa('confirming');
        } catch (err) {
            console.error(err);
            mostrarToast(err.message || 'Erro ao analisar consumo.', 'erro');
        } finally {
            setCarregando(false);
        }
    };

    const atualizarQtd = (key, val) => {
        setItensConfirmar(prev => prev.map(it => it._key === key ? { ...it, quantidade: Math.max(0, Number(val) || 0) } : it));
    };

    const removerItem = (key) => {
        setItensConfirmar(prev => prev.filter(it => it._key !== key));
    };

    const confirmarBaixa = async () => {
        const validos = itensConfirmar.filter(it => it.encontrado && it.quantidade > 0);
        if (validos.length === 0) {
            mostrarToast('Nenhum item válido para dar baixa.', 'erro');
            return;
        }
        setEtapa('processing');
        await executar(async () => {
            const ops = [];
            const agoraIso = new Date().toISOString();
            validos.forEach((item, idx) => {
                const baixaOps = gerarOpsBaixaLotes(item.prodRef, item.quantidade);
                baixaOps.forEach(op => ops.push(op));
                ops.push({
                    type: 'set', col: 'consumption', id: `cons_${Date.now()}_${idx}`,
                    data: {
                        product_id: item.prodRef.id,
                        product_name: item.prodRef.name,
                        quantity: item.quantidade,
                        consumed_at: agoraIso,
                        notes: 'Baixa por voz/texto IA'
                    }
                });
            });
            await CB.batchOps(ops);
            mostrarToast(`Baixa confirmada em ${validos.length} item(ns)!`);
            onClose();
        }, 'Erro ao confirmar baixa no estoque.');
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4" onClick={e => { if (e.target === e.currentTarget && etapa !== 'processing') onClose(); }}>
            <div className="bg-white w-full sm:max-w-lg sm:rounded-3xl rounded-t-3xl max-h-[90vh] flex flex-col shadow-2xl">
                <div className="flex items-center justify-between p-5 border-b border-slate-100">
                    <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                        <Icon name="mic" className="w-4 h-4 text-violet-700" />
                        <span>Registrar Consumo (Voz/Texto)</span>
                    </h3>
                    {etapa !== 'processing' && (
                        <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><Icon name="x" className="w-5 h-5" /></button>
                    )}
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                    {etapa === 'input' && (
                        <>
                            <p className="text-xs text-slate-500">Descreva o que foi gasto na casa. Ex: <em>"usei 2 ovos, 1 litro de leite e 1 pacote de macarrão"</em></p>
                            <div className="relative">
                                <textarea
                                    value={texto}
                                    onChange={e => setTexto(e.target.value)}
                                    rows={4}
                                    placeholder="Digite ou clique no microfone para falar..."
                                    className="w-full border border-slate-200 rounded-2xl p-3 pr-14 text-xs focus:ring-2 focus:ring-violet-200 focus:outline-none resize-none"
                                />
                                <button
                                    type="button"
                                    onClick={toggleGravacao}
                                    className={`absolute bottom-3 right-3 p-2.5 rounded-full transition ${gravando ? 'bg-rose-600 text-white animate-pulse shadow-lg' : 'bg-violet-100 text-violet-800 hover:bg-violet-200'}`}
                                    title={gravando ? 'Parar gravação' : 'Falar em pt-BR'}
                                >
                                    <Icon name="mic" className="w-4 h-4" />
                                </button>
                            </div>
                            {gravando && <p className="text-xs text-rose-600 font-bold animate-pulse">🔴 Ouvindo (pt-BR)... clique no microfone para parar.</p>}
                            <button
                                onClick={analisar}
                                disabled={carregando || !texto.trim()}
                                className="w-full bg-violet-700 hover:bg-violet-600 disabled:opacity-50 text-white py-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 shadow"
                            >
                                <Icon name="sparkles" className="w-4 h-4" />
                                <span>{carregando ? 'Analisando com Gemini...' : 'Identificar itens para baixa'}</span>
                            </button>
                        </>
                    )}

                    {etapa === 'confirming' && (
                        <div className="space-y-3">
                            <p className="text-xs text-slate-600 font-semibold">Confira e ajuste as quantidades antes de confirmar a baixa em lote:</p>
                            {itensConfirmar.length === 0 ? (
                                <p className="text-xs text-slate-400 text-center py-6">Nenhum item identificado no texto.</p>
                            ) : (
                                <div className="space-y-2">
                                    {itensConfirmar.map(it => (
                                        <div key={it._key} className={`flex items-center justify-between gap-2 p-3 rounded-2xl border text-xs ${!it.encontrado ? 'bg-rose-50 border-rose-200' : 'bg-slate-50 border-slate-200'}`}>
                                            <div className="min-w-0 flex-1">
                                                <p className={`font-bold truncate ${!it.encontrado ? 'text-rose-700' : 'text-slate-800'}`}>{it.nome}</p>
                                                {!it.encontrado ? (
                                                    <p className="text-[10px] text-rose-600">⚠️ Não encontrado com saldo no estoque</p>
                                                ) : (
                                                    <p className={`text-[10px] ${it.quantidade > it.estoqueDisponivel ? 'text-amber-700 font-bold' : 'text-slate-500'}`}>
                                                        Disponível: {it.estoqueDisponivel} {it.unidade}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="any"
                                                    disabled={!it.encontrado}
                                                    value={it.quantidade}
                                                    onChange={e => atualizarQtd(it._key, e.target.value)}
                                                    className="w-16 border rounded-xl px-2 py-1 text-center text-xs bg-white font-bold"
                                                />
                                                <span className="text-[10px] text-slate-500 w-8 truncate">{it.unidade}</span>
                                                <button onClick={() => removerItem(it._key)} className="text-rose-500 hover:text-rose-700 font-bold px-1" title="Remover">✕</button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {etapa === 'processing' && (
                        <div className="py-10 text-center space-y-3">
                            <div className="w-10 h-10 border-4 border-violet-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                            <p className="text-xs font-bold text-slate-700">Aplicando baixa em lote no estoque...</p>
                        </div>
                    )}
                </div>

                {etapa === 'confirming' && (
                    <div className="p-4 border-t border-slate-100 flex gap-2">
                        <button onClick={() => setEtapa('input')} className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-2.5 rounded-xl text-xs font-bold">Voltar</button>
                        <button
                            onClick={confirmarBaixa}
                            disabled={itensConfirmar.filter(it => it.encontrado && it.quantidade > 0).length === 0}
                            className="flex-1 bg-violet-700 hover:bg-violet-600 disabled:opacity-40 text-white py-2.5 rounded-xl text-xs font-bold"
                        >
                            Confirmar Baixa
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

// ---------- Módulo 3: Aba Receitas (Base Estática + Receitas Pessoais + Match Estoque + Freezer) ----------
const RECEITAS_BASE_FALLBACK = [
    {
        id: 'arroz-feijao', nome: 'Arroz com Feijão', categoria: 'Pratos principais', tempo_preparo: '40 min', porcoes: 4,
        ingredientes: [
            { nome_generico: 'Arroz branco', quantidade: 2, unidade: 'xícara' },
            { nome_generico: 'Feijão carioca', quantidade: 1, unidade: 'xícara' },
            { nome_generico: 'Alho', quantidade: 3, unidade: 'dente' },
            { nome_generico: 'Cebola', quantidade: 1, unidade: 'unidade' },
            { nome_generico: 'Óleo de soja', quantidade: 2, unidade: 'colher' }
        ],
        modo_preparo: ['Cozinhe o feijão na pressão por 25 min.', 'Refogue alho e cebola no óleo, junte o arroz e adicione água (2x o volume).']
    },
    {
        id: 'omelete-simples', nome: 'Omelete Simples', categoria: 'Lanches rápidos', tempo_preparo: '10 min', porcoes: 1,
        ingredientes: [
            { nome_generico: 'Ovos', quantidade: 3, unidade: 'unidade' },
            { nome_generico: 'Queijo mussarela', quantidade: 50, unidade: 'g' },
            { nome_generico: 'Tomate', quantidade: 1, unidade: 'unidade' },
            { nome_generico: 'Manteiga', quantidade: 1, unidade: 'colher' }
        ],
        modo_preparo: ['Bata os ovos com sal.', 'Doure na manteiga, adicione queijo e tomate e dobre ao meio.']
    }
];

function ReceitasView({ produtosComEstoque, receitasPessoais, listaCompras, executar, mostrarToast }) {
    const [receitasBase, setReceitasBase] = useState(RECEITAS_BASE_FALLBACK);
    const [busca, setBusca] = useState('');
    const [catFiltro, setCatFiltro] = useState('Todos');
    const [modalPreparei, setModalPreparei] = useState(null);
    const [qtyEdits, setQtyEdits] = useState({});
    const [gerarFreezer, setGerarFreezer] = useState(false);
    const [qtdPorcoesFreezer, setQtdPorcoesFreezer] = useState(4);
    const [modalReceita, setModalReceita] = useState(null);
    const [iaLoading, setIaLoading] = useState(false);
    const [iaSugestao, setIaSugestao] = useState(null);

    useEffect(() => {
        if (typeof window !== 'undefined' && /^https?:$/i.test(window.location.protocol)) {
            fetch('./receitas_base.json?_=' + Date.now())
                .then(r => r.ok ? r.json() : null)
                .then(data => { if (Array.isArray(data) && data.length > 0) setReceitasBase(data); })
                .catch(() => {});
        }
    }, []);

    const prodsComestiveis = useMemo(() => {
        return produtosComEstoque.filter(p => obterLocalEstoque(p, null) !== 'higiene');
    }, [produtosComEstoque]);

    const matchIngrediente = (ing) => {
        if (ing.item_estoque_id) {
            const porId = prodsComestiveis.find(p => p.id === ing.item_estoque_id);
            if (porId) return porId;
        }
        const nomeNorm = normalizar(ing.nome_generico || '');
        if (!nomeNorm) return null;
        const exato = prodsComestiveis.find(p => normalizar(p.name) === nomeNorm);
        if (exato) return exato;
        const substringMatch = prodsComestiveis.find(p => {
            const pn = normalizar(p.name);
            return pn.includes(nomeNorm) || nomeNorm.includes(pn);
        });
        if (substringMatch) return substringMatch;
        return acharProdutoDaOferta(ing.nome_generico || '', prodsComestiveis);
    };

    const todasReceitas = useMemo(() => {
        const combinadas = [
            ...receitasBase.map(r => ({ ...r, _pessoal: false })),
            ...(receitasPessoais || []).map(r => ({ ...r, _pessoal: true }))
        ];
        return combinadas.map(r => {
            const ings = r.ingredientes || [];
            const disponiveis = [];
            const faltando = [];
            let pertoVencer = 0;

            ings.forEach(ing => {
                const prod = matchIngrediente(ing);
                if (prod && prod.stockTotal > 0) {
                    disponiveis.push({ ...ing, _prod: prod });
                    const temUrgente = (prod.lotes || []).some(l => {
                        const dias = calcularDiasParaVencer(l.expiration_date);
                        return dias !== null && dias >= 0 && dias <= 7;
                    });
                    if (temUrgente) pertoVencer++;
                } else {
                    faltando.push({ ...ing, _prod: prod || null });
                }
            });

            const pct = ings.length > 0 ? Math.round((disponiveis.length / ings.length) * 100) : 0;
            return { ...r, _compat: { pct, disponiveis, faltando, pertoVencer } };
        });
    }, [receitasBase, receitasPessoais, prodsComestiveis]);

    const categorias = ['Todos', 'Pratos principais', 'Lanches rápidos', 'Sobremesas', 'Acompanhamentos'];

    const filtradas = useMemo(() => {
        const b = normalizar(busca);
        return todasReceitas
            .filter(r => (catFiltro === 'Todos' || r.categoria === catFiltro) && (!b || normalizar(r.nome).includes(b)))
            .sort((a, b2) => b2._compat.pertoVencer - a._compat.pertoVencer || b2._compat.pct - a._compat.pct || (a.nome || '').localeCompare(b2.nome || ''));
    }, [todasReceitas, catFiltro, busca]);

    const abrirModalPreparei = (receita) => {
        const iniciais = {};
        receita._compat.disponiveis.forEach(ig => {
            const pad = Number(ig.quantidade) || 1;
            // Se estoque for menor (ex.: ingrediente em unidade/xícara vs pacote), sugere min(1, pad) quando unidade diferente
            const mesmaUn = normalizar(ig.unidade) === normalizar(ig._prod.unit);
            iniciais[ig._prod.id] = mesmaUn ? Math.min(pad, ig._prod.stockTotal) : Math.min(1, ig._prod.stockTotal);
        });
        setQtyEdits(iniciais);
        setGerarFreezer(false);
        setQtdPorcoesFreezer(Number(receita.porcoes) || 4);
        setModalPreparei(receita);
    };

    const confirmarPreparei = async () => {
        if (!modalPreparei) return;
        await executar(async () => {
            const ops = [];
            const agoraIso = new Date().toISOString();
            let baixas = 0;

            modalPreparei._compat.disponiveis.forEach((ig, idx) => {
                const q = Number(qtyEdits[ig._prod.id] || 0);
                if (q > 0) {
                    gerarOpsBaixaLotes(ig._prod, q).forEach(op => ops.push(op));
                    ops.push({
                        type: 'set', col: 'consumption', id: `rec_${Date.now()}_${idx}`,
                        data: {
                            product_id: ig._prod.id,
                            product_name: ig._prod.name,
                            quantity: q,
                            consumed_at: agoraIso,
                            notes: `Receita: ${modalPreparei.nome}`
                        }
                    });
                    baixas++;
                }
            });

            if (gerarFreezer && Number(qtdPorcoesFreezer) > 0) {
                const prodIdFreezer = `freezer_rec_${slug(modalPreparei.nome)}`;
                const nomeFreezer = `${modalPreparei.nome} (porção pronta)`;
                const val90d = new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10);
                ops.push({
                    type: 'set', col: 'products', id: prodIdFreezer,
                    data: {
                        name: nomeFreezer,
                        category: 'Congelados',
                        brand: 'Caseiro',
                        unit: 'porção',
                        default_quantity: 1,
                        minimum_stock: 0,
                        essencial: false,
                        local_estoque: 'freezer',
                        notes: `Gerado pela receita ${modalPreparei.nome}`,
                        is_demo: false
                    }
                });
                ops.push({
                    type: 'set', col: 'product_expiration', id: `lote_rec_${Date.now()}`,
                    data: {
                        product_id: prodIdFreezer,
                        quantity: Number(qtdPorcoesFreezer),
                        expiration_date: val90d,
                        local_estoque: 'freezer',
                        is_demo: false
                    }
                });
            }

            if (ops.length === 0) {
                mostrarToast('Nenhuma alteração para registrar.', 'erro');
                return;
            }
            await CB.batchOps(ops);
            setModalPreparei(null);
            mostrarToast(gerarFreezer
                ? `Estoque baixado (${baixas} ing.) + ${qtdPorcoesFreezer} porções salvas no Freezer! ❄️`
                : `Receita preparada! Baixa realizada em ${baixas} ingrediente(s).`);
        }, 'Erro ao registrar preparo da receita.');
    };

    const adicionarFaltantesLista = (receita) => executar(async () => {
        const ops = [];
        let count = 0;
        receita._compat.faltando.forEach((ig, idx) => {
            const jaNaLista = listaCompras.some(l => !l.purchased && (
                (ig._prod && l.product_id === ig._prod.id) ||
                normalizar(l.product_name) === normalizar(ig.nome_generico)
            ));
            if (jaNaLista) return;
            const itemId = `rec_list_${slug(ig.nome_generico)}_${Date.now()}_${idx}`;
            ops.push({
                type: 'set', col: 'shopping_list', id: itemId,
                data: {
                    product_id: ig._prod ? ig._prod.id : '',
                    product_name: ig._prod ? ig._prod.name : ig.nome_generico,
                    unit: (ig._prod && ig._prod.unit) || ig.unidade || 'unidade',
                    quantity: Number(ig.quantidade) || 1,
                    default_price: (ig._prod && Number(ig._prod.default_price)) || 0,
                    purchased: false
                }
            });
            count++;
        });
        if (ops.length === 0) {
            mostrarToast('Todos os ingredientes faltantes já estão na sua Lista de Compras!');
            return;
        }
        await CB.batchOps(ops);
        mostrarToast(`${count} ingrediente(s) faltante(s) adicionado(s) à Lista de Compras!`);
    });

    const sugerirComIA = async () => {
        const apiKey = localStorage.getItem('gemini_api_key') || '';
        if (!apiKey) {
            mostrarToast('Configure sua chave GEMINI_API_KEY nas Configurações.', 'erro');
            return;
        }
        const disp = prodsComestiveis.filter(p => p.stockTotal > 0);
        if (disp.length === 0) {
            mostrarToast('Adicione alimentos ao estoque primeiro.', 'erro');
            return;
        }
        setIaLoading(true);
        setIaSugestao(null);
        try {
            const urgentes = [];
            disp.forEach(p => {
                const dMin = (p.lotes || []).reduce((acc, l) => {
                    const d = calcularDiasParaVencer(l.expiration_date);
                    return d === null ? acc : (acc === null ? d : Math.min(acc, d));
                }, null);
                if (dMin !== null && dMin <= 7) urgentes.push(`${p.name} (vence em ${dMin}d)`);
            });
            const listaTxt = disp.map(p => `${p.name}: ${p.stockTotal} ${p.unit}`).join(', ');
            const prompt = `Sugira UMA receita prática brasileira usando prioritariamente os ingredientes disponíveis abaixo:\n` +
                `ESTOQUE: ${listaTxt}\n` +
                (urgentes.length > 0 ? `PRIORIDADE (vencendo em breve): ${urgentes.join(', ')}\n` : '') +
                `\nResponda APENAS JSON no formato: {"nome": "...", "categoria": "Pratos principais|Lanches rápidos|Sobremesas|Acompanhamentos", "tempo_preparo": "20 min", "porcoes": 2, "dica": "...", "ingredientes": [{"nome_generico": "...", "quantidade": 1, "unidade": "..."}], "modo_preparo": ["passo 1", "passo 2"]}`;

            const sug = await chamarGeminiJSON(apiKey, [{ text: prompt }], { temperature: 0.7 });
            setIaSugestao(sug);
        } catch (err) {
            console.error(err);
            mostrarToast(err.message || 'Erro ao gerar sugestão com IA.', 'erro');
        } finally {
            setIaLoading(false);
        }
    };

    return (
        <div className="space-y-5">
            <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div>
                        <h2 className="text-lg font-bold text-slate-800">👨‍🍳 Receitas & Aproveitamento</h2>
                        <p className="text-xs text-slate-500">Cruza seu estoque de alimentos (ignorando Higiene) e prioriza itens perto do vencimento.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button onClick={sugerirComIA} disabled={iaLoading} className="bg-gradient-to-r from-violet-700 to-indigo-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow flex items-center gap-1.5 disabled:opacity-50">
                            <Icon name="sparkles" className="w-3.5 h-3.5" />
                            <span>{iaLoading ? 'Pensando...' : 'Sugerir com IA'}</span>
                        </button>
                        <button onClick={() => setModalReceita({})} className="bg-violet-100 hover:bg-violet-200 text-violet-800 text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5">
                            <Icon name="plus" className="w-3.5 h-3.5" />
                            <span>Minha Receita</span>
                        </button>
                    </div>
                </div>

                <div className="relative">
                    <span className="text-slate-400 absolute left-3.5 top-2.5"><Icon name="search" className="w-4 h-4" /></span>
                    <input type="text" placeholder="Buscar receita..." value={busca} onChange={e => setBusca(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-10 pr-4 py-2.5 text-xs" />
                </div>

                <div className="flex flex-wrap gap-1.5">
                    {categorias.map(cat => (
                        <button key={cat} onClick={() => setCatFiltro(cat)} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${catFiltro === cat ? 'bg-violet-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                            {cat}
                        </button>
                    ))}
                </div>
            </div>

            {iaSugestao && (
                <div className="bg-gradient-to-br from-violet-50 to-indigo-50 border border-violet-200 rounded-3xl p-5 shadow-sm space-y-3">
                    <div className="flex justify-between items-start gap-2">
                        <div>
                            <span className="text-[10px] font-bold bg-violet-700 text-white px-2.5 py-0.5 rounded-full">✨ Sugestão da IA</span>
                            <h3 className="text-base font-bold text-slate-800 mt-1">{iaSugestao.nome}</h3>
                            <p className="text-[11px] text-slate-500">{iaSugestao.tempo_preparo} • {iaSugestao.porcoes} porções</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => executar(async () => {
                                    await CB.saveDoc('receitas_pessoais', `ia_${slug(iaSugestao.nome)}_${Date.now()}`, {
                                        nome: iaSugestao.nome, categoria: iaSugestao.categoria || 'Pratos principais',
                                        tempo_preparo: iaSugestao.tempo_preparo || '20 min', porcoes: Number(iaSugestao.porcoes) || 2,
                                        ingredientes: iaSugestao.ingredientes || [], modo_preparo: iaSugestao.modo_preparo || []
                                    });
                                    mostrarToast('Receita salva em Minhas Receitas!');
                                })}
                                className="text-xs bg-white border border-violet-300 text-violet-800 font-bold px-3 py-1.5 rounded-xl hover:bg-violet-100"
                            >
                                💾 Salvar
                            </button>
                            <button onClick={() => setIaSugestao(null)} className="text-slate-400 hover:text-slate-600"><Icon name="x" className="w-4 h-4" /></button>
                        </div>
                    </div>
                    {iaSugestao.dica && <p className="text-xs bg-white/80 text-violet-900 px-3 py-2 rounded-xl">💡 {iaSugestao.dica}</p>}
                    <details className="text-xs">
                        <summary className="cursor-pointer font-bold text-violet-700">Ver ingredientes e modo de preparo</summary>
                        <div className="mt-2 space-y-2">
                            <ul className="space-y-0.5 text-slate-600">
                                {(iaSugestao.ingredientes || []).map((ig, i) => <li key={i}>• {ig.quantidade} {ig.unidade} de {ig.nome_generico}</li>)}
                            </ul>
                            <ol className="space-y-1 text-slate-600 list-decimal pl-4">
                                {(iaSugestao.modo_preparo || []).map((p, i) => <li key={i}>{p}</li>)}
                            </ol>
                        </div>
                    </details>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filtradas.map(r => {
                    const c = r._compat;
                    const barCls = c.pct >= 80 ? 'bg-emerald-500' : c.pct >= 50 ? 'bg-amber-500' : 'bg-rose-400';
                    const txtCls = c.pct >= 80 ? 'text-emerald-700' : c.pct >= 50 ? 'text-amber-700' : 'text-rose-600';
                    return (
                        <div key={`${r._pessoal ? 'p' : 'b'}_${r.id}`} className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 flex flex-col justify-between space-y-3">
                            <div className="space-y-3">
                                <div className="flex justify-between items-start gap-2">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <h3 className="text-sm font-bold text-slate-800">{r.nome}</h3>
                                            {r._pessoal && <span className="text-[10px] font-bold bg-violet-100 text-violet-800 px-2 py-0.5 rounded-full">Pessoal</span>}
                                        </div>
                                        <p className="text-[11px] text-slate-500 mt-0.5">{r.categoria} • {r.tempo_preparo} • {r.porcoes} porções</p>
                                    </div>
                                    {r._pessoal && (
                                        <button onClick={() => setModalReceita(r)} className="text-xs text-slate-400 hover:text-violet-700 font-bold" title="Editar receita">✏️</button>
                                    )}
                                </div>

                                <div>
                                    <div className="flex justify-between items-center text-[11px] mb-1">
                                        <span className={`font-bold ${txtCls}`}>{c.pct}% compatível com seu estoque ({c.disponiveis.length}/{(r.ingredientes || []).length})</span>
                                        {c.pertoVencer > 0 && <span className="font-bold text-orange-700 bg-orange-100 px-2 py-0.5 rounded-full text-[10px]">⏰ Usa {c.pertoVencer} perto de vencer</span>}
                                    </div>
                                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                        <div className={`h-full ${barCls}`} style={{ width: `${c.pct}%` }}></div>
                                    </div>
                                </div>

                                <details className="text-xs">
                                    <summary className="cursor-pointer font-bold text-slate-600 hover:text-violet-700">
                                        Ingredientes ({(r.ingredientes || []).length})
                                    </summary>
                                    <ul className="mt-1.5 space-y-1">
                                        {(r.ingredientes || []).map((ig, i) => {
                                            const ok = c.disponiveis.some(d => d.nome_generico === ig.nome_generico && d.item_estoque_id === ig.item_estoque_id);
                                            return (
                                                <li key={i} className={`flex items-center gap-1.5 text-[11px] ${ok ? 'text-slate-700' : 'text-slate-400'}`}>
                                                    <span>{ok ? '✅' : '⭕'}</span>
                                                    <span>{ig.quantidade} {ig.unidade} — {ig.nome_generico}</span>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </details>

                                <details className="text-xs">
                                    <summary className="cursor-pointer font-bold text-slate-600 hover:text-violet-700">
                                        Modo de preparo ({(r.modo_preparo || []).length} passos)
                                    </summary>
                                    <ol className="mt-1.5 space-y-1 list-decimal pl-4 text-[11px] text-slate-600">
                                        {(r.modo_preparo || []).map((p, i) => <li key={i}>{p}</li>)}
                                    </ol>
                                </details>
                            </div>

                            <div className="flex gap-2 pt-3 border-t border-slate-100">
                                <button onClick={() => abrirModalPreparei(r)} className="flex-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold py-2 px-3 rounded-xl transition">
                                    🍳 Preparei
                                </button>
                                <button onClick={() => adicionarFaltantesLista(r)} disabled={c.faltando.length === 0} className="flex-1 bg-amber-50 hover:bg-amber-100 disabled:opacity-40 text-amber-800 text-xs font-bold py-2 px-3 rounded-xl transition">
                                    🛒 Faltantes ({c.faltando.length})
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            {filtradas.length === 0 && <p className="text-xs text-slate-400 text-center py-8">Nenhuma receita encontrada neste filtro.</p>}

            {/* Modal Preparei Receita */}
            {modalPreparei && (
                <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4" onClick={() => setModalPreparei(null)}>
                    <div className="bg-white w-full sm:max-w-md sm:rounded-3xl rounded-t-3xl max-h-[85vh] overflow-y-auto p-6 space-y-4 shadow-2xl" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between items-center">
                            <h3 className="text-base font-bold text-slate-800">🍳 Preparei: {modalPreparei.nome}</h3>
                            <button onClick={() => setModalPreparei(null)} className="text-slate-400 hover:text-slate-600"><Icon name="x" className="w-5 h-5" /></button>
                        </div>

                        <div className="space-y-2">
                            <p className="text-xs font-bold text-slate-600">Baixar do estoque (ajuste as quantidades reais usadas):</p>
                            {modalPreparei._compat.disponiveis.map(ig => (
                                <div key={ig._prod.id} className="flex items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs">
                                    <div className="min-w-0 flex-1">
                                        <p className="font-bold text-slate-800 truncate">{ig._prod.name}</p>
                                        <p className="text-[10px] text-slate-400">Receita pede {ig.quantidade} {ig.unidade} • Saldo: {ig._prod.stockTotal} {ig._prod.unit}</p>
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0">
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.1"
                                            value={qtyEdits[ig._prod.id] !== undefined ? qtyEdits[ig._prod.id] : 0}
                                            onChange={e => setQtyEdits(prev => ({ ...prev, [ig._prod.id]: e.target.value }))}
                                            className="w-16 border rounded-lg px-2 py-1 text-center font-bold bg-white"
                                        />
                                        <span className="text-[10px] text-slate-500">{ig._prod.unit}</span>
                                    </div>
                                </div>
                            ))}
                            {modalPreparei._compat.disponiveis.length === 0 && (
                                <p className="text-xs text-slate-400 italic">Nenhum ingrediente desta receita tem saldo vinculado para baixa.</p>
                            )}
                        </div>

                        <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-3 space-y-2">
                            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-indigo-900">
                                <input type="checkbox" checked={gerarFreezer} onChange={e => setGerarFreezer(e.target.checked)} className="w-4 h-4 accent-indigo-700" />
                                <span>❄️ Gerar porções prontas no Freezer</span>
                            </label>
                            {gerarFreezer && (
                                <div className="flex items-center gap-2 pl-6 text-xs text-indigo-800">
                                    <span>Quantidade de porções:</span>
                                    <input type="number" min="1" value={qtdPorcoesFreezer} onChange={e => setQtdPorcoesFreezer(e.target.value)} className="w-16 border rounded-lg px-2 py-1 text-center bg-white font-bold" />
                                </div>
                            )}
                        </div>

                        <div className="flex gap-2">
                            <button onClick={() => setModalPreparei(null)} className="flex-1 bg-slate-100 text-slate-700 py-2.5 rounded-xl text-xs font-bold">Cancelar</button>
                            <button onClick={confirmarPreparei} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl text-xs font-bold">Confirmar Baixa</button>
                        </div>
                    </div>
                </div>
            )}

            {modalReceita && (
                <ModalReceita
                    receita={modalReceita.id ? modalReceita : null}
                    produtosComEstoque={prodsComestiveis}
                    onClose={() => setModalReceita(null)}
                    onSalvo={() => { setModalReceita(null); mostrarToast('Receita salva!'); }}
                    mostrarToast={mostrarToast}
                />
            )}
        </div>
    );
}

function ModalReceita({ receita, produtosComEstoque, onClose, onSalvo, mostrarToast }) {
    const [nome, setNome] = useState((receita && receita.nome) || '');
    const [categoria, setCategoria] = useState((receita && receita.categoria) || 'Pratos principais');
    const [tempoPreparo, setTempoPreparo] = useState((receita && receita.tempo_preparo) || '30 min');
    const [porcoes, setPorcoes] = useState((receita && receita.porcoes) || 2);
    const [ingredientes, setIngredientes] = useState(
        receita && Array.isArray(receita.ingredientes) && receita.ingredientes.length > 0
            ? receita.ingredientes.map(ig => ({ ...ig }))
            : [{ item_estoque_id: '', nome_generico: '', quantidade: 1, unidade: 'unidade' }]
    );
    const [modoPreparo, setModoPreparo] = useState(
        receita && Array.isArray(receita.modo_preparo) && receita.modo_preparo.length > 0
            ? [...receita.modo_preparo]
            : ['']
    );
    const [salvando, setSalvando] = useState(false);

    const atualizarIng = (idx, campos) => setIngredientes(prev => prev.map((ig, i) => i === idx ? { ...ig, ...campos } : ig));

    const selecionarEstoqueIng = (idx, prodId) => {
        const prod = produtosComEstoque.find(p => p.id === prodId);
        if (prod) {
            atualizarIng(idx, { item_estoque_id: prod.id, nome_generico: prod.name, unidade: prod.unit || 'unidade' });
        } else {
            atualizarIng(idx, { item_estoque_id: '' });
        }
    };

    const salvar = async (e) => {
        e.preventDefault();
        if (!nome.trim()) return;
        setSalvando(true);
        try {
            const id = (receita && receita.id) || `rec_${slug(nome)}_${Date.now()}`;
            await CB.saveDoc('receitas_pessoais', id, {
                nome: nome.trim(),
                categoria,
                tempo_preparo: tempoPreparo.trim(),
                porcoes: Number(porcoes) || 1,
                ingredientes: ingredientes.filter(ig => (ig.nome_generico || '').trim()),
                modo_preparo: modoPreparo.filter(p => (p || '').trim())
            });
            onSalvo();
        } catch (err) {
            console.error(err);
            mostrarToast('Erro ao salvar receita.', 'erro');
        } finally {
            setSalvando(false);
        }
    };

    const excluir = async () => {
        if (!receita || !receita.id) return;
        if (!confirm(`Excluir a receita "${receita.nome}"?`)) return;
        await CB.removeDoc('receitas_pessoais', receita.id);
        mostrarToast('Receita excluída.');
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
            <form onSubmit={salvar} className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl my-8 space-y-4">
                <div className="flex justify-between items-center">
                    <h3 className="text-base font-bold text-slate-800">{receita ? '✏️ Editar Receita' : '+ Nova Receita Pessoal'}</h3>
                    <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600"><Icon name="x" className="w-5 h-5" /></button>
                </div>

                <div>
                    <label className="block text-xs font-semibold mb-1">Nome da receita *</label>
                    <input type="text" required value={nome} onChange={e => setNome(e.target.value)} placeholder="Ex: Risoto de frango da casa" className="w-full border rounded-xl px-3 py-2 text-xs" />
                </div>

                <div className="grid grid-cols-3 gap-2">
                    <div>
                        <label className="block text-xs font-semibold mb-1">Categoria</label>
                        <select value={categoria} onChange={e => setCategoria(e.target.value)} className="w-full border rounded-xl px-2 py-2 text-xs bg-white">
                            {['Pratos principais', 'Lanches rápidos', 'Sobremesas', 'Acompanhamentos'].map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold mb-1">Tempo</label>
                        <input type="text" value={tempoPreparo} onChange={e => setTempoPreparo(e.target.value)} className="w-full border rounded-xl px-2 py-2 text-xs" />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold mb-1">Porções</label>
                        <input type="number" min="1" value={porcoes} onChange={e => setPorcoes(e.target.value)} className="w-full border rounded-xl px-2 py-2 text-xs" />
                    </div>
                </div>

                <div className="space-y-2 border-t pt-3">
                    <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-slate-700">Ingredientes (vinculados ao estoque)</span>
                        <button type="button" onClick={() => setIngredientes(prev => [...prev, { item_estoque_id: '', nome_generico: '', quantidade: 1, unidade: 'unidade' }])} className="text-xs text-violet-700 font-bold">+ Ingrediente</button>
                    </div>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                        {ingredientes.map((ig, i) => (
                            <div key={i} className="bg-slate-50 p-2.5 rounded-xl space-y-1.5 border border-slate-100">
                                <select value={ig.item_estoque_id || ''} onChange={e => selecionarEstoqueIng(i, e.target.value)} className="w-full border rounded-lg px-2 py-1 text-xs bg-white">
                                    <option value="">-- Vincular item do estoque (opcional) --</option>
                                    {produtosComEstoque.map(p => <option key={p.id} value={p.id}>{p.name} ({p.unit})</option>)}
                                </select>
                                <div className="flex gap-1.5 items-center">
                                    <input type="text" placeholder="Nome do ingrediente" value={ig.nome_generico} onChange={e => atualizarIng(i, { nome_generico: e.target.value })} className="flex-1 border rounded-lg px-2 py-1 text-xs bg-white" />
                                    <input type="number" step="0.1" min="0" value={ig.quantidade} onChange={e => atualizarIng(i, { quantidade: Number(e.target.value) })} className="w-16 border rounded-lg px-2 py-1 text-xs text-center bg-white" />
                                    <input type="text" placeholder="un" value={ig.unidade} onChange={e => atualizarIng(i, { unidade: e.target.value })} className="w-20 border rounded-lg px-2 py-1 text-xs bg-white" />
                                    {ingredientes.length > 1 && <button type="button" onClick={() => setIngredientes(prev => prev.filter((_, idx) => idx !== i))} className="text-rose-500 font-bold px-1">✕</button>}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="space-y-2 border-t pt-3">
                    <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-slate-700">Modo de preparo</span>
                        <button type="button" onClick={() => setModoPreparo(prev => [...prev, ''])} className="text-xs text-violet-700 font-bold">+ Passo</button>
                    </div>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                        {modoPreparo.map((passo, i) => (
                            <div key={i} className="flex gap-1.5 items-center">
                                <span className="text-xs font-bold text-violet-700">{i + 1}.</span>
                                <input type="text" value={passo} onChange={e => setModoPreparo(prev => prev.map((x, idx) => idx === i ? e.target.value : x))} placeholder={`Passo ${i + 1}`} className="flex-1 border rounded-lg px-2 py-1.5 text-xs" />
                                {modoPreparo.length > 1 && <button type="button" onClick={() => setModoPreparo(prev => prev.filter((_, idx) => idx !== i))} className="text-rose-500 font-bold px-1">✕</button>}
                            </div>
                        ))}
                    </div>
                </div>

                <div className="flex justify-between items-center pt-3 border-t">
                    {receita && receita.id ? (
                        <button type="button" onClick={excluir} className="text-xs text-rose-600 font-bold hover:underline">Excluir</button>
                    ) : <span />}
                    <div className="flex gap-2">
                        <button type="button" onClick={onClose} className="px-4 py-2 text-xs text-slate-600">Cancelar</button>
                        <button type="submit" disabled={salvando} className="bg-violet-700 text-white px-5 py-2 rounded-xl text-xs font-bold disabled:opacity-50">{salvando ? 'Salvando...' : 'Salvar Receita'}</button>
                    </div>
                </div>
            </form>
        </div>
    );
}

window.ModuloCompras = ModuloCompras;
