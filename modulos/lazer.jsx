const { useState, useEffect, useMemo, useRef } = React;
const {
    CB, Icon, NavBtn, DesktopNavBtn,
    fmtLocal, hojeISO, normalizar, comprimirImagem
} = window;

// ==================== TEMAS & CONSTANTES ====================
const LAZER_THEMES = {
    comic: {
        isComic: true,
        isAventura: false,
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
        chipBg: '#272C35',
        chipInk: '#F4F1E8'
    },
    aventura: {
        isComic: false,
        isAventura: true,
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
        chipBg: '#FFF4C2',
        chipInk: '#1F3A5F'
    },
    padrao: {
        isComic: false,
        isAventura: false,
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
        chipBg: '#E2E8F0',
        chipInk: '#1F2A35'
    }
};

const METAS_PADRAO = {
    filmes_mes: 4,
    series_mes: 1,
    livros_mes: 1,
    mensagens_semana: 3,
    roles_mes: 2,
    gameplay_mes: 2
};

const SERPER_STORAGE_KEY = 'casa_serper_api_key';
const TMDB_STORAGE_KEY = 'lazer_tmdb_api_key';
const COOLDOWN_EVENTOS_MS = 5 * 60 * 1000;

const CATEGORIAS_ROLE = [
    { id: 'bar_restaurante', label: 'Bar / Restaurante' },
    { id: 'evento_show', label: 'Show / Evento' },
    { id: 'parque_ar_livre', label: 'Parque / Ar livre' },
    { id: 'cinema_cultura', label: 'Cinema / Cultura' },
    { id: 'bate_volta', label: 'Bate-volta' },
    { id: 'outro', label: 'Outro' }
];

const CATEGORIAS_RESTAURANTE = [
    'Hambúrguer', 'Japonês', 'Italiana', 'Bar / Petiscos', 'Café / Padaria',
    'Churrasco / Carnes', 'Pizzaria', 'Brasileira / Regional', 'Doceria', 'Outro'
];

const CATEGORIAS_EVENTO = [
    { id: 'todas', label: 'Todas' },
    { id: 'musica', label: 'Música' },
    { id: 'cultura', label: 'Cultura / Arte' },
    { id: 'gastronomia', label: 'Gastronomia' },
    { id: 'gratuito', label: 'Gratuito' }
];

const MESES_PT = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

// ==================== HELPERS DE DATA & UTILITÁRIOS ====================
function parseISOData(iso) {
    if (!iso) return null;
    const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d);
}

function diasDesdeISO(iso) {
    const dt = parseISOData(iso);
    if (!dt) return 999;
    const agora = new Date();
    const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    return Math.max(0, Math.round((hoje - dt) / (1000 * 60 * 60 * 24)));
}

function formatarDataCurtaBR(iso) {
    if (!iso) return '—';
    const p = String(iso).slice(0, 10).split('-');
    if (p.length !== 3) return iso;
    return `${p[2]}/${p[1]}`;
}

function formatarDataHoraBR(iso) {
    if (!iso) return 'Nunca atualizado';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function chaveMesAtual(dt = new Date()) {
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

function inicioSemanaSegISO() {
    const agora = new Date();
    const d = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    const dow = d.getDay();
    const diff = dow === 0 ? -6 : 1 - dow;
    d.setDate(d.getDate() + diff);
    return fmtLocal(d);
}

function diasParaAniversario(mmdd) {
    if (!mmdd || !/^\d{2}-\d{2}$/.test(mmdd)) return null;
    const [mm, dd] = mmdd.split('-').map(Number);
    const agora = new Date();
    const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    let prox = new Date(agora.getFullYear(), mm - 1, dd);
    if (prox < hoje) prox = new Date(agora.getFullYear() + 1, mm - 1, dd);
    return Math.round((prox - hoje) / (1000 * 60 * 60 * 24));
}

function eventoNoFds(dataISO) {
    const dt = parseISOData(dataISO);
    if (!dt) return false;
    const agora = new Date();
    const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    const diff = Math.round((dt - hoje) / (1000 * 60 * 60 * 24));
    if (diff < 0 || diff > 6) return false;
    const dow = dt.getDay(); // 5=sex, 6=sab, 0=dom
    return dow === 5 || dow === 6 || dow === 0;
}

function classificarCategoriaEventoJS(texto) {
    const t = normalizar(texto);
    if (t.includes('gratuit') || t.includes('entrada franca') || t.includes('gratis')) return 'gratuito';
    if (t.includes('show') || t.includes('festival') || t.includes('musica') || t.includes('sertanejo') || t.includes('rock') || t.includes('pagode') || t.includes('dj')) return 'musica';
    if (t.includes('gastronom') || t.includes('comida') || t.includes('food') || t.includes('feira') || t.includes('cervej')) return 'gastronomia';
    if (t.includes('teatro') || t.includes('exposic') || t.includes('cinema') || t.includes('museu') || t.includes('sesc') || t.includes('stand')) return 'cultura';
    return 'cultura';
}

// ==================== COMPONENTES AUXILIARES ====================
function EstrelasInput({ valor, onChange, palette, tamanho = 'w-4 h-4' }) {
    return (
        <div className="inline-flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((n) => {
                const ativo = n <= Number(valor || 0);
                return (
                    <button
                        key={n}
                        type="button"
                        onClick={() => onChange && onChange(n)}
                        className={`p-0.5 transition ${onChange ? 'cursor-pointer hover:scale-110' : 'cursor-default'}`}
                        style={{ color: ativo ? palette.warn : palette.muted, opacity: ativo ? 1 : 0.4 }}
                        title={`${n} estrela(s)`}
                    >
                        <Icon name="star" className={tamanho} />
                    </button>
                );
            })}
        </div>
    );
}

function BarraMeta({ label, atual, meta, cor, palette }) {
    const m = Math.max(1, Number(meta || 1));
    const a = Number(atual || 0);
    const pct = Math.min(100, Math.round((a / m) * 100));
    return (
        <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-extrabold">
                <span>{label}</span>
                <span style={{ color: a >= m ? palette.ok : 'inherit' }}>{a}/{m}</span>
            </div>
            <div className="lazer-bar-track">
                <div className="lazer-bar-fill" style={{ width: `${pct}%`, background: a >= m ? palette.ok : cor }} />
            </div>
        </div>
    );
}

// ==================== MÓDULO PRINCIPAL ====================
function ModuloLazer({ user, temaAtivo, mostrarToast, executar, sair, subAbaInicial }) {
    const uid = user && user.uid;
    const modoLocal = CB.mode === 'local';
    const escopoPessoal = useMemo(() => (uid ? { escopo: 'pessoal', uid } : null), [uid]);
    const palette = LAZER_THEMES[temaAtivo] || LAZER_THEMES.padrao;

    const [abaAtiva, setAbaAtiva] = useState('panorama'); // 'panorama'|'midia'|'social'|'restaurantes'|'gameplay'|'eventos'
    useEffect(() => {
        if (subAbaInicial && subAbaInicial.aba) setAbaAtiva(subAbaInicial.aba);
    }, [subAbaInicial]);
    const [loading, setLoading] = useState(true);
    const [erroNuvem, setErroNuvem] = useState('');

    // Dados Pessoais
    const [configDoc, setConfigDoc] = useState({
        id: 'principal',
        seed_aplicado: false,
        metas: { ...METAS_PADRAO },
        modo_pausa_ativo: false,
        modo_pausa_desde: '',
        jogo_atual: '',
        eventos_ocultos: []
    });
    const [midias, setMidias] = useState([]);
    const [contatos, setContatos] = useState([]);
    const [mensagensLog, setMensagensLog] = useState([]);
    const [roles, setRoles] = useState([]);
    const [restaurantes, setRestaurantes] = useState([]);
    const [gameplayDias, setGameplayDias] = useState([]);

    // Eventos Goiânia (cache compartilhado)
    const [eventosGyn, setEventosGyn] = useState([]);
    const [eventosMeta, setEventosMeta] = useState({ ultima_atualizacao_ms: 0, ultima_atualizacao_iso: '' });

    const [configPronto, setConfigPronto] = useState(false);
    const seedRef = useRef(false);

    // Panorama: controles rápidos & roleta
    const [humorLivre, setHumorLivre] = useState('casa'); // 'casa' | 'sair'
    const [roletaResultado, setRoletaResultado] = useState(null);

    // Modais globais
    const [modalMetasAberto, setModalMetasAberto] = useState(false);
    const [formMetas, setFormMetas] = useState({ ...METAS_PADRAO });
    const [modalApisAberto, setModalApisAberto] = useState(false);
    const [serperInput, setSerperInput] = useState(() => { try { return localStorage.getItem(SERPER_STORAGE_KEY) || ''; } catch (e) { return ''; } });
    const [tmdbInput, setTmdbInput] = useState(() => { try { return localStorage.getItem(TMDB_STORAGE_KEY) || ''; } catch (e) { return ''; } });

    // Mídia estados
    const [filtroMidiaTipo, setFiltroMidiaTipo] = useState('todos');
    const [filtroMidiaStatus, setFiltroMidiaStatus] = useState('todos');
    const [modalMidia, setModalMidia] = useState(null);
    const [buscaApiMidia, setBuscaApiMidia] = useState('');
    const [resultadosApiMidia, setResultadosApiMidia] = useState([]);
    const [buscandoApiMidia, setBuscandoApiMidia] = useState(false);
    const [formMidia, setFormMidia] = useState({
        tipo: 'filme', titulo: '', autor_diretor: '', capa_url: '', ano: '', genero: '',
        status: 'watchlist', pagina_atual: 0, paginas_total: 0, temporada_atual: 1, episodio_atual: 1,
        nota: 0, observacao: ''
    });

    // Social estados
    const [subSocial, setSubSocial] = useState('contatos'); // 'contatos' | 'roles' | 'aniversarios'
    const [filtroRoleStatus, setFiltroRoleStatus] = useState('wishlist');
    const [modalContato, setModalContato] = useState(null);
    const [formContato, setFormContato] = useState({ nome: '', grupo_relacao: 'Amigo(a)', ultimo_contato: '', aniversario_mmdd: '', notas: '' });
    const [modalRole, setModalRole] = useState(null);
    const [formRole, setFormRole] = useState({ titulo: '', categoria: 'bar_restaurante', local: 'Goiânia', data: '', com_quem: '', status: 'wishlist', link: '' });

    // Restaurantes estados
    const [subRest, setSubRest] = useState('reviews'); // 'reviews' | 'wishlist' | 'descobrir'
    const [filtroRestCat, setFiltroRestCat] = useState('todas');
    const [buscaRest, setBuscaRest] = useState('');
    const [modalRest, setModalRest] = useState(null);
    const [formRest, setFormRest] = useState({
        nome: '', bairro: '', categoria: 'Hambúrguer', faixa_preco: '$$', endereco: '', link_maps: '',
        status: 'avaliado', prato_pedido: '', foto_prato: '',
        nota_comida: 5, nota_atendimento: 5, nota_ambiente: 4, nota_custo: 4,
        veredito: 'voltaria', dica_proxima: '', visitado_em: hojeISO(), contar_role: true
    });
    const [buscaGynRest, setBuscaGynRest] = useState('');
    const [resultadosGynRest, setResultadosGynRest] = useState([]);
    const [buscandoGynRest, setBuscandoGynRest] = useState(false);

    // Gameplay estados
    const [mesGameplay, setMesGameplay] = useState(() => {
        const d = new Date();
        return { ano: d.getFullYear(), mes: d.getMonth() };
    });
    const [jogoInput, setJogoInput] = useState('');

    // Eventos Goiânia estados
    const [filtroEvTempo, setFiltroEvTempo] = useState('todos'); // 'todos' | 'hoje' | 'fds' | 'mes'
    const [filtroEvCat, setFiltroEvCat] = useState('todas');
    const [atualizandoEventos, setAtualizandoEventos] = useState(false);

    // ==================== ASSINATURAS FIRESTORE ====================
    useEffect(() => {
        if (!uid || !escopoPessoal) {
            setLoading(false);
            return;
        }
        setLoading(true);
        setErroNuvem('');
        const prontos = new Set();
        const marcar = (k) => {
            prontos.add(k);
            if (prontos.size >= 5) setLoading(false);
        };
        const falha = (err) => {
            console.error('Erro Aba Lazer:', err);
            setErroNuvem(
                err && err.code === 'permission-denied'
                    ? 'Sem permissão no Firestore para a área pessoal de Lazer & Social.'
                    : 'Erro ao sincronizar Lazer & Social: ' + ((err && err.message) || 'desconhecido')
            );
            setLoading(false);
        };

        const unsubs = [
            CB.subscribeCollection('lazer_config', (docs) => {
                const doc = docs.find((d) => d.id === 'principal');
                if (doc) {
                    setConfigDoc((prev) => ({
                        ...prev,
                        ...doc,
                        metas: { ...METAS_PADRAO, ...(doc.metas || {}) },
                        eventos_ocultos: Array.isArray(doc.eventos_ocultos) ? doc.eventos_ocultos : []
                    }));
                    setJogoInput(doc.jogo_atual || '');
                }
                setConfigPronto(true);
                marcar('config');
            }, falha, escopoPessoal),
            CB.subscribeCollection('lazer_midia', (docs) => { setMidias(docs); marcar('midia'); }, falha, escopoPessoal),
            CB.subscribeCollection('lazer_contatos', (docs) => { setContatos(docs); marcar('contatos'); }, falha, escopoPessoal),
            CB.subscribeCollection('lazer_mensagens_log', (docs) => { setMensagensLog(docs); }, (e) => console.warn(e), escopoPessoal),
            CB.subscribeCollection('lazer_roles', (docs) => { setRoles(docs); marcar('roles'); }, falha, escopoPessoal),
            CB.subscribeCollection('lazer_restaurantes', (docs) => { setRestaurantes(docs); marcar('rest'); }, falha, escopoPessoal),
            CB.subscribeCollection('lazer_gameplay', (docs) => { setGameplayDias(docs); }, (e) => console.warn(e), escopoPessoal),
            CB.subscribeCollection('lazer_eventos_goiania', (docs) => {
                const meta = docs.find((d) => d.id === '__meta__');
                if (meta) setEventosMeta(meta);
                setEventosGyn(docs.filter((d) => d.id !== '__meta__'));
            }, (e) => console.warn('Aviso eventos Goiânia:', e))
        ];

        return () => unsubs.forEach((u) => u && u());
    }, [uid, escopoPessoal]);

    // ==================== SEED INICIAL LEVE ====================
    useEffect(() => {
        if (!uid || !escopoPessoal || !configPronto) return;
        if (configDoc.seed_aplicado || seedRef.current) return;
        if (midias.length > 0 || contatos.length > 0 || roles.length > 0 || restaurantes.length > 0) return;

        seedRef.current = true;
        const agora = Date.now();
        const hoje = hojeISO();
        const d10 = fmtLocal(new Date(Date.now() - 10 * 86400000));
        const d4 = fmtLocal(new Date(Date.now() - 4 * 86400000));

        const ops = [
            {
                col: 'lazer_midia', id: `mid_seed_1_${agora}`,
                data: {
                    id: `mid_seed_1_${agora}`, tipo: 'livro', titulo: 'O Hobbit', autor_diretor: 'J.R.R. Tolkien',
                    capa_url: '', ano: '1937', genero: 'Fantasia', status: 'em_andamento',
                    pagina_atual: 112, paginas_total: 320, temporada_atual: 1, episodio_atual: 1,
                    nota: 0, concluido_em: '', observacao: '', criado_em: agora, atualizado_em: agora
                }
            },
            {
                col: 'lazer_midia', id: `mid_seed_2_${agora}`,
                data: {
                    id: `mid_seed_2_${agora}`, tipo: 'filme', titulo: 'Duna: Parte Dois', autor_diretor: 'Denis Villeneuve',
                    capa_url: '', ano: '2024', genero: 'Ficção Científica', status: 'watchlist',
                    pagina_atual: 0, paginas_total: 0, temporada_atual: 1, episodio_atual: 1,
                    nota: 0, concluido_em: '', observacao: '', criado_em: agora + 1, atualizado_em: agora + 1
                }
            },
            {
                col: 'lazer_midia', id: `mid_seed_3_${agora}`,
                data: {
                    id: `mid_seed_3_${agora}`, tipo: 'serie', titulo: 'Severance (Ruptura)', autor_diretor: 'Dan Erickson',
                    capa_url: '', ano: '2022', genero: 'Suspense', status: 'em_andamento',
                    pagina_atual: 0, paginas_total: 0, temporada_atual: 2, episodio_atual: 3,
                    nota: 0, concluido_em: '', observacao: '', criado_em: agora + 2, atualizado_em: agora + 2
                }
            },
            {
                col: 'lazer_contatos', id: `ctt_seed_1_${agora}`,
                data: { id: `ctt_seed_1_${agora}`, nome: 'Grupo da Galera', grupo_relacao: 'Amigos', ultimo_contato: d10, aniversario_mmdd: '', notas: '', criado_em: agora }
            },
            {
                col: 'lazer_contatos', id: `ctt_seed_2_${agora}`,
                data: { id: `ctt_seed_2_${agora}`, nome: 'Família', grupo_relacao: 'Família', ultimo_contato: d4, aniversario_mmdd: '', notas: '', criado_em: agora + 1 }
            },
            {
                col: 'lazer_roles', id: `rol_seed_1_${agora}`,
                data: { id: `rol_seed_1_${agora}`, titulo: 'Pôr do sol no Parque Vaca Brava', categoria: 'parque_ar_livre', local: 'Setor Bueno, Goiânia', data: '', com_quem: '', status: 'wishlist', link: '', criado_em: agora, atualizado_em: agora }
            },
            {
                col: 'lazer_roles', id: `rol_seed_2_${agora}`,
                data: { id: `rol_seed_2_${agora}`, titulo: 'Bate-volta Pirenópolis', categoria: 'bate_volta', local: 'Pirenópolis - GO', data: '', com_quem: 'Ana', status: 'wishlist', link: '', criado_em: agora + 1, atualizado_em: agora + 1 }
            },
            {
                col: 'lazer_restaurantes', id: `rst_seed_1_${agora}`,
                data: {
                    id: `rst_seed_1_${agora}`, nome: 'Cateretê Jardim Goiás', bairro: 'Jardim Goiás', categoria: 'Churrasco / Carnes',
                    faixa_preco: '$$$', endereco: 'Goiânia - GO', link_maps: '', status: 'wishlist',
                    prato_pedido: '', foto_prato: '', nota_comida: 0, nota_atendimento: 0, nota_ambiente: 0, nota_custo: 0, nota_media: 0,
                    veredito: 'voltaria', dica_proxima: '', visitado_em: hoje, criado_em: agora, atualizado_em: agora
                }
            },
            {
                col: 'lazer_config', id: 'principal',
                data: { ...configDoc, id: 'principal', seed_aplicado: true, metas: { ...METAS_PADRAO } }
            }
        ];

        CB.batchOps(ops, escopoPessoal).catch((e) => console.warn('Seed lazer:', e));
    }, [uid, escopoPessoal, configPronto, configDoc.seed_aplicado, midias.length, contatos.length, roles.length, restaurantes.length]);

    // ==================== MÉTRICAS & DERIVADOS ====================
    const mesAtualChave = chaveMesAtual();
    const inicioSemana = inicioSemanaSegISO();

    const metricas = useMemo(() => {
        const filmesMes = midias.filter((m) => m.tipo === 'filme' && m.status === 'concluido' && String(m.concluido_em || '').startsWith(mesAtualChave)).length;
        const seriesMes = midias.filter((m) => m.tipo === 'serie' && m.status === 'concluido' && String(m.concluido_em || '').startsWith(mesAtualChave)).length;
        const livrosMes = midias.filter((m) => m.tipo === 'livro' && m.status === 'concluido' && String(m.concluido_em || '').startsWith(mesAtualChave)).length;
        const msgsSemana = mensagensLog.filter((l) => String(l.data || '') >= inicioSemana).length;
        const rolesMes = roles.filter((r) => r.status === 'feito' && String(r.data || '').startsWith(mesAtualChave)).length;
        const gameplayMes = gameplayDias.filter((g) => String(g.data || '').startsWith(mesAtualChave)).length;

        const melhorFilmeMes = midias
            .filter((m) => m.tipo === 'filme' && m.status === 'concluido' && String(m.concluido_em || '').startsWith(mesAtualChave))
            .sort((a, b) => Number(b.nota || 0) - Number(a.nota || 0))[0] || null;

        const melhorRest = restaurantes
            .filter((r) => r.status === 'avaliado')
            .sort((a, b) => Number(b.nota_media || 0) - Number(a.nota_media || 0))[0] || null;

        return { filmesMes, seriesMes, livrosMes, msgsSemana, rolesMes, gameplayMes, melhorFilmeMes, melhorRest };
    }, [midias, mensagensLog, roles, gameplayDias, restaurantes, mesAtualChave, inicioSemana]);

    const contatosOrdenados = useMemo(() => {
        return [...contatos]
            .map((c) => ({ ...c, diasSemFalar: diasDesdeISO(c.ultimo_contato) }))
            .sort((a, b) => b.diasSemFalar - a.diasSemFalar);
    }, [contatos]);

    const aniversariosProximos = useMemo(() => {
        return contatos
            .map((c) => ({ ...c, diasAniv: diasParaAniversario(c.aniversario_mmdd) }))
            .filter((c) => c.diasAniv !== null && c.diasAniv <= 30)
            .sort((a, b) => a.diasAniv - b.diasAniv);
    }, [contatos]);

    const ocultosSet = useMemo(() => new Set(configDoc.eventos_ocultos || []), [configDoc.eventos_ocultos]);

    const eventosVisiveis = useMemo(() => {
        const hoje = hojeISO();
        return eventosGyn
            .filter((e) => !ocultosSet.has(e.id))
            .filter((e) => !e.data_iso || e.data_iso >= hoje)
            .sort((a, b) => String(a.data_iso || '9999').localeCompare(String(b.data_iso || '9999')));
    }, [eventosGyn, ocultosSet]);

    const eventosFdsRadar = useMemo(() => {
        const fds = eventosVisiveis.filter((e) => eventoNoFds(e.data_iso));
        return (fds.length ? fds : eventosVisiveis).slice(0, 3);
    }, [eventosVisiveis]);

    // ==================== AÇÕES CONFIG & METAS ====================
    const salvarConfigParcial = async (patch, msg) => {
        const novo = { ...configDoc, ...patch, id: 'principal' };
        setConfigDoc(novo);
        await executar(async () => {
            await CB.saveDoc('lazer_config', 'principal', novo, escopoPessoal);
            if (msg) mostrarToast(msg);
        }, 'Erro ao salvar configuração.');
    };

    const salvarMetas = async (e) => {
        e.preventDefault();
        await salvarConfigParcial({
            metas: {
                filmes_mes: Math.max(1, Number(formMetas.filmes_mes) || 1),
                series_mes: Math.max(1, Number(formMetas.series_mes) || 1),
                livros_mes: Math.max(1, Number(formMetas.livros_mes) || 1),
                mensagens_semana: Math.max(1, Number(formMetas.mensagens_semana) || 1),
                roles_mes: Math.max(1, Number(formMetas.roles_mes) || 1),
                gameplay_mes: Math.max(1, Number(formMetas.gameplay_mes) || 1)
            }
        }, 'Metas atualizadas!');
        setModalMetasAberto(false);
    };

    const salvarApisLocais = (e) => {
        e.preventDefault();
        try {
            if (serperInput.trim()) localStorage.setItem(SERPER_STORAGE_KEY, serperInput.trim());
            else localStorage.removeItem(SERPER_STORAGE_KEY);
            if (tmdbInput.trim()) localStorage.setItem(TMDB_STORAGE_KEY, tmdbInput.trim());
            else localStorage.removeItem(TMDB_STORAGE_KEY);
        } catch (err) {}
        setModalApisAberto(false);
        mostrarToast('Chaves de API salvas localmente neste navegador!');
    };

    const sortearRoleta = (origem) => {
        let pool = [];
        if (origem === 'filme') {
            pool = midias.filter((m) => m.tipo === 'filme' && m.status === 'watchlist').map((m) => ({ tipo: 'Filme', titulo: m.titulo, sub: m.genero || m.ano || 'Watchlist' }));
        } else if (origem === 'restaurante') {
            pool = restaurantes.filter((r) => r.status === 'wishlist').map((r) => ({ tipo: 'Restaurante', titulo: r.nome, sub: `${r.categoria} • ${r.bairro || 'Goiânia'}` }));
        } else {
            pool = roles.filter((r) => r.status === 'wishlist').map((r) => ({ tipo: 'Rolê', titulo: r.titulo, sub: r.local || 'Wishlist' }));
        }
        if (!pool.length) {
            mostrarToast('Adicione itens na Wishlist dessa categoria primeiro!', 'erro');
            return;
        }
        const escolhido = pool[Math.floor(Math.random() * pool.length)];
        setRoletaResultado(escolhido);
    };

    // ==================== AÇÕES MÍDIA ====================
    const abrirModalMidia = (modo, item = null, tipoDefault = 'filme') => {
        setBuscaApiMidia('');
        setResultadosApiMidia([]);
        if (modo === 'editar' && item) {
            setFormMidia({
                tipo: item.tipo || 'filme', titulo: item.titulo || '', autor_diretor: item.autor_diretor || '',
                capa_url: item.capa_url || '', ano: item.ano || '', genero: item.genero || '',
                status: item.status || 'watchlist', pagina_atual: Number(item.pagina_atual || 0),
                paginas_total: Number(item.paginas_total || 0), temporada_atual: Number(item.temporada_atual || 1),
                episodio_atual: Number(item.episodio_atual || 1), nota: Number(item.nota || 0),
                observacao: item.observacao || ''
            });
            setModalMidia({ modo: 'editar', dados: item });
        } else {
            setFormMidia({
                tipo: tipoDefault, titulo: '', autor_diretor: '', capa_url: '', ano: '', genero: '',
                status: 'watchlist', pagina_atual: 0, paginas_total: 0, temporada_atual: 1, episodio_atual: 1,
                nota: 0, observacao: ''
            });
            setModalMidia({ modo: 'criar', dados: null });
        }
    };

    const buscarGoogleBooks = async () => {
        const q = buscaApiMidia.trim();
        if (!q) return;
        setBuscandoApiMidia(true);
        try {
            const res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=6&langRestrict=pt`);
            const data = await res.json();
            const lista = (data.items || []).map((it) => {
                const v = it.volumeInfo || {};
                return {
                    titulo: v.title || '',
                    autor_diretor: (v.authors || []).join(', '),
                    capa_url: (v.imageLinks && (v.imageLinks.thumbnail || v.imageLinks.smallThumbnail) || '').replace('http://', 'https://'),
                    ano: (v.publishedDate || '').slice(0, 4),
                    genero: (v.categories || [])[0] || '',
                    paginas_total: Number(v.pageCount || 0)
                };
            });
            setResultadosApiMidia(lista);
            if (!lista.length) mostrarToast('Nenhum livro encontrado.', 'erro');
        } catch (err) {
            mostrarToast('Erro ao consultar Google Books.', 'erro');
        } finally {
            setBuscandoApiMidia(false);
        }
    };

    const buscarTMDB = async (emAlta = false) => {
        let key = '';
        try { key = (localStorage.getItem(TMDB_STORAGE_KEY) || '').trim(); } catch (e) {}
        if (!key) {
            setModalApisAberto(true);
            mostrarToast('Configure sua TMDB API Key (grátis) ou cadastre manualmente.', 'erro');
            return;
        }
        const isSerie = formMidia.tipo === 'serie';
        const mediaPath = isSerie ? 'tv' : 'movie';
        const url = emAlta
            ? `https://api.themoviedb.org/3/trending/${mediaPath}/week?api_key=${encodeURIComponent(key)}&language=pt-BR`
            : `https://api.themoviedb.org/3/search/${mediaPath}?api_key=${encodeURIComponent(key)}&language=pt-BR&query=${encodeURIComponent(buscaApiMidia.trim())}`;
        if (!emAlta && !buscaApiMidia.trim()) return;
        setBuscandoApiMidia(true);
        try {
            const res = await fetch(url);
            if (!res.ok) throw new Error(`TMDB HTTP ${res.status}`);
            const data = await res.json();
            const lista = (data.results || []).slice(0, 6).map((r) => ({
                titulo: r.title || r.name || '',
                autor_diretor: r.vote_average ? `TMDB ★ ${Number(r.vote_average).toFixed(1)}` : '',
                capa_url: r.poster_path ? `https://image.tmdb.org/t/p/w200${r.poster_path}` : '',
                ano: (r.release_date || r.first_air_date || '').slice(0, 4),
                genero: isSerie ? 'Série' : 'Filme',
                paginas_total: 0
            }));
            setResultadosApiMidia(lista);
        } catch (err) {
            mostrarToast('Erro ao consultar TMDB: ' + err.message, 'erro');
        } finally {
            setBuscandoApiMidia(false);
        }
    };

    const salvarModalMidia = async (e) => {
        e.preventDefault();
        if (!formMidia.titulo.trim()) return;
        const agora = Date.now();
        const concluidoEm = formMidia.status === 'concluido'
            ? (modalMidia.dados && modalMidia.dados.concluido_em ? modalMidia.dados.concluido_em : hojeISO())
            : '';
        await executar(async () => {
            if (modalMidia.modo === 'criar') {
                const id = `mid_${agora}_${Math.floor(Math.random() * 1000)}`;
                await CB.saveDoc('lazer_midia', id, {
                    ...formMidia, id, titulo: formMidia.titulo.trim(),
                    concluido_em: concluidoEm, criado_em: agora, atualizado_em: agora
                }, escopoPessoal);
                mostrarToast(`"${formMidia.titulo}" adicionado!`);
            } else {
                const orig = modalMidia.dados;
                await CB.saveDoc('lazer_midia', orig.id, {
                    ...orig, ...formMidia, titulo: formMidia.titulo.trim(),
                    concluido_em: concluidoEm, atualizado_em: agora
                }, escopoPessoal);
                mostrarToast('Mídia atualizada!');
            }
            setModalMidia(null);
        }, 'Erro ao salvar mídia.');
    };

    const avancarMidia = async (m, patch, msg) => {
        await executar(async () => {
            await CB.saveDoc('lazer_midia', m.id, { ...m, ...patch, atualizado_em: Date.now() }, escopoPessoal);
            if (msg) mostrarToast(msg);
        }, 'Erro ao atualizar mídia.');
    };

    const excluirMidia = async (m) => {
        if (!confirm(`Remover "${m.titulo}"?`)) return;
        await executar(async () => {
            await CB.removeDoc('lazer_midia', m.id, escopoPessoal);
            mostrarToast('Removido.');
        }, 'Erro ao remover.');
    };

    // ==================== AÇÕES SOCIAL ====================
    const registrarMensagem = async (c) => {
        const hoje = hojeISO();
        const agora = Date.now();
        const logId = `msg_${agora}_${Math.floor(Math.random() * 1000)}`;
        await executar(async () => {
            await CB.batchOps([
                { col: 'lazer_contatos', id: c.id, data: { ...c, ultimo_contato: hoje } },
                { col: 'lazer_mensagens_log', id: logId, data: { id: logId, contato_id: c.id, contato_nome: c.nome, data: hoje, criado_em: agora } }
            ], escopoPessoal);
            mostrarToast(`Mensagem registrada para ${c.nome}! (+1 na meta semanal)`);
        }, 'Erro ao registrar mensagem.');
    };

    const salvarContato = async (e) => {
        e.preventDefault();
        if (!formContato.nome.trim()) return;
        const agora = Date.now();
        await executar(async () => {
            if (modalContato.modo === 'criar') {
                const id = `ctt_${agora}_${Math.floor(Math.random() * 1000)}`;
                await CB.saveDoc('lazer_contatos', id, {
                    ...formContato, id, nome: formContato.nome.trim(),
                    ultimo_contato: formContato.ultimo_contato || hojeISO(), criado_em: agora
                }, escopoPessoal);
                mostrarToast('Contato adicionado ao radar!');
            } else {
                const orig = modalContato.dados;
                await CB.saveDoc('lazer_contatos', orig.id, { ...orig, ...formContato, nome: formContato.nome.trim() }, escopoPessoal);
                mostrarToast('Contato atualizado!');
            }
            setModalContato(null);
        }, 'Erro ao salvar contato.');
    };

    const salvarRole = async (e) => {
        e.preventDefault();
        if (!formRole.titulo.trim()) return;
        const agora = Date.now();
        await executar(async () => {
            if (modalRole.modo === 'criar') {
                const id = `rol_${agora}_${Math.floor(Math.random() * 1000)}`;
                await CB.saveDoc('lazer_roles', id, {
                    ...formRole, id, titulo: formRole.titulo.trim(),
                    data: formRole.status === 'feito' && !formRole.data ? hojeISO() : formRole.data,
                    criado_em: agora, atualizado_em: agora
                }, escopoPessoal);
                mostrarToast('Rolê salvo!');
            } else {
                const orig = modalRole.dados;
                await CB.saveDoc('lazer_roles', orig.id, {
                    ...orig, ...formRole, titulo: formRole.titulo.trim(), atualizado_em: agora
                }, escopoPessoal);
                mostrarToast('Rolê atualizado!');
            }
            setModalRole(null);
        }, 'Erro ao salvar rolê.');
    };

    // ==================== AÇÕES RESTAURANTES ====================
    const abrirReviewRestaurante = (modo, item = null) => {
        if (modo === 'avaliar_wishlist' && item) {
            setFormRest({
                nome: item.nome || '', bairro: item.bairro || '', categoria: item.categoria || 'Outro',
                faixa_preco: item.faixa_preco || '$$', endereco: item.endereco || '', link_maps: item.link_maps || '',
                status: 'avaliado', prato_pedido: '', foto_prato: '',
                nota_comida: 5, nota_atendimento: 5, nota_ambiente: 4, nota_custo: 4,
                veredito: 'voltaria', dica_proxima: '', visitado_em: hojeISO(), contar_role: true
            });
            setModalRest({ modo: 'editar', dados: item });
        } else if (modo === 'editar' && item) {
            setFormRest({
                nome: item.nome || '', bairro: item.bairro || '', categoria: item.categoria || 'Outro',
                faixa_preco: item.faixa_preco || '$$', endereco: item.endereco || '', link_maps: item.link_maps || '',
                status: item.status || 'avaliado', prato_pedido: item.prato_pedido || '', foto_prato: item.foto_prato || '',
                nota_comida: Number(item.nota_comida || 5), nota_atendimento: Number(item.nota_atendimento || 5),
                nota_ambiente: Number(item.nota_ambiente || 4), nota_custo: Number(item.nota_custo || 4),
                veredito: item.veredito || 'voltaria', dica_proxima: item.dica_proxima || '',
                visitado_em: item.visitado_em || hojeISO(), contar_role: false
            });
            setModalRest({ modo: 'editar', dados: item });
        } else {
            setFormRest({
                nome: '', bairro: '', categoria: 'Hambúrguer', faixa_preco: '$$', endereco: '', link_maps: '',
                status: modo === 'wishlist' ? 'wishlist' : 'avaliado', prato_pedido: '', foto_prato: '',
                nota_comida: 5, nota_atendimento: 5, nota_ambiente: 4, nota_custo: 4,
                veredito: 'voltaria', dica_proxima: '', visitado_em: hojeISO(), contar_role: modo !== 'wishlist'
            });
            setModalRest({ modo: 'criar', dados: null });
        }
    };

    const handleUploadFotoPrato = async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
            const b64 = await comprimirImagem(file, 720, 0.72);
            setFormRest((prev) => ({ ...prev, foto_prato: b64 }));
        } catch (err) {
            mostrarToast('Erro ao processar imagem do prato.', 'erro');
        }
    };

    const salvarModalRest = async (e) => {
        e.preventDefault();
        if (!formRest.nome.trim()) return;
        const agora = Date.now();
        const media = formRest.status === 'avaliado'
            ? Number(((Number(formRest.nota_comida) + Number(formRest.nota_atendimento) + Number(formRest.nota_ambiente) + Number(formRest.nota_custo)) / 4).toFixed(1))
            : 0;

        await executar(async () => {
            const id = modalRest.modo === 'criar' ? `rst_${agora}_${Math.floor(Math.random() * 1000)}` : modalRest.dados.id;
            const payload = {
                ...(modalRest.dados || {}),
                id,
                nome: formRest.nome.trim(),
                bairro: formRest.bairro.trim(),
                categoria: formRest.categoria,
                faixa_preco: formRest.faixa_preco,
                endereco: formRest.endereco.trim(),
                link_maps: formRest.link_maps.trim(),
                status: formRest.status,
                prato_pedido: formRest.prato_pedido.trim(),
                foto_prato: formRest.foto_prato || '',
                nota_comida: Number(formRest.nota_comida || 0),
                nota_atendimento: Number(formRest.nota_atendimento || 0),
                nota_ambiente: Number(formRest.nota_ambiente || 0),
                nota_custo: Number(formRest.nota_custo || 0),
                nota_media: media,
                veredito: formRest.veredito,
                dica_proxima: formRest.dica_proxima.trim(),
                visitado_em: formRest.visitado_em || hojeISO(),
                criado_em: modalRest.dados ? modalRest.dados.criado_em : agora,
                atualizado_em: agora
            };
            const ops = [{ col: 'lazer_restaurantes', id, data: payload }];
            if (formRest.status === 'avaliado' && formRest.contar_role) {
                const roleId = `rol_rst_${agora}`;
                ops.push({
                    col: 'lazer_roles',
                    id: roleId,
                    data: {
                        id: roleId, titulo: `Restaurante: ${payload.nome}`, categoria: 'bar_restaurante',
                        local: payload.bairro ? `${payload.bairro}, Goiânia` : 'Goiânia',
                        data: payload.visitado_em, com_quem: '', status: 'feito', link: payload.link_maps || '',
                        criado_em: agora, atualizado_em: agora
                    }
                });
            }
            await CB.batchOps(ops, escopoPessoal);
            mostrarToast(formRest.status === 'avaliado' ? `Review de "${payload.nome}" salvo!` : `"${payload.nome}" salvo na Wishlist!`);
            setModalRest(null);
        }, 'Erro ao salvar restaurante.');
    };

    const buscarRestaurantesGyn = async (e) => {
        e.preventDefault();
        const q = buscaGynRest.trim();
        if (!q) return;
        let key = '';
        try { key = (localStorage.getItem(SERPER_STORAGE_KEY) || '').trim(); } catch (err) {}
        if (!key) {
            setModalApisAberto(true);
            mostrarToast('Configure sua chave Serper.dev em APIs para buscar em Goiânia.', 'erro');
            return;
        }
        setBuscandoGynRest(true);
        try {
            const res = await fetch('https://google.serper.dev/places', {
                method: 'POST',
                headers: { 'X-API-KEY': key, 'Content-Type': 'application/json' },
                body: JSON.stringify({ q: `${q} Goiânia GO`, gl: 'br', hl: 'pt-br' })
            });
            if (!res.ok) throw new Error(`Serper HTTP ${res.status}`);
            const data = await res.json();
            setResultadosGynRest((data.places || []).slice(0, 8));
        } catch (err) {
            mostrarToast('Erro ao buscar restaurantes: ' + err.message, 'erro');
        } finally {
            setBuscandoGynRest(false);
        }
    };

    const salvarLugarNaWishlist = async (place) => {
        const agora = Date.now();
        const id = `rst_${agora}_${Math.floor(Math.random() * 1000)}`;
        await executar(async () => {
            await CB.saveDoc('lazer_restaurantes', id, {
                id, nome: place.title || 'Restaurante', bairro: '', categoria: place.category || 'Outro',
                faixa_preco: '$$', endereco: place.address || 'Goiânia - GO',
                link_maps: place.website || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((place.title || '') + ' Goiânia')}`,
                nota_google: place.rating || null, status: 'wishlist',
                prato_pedido: '', foto_prato: '', nota_comida: 0, nota_atendimento: 0, nota_ambiente: 0, nota_custo: 0, nota_media: 0,
                veredito: 'voltaria', dica_proxima: '', visitado_em: '', criado_em: agora, atualizado_em: agora
            }, escopoPessoal);
            mostrarToast(`"${place.title}" salvo na Wishlist de Restaurantes!`);
        }, 'Erro ao salvar restaurante.');
    };

    // ==================== AÇÕES GAMEPLAY ====================
    const toggleDiaGameplay = async (iso) => {
        const existe = gameplayDias.find((g) => g.id === iso || g.data === iso);
        await executar(async () => {
            if (existe) {
                await CB.removeDoc('lazer_gameplay', existe.id, escopoPessoal);
                mostrarToast(`Sessão de ${formatarDataCurtaBR(iso)} removida.`);
            } else {
                await CB.saveDoc('lazer_gameplay', iso, {
                    id: iso, data: iso, jogo: configDoc.jogo_atual || 'Sessão livre', criado_em: Date.now()
                }, escopoPessoal);
                mostrarToast(`+1 sessão de gameplay marcada em ${formatarDataCurtaBR(iso)}!`);
            }
        }, 'Erro ao marcar dia de gameplay.');
    };

    // ==================== AÇÕES EVENTOS GOIÂNIA ====================
    const salvarEventoComoRole = async (ev, status) => {
        const agora = Date.now();
        const id = `rol_ev_${agora}_${Math.floor(Math.random() * 1000)}`;
        await executar(async () => {
            await CB.saveDoc('lazer_roles', id, {
                id, titulo: ev.titulo, categoria: 'evento_show',
                local: ev.local || 'Goiânia', data: ev.data_iso || '', com_quem: '',
                status, link: ev.link || '', evento_origem_id: ev.id,
                criado_em: agora, atualizado_em: agora
            }, escopoPessoal);
            mostrarToast(status === 'wishlist' ? 'Evento salvo na Wishlist de Rolês!' : 'Evento marcado em "Vou!" (Agendado)!');
        }, 'Erro ao salvar evento.');
    };

    const ocultarEvento = async (evId) => {
        const novaLista = Array.from(new Set([...(configDoc.eventos_ocultos || []), evId]));
        await salvarConfigParcial({ eventos_ocultos: novaLista }, 'Evento ocultado.');
    };

    const atualizarEventosGynAgora = async () => {
        if (atualizandoEventos) return;
        const agoraMs = Date.now();
        const ultimaMs = Number(eventosMeta.ultima_atualizacao_ms || 0);
        if (ultimaMs && agoraMs - ultimaMs < COOLDOWN_EVENTOS_MS) {
            const falta = Math.ceil((COOLDOWN_EVENTOS_MS - (agoraMs - ultimaMs)) / 60000);
            mostrarToast(`Aguarde ${falta} min para buscar eventos novamente.`, 'erro');
            return;
        }
        let key = '';
        try { key = (localStorage.getItem(SERPER_STORAGE_KEY) || '').trim(); } catch (err) {}
        if (!key) {
            setModalApisAberto(true);
            mostrarToast('Configure sua chave Serper.dev em APIs (ou use o robô diário do GitHub).', 'erro');
            return;
        }
        setAtualizandoEventos(true);
        try {
            const res = await fetch('https://google.serper.dev/search', {
                method: 'POST',
                headers: { 'X-API-KEY': key, 'Content-Type': 'application/json' },
                body: JSON.stringify({ q: 'eventos em Goiânia essa semana shows teatro sympla', gl: 'br', hl: 'pt-br', num: 15 })
            });
            if (!res.ok) throw new Error(`Serper HTTP ${res.status}`);
            const data = await res.json();
            const organicos = data.organic || [];
            const ops = [];
            const hoje = hojeISO();
            const agoraISO = new Date().toISOString();

            organicos.slice(0, 12).forEach((item, idx) => {
                const titulo = (item.title || '').replace(/\s*[-|].*$/, '').trim();
                if (!titulo) return;
                const snippet = item.snippet || '';
                const cat = classificarCategoriaEventoJS(`${titulo} ${snippet}`);
                const id = `ev_web_${idx}_${Math.abs(titulo.split('').reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) | 0, 0))}`;
                ops.push({
                    col: 'lazer_eventos_goiania',
                    id,
                    data: {
                        id, titulo, data_iso: hoje, data_texto: item.date || 'Esta semana',
                        horario: '', local: 'Goiânia - GO', categoria: cat,
                        gratuito: cat === 'gratuito', link: item.link || '', resumo: snippet,
                        fonte: 'Serper Web', atualizado_em: agoraISO
                    }
                });
            });
            ops.push({
                col: 'lazer_eventos_goiania',
                id: '__meta__',
                data: { id: '__meta__', ultima_atualizacao_ms: Date.now(), ultima_atualizacao_iso: agoraISO, total: ops.length }
            });
            await CB.batchOps(ops);
            mostrarToast(`${ops.length - 1} eventos de Goiânia atualizados!`);
        } catch (err) {
            mostrarToast('Erro ao atualizar eventos: ' + err.message, 'erro');
        } finally {
            setAtualizandoEventos(false);
        }
    };

    // ==================== FILTROS DE LISTAGEM ====================
    const midiasFiltradas = useMemo(() => {
        return midias
            .filter((m) => filtroMidiaTipo === 'todos' || m.tipo === filtroMidiaTipo)
            .filter((m) => filtroMidiaStatus === 'todos' || m.status === filtroMidiaStatus)
            .sort((a, b) => Number(b.atualizado_em || 0) - Number(a.atualizado_em || 0));
    }, [midias, filtroMidiaTipo, filtroMidiaStatus]);

    const restaurantesFiltrados = useMemo(() => {
        const q = normalizar(buscaRest);
        const alvoStatus = subRest === 'wishlist' ? 'wishlist' : 'avaliado';
        return restaurantes
            .filter((r) => r.status === alvoStatus)
            .filter((r) => filtroRestCat === 'todas' || r.categoria === filtroRestCat)
            .filter((r) => !q || normalizar(`${r.nome} ${r.bairro} ${r.prato_pedido}`).includes(q))
            .sort((a, b) => Number(b.nota_media || 0) - Number(a.nota_media || 0) || Number(b.atualizado_em || 0) - Number(a.atualizado_em || 0));
    }, [restaurantes, subRest, filtroRestCat, buscaRest]);

    const eventosFiltrados = useMemo(() => {
        const hoje = hojeISO();
        return eventosVisiveis
            .filter((ev) => {
                if (filtroEvTempo === 'hoje') return ev.data_iso === hoje;
                if (filtroEvTempo === 'fds') return eventoNoFds(ev.data_iso);
                if (filtroEvTempo === 'mes') return String(ev.data_iso || '').startsWith(mesAtualChave);
                return true;
            })
            .filter((ev) => filtroEvCat === 'todas' || ev.categoria === filtroEvCat || (filtroEvCat === 'gratuito' && ev.gratuito));
    }, [eventosVisiveis, filtroEvTempo, filtroEvCat, mesAtualChave]);

    // ==================== CALENDÁRIO GAMEPLAY ====================
    const calendarioGameplay = useMemo(() => {
        const { ano, mes } = mesGameplay;
        const primeiroDia = new Date(ano, mes, 1).getDay();
        const totalDias = new Date(ano, mes + 1, 0).getDate();
        const celulas = [];
        for (let i = 0; i < primeiroDia; i++) celulas.push(null);
        for (let d = 1; d <= totalDias; d++) {
            const iso = `${ano}-${String(mes + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const jogado = gameplayDias.find((g) => g.id === iso || g.data === iso);
            celulas.push({ dia: d, iso, jogado });
        }
        return celulas;
    }, [mesGameplay, gameplayDias]);

    // ==================== RENDER ====================
    const metas = configDoc.metas || METAS_PADRAO;

    return (
        <div className="lazer-scope min-h-screen md:pl-[264px]">
            {/* Sidebar Desktop */}
            <aside className="hidden md:flex fixed left-3 top-3 bottom-3 w-[240px] neu-sidebar rounded-[28px] p-4 flex-col justify-between z-30">
                <div className="space-y-5">
                    <div className="px-2 pt-1 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl neu-pill-lime flex items-center justify-center">
                            <Icon name="sparkles" className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-base font-bold leading-tight truncate">Lazer & Social</h2>
                            <p className="text-[10px] opacity-70 truncate">🔒 Espaço Pessoal</p>
                        </div>
                    </div>

                    <div className="space-y-1">
                        <DesktopNavBtn ativo={abaAtiva === 'panorama'} onClick={() => setAbaAtiva('panorama')} icon="home" label="Radar & Metas" />
                        <DesktopNavBtn ativo={abaAtiva === 'midia'} onClick={() => setAbaAtiva('midia')} icon="film" label="Mídia & Livros" />
                        <DesktopNavBtn ativo={abaAtiva === 'social'} onClick={() => setAbaAtiva('social')} icon="users" label="Social & Rolês" />
                        <DesktopNavBtn ativo={abaAtiva === 'restaurantes'} onClick={() => setAbaAtiva('restaurantes')} icon="utensils" label="Restaurantes" />
                        <DesktopNavBtn ativo={abaAtiva === 'gameplay'} onClick={() => setAbaAtiva('gameplay')} icon="gamepad-2" label="Gameplay" />
                        <DesktopNavBtn ativo={abaAtiva === 'eventos'} onClick={() => setAbaAtiva('eventos')} icon="compass" label="Eventos GYN" badge={eventosFdsRadar.length} />
                    </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-black/10">
                    <button
                        type="button"
                        onClick={() => setModalApisAberto(true)}
                        className="w-full flex items-center justify-center gap-2 py-2 rounded-xl neu-icon-btn text-xs font-bold"
                    >
                        <Icon name="key" className="w-3.5 h-3.5" />
                        <span>Configurar APIs</span>
                    </button>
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
                <header className="lazer-banner px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="lazer-kicker">🔒 Espaço Pessoal • Goiânia</span>
                            {configDoc.modo_pausa_ativo && (
                                <span className="lazer-badge px-2.5 py-0.5 text-[10px]" style={{ background: palette.secondary, color: palette.secondaryInk }}>
                                    <Icon name="plane" className="w-3 h-3" />
                                    Semana Corrida ON
                                </span>
                            )}
                        </div>
                        <h1 className="lazer-title text-2xl sm:text-3xl mt-1.5">Lazer, Cultura & Vida Social</h1>
                        <p className="text-xs font-semibold opacity-80 mt-0.5">
                            Metas individuais, reviews gastronômicos, radar de amigos e agenda de Goiânia
                        </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                        <button
                            type="button"
                            onClick={() => salvarConfigParcial({ modo_pausa_ativo: !configDoc.modo_pausa_ativo, modo_pausa_desde: !configDoc.modo_pausa_ativo ? hojeISO() : '' }, configDoc.modo_pausa_ativo ? 'Modo Semana Corrida desativado.' : 'Modo Semana Corrida ativado.')}
                            className="lazer-btn px-3 py-2 text-xs flex items-center gap-1.5"
                            style={{ background: configDoc.modo_pausa_ativo ? palette.secondary : palette.chipBg, color: configDoc.modo_pausa_ativo ? palette.secondaryInk : palette.chipInk }}
                        >
                            <Icon name="plane" className="w-3.5 h-3.5" />
                            <span>{configDoc.modo_pausa_ativo ? 'Pausado' : 'Semana Corrida'}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => { setFormMetas({ ...metas }); setModalMetasAberto(true); }}
                            className="lazer-btn px-3 py-2 text-xs flex items-center gap-1.5"
                            style={{ background: palette.accent, color: palette.accentInk }}
                        >
                            <Icon name="target" className="w-3.5 h-3.5" />
                            <span>Metas</span>
                        </button>
                    </div>
                </header>

                {erroNuvem && (
                    <div className="lazer-card p-4 text-xs font-bold" style={{ color: palette.danger }}>
                        {erroNuvem}
                    </div>
                )}

                {loading ? (
                    <div className="lazer-card p-10 text-center text-sm font-bold opacity-75">
                        Carregando seu painel de Lazer & Social...
                    </div>
                ) : (
                    <>
                        {/* BARRA DE METAS COMPACTA */}
                        <section className="lazer-card p-4">
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                                <BarraMeta label="🎬 Filmes (mês)" atual={metricas.filmesMes} meta={metas.filmes_mes} cor={palette.accent} palette={palette} />
                                <BarraMeta label="📺 Séries (mês)" atual={metricas.seriesMes} meta={metas.series_mes} cor={palette.secondary} palette={palette} />
                                <BarraMeta label="📚 Livros (mês)" atual={metricas.livrosMes} meta={metas.livros_mes} cor={palette.warn} palette={palette} />
                                <BarraMeta label="💬 Msgs (sem.)" atual={metricas.msgsSemana} meta={metas.mensagens_semana} cor={palette.ok} palette={palette} />
                                <BarraMeta label="🍻 Rolês (mês)" atual={metricas.rolesMes} meta={metas.roles_mes} cor={palette.secondary} palette={palette} />
                                <BarraMeta label="🎮 Games (mês)" atual={metricas.gameplayMes} meta={metas.gameplay_mes} cor={palette.accent} palette={palette} />
                            </div>
                        </section>

                        {/* ==================== PANORAMA: RADAR, HUMOR & ROLETA ==================== */}
                        {abaAtiva === 'panorama' && (
                            <div className="space-y-5">
                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                                    {/* Radar do Dia / FDS */}
                                    <div className="lg:col-span-7 lazer-card p-5 space-y-4">
                                        <div className="flex items-center justify-between">
                                            <h2 className="lazer-title text-xl">Radar do Dia & FDS</h2>
                                            <span className="lazer-badge px-2.5 py-0.5 text-[10px]" style={{ background: palette.chipBg, color: palette.chipInk }}>Ação rápida</span>
                                        </div>

                                        {/* Contatos sem mensagem */}
                                        <div className="space-y-2">
                                            <p className="text-[11px] font-extrabold uppercase" style={{ color: palette.muted }}>💬 Galera há mais tempo sem mensagem</p>
                                            {contatosOrdenados.slice(0, 2).map((c) => (
                                                <div key={c.id} className="lazer-card-alt p-3 flex items-center justify-between gap-2">
                                                    <div>
                                                        <p className="text-sm font-extrabold">{c.nome}</p>
                                                        <p className="text-[11px] font-bold" style={{ color: palette.muted }}>
                                                            Último contato: há {c.diasSemFalar} dia(s) • {c.grupo_relacao}
                                                        </p>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => registrarMensagem(c)}
                                                        className="lazer-btn px-3 py-1.5 text-xs shrink-0"
                                                        style={{ background: palette.ok, color: palette.okInk }}
                                                    >
                                                        Mandei msg
                                                    </button>
                                                </div>
                                            ))}
                                            {contatosOrdenados.length === 0 && (
                                                <p className="text-xs opacity-70">Nenhum contato no radar ainda.</p>
                                            )}
                                        </div>

                                        {/* Aniversários próximos */}
                                        {aniversariosProximos.length > 0 && (
                                            <div className="space-y-1.5">
                                                <p className="text-[11px] font-extrabold uppercase" style={{ color: palette.muted }}>🎂 Aniversários nos próximos 30 dias</p>
                                                <div className="flex flex-wrap gap-2">
                                                    {aniversariosProximos.map((a) => (
                                                        <span key={a.id} className="lazer-badge px-3 py-1 text-xs" style={{ background: palette.warn, color: palette.warnInk }}>
                                                            <Icon name="cake" className="w-3.5 h-3.5" />
                                                            {a.nome} ({a.diasAniv === 0 ? 'HOJE!' : `em ${a.diasAniv}d`})
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Eventos Goiânia */}
                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between">
                                                <p className="text-[11px] font-extrabold uppercase" style={{ color: palette.muted }}>📍 Rolês em Goiânia</p>
                                                <button type="button" onClick={() => setAbaAtiva('eventos')} className="text-xs font-extrabold underline">Ver todos →</button>
                                            </div>
                                            {eventosFdsRadar.length === 0 ? (
                                                <p className="text-xs opacity-70">Sem eventos no cache ainda. Vá em "Eventos GYN" para atualizar.</p>
                                            ) : (
                                                eventosFdsRadar.map((ev) => (
                                                    <div key={ev.id} className="lazer-card-alt p-3 flex items-center justify-between gap-2">
                                                        <div className="min-w-0">
                                                            <p className="text-xs font-extrabold truncate">{ev.titulo}</p>
                                                            <p className="text-[10px] font-bold truncate" style={{ color: palette.muted }}>
                                                                {ev.data_texto || formatarDataCurtaBR(ev.data_iso)} • {ev.local || 'Goiânia'}
                                                            </p>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => salvarEventoComoRole(ev, 'wishlist')}
                                                            className="lazer-btn px-2.5 py-1 text-[10px] shrink-0"
                                                            style={{ background: palette.accent, color: palette.accentInk }}
                                                        >
                                                            ⭐ Salvar
                                                        </button>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>

                                    {/* Coluna Direita: Tô livre agora + Roleta + Top do Mês */}
                                    <div className="lg:col-span-5 space-y-4">
                                        {/* Seletor Tô livre agora */}
                                        <div className="lazer-card p-5 space-y-3">
                                            <h2 className="lazer-title text-xl">Tô livre agora — o que fazer?</h2>
                                            <div className="flex gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setHumorLivre('casa')}
                                                    className="lazer-btn flex-1 py-2 text-xs"
                                                    style={{ background: humorLivre === 'casa' ? palette.accent : palette.chipBg, color: humorLivre === 'casa' ? palette.accentInk : palette.chipInk }}
                                                >
                                                    🛋️ Em casa / Cansado
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setHumorLivre('sair')}
                                                    className="lazer-btn flex-1 py-2 text-xs"
                                                    style={{ background: humorLivre === 'sair' ? palette.accent : palette.chipBg, color: humorLivre === 'sair' ? palette.accentInk : palette.chipInk }}
                                                >
                                                    🌆 Quero sair
                                                </button>
                                            </div>

                                            <div className="space-y-2 pt-1">
                                                {humorLivre === 'casa' ? (
                                                    <>
                                                        {midias.filter((m) => m.status === 'em_andamento').slice(0, 2).map((m) => (
                                                            <div key={m.id} className="lazer-card-alt p-2.5 text-xs flex justify-between items-center">
                                                                <span className="font-extrabold truncate">Continuar: {m.titulo}</span>
                                                                <button type="button" onClick={() => setAbaAtiva('midia')} className="underline text-[11px] shrink-0">Abrir</button>
                                                            </div>
                                                        ))}
                                                        {midias.filter((m) => m.tipo === 'filme' && m.status === 'watchlist').slice(0, 2).map((m) => (
                                                            <div key={m.id} className="lazer-card-alt p-2.5 text-xs flex justify-between items-center">
                                                                <span className="font-bold truncate">🎬 Watchlist: {m.titulo}</span>
                                                                <button type="button" onClick={() => setAbaAtiva('midia')} className="underline text-[11px] shrink-0">Ver</button>
                                                            </div>
                                                        ))}
                                                        <button
                                                            type="button"
                                                            onClick={() => toggleDiaGameplay(hojeISO())}
                                                            className="lazer-btn w-full py-2 text-xs"
                                                            style={{ background: palette.secondary, color: palette.secondaryInk }}
                                                        >
                                                            🎮 +1 Sessão de Gameplay Hoje
                                                        </button>
                                                    </>
                                                ) : (
                                                    <>
                                                        {restaurantes.filter((r) => r.status === 'wishlist').slice(0, 2).map((r) => (
                                                            <div key={r.id} className="lazer-card-alt p-2.5 text-xs flex justify-between items-center">
                                                                <span className="font-extrabold truncate">🍽️ {r.nome}</span>
                                                                <button type="button" onClick={() => { setSubRest('wishlist'); setAbaAtiva('restaurantes'); }} className="underline text-[11px] shrink-0">Ver</button>
                                                            </div>
                                                        ))}
                                                        {roles.filter((r) => r.status === 'wishlist').slice(0, 2).map((r) => (
                                                            <div key={r.id} className="lazer-card-alt p-2.5 text-xs flex justify-between items-center">
                                                                <span className="font-bold truncate">🍻 {r.titulo}</span>
                                                                <button type="button" onClick={() => { setSubSocial('roles'); setAbaAtiva('social'); }} className="underline text-[11px] shrink-0">Ver</button>
                                                            </div>
                                                        ))}
                                                    </>
                                                )}
                                            </div>
                                        </div>

                                        {/* Roleta Decide pra mim */}
                                        <div className="lazer-card p-5 space-y-3">
                                            <div className="flex items-center gap-2">
                                                <Icon name="shuffle" className="w-4 h-4" />
                                                <h2 className="lazer-title text-xl">Decide pra mim</h2>
                                            </div>
                                            <div className="grid grid-cols-3 gap-2">
                                                <button type="button" onClick={() => sortearRoleta('filme')} className="lazer-btn py-2 text-xs" style={{ background: palette.chipBg, color: palette.chipInk }}>🎬 Filme</button>
                                                <button type="button" onClick={() => sortearRoleta('restaurante')} className="lazer-btn py-2 text-xs" style={{ background: palette.chipBg, color: palette.chipInk }}>🍽️ Comer</button>
                                                <button type="button" onClick={() => sortearRoleta('role')} className="lazer-btn py-2 text-xs" style={{ background: palette.chipBg, color: palette.chipInk }}>🍻 Rolê</button>
                                            </div>
                                            {roletaResultado && (
                                                <div className="lazer-card-alt p-3 space-y-1">
                                                    <span className="lazer-badge px-2 py-0.5 text-[10px]" style={{ background: palette.ok, color: palette.okInk }}>Sorteado ({roletaResultado.tipo})</span>
                                                    <p className="text-sm font-extrabold">{roletaResultado.titulo}</p>
                                                    <p className="text-[11px] font-bold" style={{ color: palette.muted }}>{roletaResultado.sub}</p>
                                                </div>
                                            )}
                                        </div>

                                        {/* Top do Mês */}
                                        <div className="lazer-card p-5 space-y-3">
                                            <div className="flex items-center gap-2">
                                                <Icon name="trophy" className="w-4 h-4" />
                                                <h2 className="lazer-title text-xl">Top do Mês</h2>
                                            </div>
                                            <div className="space-y-2 text-xs">
                                                <div className="lazer-card-alt p-2.5 flex justify-between">
                                                    <span className="font-bold">🎬 Melhor Filme</span>
                                                    <span className="font-extrabold truncate max-w-[160px]">{metricas.melhorFilmeMes ? `${metricas.melhorFilmeMes.titulo} (${metricas.melhorFilmeMes.nota}★)` : 'Nenhum ainda'}</span>
                                                </div>
                                                <div className="lazer-card-alt p-2.5 flex justify-between items-center gap-2">
                                                    <span className="font-bold">🍽️ Melhor Restaurante</span>
                                                    <span className="font-extrabold truncate max-w-[160px]">{metricas.melhorRest ? `${metricas.melhorRest.nome} (${metricas.melhorRest.nota_media}★)` : 'Nenhum ainda'}</span>
                                                </div>
                                                <div className="lazer-card-alt p-2.5 flex justify-between">
                                                    <span className="font-bold">🔥 Rolês + Games</span>
                                                    <span className="font-extrabold">{metricas.rolesMes} rolê(s) • {metricas.gameplayMes} game(s)</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ==================== MÍDIA (FILMES, SÉRIES, LIVROS) ==================== */}
                        {abaAtiva === 'midia' && (
                            <div className="space-y-5">
                                <div className="lazer-card p-4 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        {[{ id: 'todos', l: 'Todos' }, { id: 'filme', l: '🎬 Filmes' }, { id: 'serie', l: '📺 Séries' }, { id: 'livro', l: '📚 Livros' }].map((t) => (
                                            <button key={t.id} type="button" onClick={() => setFiltroMidiaTipo(t.id)} className="lazer-chip px-3 py-1.5 text-xs" style={{ background: filtroMidiaTipo === t.id ? palette.accent : palette.chipBg, color: filtroMidiaTipo === t.id ? palette.accentInk : palette.chipInk }}>
                                                {t.l}
                                            </button>
                                        ))}
                                    </div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <select value={filtroMidiaStatus} onChange={(e) => setFiltroMidiaStatus(e.target.value)} className="px-3 py-1.5 text-xs font-bold">
                                            <option value="todos">Todos status</option>
                                            <option value="em_andamento">Em andamento</option>
                                            <option value="watchlist">Watchlist</option>
                                            <option value="concluido">Concluídos</option>
                                        </select>
                                        <button type="button" onClick={() => abrirModalMidia('criar', null, filtroMidiaTipo === 'todos' ? 'filme' : filtroMidiaTipo)} className="lazer-btn px-3.5 py-1.5 text-xs flex items-center gap-1" style={{ background: palette.ok, color: palette.okInk }}>
                                            <Icon name="plus" className="w-3.5 h-3.5" />
                                            <span>Adicionar Mídia</span>
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                                    {midiasFiltradas.map((m) => {
                                        const pctLivro = m.tipo === 'livro' && Number(m.paginas_total) > 0
                                            ? Math.min(100, Math.round((Number(m.pagina_atual || 0) / Number(m.paginas_total)) * 100))
                                            : 0;
                                        return (
                                            <div key={m.id} className="lazer-card p-4 flex flex-col justify-between gap-3">
                                                <div className="flex gap-3">
                                                    {m.capa_url && (
                                                        <img src={m.capa_url} alt={m.titulo} className="w-16 h-24 object-cover rounded shrink-0 border-2" style={{ borderColor: palette.stroke }} />
                                                    )}
                                                    <div className="min-w-0 flex-1 space-y-1.5">
                                                        <div className="flex items-start justify-between gap-1">
                                                            <span className="lazer-badge px-2 py-0.5 text-[10px] uppercase" style={{ background: palette.chipBg, color: palette.chipInk }}>
                                                                {m.tipo} • {m.status === 'em_andamento' ? 'Andamento' : m.status === 'concluido' ? 'Concluído' : 'Watchlist'}
                                                            </span>
                                                            <div className="flex gap-1">
                                                                <button type="button" onClick={() => abrirModalMidia('editar', m)} className="p-1 opacity-70 hover:opacity-100"><Icon name="edit" className="w-3.5 h-3.5" /></button>
                                                                <button type="button" onClick={() => excluirMidia(m)} className="p-1 opacity-70 hover:opacity-100"><Icon name="trash-2" className="w-3.5 h-3.5" /></button>
                                                            </div>
                                                        </div>
                                                        <h3 className="text-sm font-extrabold leading-snug">{m.titulo}</h3>
                                                        <p className="text-[11px] font-bold truncate" style={{ color: palette.muted }}>
                                                            {[m.autor_diretor, m.ano, m.genero].filter(Boolean).join(' • ') || 'Sem detalhes'}
                                                        </p>
                                                        {m.tipo === 'livro' && m.status === 'em_andamento' && (
                                                            <div className="space-y-1 pt-1">
                                                                <div className="flex justify-between text-[10px] font-extrabold">
                                                                    <span>Pág. {m.pagina_atual || 0}/{m.paginas_total || '?'}</span>
                                                                    <span>{pctLivro}%</span>
                                                                </div>
                                                                <div className="lazer-bar-track"><div className="lazer-bar-fill" style={{ width: `${pctLivro}%`, background: palette.warn }} /></div>
                                                            </div>
                                                        )}
                                                        {m.tipo === 'serie' && m.status === 'em_andamento' && (
                                                            <p className="text-xs font-extrabold" style={{ color: palette.secondary }}>
                                                                T{String(m.temporada_atual || 1).padStart(2, '0')}E{String(m.episodio_atual || 1).padStart(2, '0')}
                                                            </p>
                                                        )}
                                                        {m.status === 'concluido' && (
                                                            <div className="flex items-center gap-2 pt-1">
                                                                <EstrelasInput valor={m.nota} onChange={(n) => avancarMidia(m, { nota: n })} palette={palette} />
                                                                <span className="text-[10px] font-bold" style={{ color: palette.muted }}>{formatarDataCurtaBR(m.concluido_em)}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-2 pt-2 border-t border-black/10">
                                                    {m.status === 'watchlist' && (
                                                        <button type="button" onClick={() => avancarMidia(m, { status: 'em_andamento' }, `"${m.titulo}" em andamento!`)} className="lazer-btn flex-1 py-1.5 text-xs" style={{ background: palette.secondary, color: palette.secondaryInk }}>
                                                            Começar
                                                        </button>
                                                    )}
                                                    {m.tipo === 'serie' && m.status === 'em_andamento' && (
                                                        <button type="button" onClick={() => avancarMidia(m, { episodio_atual: Number(m.episodio_atual || 1) + 1 }, '+1 episódio!')} className="lazer-btn px-3 py-1.5 text-xs" style={{ background: palette.chipBg, color: palette.chipInk }}>
                                                            +1 Ep
                                                        </button>
                                                    )}
                                                    {m.tipo === 'livro' && m.status === 'em_andamento' && (
                                                        <button type="button" onClick={() => avancarMidia(m, { pagina_atual: Number(m.pagina_atual || 0) + 15 }, '+15 páginas!')} className="lazer-btn px-3 py-1.5 text-xs" style={{ background: palette.chipBg, color: palette.chipInk }}>
                                                            +15 pág
                                                        </button>
                                                    )}
                                                    {m.status !== 'concluido' && (
                                                        <button type="button" onClick={() => avancarMidia(m, { status: 'concluido', concluido_em: hojeISO(), nota: m.nota || 5 }, `"${m.titulo}" concluído!`)} className="lazer-btn flex-1 py-1.5 text-xs" style={{ background: palette.ok, color: palette.okInk }}>
                                                            Concluir ✓
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* ==================== SOCIAL & ROLÊS ==================== */}
                        {abaAtiva === 'social' && (
                            <div className="space-y-5">
                                <div className="lazer-card p-4 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex gap-1.5 flex-wrap">
                                        {[{ id: 'contatos', l: '💬 Radar Contatos' }, { id: 'roles', l: '🍻 Rolês & Bate-voltas' }, { id: 'aniversarios', l: '🎂 Aniversários' }].map((s) => (
                                            <button key={s.id} type="button" onClick={() => setSubSocial(s.id)} className="lazer-chip px-3 py-1.5 text-xs" style={{ background: subSocial === s.id ? palette.accent : palette.chipBg, color: subSocial === s.id ? palette.accentInk : palette.chipInk }}>
                                                {s.l}
                                            </button>
                                        ))}
                                    </div>
                                    {subSocial === 'contatos' && (
                                        <button type="button" onClick={() => { setFormContato({ nome: '', grupo_relacao: 'Amigos', ultimo_contato: hojeISO(), aniversario_mmdd: '', notas: '' }); setModalContato({ modo: 'criar' }); }} className="lazer-btn px-3.5 py-1.5 text-xs" style={{ background: palette.ok, color: palette.okInk }}>
                                            + Novo Contato
                                        </button>
                                    )}
                                    {subSocial === 'roles' && (
                                        <button type="button" onClick={() => { setFormRole({ titulo: '', categoria: 'bar_restaurante', local: 'Goiânia', data: '', com_quem: '', status: 'wishlist', link: '' }); setModalRole({ modo: 'criar' }); }} className="lazer-btn px-3.5 py-1.5 text-xs" style={{ background: palette.ok, color: palette.okInk }}>
                                            + Novo Rolê
                                        </button>
                                    )}
                                </div>

                                {subSocial === 'contatos' && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                        {contatosOrdenados.map((c) => (
                                            <div key={c.id} className="lazer-card p-4 flex items-center justify-between gap-3">
                                                <div className="min-w-0 space-y-1">
                                                    <div className="flex items-center gap-2">
                                                        <h3 className="text-sm font-extrabold truncate">{c.nome}</h3>
                                                        <span className="lazer-badge px-2 py-0.5 text-[10px]" style={{ background: palette.chipBg, color: palette.chipInk }}>{c.grupo_relacao}</span>
                                                    </div>
                                                    <p className="text-xs font-bold" style={{ color: c.diasSemFalar >= 14 ? palette.danger : palette.muted }}>
                                                        Último contato: há {c.diasSemFalar} dia(s)
                                                        {c.aniversario_mmdd ? ` • 🎂 ${c.aniversario_mmdd.split('-').reverse().join('/')}` : ''}
                                                    </p>
                                                </div>
                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    <button type="button" onClick={() => registrarMensagem(c)} className="lazer-btn px-3 py-1.5 text-xs" style={{ background: palette.ok, color: palette.okInk }}>
                                                        Mandei msg
                                                    </button>
                                                    <button type="button" onClick={() => { setFormContato({ nome: c.nome, grupo_relacao: c.grupo_relacao || 'Amigos', ultimo_contato: c.ultimo_contato || '', aniversario_mmdd: c.aniversario_mmdd || '', notas: c.notas || '' }); setModalContato({ modo: 'editar', dados: c }); }} className="p-1.5 opacity-70 hover:opacity-100">
                                                        <Icon name="edit" className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button type="button" onClick={() => confirm(`Remover "${c.nome}"?`) && executar(() => CB.removeDoc('lazer_contatos', c.id, escopoPessoal), 'Erro.')} className="p-1.5 opacity-70 hover:opacity-100">
                                                        <Icon name="trash-2" className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {subSocial === 'roles' && (
                                    <div className="space-y-4">
                                        <div className="flex gap-1.5 flex-wrap">
                                            {[{ id: 'wishlist', l: '⭐ Wishlist & Bate-voltas' }, { id: 'agendado', l: '📅 Agendados' }, { id: 'feito', l: '✅ Já fui (Histórico)' }].map((st) => (
                                                <button key={st.id} type="button" onClick={() => setFiltroRoleStatus(st.id)} className="lazer-chip px-3 py-1 text-xs" style={{ background: filtroRoleStatus === st.id ? palette.secondary : palette.chipBg, color: filtroRoleStatus === st.id ? palette.secondaryInk : palette.chipInk }}>
                                                    {st.l}
                                                </button>
                                            ))}
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                            {roles.filter((r) => r.status === filtroRoleStatus).map((r) => (
                                                <div key={r.id} className="lazer-card p-4 flex flex-col justify-between gap-2.5">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div>
                                                            <span className="lazer-badge px-2 py-0.5 text-[10px]" style={{ background: palette.chipBg, color: palette.chipInk }}>
                                                                {(CATEGORIAS_ROLE.find((c) => c.id === r.categoria) || {}).label || 'Rolê'}
                                                            </span>
                                                            <h3 className="text-sm font-extrabold mt-1">{r.titulo}</h3>
                                                            <p className="text-[11px] font-bold" style={{ color: palette.muted }}>
                                                                {r.local || 'Goiânia'} {r.data ? `• ${formatarDataCurtaBR(r.data)}` : ''} {r.com_quem ? `• com ${r.com_quem}` : ''}
                                                            </p>
                                                        </div>
                                                        <button type="button" onClick={() => confirm(`Remover "${r.titulo}"?`) && executar(() => CB.removeDoc('lazer_roles', r.id, escopoPessoal), 'Erro.')} className="p-1 opacity-70 hover:opacity-100">
                                                            <Icon name="trash-2" className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                    {r.status !== 'feito' && (
                                                        <button type="button" onClick={() => executar(() => CB.saveDoc('lazer_roles', r.id, { ...r, status: 'feito', data: r.data || hojeISO(), atualizado_em: Date.now() }, escopoPessoal).then(() => mostrarToast('Rolê registrado no mês!')), 'Erro.')} className="lazer-btn py-1.5 text-xs" style={{ background: palette.ok, color: palette.okInk }}>
                                                            Marcar como Feito ✓
                                                        </button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {subSocial === 'aniversarios' && (
                                    <div className="lazer-card p-5 space-y-3">
                                        <h3 className="lazer-title text-xl">Aniversários Cadastrados</h3>
                                        {contatos.filter((c) => c.aniversario_mmdd).length === 0 ? (
                                            <p className="text-xs font-bold opacity-75">Edite seus contatos para preencher o dia/mês de aniversário (MM-DD).</p>
                                        ) : (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                {contatos
                                                    .filter((c) => c.aniversario_mmdd)
                                                    .map((c) => ({ ...c, diasAniv: diasParaAniversario(c.aniversario_mmdd) }))
                                                    .sort((a, b) => (a.diasAniv ?? 999) - (b.diasAniv ?? 999))
                                                    .map((c) => (
                                                        <div key={c.id} className="lazer-card-alt p-3 flex items-center justify-between">
                                                            <div>
                                                                <p className="text-sm font-extrabold">{c.nome}</p>
                                                                <p className="text-[11px] font-bold" style={{ color: palette.muted }}>Dia {c.aniversario_mmdd.split('-').reverse().join('/')}</p>
                                                            </div>
                                                            <span className="lazer-badge px-2.5 py-0.5 text-xs" style={{ background: c.diasAniv <= 30 ? palette.warn : palette.chipBg, color: c.diasAniv <= 30 ? palette.warnInk : palette.chipInk }}>
                                                                {c.diasAniv === 0 ? 'HOJE!' : `em ${c.diasAniv}d`}
                                                            </span>
                                                        </div>
                                                    ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* ==================== RESTAURANTES (REVIEWS + FOTO + WISHLIST + GOIÂNIA) ==================== */}
                        {abaAtiva === 'restaurantes' && (
                            <div className="space-y-5">
                                <div className="lazer-card p-4 space-y-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex gap-1.5 flex-wrap">
                                            {[{ id: 'reviews', l: '⭐ Reviews' }, { id: 'wishlist', l: '📌 Wishlist' }, { id: 'descobrir', l: '🔍 Descobrir em Goiânia' }].map((s) => (
                                                <button key={s.id} type="button" onClick={() => setSubRest(s.id)} className="lazer-chip px-3 py-1.5 text-xs" style={{ background: subRest === s.id ? palette.accent : palette.chipBg, color: subRest === s.id ? palette.accentInk : palette.chipInk }}>
                                                    {s.l}
                                                </button>
                                            ))}
                                        </div>
                                        <div className="flex gap-2">
                                            <button type="button" onClick={() => abrirReviewRestaurante('wishlist')} className="lazer-btn px-3 py-1.5 text-xs" style={{ background: palette.chipBg, color: palette.chipInk }}>
                                                + Wishlist
                                            </button>
                                            <button type="button" onClick={() => abrirReviewRestaurante('avaliado')} className="lazer-btn px-3.5 py-1.5 text-xs" style={{ background: palette.ok, color: palette.okInk }}>
                                                + Novo Review
                                            </button>
                                        </div>
                                    </div>

                                    {subRest !== 'descobrir' && (
                                        <div className="flex flex-wrap gap-2">
                                            <input type="text" placeholder="Buscar restaurante, bairro ou prato..." value={buscaRest} onChange={(e) => setBuscaRest(e.target.value)} className="flex-1 min-w-[180px] px-3 py-1.5 text-xs font-semibold" />
                                            <select value={filtroRestCat} onChange={(e) => setFiltroRestCat(e.target.value)} className="px-3 py-1.5 text-xs font-bold">
                                                <option value="todas">Todas categorias</option>
                                                {CATEGORIAS_RESTAURANTE.map((c) => <option key={c} value={c}>{c}</option>)}
                                            </select>
                                        </div>
                                    )}
                                </div>

                                {subRest === 'descobrir' ? (
                                    <div className="lazer-card p-5 space-y-4">
                                        <form onSubmit={buscarRestaurantesGyn} className="flex gap-2 flex-wrap">
                                            <input
                                                type="text"
                                                value={buscaGynRest}
                                                onChange={(e) => setBuscaGynRest(e.target.value)}
                                                placeholder="Ex: hamburgueria Setor Bueno, japonês Marista, café..."
                                                className="flex-1 min-w-[220px] px-3 py-2 text-sm font-semibold"
                                            />
                                            <button type="submit" disabled={buscandoGynRest} className="lazer-btn px-4 py-2 text-xs" style={{ background: palette.secondary, color: palette.secondaryInk }}>
                                                {buscandoGynRest ? 'Buscando...' : 'Buscar em Goiânia'}
                                            </button>
                                        </form>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            {resultadosGynRest.map((p, idx) => (
                                                <div key={idx} className="lazer-card-alt p-3.5 flex items-center justify-between gap-3">
                                                    <div className="min-w-0">
                                                        <h4 className="text-sm font-extrabold truncate">{p.title}</h4>
                                                        <p className="text-[11px] font-bold truncate" style={{ color: palette.muted }}>
                                                            {p.rating ? `★ ${p.rating}` : ''} {p.category ? `• ${p.category}` : ''}
                                                        </p>
                                                        <p className="text-[10px] truncate opacity-75">{p.address}</p>
                                                    </div>
                                                    <button type="button" onClick={() => salvarLugarNaWishlist(p)} className="lazer-btn px-3 py-1.5 text-xs shrink-0" style={{ background: palette.warn, color: palette.warnInk }}>
                                                        ⭐ Quero ir
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {restaurantesFiltrados.map((r) => (
                                            <div key={r.id} className="lazer-card p-4 flex flex-col justify-between gap-3">
                                                <div className="space-y-2.5">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="flex items-center gap-1.5 flex-wrap">
                                                            <span className="lazer-badge px-2 py-0.5 text-[10px]" style={{ background: palette.chipBg, color: palette.chipInk }}>{r.categoria}</span>
                                                            {r.faixa_preco && <span className="lazer-badge px-2 py-0.5 text-[10px]" style={{ background: palette.chipBg, color: palette.chipInk }}>{r.faixa_preco}</span>}
                                                            {r.status === 'avaliado' && (
                                                                <span className="lazer-badge px-2.5 py-0.5 text-xs" style={{ background: palette.warn, color: palette.warnInk }}>★ {Number(r.nota_media || 0).toFixed(1)}</span>
                                                            )}
                                                        </div>
                                                        <div className="flex gap-1">
                                                            <button type="button" onClick={() => abrirReviewRestaurante('editar', r)} className="p-1 opacity-70 hover:opacity-100"><Icon name="edit" className="w-3.5 h-3.5" /></button>
                                                            <button type="button" onClick={() => confirm(`Remover "${r.nome}"?`) && executar(() => CB.removeDoc('lazer_restaurantes', r.id, escopoPessoal), 'Erro.')} className="p-1 opacity-70 hover:opacity-100"><Icon name="trash-2" className="w-3.5 h-3.5" /></button>
                                                        </div>
                                                    </div>

                                                    <div className="flex gap-3">
                                                        {r.foto_prato && (
                                                            <img src={r.foto_prato} alt={r.prato_pedido || r.nome} className="w-24 h-24 object-cover rounded shrink-0 border-2" style={{ borderColor: palette.stroke }} />
                                                        )}
                                                        <div className="min-w-0 flex-1 space-y-1">
                                                            <h3 className="text-base font-extrabold leading-snug">{r.nome}</h3>
                                                            <p className="text-[11px] font-bold" style={{ color: palette.muted }}>
                                                                {r.bairro || 'Goiânia'} {r.visitado_em && r.status === 'avaliado' ? `• ${formatarDataCurtaBR(r.visitado_em)}` : ''}
                                                            </p>
                                                            {r.prato_pedido && <p className="text-xs font-bold">🍽️ Prato: {r.prato_pedido}</p>}
                                                            {r.dica_proxima && <p className="text-[11px] italic opacity-85">"{r.dica_proxima}"</p>}
                                                        </div>
                                                    </div>

                                                    {r.status === 'avaliado' && (
                                                        <div className="lazer-card-alt p-2.5 grid grid-cols-2 gap-1.5 text-[11px] font-bold">
                                                            <span>Comida: {r.nota_comida}★</span>
                                                            <span>Atend.: {r.nota_atendimento}★</span>
                                                            <span>Ambiente: {r.nota_ambiente}★</span>
                                                            <span>Custo-ben.: {r.nota_custo}★</span>
                                                        </div>
                                                    )}
                                                </div>

                                                {r.status === 'wishlist' && (
                                                    <button type="button" onClick={() => abrirReviewRestaurante('avaliar_wishlist', r)} className="lazer-btn py-2 text-xs" style={{ background: palette.ok, color: palette.okInk }}>
                                                        Já fui → Avaliar & Foto
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* ==================== GAMEPLAY ==================== */}
                        {abaAtiva === 'gameplay' && (
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                                <div className="lg:col-span-5 lazer-card p-5 space-y-4">
                                    <h2 className="lazer-title text-xl">Jogo Atual & Sessão</h2>
                                    <div className="space-y-2">
                                        <label className="text-[11px] font-extrabold uppercase block">O que está jogando agora?</label>
                                        <div className="flex gap-2">
                                            <input type="text" value={jogoInput} onChange={(e) => setJogoInput(e.target.value)} placeholder="Ex: Borderlands 3, Zelda..." className="flex-1 px-3 py-2 text-sm font-bold" />
                                            <button type="button" onClick={() => salvarConfigParcial({ jogo_atual: jogoInput.trim() }, 'Jogo atual salvo!')} className="lazer-btn px-3 py-2 text-xs" style={{ background: palette.accent, color: palette.accentInk }}>
                                                Salvar
                                            </button>
                                        </div>
                                    </div>
                                    <button type="button" onClick={() => toggleDiaGameplay(hojeISO())} className="lazer-btn w-full py-3 text-sm flex items-center justify-center gap-2" style={{ background: palette.ok, color: palette.okInk }}>
                                        <Icon name="gamepad-2" className="w-5 h-5" />
                                        <span>+1 Sessão de Gameplay Hoje</span>
                                    </button>
                                    <p className="text-xs font-bold" style={{ color: palette.muted }}>
                                        Clique em qualquer dia no calendário ao lado para marcar ou desmarcar sessões.
                                    </p>
                                </div>

                                <div className="lg:col-span-7 lazer-card p-5 space-y-4">
                                    <div className="flex items-center justify-between">
                                        <button type="button" onClick={() => setMesGameplay((p) => p.mes === 0 ? { ano: p.ano - 1, mes: 11 } : { ano: p.ano, mes: p.mes - 1 })} className="lazer-btn p-1.5" style={{ background: palette.chipBg, color: palette.chipInk }}>
                                            <Icon name="chevron-left" className="w-4 h-4" />
                                        </button>
                                        <h3 className="lazer-title text-xl">{MESES_PT[mesGameplay.mes]} {mesGameplay.ano}</h3>
                                        <button type="button" onClick={() => setMesGameplay((p) => p.mes === 11 ? { ano: p.ano + 1, mes: 0 } : { ano: p.ano, mes: p.mes + 1 })} className="lazer-btn p-1.5" style={{ background: palette.chipBg, color: palette.chipInk }}>
                                            <Icon name="chevron-right" className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-extrabold uppercase opacity-70">
                                        {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => <span key={d}>{d}</span>)}
                                    </div>
                                    <div className="grid grid-cols-7 gap-1.5">
                                        {calendarioGameplay.map((cel, idx) => (
                                            cel ? (
                                                <button
                                                    key={cel.iso}
                                                    type="button"
                                                    onClick={() => toggleDiaGameplay(cel.iso)}
                                                    className="lazer-btn py-2 text-xs font-extrabold"
                                                    style={{
                                                        background: cel.jogado ? palette.ok : palette.chipBg,
                                                        color: cel.jogado ? palette.okInk : palette.chipInk,
                                                        outline: cel.iso === hojeISO() ? `2.5px solid ${palette.secondary}` : 'none'
                                                    }}
                                                    title={cel.jogado ? `Jogado: ${cel.jogado.jogo}` : 'Marcar dia'}
                                                >
                                                    {cel.dia}
                                                </button>
                                            ) : <div key={`empty_${idx}`} />
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ==================== EVENTOS GOIÂNIA ==================== */}
                        {abaAtiva === 'eventos' && (
                            <div className="space-y-5">
                                <div className="lazer-card p-4 space-y-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex gap-1.5 flex-wrap">
                                            {[{ id: 'todos', l: 'Todos' }, { id: 'hoje', l: 'Hoje' }, { id: 'fds', l: 'Esse FDS' }, { id: 'mes', l: 'Este mês' }].map((t) => (
                                                <button key={t.id} type="button" onClick={() => setFiltroEvTempo(t.id)} className="lazer-chip px-3 py-1.5 text-xs" style={{ background: filtroEvTempo === t.id ? palette.accent : palette.chipBg, color: filtroEvTempo === t.id ? palette.accentInk : palette.chipInk }}>
                                                    {t.l}
                                                </button>
                                            ))}
                                        </div>
                                        <button type="button" onClick={atualizarEventosGynAgora} disabled={atualizandoEventos} className="lazer-btn px-3.5 py-1.5 text-xs flex items-center gap-1.5" style={{ background: palette.secondary, color: palette.secondaryInk }}>
                                            <Icon name="refresh-cw" className={`w-3.5 h-3.5 ${atualizandoEventos ? 'animate-spin' : ''}`} />
                                            <span>{atualizandoEventos ? 'Buscando...' : 'Atualizar eventos'}</span>
                                        </button>
                                    </div>
                                    <div className="flex items-center justify-between flex-wrap gap-2">
                                        <div className="flex gap-1.5 flex-wrap">
                                            {CATEGORIAS_EVENTO.map((c) => (
                                                <button key={c.id} type="button" onClick={() => setFiltroEvCat(c.id)} className="lazer-chip px-2.5 py-1 text-[11px]" style={{ background: filtroEvCat === c.id ? palette.secondary : palette.chipBg, color: filtroEvCat === c.id ? palette.secondaryInk : palette.chipInk }}>
                                                    {c.label}
                                                </button>
                                            ))}
                                        </div>
                                        <span className="text-[11px] font-bold" style={{ color: palette.muted }}>
                                            Última coleta: {formatarDataHoraBR(eventosMeta.ultima_atualizacao_iso)}
                                        </span>
                                    </div>
                                </div>

                                {eventosFiltrados.length === 0 ? (
                                    <div className="lazer-card p-8 text-center text-xs font-bold" style={{ color: palette.muted }}>
                                        Nenhum evento encontrado para esse filtro. Clique em "Atualizar eventos" ou aguarde a coleta diária.
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                        {eventosFiltrados.map((ev) => (
                                            <div key={ev.id} className="lazer-card p-4 flex flex-col justify-between gap-3">
                                                <div className="space-y-1.5">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="lazer-badge px-2 py-0.5 text-[10px] uppercase" style={{ background: ev.gratuito ? palette.ok : palette.chipBg, color: ev.gratuito ? palette.okInk : palette.chipInk }}>
                                                            {ev.gratuito ? 'Gratuito' : ev.categoria || 'Evento'}
                                                        </span>
                                                        <button type="button" onClick={() => ocultarEvento(ev.id)} className="p-1 opacity-60 hover:opacity-100" title="Ocultar evento">
                                                            <Icon name="eye-off" className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                    <h3 className="text-sm sm:text-base font-extrabold leading-snug">{ev.titulo}</h3>
                                                    <p className="text-xs font-bold" style={{ color: palette.muted }}>
                                                        📅 {ev.data_texto || formatarDataCurtaBR(ev.data_iso)} {ev.horario ? `• ${ev.horario}` : ''} • 📍 {ev.local || 'Goiânia'}
                                                    </p>
                                                    {ev.resumo && <p className="text-[11px] opacity-80 line-clamp-2">{ev.resumo}</p>}
                                                </div>

                                                <div className="flex items-center gap-2 pt-2 border-t border-black/10">
                                                    <button type="button" onClick={() => salvarEventoComoRole(ev, 'wishlist')} className="lazer-btn flex-1 py-1.5 text-xs" style={{ background: palette.warn, color: palette.warnInk }}>
                                                        ⭐ Wishlist
                                                    </button>
                                                    <button type="button" onClick={() => salvarEventoComoRole(ev, 'agendado')} className="lazer-btn flex-1 py-1.5 text-xs" style={{ background: palette.ok, color: palette.okInk }}>
                                                        ✅ Vou!
                                                    </button>
                                                    {ev.link && (
                                                        <a href={ev.link} target="_blank" rel="noopener noreferrer" className="lazer-btn p-2" style={{ background: palette.chipBg, color: palette.chipInk }} title="Abrir link">
                                                            <Icon name="external-link" className="w-3.5 h-3.5" />
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </>
                )}
            </main>

            {/* Mobile Bottom Nav */}
            <nav className="fixed bottom-3 left-3 right-3 neu-mobile-nav rounded-[26px] py-2 px-1 z-30 md:hidden overflow-x-auto no-scrollbar">
                <div className="flex justify-around items-center min-w-max px-2 space-x-1">
                    <NavBtn ativo={abaAtiva === 'panorama'} onClick={() => setAbaAtiva('panorama')} icon="home" label="Radar" />
                    <NavBtn ativo={abaAtiva === 'midia'} onClick={() => setAbaAtiva('midia')} icon="film" label="Mídia" />
                    <NavBtn ativo={abaAtiva === 'social'} onClick={() => setAbaAtiva('social')} icon="users" label="Social" />
                    <NavBtn ativo={abaAtiva === 'restaurantes'} onClick={() => setAbaAtiva('restaurantes')} icon="utensils" label="Comer" />
                    <NavBtn ativo={abaAtiva === 'gameplay'} onClick={() => setAbaAtiva('gameplay')} icon="gamepad-2" label="Games" />
                    <NavBtn ativo={abaAtiva === 'eventos'} onClick={() => setAbaAtiva('eventos')} icon="compass" label="GYN" badge={eventosFdsRadar.length} />
                </div>
            </nav>

            {/* ==================== MODAIS ==================== */}
            {modalMetasAberto && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setModalMetasAberto(false)}>
                    <form onSubmit={salvarMetas} onClick={(e) => e.stopPropagation()} className="lazer-modal w-full max-w-md p-5 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="lazer-title text-xl">Configurar Metas</h3>
                            <button type="button" onClick={() => setModalMetasAberto(false)}><Icon name="x" className="w-4 h-4" /></button>
                        </div>
                        <div className="grid grid-cols-2 gap-3 text-xs font-bold">
                            {[
                                ['filmes_mes', 'Filmes / mês'], ['series_mes', 'Séries / mês'],
                                ['livros_mes', 'Livros / mês'], ['mensagens_semana', 'Mensagens / semana'],
                                ['roles_mes', 'Rolês / mês'], ['gameplay_mes', 'Dias gameplay / mês']
                            ].map(([k, lbl]) => (
                                <div key={k}>
                                    <label className="block mb-1 uppercase text-[10px]">{lbl}</label>
                                    <input type="number" min="1" value={formMetas[k]} onChange={(e) => setFormMetas((p) => ({ ...p, [k]: e.target.value }))} className="w-full px-3 py-2 text-sm font-bold" />
                                </div>
                            ))}
                        </div>
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setModalMetasAberto(false)} className="lazer-btn px-4 py-2 text-xs" style={{ background: palette.chipBg, color: palette.chipInk }}>Cancelar</button>
                            <button type="submit" className="lazer-btn px-4 py-2 text-xs" style={{ background: palette.ok, color: palette.okInk }}>Salvar Metas</button>
                        </div>
                    </form>
                </div>
            )}

            {modalApisAberto && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setModalApisAberto(false)}>
                    <form onSubmit={salvarApisLocais} onClick={(e) => e.stopPropagation()} className="lazer-modal w-full max-w-md p-5 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="lazer-title text-xl">APIs Locais (Navegador)</h3>
                            <button type="button" onClick={() => setModalApisAberto(false)}><Icon name="x" className="w-4 h-4" /></button>
                        </div>
                        <p className="text-xs font-semibold opacity-80">Salvas apenas no <code>localStorage</code> deste aparelho (nunca no Firestore).</p>
                        <div className="space-y-3">
                            <div>
                                <label className="text-[11px] font-extrabold uppercase block mb-1">Serper.dev API Key (Eventos GYN & Restaurantes)</label>
                                <input type="password" value={serperInput} onChange={(e) => setSerperInput(e.target.value)} placeholder="SERPER_API_KEY..." className="w-full px-3 py-2 text-xs font-mono" />
                            </div>
                            <div>
                                <label className="text-[11px] font-extrabold uppercase block mb-1">TMDB API Key (Opcional — Filmes & Séries)</label>
                                <input type="password" value={tmdbInput} onChange={(e) => setTmdbInput(e.target.value)} placeholder="TMDB_API_KEY..." className="w-full px-3 py-2 text-xs font-mono" />
                            </div>
                        </div>
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setModalApisAberto(false)} className="lazer-btn px-4 py-2 text-xs" style={{ background: palette.chipBg, color: palette.chipInk }}>Fechar</button>
                            <button type="submit" className="lazer-btn px-4 py-2 text-xs" style={{ background: palette.accent, color: palette.accentInk }}>Salvar Localmente</button>
                        </div>
                    </form>
                </div>
            )}

            {modalMidia && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto" onClick={() => setModalMidia(null)}>
                    <form onSubmit={salvarModalMidia} onClick={(e) => e.stopPropagation()} className="lazer-modal w-full max-w-lg p-5 space-y-4 my-auto">
                        <div className="flex items-center justify-between">
                            <h3 className="lazer-title text-xl">{modalMidia.modo === 'criar' ? 'Adicionar Mídia' : 'Editar Mídia'}</h3>
                            <button type="button" onClick={() => setModalMidia(null)}><Icon name="x" className="w-4 h-4" /></button>
                        </div>

                        {/* Busca Google Books / TMDB */}
                        <div className="lazer-card-alt p-3 space-y-2">
                            <div className="flex gap-2">
                                <input type="text" value={buscaApiMidia} onChange={(e) => setBuscaApiMidia(e.target.value)} placeholder={formMidia.tipo === 'livro' ? 'Buscar no Google Books (grátis)...' : 'Buscar no TMDB (opcional)...'} className="flex-1 px-2.5 py-1.5 text-xs font-semibold" />
                                {formMidia.tipo === 'livro' ? (
                                    <button type="button" onClick={buscarGoogleBooks} disabled={buscandoApiMidia} className="lazer-btn px-3 py-1.5 text-xs" style={{ background: palette.secondary, color: palette.secondaryInk }}>
                                        {buscandoApiMidia ? '...' : 'Google Books'}
                                    </button>
                                ) : (
                                    <>
                                        <button type="button" onClick={() => buscarTMDB(false)} disabled={buscandoApiMidia} className="lazer-btn px-2.5 py-1.5 text-xs" style={{ background: palette.secondary, color: palette.secondaryInk }}>Buscar</button>
                                        <button type="button" onClick={() => buscarTMDB(true)} disabled={buscandoApiMidia} className="lazer-btn px-2.5 py-1.5 text-xs" style={{ background: palette.warn, color: palette.warnInk }}>Em alta</button>
                                    </>
                                )}
                            </div>
                            {resultadosApiMidia.length > 0 && (
                                <div className="max-h-36 overflow-y-auto space-y-1">
                                    {resultadosApiMidia.map((r, i) => (
                                        <button key={i} type="button" onClick={() => { setFormMidia((p) => ({ ...p, ...r })); setResultadosApiMidia([]); }} className="w-full text-left p-1.5 rounded text-xs font-bold hover:bg-black/10 flex items-center gap-2">
                                            {r.capa_url && <img src={r.capa_url} alt="" className="w-6 h-8 object-cover rounded" />}
                                            <span className="truncate flex-1">{r.titulo} ({r.ano || '?'})</span>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs">
                            <div>
                                <label className="font-extrabold uppercase text-[10px] block mb-1">Tipo</label>
                                <select value={formMidia.tipo} onChange={(e) => setFormMidia((p) => ({ ...p, tipo: e.target.value }))} className="w-full px-3 py-2 font-bold">
                                    <option value="filme">Filme</option>
                                    <option value="serie">Série</option>
                                    <option value="livro">Livro</option>
                                </select>
                            </div>
                            <div>
                                <label className="font-extrabold uppercase text-[10px] block mb-1">Status</label>
                                <select value={formMidia.status} onChange={(e) => setFormMidia((p) => ({ ...p, status: e.target.value }))} className="w-full px-3 py-2 font-bold">
                                    <option value="watchlist">Watchlist</option>
                                    <option value="em_andamento">Em andamento</option>
                                    <option value="concluido">Concluído</option>
                                </select>
                            </div>
                            <div className="col-span-2">
                                <label className="font-extrabold uppercase text-[10px] block mb-1">Título</label>
                                <input type="text" required value={formMidia.titulo} onChange={(e) => setFormMidia((p) => ({ ...p, titulo: e.target.value }))} className="w-full px-3 py-2 font-bold" />
                            </div>
                            {formMidia.tipo === 'livro' && (
                                <>
                                    <div>
                                        <label className="font-extrabold uppercase text-[10px] block mb-1">Pág. Atual</label>
                                        <input type="number" min="0" value={formMidia.pagina_atual} onChange={(e) => setFormMidia((p) => ({ ...p, pagina_atual: e.target.value }))} className="w-full px-3 py-2 font-bold" />
                                    </div>
                                    <div>
                                        <label className="font-extrabold uppercase text-[10px] block mb-1">Total Páginas</label>
                                        <input type="number" min="0" value={formMidia.paginas_total} onChange={(e) => setFormMidia((p) => ({ ...p, paginas_total: e.target.value }))} className="w-full px-3 py-2 font-bold" />
                                    </div>
                                </>
                            )}
                            {formMidia.tipo === 'serie' && (
                                <>
                                    <div>
                                        <label className="font-extrabold uppercase text-[10px] block mb-1">Temporada</label>
                                        <input type="number" min="1" value={formMidia.temporada_atual} onChange={(e) => setFormMidia((p) => ({ ...p, temporada_atual: e.target.value }))} className="w-full px-3 py-2 font-bold" />
                                    </div>
                                    <div>
                                        <label className="font-extrabold uppercase text-[10px] block mb-1">Episódio</label>
                                        <input type="number" min="1" value={formMidia.episodio_atual} onChange={(e) => setFormMidia((p) => ({ ...p, episodio_atual: e.target.value }))} className="w-full px-3 py-2 font-bold" />
                                    </div>
                                </>
                            )}
                        </div>

                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setModalMidia(null)} className="lazer-btn px-4 py-2 text-xs" style={{ background: palette.chipBg, color: palette.chipInk }}>Cancelar</button>
                            <button type="submit" className="lazer-btn px-4 py-2 text-xs" style={{ background: palette.ok, color: palette.okInk }}>Salvar</button>
                        </div>
                    </form>
                </div>
            )}

            {modalContato && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setModalContato(null)}>
                    <form onSubmit={salvarContato} onClick={(e) => e.stopPropagation()} className="lazer-modal w-full max-w-md p-5 space-y-3">
                        <div className="flex items-center justify-between">
                            <h3 className="lazer-title text-xl">{modalContato.modo === 'criar' ? 'Novo Contato' : 'Editar Contato'}</h3>
                            <button type="button" onClick={() => setModalContato(null)}><Icon name="x" className="w-4 h-4" /></button>
                        </div>
                        <input type="text" required placeholder="Nome / Grupo" value={formContato.nome} onChange={(e) => setFormContato((p) => ({ ...p, nome: e.target.value }))} className="w-full px-3 py-2 text-sm font-bold" />
                        <div className="grid grid-cols-2 gap-2">
                            <input type="text" placeholder="Relação (Amigos, Família)" value={formContato.grupo_relacao} onChange={(e) => setFormContato((p) => ({ ...p, grupo_relacao: e.target.value }))} className="px-3 py-2 text-xs font-bold" />
                            <input type="text" placeholder="Aniversário (MM-DD)" value={formContato.aniversario_mmdd} onChange={(e) => setFormContato((p) => ({ ...p, aniversario_mmdd: e.target.value }))} className="px-3 py-2 text-xs font-bold" />
                        </div>
                        <div>
                            <label className="text-[10px] font-extrabold uppercase block mb-1">Último contato</label>
                            <input type="date" value={formContato.ultimo_contato} onChange={(e) => setFormContato((p) => ({ ...p, ultimo_contato: e.target.value }))} className="w-full px-3 py-2 text-xs font-bold" />
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                            <button type="button" onClick={() => setModalContato(null)} className="lazer-btn px-4 py-2 text-xs" style={{ background: palette.chipBg, color: palette.chipInk }}>Cancelar</button>
                            <button type="submit" className="lazer-btn px-4 py-2 text-xs" style={{ background: palette.ok, color: palette.okInk }}>Salvar</button>
                        </div>
                    </form>
                </div>
            )}

            {modalRole && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setModalRole(null)}>
                    <form onSubmit={salvarRole} onClick={(e) => e.stopPropagation()} className="lazer-modal w-full max-w-md p-5 space-y-3">
                        <div className="flex items-center justify-between">
                            <h3 className="lazer-title text-xl">Rolê / Bate-volta</h3>
                            <button type="button" onClick={() => setModalRole(null)}><Icon name="x" className="w-4 h-4" /></button>
                        </div>
                        <input type="text" required placeholder="O que / Onde?" value={formRole.titulo} onChange={(e) => setFormRole((p) => ({ ...p, titulo: e.target.value }))} className="w-full px-3 py-2 text-sm font-bold" />
                        <div className="grid grid-cols-2 gap-2 text-xs">
                            <select value={formRole.categoria} onChange={(e) => setFormRole((p) => ({ ...p, categoria: e.target.value }))} className="px-3 py-2 font-bold">
                                {CATEGORIAS_ROLE.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                            </select>
                            <select value={formRole.status} onChange={(e) => setFormRole((p) => ({ ...p, status: e.target.value }))} className="px-3 py-2 font-bold">
                                <option value="wishlist">Wishlist</option>
                                <option value="agendado">Agendado</option>
                                <option value="feito">Já fui</option>
                            </select>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <input type="text" placeholder="Local / Bairro" value={formRole.local} onChange={(e) => setFormRole((p) => ({ ...p, local: e.target.value }))} className="px-3 py-2 text-xs font-bold" />
                            <input type="date" value={formRole.data} onChange={(e) => setFormRole((p) => ({ ...p, data: e.target.value }))} className="px-3 py-2 text-xs font-bold" />
                        </div>
                        <input type="text" placeholder="Com quem?" value={formRole.com_quem} onChange={(e) => setFormRole((p) => ({ ...p, com_quem: e.target.value }))} className="w-full px-3 py-2 text-xs font-bold" />
                        <div className="flex justify-end gap-2 pt-2">
                            <button type="button" onClick={() => setModalRole(null)} className="lazer-btn px-4 py-2 text-xs" style={{ background: palette.chipBg, color: palette.chipInk }}>Cancelar</button>
                            <button type="submit" className="lazer-btn px-4 py-2 text-xs" style={{ background: palette.ok, color: palette.okInk }}>Salvar</button>
                        </div>
                    </form>
                </div>
            )}

            {modalRest && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto" onClick={() => setModalRest(null)}>
                    <form onSubmit={salvarModalRest} onClick={(e) => e.stopPropagation()} className="lazer-modal w-full max-w-lg p-5 space-y-3 my-auto">
                        <div className="flex items-center justify-between">
                            <h3 className="lazer-title text-xl">{formRest.status === 'wishlist' ? 'Wishlist de Restaurante' : 'Review de Restaurante'}</h3>
                            <button type="button" onClick={() => setModalRest(null)}><Icon name="x" className="w-4 h-4" /></button>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 text-xs">
                            <input type="text" required placeholder="Nome do restaurante" value={formRest.nome} onChange={(e) => setFormRest((p) => ({ ...p, nome: e.target.value }))} className="col-span-2 px-3 py-2 text-sm font-bold" />
                            <input type="text" placeholder="Bairro (ex: Bueno, Marista)" value={formRest.bairro} onChange={(e) => setFormRest((p) => ({ ...p, bairro: e.target.value }))} className="px-3 py-2 font-bold" />
                            <select value={formRest.categoria} onChange={(e) => setFormRest((p) => ({ ...p, categoria: e.target.value }))} className="px-3 py-2 font-bold">
                                {CATEGORIAS_RESTAURANTE.map((c) => <option key={c} value={c}>{c}</option>)}
                            </select>
                            <select value={formRest.faixa_preco} onChange={(e) => setFormRest((p) => ({ ...p, faixa_preco: e.target.value }))} className="px-3 py-2 font-bold">
                                <option value="$">$ (Econômico)</option>
                                <option value="$$">$$ (Médio)</option>
                                <option value="$$$">$$$ (Especial)</option>
                            </select>
                            <select value={formRest.status} onChange={(e) => setFormRest((p) => ({ ...p, status: e.target.value }))} className="px-3 py-2 font-bold">
                                <option value="avaliado">Avaliado (Já fui)</option>
                                <option value="wishlist">Wishlist (Quero ir)</option>
                            </select>
                        </div>

                        {formRest.status === 'avaliado' && (
                            <div className="space-y-3 pt-1">
                                <input type="text" placeholder="Prato pedido (ex: Burger da casa + batata)" value={formRest.prato_pedido} onChange={(e) => setFormRest((p) => ({ ...p, prato_pedido: e.target.value }))} className="w-full px-3 py-2 text-xs font-bold" />

                                <div className="lazer-card-alt p-3 grid grid-cols-2 gap-2.5 text-xs font-bold">
                                    <div className="flex items-center justify-between"><span>Comida</span><EstrelasInput valor={formRest.nota_comida} onChange={(v) => setFormRest((p) => ({ ...p, nota_comida: v }))} palette={palette} /></div>
                                    <div className="flex items-center justify-between"><span>Atend.</span><EstrelasInput valor={formRest.nota_atendimento} onChange={(v) => setFormRest((p) => ({ ...p, nota_atendimento: v }))} palette={palette} /></div>
                                    <div className="flex items-center justify-between"><span>Ambiente</span><EstrelasInput valor={formRest.nota_ambiente} onChange={(v) => setFormRest((p) => ({ ...p, nota_ambiente: v }))} palette={palette} /></div>
                                    <div className="flex items-center justify-between"><span>Custo</span><EstrelasInput valor={formRest.nota_custo} onChange={(v) => setFormRest((p) => ({ ...p, nota_custo: v }))} palette={palette} /></div>
                                </div>

                                <div className="flex items-center gap-3 flex-wrap">
                                    <label className="lazer-btn px-3 py-2 text-xs cursor-pointer flex items-center gap-1.5" style={{ background: palette.secondary, color: palette.secondaryInk }}>
                                        <Icon name="camera" className="w-4 h-4" />
                                        <span>{formRest.foto_prato ? 'Trocar Foto do Prato' : 'Foto do Prato'}</span>
                                        <input type="file" accept="image/*" onChange={handleUploadFotoPrato} className="hidden" />
                                    </label>
                                    {formRest.foto_prato && (
                                        <img src={formRest.foto_prato} alt="Preview" className="w-12 h-12 object-cover rounded border-2" style={{ borderColor: palette.stroke }} />
                                    )}
                                    <select value={formRest.veredito} onChange={(e) => setFormRest((p) => ({ ...p, veredito: e.target.value }))} className="px-3 py-2 text-xs font-bold flex-1">
                                        <option value="voltaria">Voltaria com certeza</option>
                                        <option value="talvez">Talvez voltaria</option>
                                        <option value="nao_voltaria">Não voltaria</option>
                                    </select>
                                </div>

                                <input type="text" placeholder="Dica para a próxima vez (opcional)" value={formRest.dica_proxima} onChange={(e) => setFormRest((p) => ({ ...p, dica_proxima: e.target.value }))} className="w-full px-3 py-2 text-xs font-semibold" />

                                <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                                    <input type="checkbox" checked={formRest.contar_role} onChange={(e) => setFormRest((p) => ({ ...p, contar_role: e.target.checked }))} className="w-4 h-4" />
                                    <span>Contar +1 na meta de rolês do mês</span>
                                </label>
                            </div>
                        )}

                        <div className="flex justify-end gap-2 pt-2">
                            <button type="button" onClick={() => setModalRest(null)} className="lazer-btn px-4 py-2 text-xs" style={{ background: palette.chipBg, color: palette.chipInk }}>Cancelar</button>
                            <button type="submit" className="lazer-btn px-4 py-2 text-xs" style={{ background: palette.ok, color: palette.okInk }}>Salvar</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}

window.ModuloLazer = ModuloLazer;
