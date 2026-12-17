const { useState, useEffect, useMemo, useRef } = React;
const {
    CB, Icon, NavBtn, DesktopNavBtn,
    fmtLocal, hojeISO, normalizar, calcularDiasParaVencer
} = window;

// ==================== IDENTIDADE COMPARTILHADA & TEMAS ====================
const HOUSEHOLD_ID = 'familia';

const MEMBROS_CASA = {
    'leosantos.r25@gmail.com': { id: 'leo', nome: 'Leo' },
    'anatherezafnbf@gmail.com': { id: 'ana', nome: 'Ana' },
    'anatehrezafnbf@gmail.com': { id: 'ana', nome: 'Ana' }
};

const CASA_THEMES = {
    comic: {
        isComic: true,
        isAventura: false,
        nomeTema: 'Borderlands',
        accent: '#F5B800',
        accentInk: '#141619',
        secondary: '#00D8FF',
        secondaryInk: '#141619',
        danger: '#FF4D2E',
        dangerInk: '#141619',
        warn: '#F5B800',
        warnInk: '#141619',
        ok: '#4ADE80',
        okInk: '#141619',
        muted: '#A6ADBA',
        stroke: '#08090B',
        surfaceAlt: '#141619',
        chipBg: '#272C35',
        chipInk: '#F4F1E8'
    },
    aventura: {
        isComic: false,
        isAventura: true,
        nomeTema: 'Hora de Aventura',
        accent: '#29A8DF',
        accentInk: '#FFFDF5',
        secondary: '#FF7EB6',
        secondaryInk: '#1F3A5F',
        danger: '#FF7B72',
        dangerInk: '#1F3A5F',
        warn: '#F7C631',
        warnInk: '#1F3A5F',
        ok: '#6BCB77',
        okInk: '#1F3A5F',
        muted: '#4A6384',
        stroke: '#1F3A5F',
        surfaceAlt: '#EBF7FF',
        chipBg: '#FFF4C2',
        chipInk: '#1F3A5F'
    },
    padrao: {
        isComic: false,
        isAventura: false,
        nomeTema: 'Padrão',
        accent: '#467573',
        accentInk: '#FFFFFF',
        secondary: '#2B6CB0',
        secondaryInk: '#FFFFFF',
        danger: '#C53030',
        dangerInk: '#FFFFFF',
        warn: '#D97706',
        warnInk: '#FFFFFF',
        ok: '#2F855A',
        okInk: '#FFFFFF',
        muted: '#5B6878',
        stroke: '#CBD5E1',
        surfaceAlt: '#DCE4EC',
        chipBg: '#E2E8F0',
        chipInk: '#1F2A35'
    }
};

// ==================== HELPERS DE DATA & PREÇO ====================
function somarDiasISO(isoBase, dias) {
    const base = isoBase || hojeISO();
    const [y, m, d] = String(base).split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, (d || 1) + Number(dias || 0));
    return fmtLocal(dt);
}

function formatarDataBR(iso) {
    if (!iso) return '—';
    const parts = String(iso).slice(0, 10).split('-');
    if (parts.length !== 3) return iso;
    return `${parts[2]}/${parts[1]}`;
}

function formatarDataHoraBR(iso) {
    if (!iso) return 'Nunca verificado';
    const dt = new Date(iso);
    if (isNaN(dt.getTime())) return String(iso);
    return dt.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function brlCasa(valor) {
    if (valor === null || valor === undefined || valor === '' || isNaN(Number(valor))) return '—';
    return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function parsePrecoBRL(raw) {
    if (raw === null || raw === undefined) return null;
    if (typeof raw === 'number') return isFinite(raw) && raw > 0 ? Number(raw.toFixed(2)) : null;
    const s = String(raw).trim();
    if (!s) return null;
    const limpo = s.replace(/[^\d.,]/g, '');
    if (!limpo) return null;
    let numStr = limpo;
    if (limpo.includes(',') && limpo.includes('.')) {
        if (limpo.lastIndexOf(',') > limpo.lastIndexOf('.')) {
            numStr = limpo.replace(/\./g, '').replace(',', '.');
        } else {
            numStr = limpo.replace(/,/g, '');
        }
    } else if (limpo.includes(',')) {
        const partes = limpo.split(',');
        if (partes[partes.length - 1].length <= 2) {
            numStr = limpo.replace(',', '.');
        } else {
            numStr = limpo.replace(/,/g, '');
        }
    }
    const n = parseFloat(numStr);
    return isFinite(n) && n > 0 ? Number(n.toFixed(2)) : null;
}

function selecionarMelhorOfertaShopping(resultados, precoAlvo) {
    const alvo = Number(precoAlvo || 0);
    const candidatos = [];
    for (const r of resultados || []) {
        const preco = parsePrecoBRL(r.price !== undefined ? r.price : r.extracted_price);
        if (!preco || preco <= 0) continue;
        if (alvo >= 50 && preco < alvo * 0.15) continue; // descarta acessório/peça muito abaixo do alvo
        candidatos.push({
            preco,
            loja: r.source || r.merchant || 'Loja online',
            link: r.link || r.product_link || '',
            titulo: r.title || ''
        });
    }
    if (!candidatos.length) return null;
    candidatos.sort((a, b) => a.preco - b.preco);
    return candidatos[0];
}

function calcularStatusTarefa(tarefa) {
    const freq = Math.max(1, Number(tarefa.frequencia_dias || 1));
    const dias = calcularDiasParaVencer(tarefa.proxima_data);
    if (dias === null) {
        return { estado: 'breve', dias: 0, texto: 'Sem data', ordem: 1 };
    }
    if (dias < 0) {
        const abs = Math.abs(dias);
        return {
            estado: 'atrasado',
            dias,
            texto: abs === 1 ? 'Atrasado há 1 dia' : `Atrasado há ${abs} dias`,
            ordem: 0
        };
    }
    if (freq <= 2) {
        if (dias === 0) {
            return { estado: 'breve', dias, texto: 'Vence hoje', ordem: 1 };
        }
        return {
            estado: 'em_dia',
            dias,
            texto: dias === 1 ? 'Falta 1 dia' : `Faltam ${dias} dias`,
            ordem: 2
        };
    }
    if (dias <= 2) {
        const txt = dias === 0 ? 'Vence hoje' : dias === 1 ? 'Vence amanhã' : 'Faltam 2 dias';
        return { estado: 'breve', dias, texto: txt, ordem: 1 };
    }
    return { estado: 'em_dia', dias, texto: `Faltam ${dias} dias`, ordem: 2 };
}

// ==================== SEEDS INICIAIS ====================
const SEED_TAREFAS_CASA = [
    // Diárias
    { nome: 'Lavar a louça, secar e limpar a pia', grupo: 'diaria', frequencia_dias: 1, responsavel_modo: 'rodizio', responsavel_atual: 'leo', offset_inicial: 0 },
    { nome: 'Limpar o fogão e as bancadas da cozinha após o uso', grupo: 'diaria', frequencia_dias: 1, responsavel_modo: 'qualquer', responsavel_atual: null, offset_inicial: 0 },
    { nome: 'Arrumar a cama e abrir as janelas para ventilar os ambientes', grupo: 'diaria', frequencia_dias: 1, responsavel_modo: 'qualquer', responsavel_atual: null, offset_inicial: 1 },
    { nome: 'Guardar roupas, sapatos e objetos fora do lugar', grupo: 'diaria', frequencia_dias: 1, responsavel_modo: 'qualquer', responsavel_atual: null, offset_inicial: 1 },
    { nome: 'Tirar o lixo orgânico da cozinha e do banheiro quando estiverem cheios', grupo: 'diaria', frequencia_dias: 1, responsavel_modo: 'rodizio', responsavel_atual: 'ana', offset_inicial: -1 },
    { nome: 'Passar vassoura ou aspirador rápido em áreas de maior circulação', grupo: 'diaria', frequencia_dias: 1, responsavel_modo: 'qualquer', responsavel_atual: null, offset_inicial: 1 },
    // Semanais
    { nome: 'Lavar o banheiro completo (vaso sanitário, pia, box e piso)', grupo: 'semanal', frequencia_dias: 7, responsavel_modo: 'rodizio', responsavel_atual: 'leo', offset_inicial: -1 },
    { nome: 'Varrer e passar pano úmido no chão de toda a casa', grupo: 'semanal', frequencia_dias: 7, responsavel_modo: 'rodizio', responsavel_atual: 'ana', offset_inicial: 2 },
    { nome: 'Tirar o pó dos móveis, prateleiras e eletrônicos', grupo: 'semanal', frequencia_dias: 7, responsavel_modo: 'qualquer', responsavel_atual: null, offset_inicial: 4 },
    { nome: 'Trocar roupas de cama, fronhas e toalhas (banho, rosto e piso)', grupo: 'semanal', frequencia_dias: 7, responsavel_modo: 'qualquer', responsavel_atual: null, offset_inicial: 1 },
    { nome: 'Lavar, estender e dobrar/passar as roupas da semana', grupo: 'semanal', frequencia_dias: 7, responsavel_modo: 'qualquer', responsavel_atual: null, offset_inicial: 3 },
    { nome: 'Regar as plantas', grupo: 'semanal', frequencia_dias: 3, responsavel_modo: 'qualquer', responsavel_atual: null, offset_inicial: 2 },
    { nome: 'Limpar o micro-ondas por dentro e por fora', grupo: 'semanal', frequencia_dias: 7, responsavel_modo: 'qualquer', responsavel_atual: null, offset_inicial: 5 },
    { nome: 'Higienizar lixeiras e ralos', grupo: 'semanal', frequencia_dias: 7, responsavel_modo: 'rodizio', responsavel_atual: 'leo', offset_inicial: 6 },
    // Quinzenais ou Mensais
    { nome: 'Limpar a geladeira por dentro e verificar a validade dos alimentos', grupo: 'quinzenal_mensal', frequencia_dias: 14, responsavel_modo: 'qualquer', responsavel_atual: null, offset_inicial: 8 },
    { nome: 'Lavar tapetes, panos de prato e capas de almofada', grupo: 'quinzenal_mensal', frequencia_dias: 14, responsavel_modo: 'qualquer', responsavel_atual: null, offset_inicial: 10 },
    { nome: 'Limpar vidros, janelas e espelhos', grupo: 'quinzenal_mensal', frequencia_dias: 14, responsavel_modo: 'qualquer', responsavel_atual: null, offset_inicial: 11 },
    { nome: 'Desengordurar o forno, a coifa/depurador e os azulejos da cozinha', grupo: 'quinzenal_mensal', frequencia_dias: 30, responsavel_modo: 'rodizio', responsavel_atual: 'ana', offset_inicial: 18 },
    { nome: 'Limpar pás de ventiladores, telas e filtros de ar-condicionado', grupo: 'quinzenal_mensal', frequencia_dias: 30, responsavel_modo: 'qualquer', responsavel_atual: null, offset_inicial: 22 },
    { nome: 'Organizar a despensa, armários e gavetas', grupo: 'quinzenal_mensal', frequencia_dias: 30, responsavel_modo: 'qualquer', responsavel_atual: null, offset_inicial: 25 },
    { nome: 'Lavar ou varrer áreas externas, garagem ou varanda', grupo: 'quinzenal_mensal', frequencia_dias: 14, responsavel_modo: 'rodizio', responsavel_atual: 'leo', offset_inicial: 9 }
];

const SEED_COMPRAS_CASA = [
    {
        nome: 'Mesa de plástico branca',
        prioridade: 'alta',
        link_referencia: '',
        preco_alvo: 110,
        monitorar_preco: true,
        adicionado_por: 'Leo'
    },
    {
        nome: 'Rede de descanso casal algodão',
        prioridade: 'media',
        link_referencia: '',
        preco_alvo: 120,
        monitorar_preco: true,
        adicionado_por: 'Ana'
    },
    {
        nome: 'Kit potes herméticos organizadores',
        prioridade: 'baixa',
        link_referencia: '',
        preco_alvo: 90,
        monitorar_preco: false,
        adicionado_por: 'Leo'
    }
];

const GRUPOS_TAREFA_LABEL = {
    diaria: 'Diária',
    semanal: 'Semanal',
    quinzenal_mensal: 'Quinzenal / Mensal'
};

const PRIORIDADE_MAP = {
    alta: { label: 'Alta', ordem: 0 },
    media: { label: 'Média', ordem: 1 },
    baixa: { label: 'Baixa', ordem: 2 }
};

const COOLDOWN_PRECOS_MS = 5 * 60 * 1000;
const SERPER_STORAGE_KEY = 'casa_serper_api_key';

// ==================== COMPONENTE PRINCIPAL ====================
function ModuloCasa({ user, temaAtivo, mostrarToast, executar, sair, subAbaInicial }) {
    const emailLogado = ((user && user.email) || '').toLowerCase().trim();
    const modoLocal = CB.mode === 'local';
    const membroLogado = MEMBROS_CASA[emailLogado] || (modoLocal ? { id: 'leo', nome: 'Leo' } : null);
    const parceiro = membroLogado && membroLogado.id === 'ana'
        ? { id: 'leo', nome: 'Leo' }
        : { id: 'ana', nome: 'Ana' };

    const palette = CASA_THEMES[temaAtivo] || CASA_THEMES.padrao;

    const [abaAtiva, setAbaAtiva] = useState('rotina'); // 'rotina' | 'compras'
    useEffect(() => {
        if (subAbaInicial && subAbaInicial.aba) setAbaAtiva(subAbaInicial.aba);
    }, [subAbaInicial]);
    const [loading, setLoading] = useState(true);
    const [erroNuvem, setErroNuvem] = useState('');

    const [configDoc, setConfigDoc] = useState({
        id: 'principal',
        household_id: HOUSEHOLD_ID,
        seed_tarefas_aplicado: false,
        seed_compras_aplicado: false,
        modo_pausa_ativo: false,
        modo_pausa_motivo: '',
        modo_pausa_desde: '',
        ultima_atualizacao_precos_ms: 0,
        ultima_atualizacao_precos_iso: ''
    });
    const [tarefas, setTarefas] = useState([]);
    const [compras, setCompras] = useState([]);

    const [configCarregado, setConfigCarregado] = useState(false);
    const [tarefasCarregadas, setTarefasCarregadas] = useState(false);
    const [comprasCarregadas, setComprasCarregadas] = useState(false);
    const seedEmAndamentoRef = useRef({ tarefas: false, compras: false });

    // Filtros Rotina
    const [filtroResp, setFiltroResp] = useState('todas'); // 'todas' | 'minhas' | 'parceiro'
    const [filtroStatus, setFiltroStatus] = useState('todos'); // 'todos' | 'atrasado' | 'breve' | 'em_dia'
    const [filtroGrupo, setFiltroGrupo] = useState('todos'); // 'todos' | 'diaria' | 'semanal' | 'quinzenal_mensal'
    const [buscaTarefa, setBuscaTarefa] = useState('');
    const [diasEmpurrarCustom, setDiasEmpurrarCustom] = useState('3');

    // Modal Tarefa
    const [modalTarefa, setModalTarefa] = useState(null); // null | { modo: 'criar'|'editar', dados }
    const [formNomeTarefa, setFormNomeTarefa] = useState('');
    const [formFreqDias, setFormFreqDias] = useState('7');
    const [formGrupoTarefa, setFormGrupoTarefa] = useState('semanal');
    const [formRespModo, setFormRespModo] = useState('qualquer');
    const [formRespAtual, setFormRespAtual] = useState('leo');

    // Filtros Compras
    const [filtroCompra, setFiltroCompra] = useState('todos'); // 'todos' | 'abaixo_alvo' | 'alta' | 'media' | 'baixa' | 'monitorados'
    const [buscaCompra, setBuscaCompra] = useState('');
    const [mostrarComprados, setMostrarComprados] = useState(false);
    const [atualizandoPrecos, setAtualizandoPrecos] = useState(false);

    // Modal Compra & Monitor
    const [modalCompra, setModalCompra] = useState(null); // null | { modo: 'criar'|'editar', dados }
    const [formItemNome, setFormItemNome] = useState('');
    const [formItemPrioridade, setFormItemPrioridade] = useState('media');
    const [formItemLink, setFormItemLink] = useState('');
    const [formItemAlvo, setFormItemAlvo] = useState('');
    const [formItemMonitorar, setFormItemMonitorar] = useState(true);

    const [modalMonitorAberto, setModalMonitorAberto] = useState(false);
    const [serperKeyInput, setSerperKeyInput] = useState(() => {
        try { return localStorage.getItem(SERPER_STORAGE_KEY) || ''; } catch (e) { return ''; }
    });

    // ==================== ASSINATURAS FIRESTORE (COMPARTILHADO) ====================
    useEffect(() => {
        if (!membroLogado) {
            setLoading(false);
            return;
        }
        setLoading(true);
        setErroNuvem('');
        const prontos = new Set();
        const marcar = (k) => {
            prontos.add(k);
            if (prontos.size >= 3) setLoading(false);
        };
        const falha = (err) => {
            console.error('Erro Aba Casa:', err);
            setErroNuvem(
                err && err.code === 'permission-denied'
                    ? 'Sem permissão no Firestore para ler os dados compartilhados da Casa.'
                    : 'Erro ao sincronizar Aba Casa: ' + ((err && err.message) || 'desconhecido')
            );
            setLoading(false);
        };

        const unsubs = [
            CB.subscribeCollection('casa_config', (docs) => {
                const doc = docs.find((d) => d.id === 'principal');
                if (doc) setConfigDoc((prev) => ({ ...prev, ...doc }));
                setConfigCarregado(true);
                marcar('config');
            }, falha),
            CB.subscribeCollection('casa_tarefas', (docs) => {
                setTarefas(docs);
                setTarefasCarregadas(true);
                marcar('tarefas');
            }, falha),
            CB.subscribeCollection('casa_compras', (docs) => {
                setCompras(docs);
                setComprasCarregadas(true);
                marcar('compras');
            }, falha)
        ];

        return () => unsubs.forEach((u) => u && u());
    }, [membroLogado && membroLogado.id]);

    // ==================== SEEDS AUTOMÁTICOS ====================
    const aplicarSeedTarefas = async (silencioso = false) => {
        if (seedEmAndamentoRef.current.tarefas) return;
        seedEmAndamentoRef.current.tarefas = true;
        const hoje = hojeISO();
        const agora = Date.now();
        try {
            const ops = SEED_TAREFAS_CASA.map((item, idx) => {
                const id = `tar_seed_${idx + 1}_${agora}`;
                return {
                    col: 'casa_tarefas',
                    id,
                    data: {
                        id,
                        household_id: HOUSEHOLD_ID,
                        nome: item.nome,
                        grupo: item.grupo,
                        frequencia_dias: item.frequencia_dias,
                        responsavel_modo: item.responsavel_modo,
                        responsavel_atual: item.responsavel_atual,
                        ultima_vez_data: item.offset_inicial < 0 ? somarDiasISO(hoje, -item.frequencia_dias + item.offset_inicial) : somarDiasISO(hoje, -(item.frequencia_dias - item.offset_inicial)),
                        ultima_vez_por: idx % 2 === 0 ? 'Leo' : 'Ana',
                        proxima_data: somarDiasISO(hoje, item.offset_inicial),
                        adiamentos_ciclo: 0,
                        historico: [],
                        criado_em: agora + idx,
                        atualizado_em: agora + idx
                    }
                };
            });
            ops.push({
                col: 'casa_config',
                id: 'principal',
                data: {
                    ...configDoc,
                    id: 'principal',
                    household_id: HOUSEHOLD_ID,
                    seed_tarefas_aplicado: true
                }
            });
            await CB.batchOps(ops);
            if (!silencioso) mostrarToast('21 tarefas iniciais da casa cadastradas!');
        } catch (err) {
            console.error('Erro ao aplicar seed de tarefas:', err);
            if (!silencioso) mostrarToast('Erro ao carregar lista inicial de tarefas.', 'erro');
        } finally {
            seedEmAndamentoRef.current.tarefas = false;
        }
    };

    const aplicarSeedCompras = async () => {
        if (seedEmAndamentoRef.current.compras) return;
        seedEmAndamentoRef.current.compras = true;
        const agora = Date.now();
        try {
            const ops = SEED_COMPRAS_CASA.map((item, idx) => {
                const id = `comp_seed_${idx + 1}_${agora}`;
                return {
                    col: 'casa_compras',
                    id,
                    data: {
                        id,
                        household_id: HOUSEHOLD_ID,
                        nome: item.nome,
                        prioridade: item.prioridade,
                        link_referencia: item.link_referencia,
                        preco_alvo: item.preco_alvo,
                        ultimo_preco: null,
                        ultima_loja: '',
                        ultimo_link_oferta: '',
                        ultimo_titulo_oferta: '',
                        ultima_verificacao_iso: '',
                        status: 'quero_comprar',
                        comprado_em: '',
                        comprado_por: '',
                        adicionado_por: item.adicionado_por,
                        monitorar_preco: item.monitorar_preco,
                        criado_em: agora + idx,
                        atualizado_em: agora + idx
                    }
                };
            });
            ops.push({
                col: 'casa_config',
                id: 'principal',
                data: {
                    ...configDoc,
                    id: 'principal',
                    household_id: HOUSEHOLD_ID,
                    seed_compras_aplicado: true
                }
            });
            await CB.batchOps(ops);
        } catch (err) {
            console.error('Erro ao aplicar seed de compras:', err);
        } finally {
            seedEmAndamentoRef.current.compras = false;
        }
    };

    useEffect(() => {
        if (!membroLogado || !configCarregado || !tarefasCarregadas) return;
        if (tarefas.length === 0 && !configDoc.seed_tarefas_aplicado) {
            aplicarSeedTarefas(true);
        }
    }, [membroLogado && membroLogado.id, configCarregado, tarefasCarregadas, tarefas.length, configDoc.seed_tarefas_aplicado]);

    useEffect(() => {
        if (!membroLogado || !configCarregado || !comprasCarregadas) return;
        if (compras.length === 0 && !configDoc.seed_compras_aplicado) {
            aplicarSeedCompras();
        }
    }, [membroLogado && membroLogado.id, configCarregado, comprasCarregadas, compras.length, configDoc.seed_compras_aplicado]);

    // ==================== AÇÕES ROTINA DA CASA ====================
    const concluirTarefa = async (t) => {
        const hoje = hojeISO();
        const freq = Math.max(1, Number(t.frequencia_dias || 1));
        const proxima = somarDiasISO(hoje, freq);
        const novoRespAtual = t.responsavel_modo === 'rodizio'
            ? (membroLogado.id === 'leo' ? 'ana' : 'leo')
            : t.responsavel_atual;
        const histAnterior = Array.isArray(t.historico) ? t.historico : [];
        const novoHist = [{ data: hoje, por: membroLogado.nome }, ...histAnterior].slice(0, 5);

        await executar(async () => {
            await CB.saveDoc('casa_tarefas', t.id, {
                ...t,
                ultima_vez_data: hoje,
                ultima_vez_por: membroLogado.nome,
                proxima_data: proxima,
                adiamentos_ciclo: 0,
                responsavel_atual: novoRespAtual,
                historico: novoHist,
                atualizado_em: Date.now()
            });
            const extraRodizio = t.responsavel_modo === 'rodizio'
                ? ` • Próxima vez: ${novoRespAtual === 'leo' ? 'Leo' : 'Ana'}`
                : '';
            mostrarToast(`"${t.nome}" concluída! Timer reiniciado para ${freq}d${extraRodizio}`);
        }, 'Não foi possível concluir a tarefa.');
    };

    const adiarTarefa = async (t, dias = 2) => {
        const hoje = hojeISO();
        const base = t.proxima_data && t.proxima_data >= hoje ? t.proxima_data : hoje;
        const novaData = somarDiasISO(base, dias);
        await executar(async () => {
            await CB.saveDoc('casa_tarefas', t.id, {
                ...t,
                proxima_data: novaData,
                adiamentos_ciclo: Number(t.adiamentos_ciclo || 0) + 1,
                atualizado_em: Date.now()
            });
            mostrarToast(`"${t.nome}" adiada para ${formatarDataBR(novaData)}.`);
        }, 'Erro ao adiar tarefa.');
    };

    const abrirModalCriarTarefa = () => {
        setFormNomeTarefa('');
        setFormFreqDias('7');
        setFormGrupoTarefa('semanal');
        setFormRespModo('qualquer');
        setFormRespAtual(membroLogado ? membroLogado.id : 'leo');
        setModalTarefa({ modo: 'criar', dados: null });
    };

    const abrirModalEditarTarefa = (t) => {
        setFormNomeTarefa(t.nome || '');
        setFormFreqDias(String(t.frequencia_dias || 7));
        setFormGrupoTarefa(t.grupo || 'semanal');
        setFormRespModo(t.responsavel_modo || 'qualquer');
        setFormRespAtual(t.responsavel_atual || (t.responsavel_modo === 'ana' ? 'ana' : 'leo'));
        setModalTarefa({ modo: 'editar', dados: t });
    };

    const salvarModalTarefa = async (e) => {
        e.preventDefault();
        const nome = formNomeTarefa.trim();
        const freq = Math.max(1, parseInt(formFreqDias, 10) || 1);
        if (!nome) {
            mostrarToast('Informe o nome da tarefa.', 'erro');
            return;
        }
        const respAtual = formRespModo === 'qualquer'
            ? null
            : formRespModo === 'leo'
                ? 'leo'
                : formRespModo === 'ana'
                    ? 'ana'
                    : formRespAtual;

        const agora = Date.now();
        await executar(async () => {
            if (modalTarefa.modo === 'criar') {
                const id = `tar_${agora}_${Math.floor(Math.random() * 1000)}`;
                await CB.saveDoc('casa_tarefas', id, {
                    id,
                    household_id: HOUSEHOLD_ID,
                    nome,
                    grupo: formGrupoTarefa,
                    frequencia_dias: freq,
                    responsavel_modo: formRespModo,
                    responsavel_atual: respAtual,
                    ultima_vez_data: '',
                    ultima_vez_por: '',
                    proxima_data: somarDiasISO(hojeISO(), freq),
                    adiamentos_ciclo: 0,
                    historico: [],
                    criado_em: agora,
                    atualizado_em: agora
                });
                mostrarToast('Tarefa criada na rotina da casa!');
            } else {
                const orig = modalTarefa.dados;
                await CB.saveDoc('casa_tarefas', orig.id, {
                    ...orig,
                    nome,
                    grupo: formGrupoTarefa,
                    frequencia_dias: freq,
                    responsavel_modo: formRespModo,
                    responsavel_atual: respAtual,
                    atualizado_em: agora
                });
                mostrarToast('Tarefa atualizada!');
            }
            setModalTarefa(null);
        }, 'Não foi possível salvar a tarefa.');
    };

    const excluirTarefa = async (t) => {
        if (!confirm(`Remover a tarefa "${t.nome}" para toda a casa?`)) return;
        await executar(async () => {
            await CB.removeDoc('casa_tarefas', t.id);
            mostrarToast('Tarefa removida.');
        }, 'Erro ao remover tarefa.');
    };

    const toggleModoPausa = async () => {
        const ativo = !configDoc.modo_pausa_ativo;
        await executar(async () => {
            await CB.saveDoc('casa_config', 'principal', {
                ...configDoc,
                id: 'principal',
                household_id: HOUSEHOLD_ID,
                modo_pausa_ativo: ativo,
                modo_pausa_desde: ativo ? hojeISO() : ''
            });
            mostrarToast(ativo ? 'Modo Viajando / Semana Corrida ativado.' : 'Modo Viajando desativado.');
        }, 'Erro ao alternar modo pausa.');
    };

    const empurrarTarefasEmBloco = async (diasDelta) => {
        const delta = Math.max(1, parseInt(diasDelta, 10) || 1);
        if (!tarefas.length) return;
        const hoje = hojeISO();
        const agora = Date.now();
        await executar(async () => {
            const ops = tarefas.map((t) => {
                const base = t.proxima_data && t.proxima_data >= hoje ? t.proxima_data : hoje;
                return {
                    col: 'casa_tarefas',
                    id: t.id,
                    data: {
                        ...t,
                        proxima_data: somarDiasISO(base, delta),
                        adiamentos_ciclo: Number(t.adiamentos_ciclo || 0) + 1,
                        atualizado_em: agora
                    }
                };
            });
            await CB.batchOps(ops);
            mostrarToast(`Todas as ${tarefas.length} tarefas foram empurradas +${delta} dia(s).`);
        }, 'Erro ao adiar tarefas em bloco.');
    };

    // ==================== AÇÕES COMPRAS DA CASA & MONITOR ====================
    const abrirModalCriarCompra = () => {
        setFormItemNome('');
        setFormItemPrioridade('media');
        setFormItemLink('');
        setFormItemAlvo('');
        setFormItemMonitorar(true);
        setModalCompra({ modo: 'criar', dados: null });
    };

    const abrirModalEditarCompra = (item) => {
        setFormItemNome(item.nome || '');
        setFormItemPrioridade(item.prioridade || 'media');
        setFormItemLink(item.link_referencia || '');
        setFormItemAlvo(item.preco_alvo ? String(item.preco_alvo) : '');
        setFormItemMonitorar(Boolean(item.monitorar_preco));
        setModalCompra({ modo: 'editar', dados: item });
    };

    const salvarModalCompra = async (e) => {
        e.preventDefault();
        const nome = formItemNome.trim();
        if (!nome) {
            mostrarToast('Informe o nome do item.', 'erro');
            return;
        }
        const alvo = parsePrecoBRL(formItemAlvo) || 0;
        const agora = Date.now();
        await executar(async () => {
            if (modalCompra.modo === 'criar') {
                const id = `comp_${agora}_${Math.floor(Math.random() * 1000)}`;
                await CB.saveDoc('casa_compras', id, {
                    id,
                    household_id: HOUSEHOLD_ID,
                    nome,
                    prioridade: formItemPrioridade,
                    link_referencia: formItemLink.trim(),
                    preco_alvo: alvo,
                    ultimo_preco: null,
                    ultima_loja: '',
                    ultimo_link_oferta: '',
                    ultimo_titulo_oferta: '',
                    ultima_verificacao_iso: '',
                    status: 'quero_comprar',
                    comprado_em: '',
                    comprado_por: '',
                    adicionado_por: membroLogado.nome,
                    monitorar_preco: Boolean(formItemMonitorar),
                    criado_em: agora,
                    atualizado_em: agora
                });
                mostrarToast(`"${nome}" adicionado à lista da casa!`);
            } else {
                const orig = modalCompra.dados;
                await CB.saveDoc('casa_compras', orig.id, {
                    ...orig,
                    nome,
                    prioridade: formItemPrioridade,
                    link_referencia: formItemLink.trim(),
                    preco_alvo: alvo,
                    monitorar_preco: Boolean(formItemMonitorar),
                    atualizado_em: agora
                });
                mostrarToast('Item atualizado!');
            }
            setModalCompra(null);
        }, 'Não foi possível salvar o item.');
    };

    const toggleMonitorarItem = async (item) => {
        const novo = !item.monitorar_preco;
        await executar(async () => {
            await CB.saveDoc('casa_compras', item.id, {
                ...item,
                monitorar_preco: novo,
                atualizado_em: Date.now()
            });
            mostrarToast(novo ? `Monitoramento ativado para "${item.nome}".` : `Monitoramento pausado para "${item.nome}".`);
        }, 'Erro ao alterar monitoramento.');
    };

    const alternarStatusCompra = async (item) => {
        const comprando = item.status !== 'comprado';
        await executar(async () => {
            await CB.saveDoc('casa_compras', item.id, {
                ...item,
                status: comprando ? 'comprado' : 'quero_comprar',
                comprado_em: comprando ? hojeISO() : '',
                comprado_por: comprando ? membroLogado.nome : '',
                atualizado_em: Date.now()
            });
            mostrarToast(comprando ? `"${item.nome}" marcado como comprado!` : `"${item.nome}" voltou para a lista.`);
        }, 'Erro ao atualizar status do item.');
    };

    const excluirCompra = async (item) => {
        if (!confirm(`Remover "${item.nome}" da lista de compras da casa?`)) return;
        await executar(async () => {
            await CB.removeDoc('casa_compras', item.id);
            mostrarToast('Item removido.');
        }, 'Erro ao remover item.');
    };

    const salvarChaveSerperLocal = (e) => {
        e.preventDefault();
        const limpa = serperKeyInput.trim();
        try {
            if (limpa) localStorage.setItem(SERPER_STORAGE_KEY, limpa);
            else localStorage.removeItem(SERPER_STORAGE_KEY);
        } catch (err) {}
        setModalMonitorAberto(false);
        mostrarToast(limpa ? 'Chave Serper.dev salva neste navegador!' : 'Chave Serper.dev removida.');
    };

    const atualizarPrecosAgora = async () => {
        if (atualizandoPrecos) return;
        const agoraMs = Date.now();
        const ultimaMs = Number(configDoc.ultima_atualizacao_precos_ms || 0);
        if (ultimaMs && agoraMs - ultimaMs < COOLDOWN_PRECOS_MS) {
            const faltaMin = Math.ceil((COOLDOWN_PRECOS_MS - (agoraMs - ultimaMs)) / 60000);
            mostrarToast(`Aguarde ${faltaMin} min para consultar novamente (proteção anti-spam).`, 'erro');
            return;
        }

        let chave = '';
        try { chave = (localStorage.getItem(SERPER_STORAGE_KEY) || '').trim(); } catch (e) {}
        if (!chave) {
            setModalMonitorAberto(true);
            mostrarToast('Configure sua chave Serper.dev (ou use o GitHub Actions).', 'erro');
            return;
        }

        const alvos = compras.filter((c) => c.status !== 'comprado' && c.monitorar_preco);
        if (!alvos.length) {
            mostrarToast('Nenhum item pendente com monitoramento ativo.', 'erro');
            return;
        }

        setAtualizandoPrecos(true);
        try {
            const ops = [];
            let encontrados = 0;
            let abaixoAlvo = 0;
            const agoraISO = new Date().toISOString();

            for (const item of alvos) {
                const res = await fetch('https://google.serper.dev/shopping', {
                    method: 'POST',
                    headers: {
                        'X-API-KEY': chave,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        q: item.nome,
                        gl: 'br',
                        hl: 'pt-br',
                        num: 10
                    })
                });
                if (!res.ok) {
                    const txt = await res.text().catch(() => '');
                    throw new Error(`Serper HTTP ${res.status}${txt ? ': ' + txt.slice(0, 100) : ''}`);
                }
                const json = await res.json();
                const melhor = selecionarMelhorOfertaShopping(json.shopping || [], item.preco_alvo);
                if (melhor) {
                    encontrados++;
                    if (Number(item.preco_alvo || 0) > 0 && melhor.preco <= Number(item.preco_alvo)) {
                        abaixoAlvo++;
                    }
                    ops.push({
                        col: 'casa_compras',
                        id: item.id,
                        data: {
                            ...item,
                            ultimo_preco: melhor.preco,
                            ultima_loja: melhor.loja,
                            ultimo_link_oferta: melhor.link,
                            ultimo_titulo_oferta: melhor.titulo,
                            ultima_verificacao_iso: agoraISO,
                            atualizado_em: Date.now()
                        }
                    });
                }
            }

            ops.push({
                col: 'casa_config',
                id: 'principal',
                data: {
                    ...configDoc,
                    id: 'principal',
                    household_id: HOUSEHOLD_ID,
                    ultima_atualizacao_precos_ms: Date.now(),
                    ultima_atualizacao_precos_iso: agoraISO
                }
            });
            await CB.batchOps(ops);
            mostrarToast(
                abaixoAlvo > 0
                    ? `Preços atualizados (${encontrados}/${alvos.length}). 🔥 ${abaixoAlvo} abaixo do alvo!`
                    : `Preços atualizados para ${encontrados}/${alvos.length} item(ns).`
            );
        } catch (err) {
            console.error('Erro ao atualizar preços:', err);
            mostrarToast('Falha ao consultar Google Shopping: ' + (err.message || 'erro de rede'), 'erro');
        } finally {
            setAtualizandoPrecos(false);
        }
    };

    // ==================== DERIVADOS & MÉTRICAS ====================
    const tarefasEnriquecidas = useMemo(() => {
        return tarefas
            .map((t) => ({ ...t, statusInfo: calcularStatusTarefa(t) }))
            .sort((a, b) => {
                if (a.statusInfo.dias !== b.statusInfo.dias) return a.statusInfo.dias - b.statusInfo.dias;
                const fa = Number(a.frequencia_dias || 999);
                const fb = Number(b.frequencia_dias || 999);
                if (fa !== fb) return fa - fb;
                return (a.nome || '').localeCompare(b.nome || '', 'pt-BR');
            });
    }, [tarefas]);

    const resumoTarefas = useMemo(() => {
        let atrasadas = 0;
        let breve = 0;
        let emDia = 0;
        for (const t of tarefasEnriquecidas) {
            if (t.statusInfo.estado === 'atrasado') atrasadas++;
            else if (t.statusInfo.estado === 'breve') breve++;
            else emDia++;
        }
        return { atrasadas, breve, emDia, urgentes: atrasadas + breve };
    }, [tarefasEnriquecidas]);

    const tarefasFiltradas = useMemo(() => {
        const q = normalizar(buscaTarefa);
        return tarefasEnriquecidas.filter((t) => {
            if (filtroStatus !== 'todos' && t.statusInfo.estado !== filtroStatus) return false;
            if (filtroGrupo !== 'todos' && t.grupo !== filtroGrupo) return false;
            if (filtroResp === 'minhas') {
                if (t.responsavel_modo === 'qualquer') return false;
                const dono = t.responsavel_modo === 'rodizio' ? t.responsavel_atual : t.responsavel_modo;
                if (dono !== membroLogado?.id) return false;
            } else if (filtroResp === 'parceiro') {
                if (t.responsavel_modo === 'qualquer') return false;
                const dono = t.responsavel_modo === 'rodizio' ? t.responsavel_atual : t.responsavel_modo;
                if (dono !== parceiro.id) return false;
            }
            if (q && !normalizar(t.nome).includes(q)) return false;
            return true;
        });
    }, [tarefasEnriquecidas, filtroStatus, filtroGrupo, filtroResp, buscaTarefa, membroLogado?.id, parceiro.id]);

    const comprasPendentes = useMemo(() => {
        return compras
            .filter((c) => c.status !== 'comprado')
            .map((c) => {
                const alvo = Number(c.preco_alvo || 0);
                const ult = c.ultimo_preco !== null && c.ultimo_preco !== undefined ? Number(c.ultimo_preco) : null;
                const abaixo = ult !== null && alvo > 0 && ult <= alvo;
                return { ...c, abaixoAlvo: abaixo };
            })
            .sort((a, b) => {
                if (a.abaixoAlvo !== b.abaixoAlvo) return a.abaixoAlvo ? -1 : 1;
                const pa = (PRIORIDADE_MAP[a.prioridade] || PRIORIDADE_MAP.media).ordem;
                const pb = (PRIORIDADE_MAP[b.prioridade] || PRIORIDADE_MAP.media).ordem;
                if (pa !== pb) return pa - pb;
                return Number(b.criado_em || 0) - Number(a.criado_em || 0);
            });
    }, [compras]);

    const comprasCompradas = useMemo(() => {
        return compras
            .filter((c) => c.status === 'comprado')
            .sort((a, b) => String(b.comprado_em || '').localeCompare(String(a.comprado_em || '')));
    }, [compras]);

    const resumoCompras = useMemo(() => {
        const monitorados = comprasPendentes.filter((c) => c.monitorar_preco).length;
        const abaixo = comprasPendentes.filter((c) => c.abaixoAlvo).length;
        return { pendentes: comprasPendentes.length, monitorados, abaixo };
    }, [comprasPendentes]);

    const comprasFiltradas = useMemo(() => {
        const q = normalizar(buscaCompra);
        return comprasPendentes.filter((c) => {
            if (filtroCompra === 'abaixo_alvo' && !c.abaixoAlvo) return false;
            if (filtroCompra === 'monitorados' && !c.monitorar_preco) return false;
            if ((filtroCompra === 'alta' || filtroCompra === 'media' || filtroCompra === 'baixa') && c.prioridade !== filtroCompra) return false;
            if (q && !normalizar(c.nome).includes(q)) return false;
            return true;
        });
    }, [comprasPendentes, filtroCompra, buscaCompra]);

    // ==================== ACESSO RESTRITO ====================
    if (!membroLogado) {
        return (
            <div className="casa-scope min-h-screen md:pl-[264px] p-6">
                <div className="max-w-lg mx-auto casa-card p-6 text-center space-y-3 mt-10">
                    <div className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center" style={{ background: palette.danger, color: palette.dangerInk }}>
                        <Icon name="alert-circle" className="w-6 h-6" />
                    </div>
                    <h2 className="casa-title text-2xl">Acesso Restrito à Casa</h2>
                    <p className="text-xs font-semibold" style={{ color: palette.muted }}>
                        A aba Casa é compartilhada exclusivamente entre Leo e Ana. Sua conta atual ({emailLogado || 'sem e-mail'}) não pertence a este grupo.
                    </p>
                </div>
            </div>
        );
    }

    // ==================== HELPERS VISUAIS ====================
    const corEstado = (estado) => {
        if (estado === 'atrasado') return { bg: palette.danger, ink: palette.dangerInk, dot: '🔴', label: 'Atrasado' };
        if (estado === 'breve') return { bg: palette.warn, ink: palette.warnInk, dot: '🟡', label: 'Vence logo' };
        return { bg: palette.ok, ink: palette.okInk, dot: '🟢', label: 'Em dia' };
    };

    const badgeResponsavel = (t) => {
        if (t.responsavel_modo === 'rodizio') {
            const quem = t.responsavel_atual === 'ana' ? 'Ana' : 'Leo';
            return { icon: 'repeat', texto: `Rodízio • Vez de: ${quem}`, destaque: t.responsavel_atual === membroLogado.id };
        }
        if (t.responsavel_modo === 'leo') {
            return { icon: 'user', texto: 'Fixo: Leo', destaque: membroLogado.id === 'leo' };
        }
        if (t.responsavel_modo === 'ana') {
            return { icon: 'user', texto: 'Fixo: Ana', destaque: membroLogado.id === 'ana' };
        }
        return { icon: 'users', texto: 'Qualquer um', destaque: false };
    };

    const corPrioridade = (p) => {
        if (p === 'alta') return { bg: palette.danger, ink: palette.dangerInk };
        if (p === 'media') return { bg: palette.warn, ink: palette.warnInk };
        return { bg: palette.chipBg, ink: palette.chipInk };
    };

    // ==================== RENDER ====================
    return (
        <div className="casa-scope min-h-screen md:pl-[264px]">
            {/* Sidebar Desktop */}
            <aside className="hidden md:flex fixed left-3 top-3 bottom-3 w-[240px] neu-sidebar rounded-[28px] p-4 flex-col justify-between z-30">
                <div className="space-y-5">
                    <div className="px-2 pt-1 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl neu-pill-lime flex items-center justify-center">
                            <Icon name="home" className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-base font-bold leading-tight truncate">Casa</h2>
                            <p className="text-[10px] opacity-70 truncate">Leo & Ana • Compartilhada</p>
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <DesktopNavBtn
                            ativo={abaAtiva === 'rotina'}
                            onClick={() => setAbaAtiva('rotina')}
                            icon="check-square"
                            label="Rotina da Casa"
                            badge={resumoTarefas.urgentes}
                        />
                        <DesktopNavBtn
                            ativo={abaAtiva === 'compras'}
                            onClick={() => setAbaAtiva('compras')}
                            icon="shopping-bag"
                            label="Compras da Casa"
                            badge={resumoCompras.abaixo > 0 ? resumoCompras.abaixo : resumoCompras.pendentes}
                        />
                    </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-black/10">
                    <div className="px-2.5 py-2 rounded-xl bg-black/5 text-[11px] space-y-1">
                        <div className="flex justify-between">
                            <span className="opacity-70">Usuário</span>
                            <span className="font-bold">{membroLogado.nome}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="opacity-70">Atrasadas</span>
                            <span className="font-bold">{resumoTarefas.atrasadas}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="opacity-70">No Alvo</span>
                            <span className="font-bold">{resumoCompras.abaixo}</span>
                        </div>
                    </div>
                    {!modoLocal && sair && (
                        <button onClick={sair} className="w-full flex items-center justify-center gap-2 py-2 rounded-xl neu-icon-btn text-xs font-bold">
                            <Icon name="log-out" className="w-3.5 h-3.5" />
                            <span>Sair</span>
                        </button>
                    )}
                </div>
            </aside>

            {/* Conteúdo Principal */}
            <main className="max-w-6xl mx-auto px-4 md:px-7 pt-3 pb-24 md:pb-10 space-y-5">
                {/* Banner Superior */}
                <header className="casa-banner px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="casa-kicker">🏠 Casa Compartilhada (Leo & Ana)</span>
                            {configDoc.modo_pausa_ativo && (
                                <span className="casa-badge px-2.5 py-0.5 text-[10px]" style={{ background: palette.secondary, color: palette.secondaryInk }}>
                                    <Icon name="plane" className="w-3 h-3" />
                                    Modo Viajando Ativo
                                </span>
                            )}
                        </div>
                        <h1 className="casa-title text-2xl sm:text-3xl mt-1.5">
                            {abaAtiva === 'rotina' ? 'Rotina & Tarefas da Casa' : 'Compras da Casa & Monitor'}
                        </h1>
                        <p className="text-xs font-semibold opacity-80 mt-0.5">
                            Logado como <strong>{membroLogado.nome}</strong> • Sincronizado em tempo real para os dois
                        </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                        <button
                            type="button"
                            onClick={() => setAbaAtiva('rotina')}
                            className="casa-btn px-3.5 py-2 text-xs flex items-center gap-1.5"
                            style={{
                                background: abaAtiva === 'rotina' ? palette.accent : palette.chipBg,
                                color: abaAtiva === 'rotina' ? palette.accentInk : palette.chipInk
                            }}
                        >
                            <Icon name="check-square" className="w-3.5 h-3.5" />
                            <span>Rotina ({tarefas.length})</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setAbaAtiva('compras')}
                            className="casa-btn px-3.5 py-2 text-xs flex items-center gap-1.5"
                            style={{
                                background: abaAtiva === 'compras' ? palette.accent : palette.chipBg,
                                color: abaAtiva === 'compras' ? palette.accentInk : palette.chipInk
                            }}
                        >
                            <Icon name="shopping-bag" className="w-3.5 h-3.5" />
                            <span>Compras ({resumoCompras.pendentes})</span>
                        </button>
                    </div>
                </header>

                {erroNuvem && (
                    <div className="casa-card p-4 text-xs font-bold" style={{ color: palette.danger }}>
                        {erroNuvem}
                    </div>
                )}

                {loading ? (
                    <div className="casa-card p-10 text-center text-sm font-bold opacity-75">
                        Carregando painel compartilhado da Casa...
                    </div>
                ) : (
                    <>
                        {/* ==================== BLOCO A: ROTINA DA CASA ==================== */}
                        {abaAtiva === 'rotina' && (
                            <div className="space-y-5">
                                {/* Contadores Semáforo */}
                                <div className="grid grid-cols-3 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setFiltroStatus((s) => (s === 'atrasado' ? 'todos' : 'atrasado'))}
                                        className="casa-hero-stat p-3.5 sm:p-4 text-left"
                                        style={filtroStatus === 'atrasado' ? { outline: `3px solid ${palette.danger}` } : undefined}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] font-extrabold uppercase" style={{ color: palette.muted }}>🔴 Atrasadas</span>
                                            <span className="casa-badge px-2 py-0.5 text-[10px]" style={{ background: palette.danger, color: palette.dangerInk }}>Urgente</span>
                                        </div>
                                        <p className="casa-title text-2xl sm:text-3xl mt-1" style={{ color: palette.danger }}>{resumoTarefas.atrasadas}</p>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setFiltroStatus((s) => (s === 'breve' ? 'todos' : 'breve'))}
                                        className="casa-hero-stat p-3.5 sm:p-4 text-left"
                                        style={filtroStatus === 'breve' ? { outline: `3px solid ${palette.warn}` } : undefined}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] font-extrabold uppercase" style={{ color: palette.muted }}>🟡 Em breve</span>
                                            <span className="casa-badge px-2 py-0.5 text-[10px]" style={{ background: palette.warn, color: palette.warnInk }}>0–2d</span>
                                        </div>
                                        <p className="casa-title text-2xl sm:text-3xl mt-1" style={{ color: palette.warn }}>{resumoTarefas.breve}</p>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setFiltroStatus((s) => (s === 'em_dia' ? 'todos' : 'em_dia'))}
                                        className="casa-hero-stat p-3.5 sm:p-4 text-left"
                                        style={filtroStatus === 'em_dia' ? { outline: `3px solid ${palette.ok}` } : undefined}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] font-extrabold uppercase" style={{ color: palette.muted }}>🟢 Em dia</span>
                                            <span className="casa-badge px-2 py-0.5 text-[10px]" style={{ background: palette.ok, color: palette.okInk }}>OK</span>
                                        </div>
                                        <p className="casa-title text-2xl sm:text-3xl mt-1" style={{ color: palette.ok }}>{resumoTarefas.emDia}</p>
                                    </button>
                                </div>

                                {/* Barra de Controles, Filtros e Modo Viajando */}
                                <div className="casa-card p-4 space-y-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            {[
                                                { id: 'todas', label: 'Todas' },
                                                { id: 'minhas', label: `Minhas (${membroLogado.nome})` },
                                                { id: 'parceiro', label: `Do(a) ${parceiro.nome}` }
                                            ].map((opt) => {
                                                const ativo = filtroResp === opt.id;
                                                return (
                                                    <button
                                                        key={opt.id}
                                                        type="button"
                                                        onClick={() => setFiltroResp(opt.id)}
                                                        className="casa-chip px-3 py-1.5 text-xs"
                                                        style={{
                                                            background: ativo ? palette.accent : palette.chipBg,
                                                            color: ativo ? palette.accentInk : palette.chipInk
                                                        }}
                                                    >
                                                        {opt.label}
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        <div className="flex items-center gap-2 flex-wrap">
                                            <button
                                                type="button"
                                                onClick={toggleModoPausa}
                                                className="casa-btn px-3 py-1.5 text-xs flex items-center gap-1.5"
                                                style={{
                                                    background: configDoc.modo_pausa_ativo ? palette.secondary : palette.chipBg,
                                                    color: configDoc.modo_pausa_ativo ? palette.secondaryInk : palette.chipInk
                                                }}
                                            >
                                                <Icon name="plane" className="w-3.5 h-3.5" />
                                                <span>{configDoc.modo_pausa_ativo ? 'Viajando: ON' : 'Modo Viajando'}</span>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={abrirModalCriarTarefa}
                                                className="casa-btn px-3.5 py-1.5 text-xs flex items-center gap-1.5"
                                                style={{ background: palette.ok, color: palette.okInk }}
                                            >
                                                <Icon name="plus" className="w-3.5 h-3.5" />
                                                <span>Nova Tarefa</span>
                                            </button>
                                        </div>
                                    </div>

                                    {configDoc.modo_pausa_ativo && (
                                        <div className="casa-card-alt p-3 flex flex-wrap items-center justify-between gap-2">
                                            <div className="text-xs font-bold">
                                                ✈️ Modo Viajando / Semana Corrida ativo. Empurre os vencimentos em bloco sem perder o histórico:
                                            </div>
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                <button type="button" onClick={() => empurrarTarefasEmBloco(3)} className="casa-btn px-2.5 py-1 text-[11px]" style={{ background: palette.warn, color: palette.warnInk }}>
                                                    +3 dias em todas
                                                </button>
                                                <button type="button" onClick={() => empurrarTarefasEmBloco(7)} className="casa-btn px-2.5 py-1 text-[11px]" style={{ background: palette.warn, color: palette.warnInk }}>
                                                    +7 dias em todas
                                                </button>
                                                <div className="flex items-center gap-1">
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        max="60"
                                                        value={diasEmpurrarCustom}
                                                        onChange={(e) => setDiasEmpurrarCustom(e.target.value)}
                                                        className="w-14 px-2 py-1 text-xs font-bold text-center"
                                                    />
                                                    <button type="button" onClick={() => empurrarTarefasEmBloco(diasEmpurrarCustom)} className="casa-btn px-2.5 py-1 text-[11px]" style={{ background: palette.accent, color: palette.accentInk }}>
                                                        Aplicar
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex flex-wrap items-center gap-2">
                                        <div className="relative flex-1 min-w-[180px]">
                                            <input
                                                type="text"
                                                placeholder="Buscar tarefa (ex: banheiro, louça, geladeira...)"
                                                value={buscaTarefa}
                                                onChange={(e) => setBuscaTarefa(e.target.value)}
                                                className="w-full px-3 py-1.5 text-xs font-semibold"
                                            />
                                        </div>
                                        <select
                                            value={filtroGrupo}
                                            onChange={(e) => setFiltroGrupo(e.target.value)}
                                            className="px-3 py-1.5 text-xs font-bold"
                                        >
                                            <option value="todos">Todas frequências</option>
                                            <option value="diaria">Diárias</option>
                                            <option value="semanal">Semanais</option>
                                            <option value="quinzenal_mensal">Quinzenais / Mensais</option>
                                        </select>
                                        {filtroStatus !== 'todos' && (
                                            <button
                                                type="button"
                                                onClick={() => setFiltroStatus('todos')}
                                                className="casa-chip px-2.5 py-1 text-[11px]"
                                                style={{ background: palette.chipBg, color: palette.chipInk }}
                                            >
                                                Limpar status ✕
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Lista de Tarefas */}
                                {tarefas.length === 0 ? (
                                    <div className="casa-card p-8 text-center space-y-3">
                                        <p className="text-sm font-bold">Nenhuma tarefa cadastrada ainda.</p>
                                        <button
                                            type="button"
                                            onClick={() => aplicarSeedTarefas(false)}
                                            className="casa-btn px-4 py-2 text-xs"
                                            style={{ background: palette.accent, color: palette.accentInk }}
                                        >
                                            + Carregar Lista Inicial (21 tarefas)
                                        </button>
                                    </div>
                                ) : tarefasFiltradas.length === 0 ? (
                                    <div className="casa-card p-8 text-center text-xs font-bold" style={{ color: palette.muted }}>
                                        Nenhuma tarefa encontrada com os filtros atuais.
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                        {tarefasFiltradas.map((t) => {
                                            const st = corEstado(t.statusInfo.estado);
                                            const resp = badgeResponsavel(t);
                                            return (
                                                <div key={t.id} className="casa-card p-4 flex flex-col justify-between gap-3">
                                                    <div className="space-y-2">
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                <span className="casa-badge px-2.5 py-0.5 text-[11px]" style={{ background: st.bg, color: st.ink }}>
                                                                    <span>{st.dot}</span>
                                                                    <span>{t.statusInfo.texto}</span>
                                                                </span>
                                                                <span className="casa-badge px-2 py-0.5 text-[10px]" style={{ background: palette.chipBg, color: palette.chipInk }}>
                                                                    A cada {t.frequencia_dias}d
                                                                </span>
                                                            </div>

                                                            <div className="flex items-center gap-1 shrink-0">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => abrirModalEditarTarefa(t)}
                                                                    className="p-1.5 opacity-70 hover:opacity-100"
                                                                    title="Editar tarefa"
                                                                >
                                                                    <Icon name="edit" className="w-3.5 h-3.5" />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => excluirTarefa(t)}
                                                                    className="p-1.5 opacity-70 hover:opacity-100"
                                                                    title="Excluir tarefa"
                                                                >
                                                                    <Icon name="trash-2" className="w-3.5 h-3.5" />
                                                                </button>
                                                            </div>
                                                        </div>

                                                        <h3 className="text-sm sm:text-base font-extrabold leading-snug">{t.nome}</h3>

                                                        <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] font-bold" style={{ color: palette.muted }}>
                                                            <span
                                                                className="casa-badge px-2 py-0.5 text-[10px]"
                                                                style={{
                                                                    background: resp.destaque ? palette.secondary : palette.chipBg,
                                                                    color: resp.destaque ? palette.secondaryInk : palette.chipInk
                                                                }}
                                                            >
                                                                <Icon name={resp.icon} className="w-3 h-3" />
                                                                <span>{resp.texto}</span>
                                                            </span>

                                                            <span>
                                                                {t.ultima_vez_data
                                                                    ? `Última vez: ${formatarDataBR(t.ultima_vez_data)} por ${t.ultima_vez_por || 'Casa'}`
                                                                    : 'Ainda não realizada'}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-2 pt-2 border-t border-black/10">
                                                        <button
                                                            type="button"
                                                            onClick={() => concluirTarefa(t)}
                                                            className="casa-btn flex-1 py-2 px-3 text-xs flex items-center justify-center gap-1.5"
                                                            style={{ background: palette.ok, color: palette.okInk }}
                                                        >
                                                            <Icon name="check" className="w-4 h-4" />
                                                            <span>Feito</span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => adiarTarefa(t, 2)}
                                                            className="casa-btn py-2 px-3 text-xs flex items-center gap-1"
                                                            style={{ background: palette.chipBg, color: palette.chipInk }}
                                                            title="Empurrar vencimento em +2 dias sem mudar a frequência"
                                                        >
                                                            <Icon name="clock" className="w-3.5 h-3.5" />
                                                            <span>Adiar +2d</span>
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* ==================== BLOCO B: COMPRAS DA CASA ==================== */}
                        {abaAtiva === 'compras' && (
                            <div className="space-y-5">
                                {/* Resumo Compras */}
                                <div className="grid grid-cols-3 gap-3">
                                    <div className="casa-hero-stat p-3.5 sm:p-4">
                                        <span className="text-[11px] font-extrabold uppercase" style={{ color: palette.muted }}>Quero Comprar</span>
                                        <p className="casa-title text-2xl sm:text-3xl mt-1">{resumoCompras.pendentes}</p>
                                    </div>
                                    <div className="casa-hero-stat p-3.5 sm:p-4">
                                        <span className="text-[11px] font-extrabold uppercase" style={{ color: palette.muted }}>Monitorados</span>
                                        <p className="casa-title text-2xl sm:text-3xl mt-1" style={{ color: palette.secondary }}>{resumoCompras.monitorados}</p>
                                    </div>
                                    <div className="casa-hero-stat p-3.5 sm:p-4">
                                        <span className="text-[11px] font-extrabold uppercase" style={{ color: palette.muted }}>🔥 Abaixo do Alvo</span>
                                        <p className="casa-title text-2xl sm:text-3xl mt-1" style={{ color: palette.ok }}>{resumoCompras.abaixo}</p>
                                    </div>
                                </div>

                                {/* Barra de Ações & Filtros */}
                                <div className="casa-card p-4 space-y-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            {[
                                                { id: 'todos', label: 'Todos' },
                                                { id: 'abaixo_alvo', label: '🔥 Abaixo do alvo' },
                                                { id: 'alta', label: 'Alta' },
                                                { id: 'media', label: 'Média' },
                                                { id: 'baixa', label: 'Baixa' },
                                                { id: 'monitorados', label: 'Monitorados' }
                                            ].map((f) => {
                                                const ativo = filtroCompra === f.id;
                                                return (
                                                    <button
                                                        key={f.id}
                                                        type="button"
                                                        onClick={() => setFiltroCompra(f.id)}
                                                        className="casa-chip px-3 py-1.5 text-xs"
                                                        style={{
                                                            background: ativo ? palette.accent : palette.chipBg,
                                                            color: ativo ? palette.accentInk : palette.chipInk
                                                        }}
                                                    >
                                                        {f.label}
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        <div className="flex items-center gap-2 flex-wrap">
                                            <button
                                                type="button"
                                                onClick={() => setModalMonitorAberto(true)}
                                                className="casa-btn px-3 py-1.5 text-xs flex items-center gap-1.5"
                                                style={{ background: palette.chipBg, color: palette.chipInk }}
                                                title="Configurar chave do Google Shopping (Serper.dev)"
                                            >
                                                <Icon name="key" className="w-3.5 h-3.5" />
                                                <span>Monitor</span>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={atualizarPrecosAgora}
                                                disabled={atualizandoPrecos}
                                                className="casa-btn px-3 py-1.5 text-xs flex items-center gap-1.5 disabled:opacity-60"
                                                style={{ background: palette.secondary, color: palette.secondaryInk }}
                                            >
                                                <Icon name="refresh-cw" className={`w-3.5 h-3.5 ${atualizandoPrecos ? 'animate-spin' : ''}`} />
                                                <span>{atualizandoPrecos ? 'Buscando...' : 'Atualizar preços'}</span>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={abrirModalCriarCompra}
                                                className="casa-btn px-3.5 py-1.5 text-xs flex items-center gap-1.5"
                                                style={{ background: palette.ok, color: palette.okInk }}
                                            >
                                                <Icon name="plus" className="w-3.5 h-3.5" />
                                                <span>Novo Item</span>
                                            </button>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <input
                                            type="text"
                                            placeholder="Buscar item (ex: mesa, rede, ventilador...)"
                                            value={buscaCompra}
                                            onChange={(e) => setBuscaCompra(e.target.value)}
                                            className="flex-1 min-w-[200px] px-3 py-1.5 text-xs font-semibold"
                                        />
                                        <span className="text-[11px] font-bold" style={{ color: palette.muted }}>
                                            Última checagem global: {formatarDataHoraBR(configDoc.ultima_atualizacao_precos_iso)}
                                        </span>
                                    </div>
                                </div>

                                {/* Lista de Itens Pendentes */}
                                {comprasFiltradas.length === 0 ? (
                                    <div className="casa-card p-8 text-center text-xs font-bold" style={{ color: palette.muted }}>
                                        Nenhum item pendente encontrado com os filtros atuais.
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                        {comprasFiltradas.map((item) => {
                                            const prio = corPrioridade(item.prioridade);
                                            const temPreco = item.ultimo_preco !== null && item.ultimo_preco !== undefined;
                                            const economia = item.abaixoAlvo ? Number(item.preco_alvo) - Number(item.ultimo_preco) : 0;
                                            return (
                                                <div
                                                    key={item.id}
                                                    className="casa-card p-4 flex flex-col justify-between gap-3"
                                                    style={item.abaixoAlvo ? { outline: `3px solid ${palette.ok}` } : undefined}
                                                >
                                                    <div className="space-y-2.5">
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                <span className="casa-badge px-2.5 py-0.5 text-[10px] uppercase" style={{ background: prio.bg, color: prio.ink }}>
                                                                    {(PRIORIDADE_MAP[item.prioridade] || PRIORIDADE_MAP.media).label}
                                                                </span>
                                                                {item.abaixoAlvo && (
                                                                    <span className="casa-badge px-2.5 py-0.5 text-[10px]" style={{ background: palette.ok, color: palette.okInk }}>
                                                                        🔥 Abaixo do alvo! (-{brlCasa(economia)})
                                                                    </span>
                                                                )}
                                                            </div>

                                                            <div className="flex items-center gap-1 shrink-0">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => abrirModalEditarCompra(item)}
                                                                    className="p-1.5 opacity-70 hover:opacity-100"
                                                                    title="Editar item"
                                                                >
                                                                    <Icon name="edit" className="w-3.5 h-3.5" />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => excluirCompra(item)}
                                                                    className="p-1.5 opacity-70 hover:opacity-100"
                                                                    title="Excluir item"
                                                                >
                                                                    <Icon name="trash-2" className="w-3.5 h-3.5" />
                                                                </button>
                                                            </div>
                                                        </div>

                                                        <div>
                                                            <h3 className="text-base font-extrabold leading-snug">{item.nome}</h3>
                                                            <p className="text-[11px] font-bold mt-0.5" style={{ color: palette.muted }}>
                                                                Adicionado por {item.adicionado_por || 'Casa'}
                                                                {item.link_referencia && (
                                                                    <>
                                                                        {' • '}
                                                                        <a href={item.link_referencia} target="_blank" rel="noopener noreferrer" className="underline">
                                                                            Link de referência
                                                                        </a>
                                                                    </>
                                                                )}
                                                            </p>
                                                        </div>

                                                        <div className="casa-card-alt p-3 grid grid-cols-2 gap-2 text-xs">
                                                            <div>
                                                                <span className="text-[10px] font-extrabold uppercase block" style={{ color: palette.muted }}>Preço Alvo</span>
                                                                <span className="casa-title text-lg">{item.preco_alvo > 0 ? brlCasa(item.preco_alvo) : 'Sem alvo'}</span>
                                                            </div>
                                                            <div>
                                                                <span className="text-[10px] font-extrabold uppercase block" style={{ color: palette.muted }}>Menor Preço</span>
                                                                <span className="casa-title text-lg" style={{ color: item.abaixoAlvo ? palette.ok : 'inherit' }}>
                                                                    {temPreco ? brlCasa(item.ultimo_preco) : '—'}
                                                                </span>
                                                            </div>
                                                            {temPreco && (
                                                                <div className="col-span-2 pt-1.5 border-t border-black/10 flex items-center justify-between gap-2 text-[11px] font-bold">
                                                                    <span className="truncate">
                                                                        {item.ultima_loja || 'Loja'} • {formatarDataHoraBR(item.ultima_verificacao_iso)}
                                                                    </span>
                                                                    {item.ultimo_link_oferta && (
                                                                        <a
                                                                            href={item.ultimo_link_oferta}
                                                                            target="_blank"
                                                                            rel="noopener noreferrer"
                                                                            className="underline shrink-0 flex items-center gap-1"
                                                                        >
                                                                            <span>Ver oferta</span>
                                                                            <Icon name="external-link" className="w-3 h-3" />
                                                                        </a>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-2 pt-2 border-t border-black/10">
                                                        <button
                                                            type="button"
                                                            onClick={() => toggleMonitorarItem(item)}
                                                            className="casa-btn py-2 px-3 text-xs flex items-center gap-1.5"
                                                            style={{
                                                                background: item.monitorar_preco ? palette.secondary : palette.chipBg,
                                                                color: item.monitorar_preco ? palette.secondaryInk : palette.chipInk
                                                            }}
                                                        >
                                                            <Icon name="bell" className="w-3.5 h-3.5" />
                                                            <span>{item.monitorar_preco ? 'Monitor: ON' : 'Monitor: OFF'}</span>
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => alternarStatusCompra(item)}
                                                            className="casa-btn flex-1 py-2 px-3 text-xs flex items-center justify-center gap-1.5"
                                                            style={{ background: palette.ok, color: palette.okInk }}
                                                        >
                                                            <Icon name="check" className="w-4 h-4" />
                                                            <span>Marcar Comprado</span>
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}

                                {/* Histórico Recolhível de Itens Comprados */}
                                <div className="casa-card p-4 space-y-3">
                                    <button
                                        type="button"
                                        onClick={() => setMostrarComprados((v) => !v)}
                                        className="w-full flex items-center justify-between text-xs font-extrabold uppercase"
                                    >
                                        <span>Histórico de Comprados ({comprasCompradas.length})</span>
                                        <Icon name={mostrarComprados ? 'chevron-up' : 'chevron-down'} className="w-4 h-4" />
                                    </button>

                                    {mostrarComprados && (
                                        comprasCompradas.length === 0 ? (
                                            <p className="text-xs font-bold py-2" style={{ color: palette.muted }}>Nenhum item marcado como comprado ainda.</p>
                                        ) : (
                                            <div className="space-y-2 pt-2 border-t border-black/10">
                                                {comprasCompradas.map((item) => (
                                                    <div key={item.id} className="casa-card-alt p-3 flex items-center justify-between gap-2">
                                                        <div className="min-w-0">
                                                            <p className="text-xs font-extrabold line-through opacity-75 truncate">{item.nome}</p>
                                                            <p className="text-[10px] font-bold" style={{ color: palette.muted }}>
                                                                Comprado em {formatarDataBR(item.comprado_em)} por {item.comprado_por || 'Casa'}
                                                                {item.ultimo_preco ? ` • Último preço: ${brlCasa(item.ultimo_preco)}` : ''}
                                                            </p>
                                                        </div>
                                                        <div className="flex items-center gap-1.5 shrink-0">
                                                            <button
                                                                type="button"
                                                                onClick={() => alternarStatusCompra(item)}
                                                                className="casa-btn px-2.5 py-1 text-[10px]"
                                                                style={{ background: palette.chipBg, color: palette.chipInk }}
                                                            >
                                                                Restaurar
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => excluirCompra(item)}
                                                                className="p-1 opacity-70 hover:opacity-100"
                                                            >
                                                                <Icon name="trash-2" className="w-3.5 h-3.5" />
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )
                                    )}
                                </div>
                            </div>
                        )}
                    </>
                )}
            </main>

            {/* Mobile Bottom Nav */}
            <nav className="fixed bottom-3 left-3 right-3 neu-mobile-nav rounded-[26px] py-2 px-2 z-30 md:hidden">
                <div className="flex justify-around items-center">
                    <NavBtn
                        ativo={abaAtiva === 'rotina'}
                        onClick={() => setAbaAtiva('rotina')}
                        icon="check-square"
                        label="Rotina"
                        badge={resumoTarefas.urgentes}
                    />
                    <NavBtn
                        ativo={abaAtiva === 'compras'}
                        onClick={() => setAbaAtiva('compras')}
                        icon="shopping-bag"
                        label="Compras"
                        badge={resumoCompras.abaixo > 0 ? resumoCompras.abaixo : resumoCompras.pendentes}
                    />
                </div>
            </nav>

            {/* Modal Criar / Editar Tarefa */}
            {modalTarefa && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setModalTarefa(null)}>
                    <form onSubmit={salvarModalTarefa} onClick={(e) => e.stopPropagation()} className="casa-modal w-full max-w-md p-5 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="casa-title text-xl">{modalTarefa.modo === 'criar' ? 'Nova Tarefa da Casa' : 'Editar Tarefa'}</h3>
                            <button type="button" onClick={() => setModalTarefa(null)} className="p-1">
                                <Icon name="x" className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="space-y-3">
                            <div>
                                <label className="text-[11px] font-extrabold uppercase block mb-1">Nome da tarefa</label>
                                <input
                                    type="text"
                                    value={formNomeTarefa}
                                    onChange={(e) => setFormNomeTarefa(e.target.value)}
                                    placeholder="Ex: Lavar banheiro completo"
                                    className="w-full px-3 py-2 text-sm font-bold"
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-[11px] font-extrabold uppercase block mb-1">Frequência (dias)</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="365"
                                        value={formFreqDias}
                                        onChange={(e) => setFormFreqDias(e.target.value)}
                                        className="w-full px-3 py-2 text-sm font-bold"
                                        required
                                    />
                                    <div className="flex gap-1 mt-1.5 flex-wrap">
                                        {[1, 3, 7, 14, 30].map((d) => (
                                            <button
                                                key={d}
                                                type="button"
                                                onClick={() => {
                                                    setFormFreqDias(String(d));
                                                    setFormGrupoTarefa(d <= 2 ? 'diaria' : d <= 7 ? 'semanal' : 'quinzenal_mensal');
                                                }}
                                                className="casa-chip px-2 py-0.5 text-[10px]"
                                                style={{ background: palette.chipBg, color: palette.chipInk }}
                                            >
                                                {d}d
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="text-[11px] font-extrabold uppercase block mb-1">Grupo</label>
                                    <select
                                        value={formGrupoTarefa}
                                        onChange={(e) => setFormGrupoTarefa(e.target.value)}
                                        className="w-full px-3 py-2 text-sm font-bold"
                                    >
                                        <option value="diaria">Diária</option>
                                        <option value="semanal">Semanal</option>
                                        <option value="quinzenal_mensal">Quinzenal / Mensal</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="text-[11px] font-extrabold uppercase block mb-1">Responsável</label>
                                <select
                                    value={formRespModo}
                                    onChange={(e) => setFormRespModo(e.target.value)}
                                    className="w-full px-3 py-2 text-sm font-bold"
                                >
                                    <option value="qualquer">Qualquer um (livre)</option>
                                    <option value="rodizio">Rodízio (alternado Leo ↔ Ana)</option>
                                    <option value="leo">Fixo: Leo</option>
                                    <option value="ana">Fixo: Ana</option>
                                </select>
                            </div>

                            {formRespModo === 'rodizio' && (
                                <div>
                                    <label className="text-[11px] font-extrabold uppercase block mb-1">Vez atual no rodízio</label>
                                    <select
                                        value={formRespAtual}
                                        onChange={(e) => setFormRespAtual(e.target.value)}
                                        className="w-full px-3 py-2 text-sm font-bold"
                                    >
                                        <option value="leo">Leo</option>
                                        <option value="ana">Ana</option>
                                    </select>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <button type="button" onClick={() => setModalTarefa(null)} className="casa-btn px-4 py-2 text-xs" style={{ background: palette.chipBg, color: palette.chipInk }}>
                                Cancelar
                            </button>
                            <button type="submit" className="casa-btn px-4 py-2 text-xs" style={{ background: palette.ok, color: palette.okInk }}>
                                Salvar Tarefa
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Modal Criar / Editar Compra da Casa */}
            {modalCompra && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setModalCompra(null)}>
                    <form onSubmit={salvarModalCompra} onClick={(e) => e.stopPropagation()} className="casa-modal w-full max-w-md p-5 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="casa-title text-xl">{modalCompra.modo === 'criar' ? 'Novo Item da Casa' : 'Editar Item'}</h3>
                            <button type="button" onClick={() => setModalCompra(null)} className="p-1">
                                <Icon name="x" className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="space-y-3">
                            <div>
                                <label className="text-[11px] font-extrabold uppercase block mb-1">Nome do item</label>
                                <input
                                    type="text"
                                    value={formItemNome}
                                    onChange={(e) => setFormItemNome(e.target.value)}
                                    placeholder="Ex: Mesa de plástico branca"
                                    className="w-full px-3 py-2 text-sm font-bold"
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-[11px] font-extrabold uppercase block mb-1">Prioridade</label>
                                    <select
                                        value={formItemPrioridade}
                                        onChange={(e) => setFormItemPrioridade(e.target.value)}
                                        className="w-full px-3 py-2 text-sm font-bold"
                                    >
                                        <option value="alta">Alta</option>
                                        <option value="media">Média</option>
                                        <option value="baixa">Baixa</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-[11px] font-extrabold uppercase block mb-1">Preço Alvo (R$)</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={formItemAlvo}
                                        onChange={(e) => setFormItemAlvo(e.target.value)}
                                        placeholder="120.00"
                                        className="w-full px-3 py-2 text-sm font-bold"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="text-[11px] font-extrabold uppercase block mb-1">Link de referência (opcional)</label>
                                <input
                                    type="url"
                                    value={formItemLink}
                                    onChange={(e) => setFormItemLink(e.target.value)}
                                    placeholder="https://..."
                                    className="w-full px-3 py-2 text-sm"
                                />
                            </div>

                            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer pt-1">
                                <input
                                    type="checkbox"
                                    checked={formItemMonitorar}
                                    onChange={(e) => setFormItemMonitorar(e.target.checked)}
                                    className="w-4 h-4"
                                />
                                <span>Monitorar preço automaticamente via Google Shopping</span>
                            </label>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <button type="button" onClick={() => setModalCompra(null)} className="casa-btn px-4 py-2 text-xs" style={{ background: palette.chipBg, color: palette.chipInk }}>
                                Cancelar
                            </button>
                            <button type="submit" className="casa-btn px-4 py-2 text-xs" style={{ background: palette.ok, color: palette.okInk }}>
                                Salvar Item
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Modal Configuração do Monitor de Preços */}
            {modalMonitorAberto && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setModalMonitorAberto(false)}>
                    <form onSubmit={salvarChaveSerperLocal} onClick={(e) => e.stopPropagation()} className="casa-modal w-full max-w-md p-5 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="casa-title text-xl">Configurar Monitor de Preços</h3>
                            <button type="button" onClick={() => setModalMonitorAberto(false)} className="p-1">
                                <Icon name="x" className="w-4 h-4" />
                            </button>
                        </div>

                        <p className="text-xs font-semibold leading-relaxed" style={{ color: palette.muted }}>
                            Para usar o botão <strong>"Atualizar preços"</strong> direto pelo navegador, cole sua chave gratuita da API <strong>Serper.dev</strong> (Google Shopping). Ela fica salva apenas neste aparelho e nunca é enviada ao Firestore.
                        </p>

                        <div>
                            <label className="text-[11px] font-extrabold uppercase block mb-1">Chave SERPER_API_KEY (local)</label>
                            <input
                                type="password"
                                value={serperKeyInput}
                                onChange={(e) => setSerperKeyInput(e.target.value)}
                                placeholder="Cole sua chave Serper.dev..."
                                className="w-full px-3 py-2 text-sm font-mono"
                            />
                        </div>

                        <div className="casa-card-alt p-3 text-[11px] font-semibold space-y-1">
                            <p className="font-extrabold">Automação periódica (GitHub Actions):</p>
                            <p style={{ color: palette.muted }}>
                                O workflow <code>monitorar-precos-casa.yml</code> roda a cada 2 dias usando o segredo <code>SERPER_API_KEY</code> (ou <code>SERPAPI_API_KEY</code>) configurado no repositório.
                            </p>
                        </div>

                        <div className="flex justify-end gap-2 pt-1">
                            <button type="button" onClick={() => setModalMonitorAberto(false)} className="casa-btn px-4 py-2 text-xs" style={{ background: palette.chipBg, color: palette.chipInk }}>
                                Fechar
                            </button>
                            <button type="submit" className="casa-btn px-4 py-2 text-xs" style={{ background: palette.accent, color: palette.accentInk }}>
                                Salvar Chave Local
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}

window.ModuloCasa = ModuloCasa;
