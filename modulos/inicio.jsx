(function () {
    const { useState, useEffect, useMemo } = React;
    const { CB, Icon, fmtLocal, hojeISO, dinheiro, calcularDiasParaVencer } = window;

    // ==================== PALETAS & ARTES ====================
    const INICIO_THEMES = {
        padrao: {
            isComic: false,
            isAventura: false,
            anelRotina: '#467573',
            anelEstudos: '#4e6f8f',
            anelTreinos: '#a8d10f',
            trilho: 'rgba(148, 163, 184, 0.25)',
            ok: '#047857',
            okBg: '#d1fae5',
            warn: '#b45309',
            warnBg: '#fef3c7',
            danger: '#be123c',
            dangerBg: '#ffe4e6',
            accent: '#467573',
            accentInk: '#ffffff',
            lime: '#c5f01e',
            limeInk: '#1f2a35',
            finFixos: '#4e6f8f',
            finVar: '#d97706',
            finMerc: '#467573',
            finLivre: '#a8d10f',
            muted: '#64748b',
            ink: '#1f2a35',
            stroke: 'transparent'
        },
        comic: {
            isComic: true,
            isAventura: false,
            anelRotina: '#F5B800',
            anelEstudos: '#00D8FF',
            anelTreinos: '#4ADE80',
            trilho: 'rgba(244, 241, 232, 0.14)',
            ok: '#4ADE80',
            okBg: '#141619',
            warn: '#F5B800',
            warnBg: '#141619',
            danger: '#FF4D2E',
            dangerBg: '#141619',
            accent: '#F5B800',
            accentInk: '#141619',
            lime: '#F5B800',
            limeInk: '#141619',
            finFixos: '#00D8FF',
            finVar: '#FF4D2E',
            finMerc: '#C084FC',
            finLivre: '#4ADE80',
            muted: '#A6ADBA',
            ink: '#F4F1E8',
            stroke: '#08090B'
        },
        aventura: {
            isComic: false,
            isAventura: true,
            anelRotina: '#29A8DF',
            anelEstudos: '#FF7EB6',
            anelTreinos: '#6BCB77',
            trilho: 'rgba(31, 58, 95, 0.13)',
            ok: '#2F855A',
            okBg: '#C4ECD6',
            warn: '#B7791F',
            warnBg: '#FFF2B8',
            danger: '#C53030',
            dangerBg: '#FFE4E6',
            accent: '#29A8DF',
            accentInk: '#FFFDF5',
            lime: '#F7C631',
            limeInk: '#1F3A5F',
            finFixos: '#29A8DF',
            finVar: '#FF8F85',
            finMerc: '#CDBCF5',
            finLivre: '#6BCB77',
            muted: '#4A6384',
            ink: '#1F3A5F',
            stroke: '#1F3A5F'
        }
    };

    const ARTES_INICIO = {
        padrao: {
            hero: 'art/central.jpg',
            rotina: 'art/rotina.jpg',
            financas: 'art/financas.jpg',
            estudos: 'art/estudos.jpg',
            treinos: 'art/treinos.jpg',
            dieta: 'art/mascote-dieta.png',
            compras: 'art/compras.jpg',
            casa: 'art/casa.jpg',
            lazer: 'art/lazer.jpg'
        },
        comic: {
            hero: 'art/central.jpg',
            rotina: 'art/rotina.jpg',
            financas: 'art/financas.jpg',
            estudos: 'art/estudos.jpg',
            treinos: 'art/treinos.jpg',
            dieta: 'art/mascote-dieta.png',
            compras: 'art/compras.jpg',
            casa: 'art/casa.jpg',
            lazer: 'art/lazer.jpg'
        },
        aventura: {
            hero: 'art/aventura/mascote.jpg',
            rotina: 'art/aventura/rotina.jpg',
            financas: 'art/aventura/financas.jpg',
            estudos: 'art/aventura/estudos.jpg',
            treinos: 'art/aventura/treinos.jpg',
            dieta: 'art/mascote-dieta.png',
            compras: 'art/aventura/compras.jpg',
            casa: 'art/aventura/casa.jpg',
            lazer: 'art/aventura/lazer.jpg'
        }
    };

    const ORDEM_PADRAO = ['rotina', 'financas', 'estudos', 'treinos', 'dieta', 'compras', 'casa', 'lazer'];

    const MEMBROS_CASA = {
        'leosantos.r25@gmail.com': { id: 'leo', nome: 'Leo' },
        'anatherezafnbf@gmail.com': { id: 'ana', nome: 'Ana' },
        'anatehrezafnbf@gmail.com': { id: 'ana', nome: 'Ana' }
    };

    // ==================== HELPERS DE DATA & FORMATO ====================
    const parseISO = (iso) => {
        if (!iso) return null;
        const p = String(iso).slice(0, 10).split('-').map(Number);
        if (p.length !== 3 || !p[0] || !p[1] || !p[2]) return null;
        return new Date(p[0], p[1] - 1, p[2]);
    };

    const somarDiasISO = (iso, dias) => {
        const d = parseISO(iso) || new Date();
        d.setDate(d.getDate() + Number(dias || 0));
        return fmtLocal(d);
    };

    const inicioSemanaSeg = (iso) => {
        const d = parseISO(iso || hojeISO()) || new Date();
        const dow = d.getDay();
        const diff = dow === 0 ? -6 : 1 - dow;
        d.setDate(d.getDate() + diff);
        return fmtLocal(d);
    };

    const chaveMes = (iso) => (iso || hojeISO()).slice(0, 7);

    const formatarDataCurtaBR = (iso) => {
        const d = parseISO(iso);
        if (!d) return '—';
        return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    };

    const formatarMinutos = (min) => {
        const m = Math.max(0, Math.round(Number(min) || 0));
        const h = Math.floor(m / 60);
        const r = m % 60;
        if (h === 0) return `${r}m`;
        if (r === 0) return `${h}h`;
        return `${h}h ${r}m`;
    };

    const saudacaoPorHora = () => {
        const h = new Date().getHours();
        if (h < 12) return 'Bom dia';
        if (h < 18) return 'Boa tarde';
        return 'Boa noite';
    };

    const formatarDataExtenso = () => {
        try {
            return new Date().toLocaleDateString('pt-BR', {
                weekday: 'long',
                day: 'numeric',
                month: 'long'
            });
        } catch (e) {
            return hojeISO();
        }
    };

    const diasParaAniversario = (mmdd) => {
        if (!mmdd) return null;
        const m = String(mmdd).trim().match(/^(\d{1,2})[\/\-](\d{1,2})$/);
        if (!m) return null;
        const p1 = Number(m[1]), p2 = Number(m[2]);
        const mes = p1 > 12 ? p2 : (p2 > 12 ? p1 : p1);
        const dia = p1 > 12 ? p1 : (p2 > 12 ? p2 : p2);
        if (!mes || !dia || mes > 12 || dia > 31) return null;
        const agora = new Date();
        const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
        let alvo = new Date(hoje.getFullYear(), mes - 1, dia);
        if (alvo < hoje) alvo = new Date(hoje.getFullYear() + 1, mes - 1, dia);
        return Math.round((alvo - hoje) / 86400000);
    };

    // ==================== COMPONENTES SVG PUROS ====================
    function AneisConcentricosHero({ aneis, palette, onAbrir }) {
        const size = 210;
        const cx = 105;
        const cy = 105;
        const stroke = 14;
        const raios = [86, 65, 44];

        const media = Math.round(
            aneis.reduce((acc, a) => acc + Math.min(100, Math.max(0, a.pct)), 0) / Math.max(1, aneis.length)
        );
        const fechados = aneis.filter((a) => a.pct >= 100).length;

        return (
            <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-5">
                <div className="relative w-[176px] h-[176px] sm:w-[196px] sm:h-[196px] shrink-0">
                    <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90">
                        {aneis.map((anel, idx) => {
                            const r = raios[idx] || 44;
                            const c = 2 * Math.PI * r;
                            const pctClamp = Math.min(100, Math.max(0, anel.pct));
                            const offset = c - (pctClamp / 100) * c;
                            return (
                                <g key={anel.id}>
                                    {palette.isComic && (
                                        <circle
                                            cx={cx}
                                            cy={cy}
                                            r={r}
                                            fill="none"
                                            stroke="#08090B"
                                            strokeWidth={stroke + 4}
                                            opacity="0.7"
                                        />
                                    )}
                                    <circle
                                        cx={cx}
                                        cy={cy}
                                        r={r}
                                        fill="none"
                                        stroke={palette.trilho}
                                        strokeWidth={stroke}
                                    />
                                    <circle
                                        cx={cx}
                                        cy={cy}
                                        r={r}
                                        fill="none"
                                        stroke={anel.cor}
                                        strokeWidth={stroke}
                                        strokeLinecap={palette.isComic ? 'butt' : 'round'}
                                        strokeDasharray={c}
                                        strokeDashoffset={offset}
                                        style={{ transition: 'stroke-dashoffset 0.7s cubic-bezier(0.22, 1, 0.36, 1)' }}
                                    />
                                </g>
                            );
                        })}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                        <span className="text-2xl sm:text-3xl font-extrabold leading-none" style={{ color: palette.ink }}>
                            {media}%
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider mt-1" style={{ color: palette.muted }}>
                            {fechados}/3 anéis
                        </span>
                    </div>
                </div>

                <div className="w-full sm:w-auto flex-1 space-y-2 min-w-[180px]">
                    {aneis.map((anel) => (
                        <button
                            key={anel.id}
                            type="button"
                            onClick={() => onAbrir(anel.modulo)}
                            className="inicio-ring-legend w-full flex items-center justify-between gap-3 px-3 py-2 text-left transition hover:translate-x-0.5"
                        >
                            <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                    className="w-3 h-3 rounded-full shrink-0"
                                    style={{
                                        background: anel.cor,
                                        border: palette.isComic || palette.isAventura ? `2px solid ${palette.stroke}` : 'none'
                                    }}
                                />
                                <div className="min-w-0">
                                    <p className="text-xs font-bold truncate">{anel.nome}</p>
                                    <p className="text-[10px] truncate" style={{ color: palette.muted }}>{anel.detalhe}</p>
                                </div>
                            </div>
                            <span className="text-xs font-extrabold shrink-0" style={{ color: anel.cor }}>
                                {Math.round(anel.pct)}%
                            </span>
                        </button>
                    ))}
                </div>
            </div>
        );
    }

    function DonutCircular({ pct = 0, cor = '#467573', valorCentro = '', subCentro = '', segmentos = null, palette }) {
        const [hoverSeg, setHoverSeg] = useState(null);
        const size = 96;
        const cx = 48;
        const cy = 48;
        const r = 36;
        const stroke = 11;
        const c = 2 * Math.PI * r;

        if (Array.isArray(segmentos) && segmentos.length > 0) {
            const total = segmentos.reduce((acc, s) => acc + Math.max(0, Number(s.valor) || 0), 0);
            let acumulado = 0;
            const segAtivo = hoverSeg ? segmentos.find((s) => s.id === hoverSeg) : null;

            return (
                <div className="relative w-24 h-24 shrink-0 select-none" onMouseLeave={() => setHoverSeg(null)}>
                    <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90">
                        <circle cx={cx} cy={cy} r={r} fill="none" stroke={palette.trilho} strokeWidth={stroke} />
                        {total > 0 && segmentos.map((seg) => {
                            const val = Math.max(0, Number(seg.valor) || 0);
                            if (val <= 0) return null;
                            const frac = val / total;
                            const dash = frac * c;
                            const offset = -acumulado * c;
                            acumulado += frac;
                            const ativo = hoverSeg === seg.id;
                            return (
                                <circle
                                    key={seg.id}
                                    cx={cx}
                                    cy={cy}
                                    r={r}
                                    fill="none"
                                    stroke={seg.cor}
                                    strokeWidth={ativo ? stroke + 3 : stroke}
                                    strokeDasharray={`${dash} ${c}`}
                                    strokeDashoffset={offset}
                                    className="cursor-pointer transition-all duration-200"
                                    onMouseEnter={() => setHoverSeg(seg.id)}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setHoverSeg((prev) => (prev === seg.id ? null : seg.id));
                                    }}
                                />
                            );
                        })}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-1.5">
                        <span className="text-[11px] font-extrabold leading-tight truncate max-w-[66px]" style={{ color: palette.ink }}>
                            {segAtivo ? segAtivo.texto : valorCentro}
                        </span>
                        <span className="text-[9px] font-semibold truncate max-w-[66px]" style={{ color: palette.muted }}>
                            {segAtivo ? segAtivo.label : subCentro}
                        </span>
                    </div>
                </div>
            );
        }

        const pctClamp = Math.min(100, Math.max(0, Number(pct) || 0));
        const offset = c - (pctClamp / 100) * c;

        return (
            <div className="relative w-24 h-24 shrink-0 select-none">
                <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90">
                    {palette.isComic && (
                        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#08090B" strokeWidth={stroke + 3} opacity="0.65" />
                    )}
                    <circle cx={cx} cy={cy} r={r} fill="none" stroke={palette.trilho} strokeWidth={stroke} />
                    <circle
                        cx={cx}
                        cy={cy}
                        r={r}
                        fill="none"
                        stroke={cor}
                        strokeWidth={stroke}
                        strokeLinecap={palette.isComic ? 'butt' : 'round'}
                        strokeDasharray={c}
                        strokeDashoffset={offset}
                        style={{ transition: 'stroke-dashoffset 0.6s ease' }}
                    />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-1">
                    <span className="text-sm font-extrabold leading-tight" style={{ color: palette.ink }}>
                        {valorCentro}
                    </span>
                    {subCentro && (
                        <span className="text-[9px] font-semibold truncate max-w-[64px]" style={{ color: palette.muted }}>
                            {subCentro}
                        </span>
                    )}
                </div>
            </div>
        );
    }

    // ==================== MÓDULO PRINCIPAL ====================
    function ModuloInicio({
        user,
        temaAtivo = 'padrao',
        mostrarToast,
        executar,
        sair,
        onAbrirModulo,
        timerEstudo,
        descansoTreino
    }) {
        const uid = user && user.uid;
        const emailLower = ((user && user.email) || '').toLowerCase().trim();
        const membro = MEMBROS_CASA[emailLower] || {
            id: 'leo',
            nome: (user && user.displayName) ? user.displayName.split(' ')[0] : 'Você'
        };
        const escopoPessoal = useMemo(() => (uid ? { escopo: 'pessoal', uid } : null), [uid]);
        const palette = INICIO_THEMES[temaAtivo] || INICIO_THEMES.padrao;
        const artes = ARTES_INICIO[temaAtivo] || ARTES_INICIO.padrao;

        // UI
        const [periodo, setPeriodo] = useState('hoje'); // 'hoje' | 'semana' | 'mes'
        const [organizando, setOrganizando] = useState(false);
        const [ordemCards, setOrdemCards] = useState(() => {
            if (!uid) return ORDEM_PADRAO;
            try {
                const salvo = JSON.parse(localStorage.getItem(`cc2_inicio_ordem_${uid}`) || 'null');
                if (Array.isArray(salvo) && ORDEM_PADRAO.every((k) => salvo.includes(k))) {
                    return salvo;
                }
            } catch (e) {}
            return ORDEM_PADRAO;
        });

        // Mini-modais de ação rápida
        const [modalRapido, setModalRapido] = useState(null); // null | 'gasto' | 'compra' | 'tarefa'
        const [gastoValor, setGastoValor] = useState('');
        const [gastoCat, setGastoCat] = useState('delivery');
        const [gastoDesc, setGastoDesc] = useState('');
        const [compraNome, setCompraNome] = useState('');
        const [compraQtd, setCompraQtd] = useState('1');
        const [tarefaTitulo, setTarefaTitulo] = useState('');
        const [tarefaDuracao, setTarefaDuracao] = useState('30');
        const [tarefaPrio, setTarefaPrio] = useState('media');

        // Dados Firestore
        const [agendaEventos, setAgendaEventos] = useState([]);
        const [rotinaTodo, setRotinaTodo] = useState([]);
        const [estudosConfig, setEstudosConfig] = useState({ meta_semanal_horas: 10 });
        const [estudosSessoes, setEstudosSessoes] = useState([]);
        const [estudosCompromissos, setEstudosCompromissos] = useState([]);
        const [treinosConfig, setTreinosConfig] = useState({ meta_semanal: 4 });
        const [treinosSessoes, setTreinosSessoes] = useState([]);
        const [financasFixos, setFinancasFixos] = useState([]);
        const [financasGanhos, setFinancasGanhos] = useState([]);
        const [financasGastos, setFinancasGastos] = useState([]);
        const [lazerConfig, setLazerConfig] = useState({ metas: { filmes: 4, series: 2, livros: 1, roles: 4, mensagens_semana: 2, gameplay_dias: 8 } });
        const [lazerRoles, setLazerRoles] = useState([]);
        const [lazerMidia, setLazerMidia] = useState([]);
        const [lazerContatos, setLazerContatos] = useState([]);
        const [lazerMensagensLog, setLazerMensagensLog] = useState([]);
        const [lazerGameplay, setLazerGameplay] = useState([]);
        const [dietaConfig, setDietaConfig] = useState({ agua_meta_ml: 2500, kcal_meta: 2000, bonus_treino_ativo: false, bonus_kcal: 300, bonus_agua_ml: 500 });
        const [dietaDias, setDietaDias] = useState([]);

        // Compartilhados (casa)
        const [shoppingList, setShoppingList] = useState([]);
        const [productExpiration, setProductExpiration] = useState([]);
        const [purchases, setPurchases] = useState([]);
        const [casaTarefas, setCasaTarefas] = useState([]);
        const [casaCompras, setCasaCompras] = useState([]);
        const [eventosGyn, setEventosGyn] = useState([]);

        useEffect(() => {
            if (!uid) return;
            try {
                const salvo = JSON.parse(localStorage.getItem(`cc2_inicio_ordem_${uid}`) || 'null');
                if (Array.isArray(salvo) && ORDEM_PADRAO.every((k) => salvo.includes(k))) {
                    setOrdemCards(salvo);
                }
            } catch (e) {}
        }, [uid]);

        useEffect(() => {
            if (!uid || !escopoPessoal) return;
            const falhaSilenciosa = () => {};
            const unsubs = [
                // Pessoal
                CB.subscribeCollection('agenda_eventos', (d) => setAgendaEventos(d), falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('rotina_todo', (d) => setRotinaTodo(d), falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('estudos_config', (docs) => {
                    const d = docs.find((x) => x.id === 'principal');
                    if (d) setEstudosConfig(d);
                }, falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('estudos_sessoes', (d) => setEstudosSessoes(d), falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('estudos_compromissos', (d) => setEstudosCompromissos(d), falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('treinos_config', (docs) => {
                    const d = docs.find((x) => x.id === 'meta');
                    if (d) setTreinosConfig(d);
                }, falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('treinos_sessoes', (d) => setTreinosSessoes(d), falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('financas_fixos', (d) => setFinancasFixos(d), falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('financas_ganhos', (d) => setFinancasGanhos(d), falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('financas_gastos', (d) => setFinancasGastos(d), falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('lazer_config', (docs) => {
                    const d = docs.find((x) => x.id === 'principal');
                    if (d) setLazerConfig((prev) => ({ ...prev, ...d, metas: { ...(prev.metas || {}), ...(d.metas || {}) } }));
                }, falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('lazer_roles', (d) => setLazerRoles(d), falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('lazer_midia', (d) => setLazerMidia(d), falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('lazer_contatos', (d) => setLazerContatos(d), falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('lazer_mensagens_log', (d) => setLazerMensagensLog(d), falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('lazer_gameplay', (d) => setLazerGameplay(d), falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('dieta_config', (docs) => {
                    const d = docs.find((x) => x.id === 'principal');
                    if (d) setDietaConfig((prev) => ({ ...prev, ...d }));
                }, falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('dieta_dias', (d) => setDietaDias(d), falhaSilenciosa, escopoPessoal),

                // Casa (compartilhado)
                CB.subscribeCollection('shopping_list', (d) => setShoppingList(d), falhaSilenciosa),
                CB.subscribeCollection('product_expiration', (d) => setProductExpiration(d), falhaSilenciosa),
                CB.subscribeCollection('purchases', (d) => setPurchases(d), falhaSilenciosa),
                CB.subscribeCollection('casa_tarefas', (d) => setCasaTarefas(d), falhaSilenciosa),
                CB.subscribeCollection('casa_compras', (d) => setCasaCompras(d), falhaSilenciosa),
                CB.subscribeCollection('lazer_eventos_goiania', (d) => setEventosGyn(d.filter((x) => x.id !== '__meta__')), falhaSilenciosa)
            ];
            return () => unsubs.forEach((u) => u && u());
        }, [uid, escopoPessoal]);

        // ==================== CÁLCULOS DERIVADOS ====================
        const hoje = hojeISO();
        const inicioSem = inicioSemanaSeg(hoje);
        const fimSem = somarDiasISO(inicioSem, 6);
        const mesAtual = chaveMes(hoje);

        const estaNoPeriodo = (iso) => {
            if (!iso) return false;
            const d = String(iso).slice(0, 10);
            if (periodo === 'hoje') return d === hoje;
            if (periodo === 'semana') return d >= inicioSem && d <= fimSem;
            return d.startsWith(mesAtual);
        };

        const resumo = useMemo(() => {
            // 1. ROTINA
            const evPeriodo = agendaEventos.filter((e) => estaNoPeriodo(e.data) && e.status !== 'pulada');
            const todosSem = rotinaTodo.filter((t) => !t.semana_iso || t.semana_iso === inicioSem);
            const todosPendentes = todosSem.filter((t) => t.status !== 'concluida');
            const todosFeitos = todosSem.filter((t) => t.status === 'concluida');

            const itensTotais = periodo === 'hoje'
                ? evPeriodo.length + (evPeriodo.length === 0 ? todosSem.length : 0)
                : evPeriodo.length + todosSem.length;
            const itensFeitos = periodo === 'hoje'
                ? evPeriodo.filter((e) => e.status === 'concluida').length + (evPeriodo.length === 0 ? todosFeitos.length : 0)
                : evPeriodo.filter((e) => e.status === 'concluida').length + todosFeitos.length;

            const pctRotina = itensTotais > 0 ? Math.round((itensFeitos / itensTotais) * 100) : 100;
            const agoraMin = new Date().getHours() * 60 + new Date().getMinutes();
            const proximoEvHoje = agendaEventos
                .filter((e) => e.data === hoje && e.status !== 'concluida' && e.status !== 'pulada')
                .sort((a, b) => (a.hora_inicio || '99:99').localeCompare(b.hora_inicio || '99:99'))
                .find((e) => {
                    if (!e.hora_inicio) return true;
                    const [hh, mm] = e.hora_inicio.split(':').map(Number);
                    return (hh * 60 + (mm || 0)) >= agoraMin - 30;
                }) || null;

            // 2. ESTUDOS
            const minEstudados = estudosSessoes
                .filter((s) => estaNoPeriodo(s.data))
                .reduce((acc, s) => acc + (Number(s.duracao_min) || 0), 0);
            const metaSemMin = Math.max(60, (Number(estudosConfig && estudosConfig.meta_semanal_horas) || 10) * 60);
            const metaEstudoMin = periodo === 'hoje'
                ? Math.round(metaSemMin / 7)
                : (periodo === 'semana' ? metaSemMin : Math.round(metaSemMin * 4.3));
            const pctEstudos = metaEstudoMin > 0 ? Math.min(100, Math.round((minEstudados / metaEstudoMin) * 100)) : 0;
            const proxCompromisso = [...estudosCompromissos]
                .filter((c) => c.data && c.data >= hoje && !c.concluido)
                .sort((a, b) => a.data.localeCompare(b.data))[0] || null;

            // 3. TREINOS
            const treinosPeriodo = treinosSessoes.filter((s) => {
                const d = (s.data || s.inicio_iso || '').slice(0, 10);
                if (periodo === 'mes') return d.startsWith(mesAtual);
                return d >= inicioSem && d <= fimSem;
            });
            const metaTreinoSem = Math.max(1, Number(treinosConfig && treinosConfig.meta_semanal) || 4);
            const metaTreino = periodo === 'mes' ? metaTreinoSem * 4 : metaTreinoSem;
            const pctTreinos = Math.min(100, Math.round((treinosPeriodo.length / metaTreino) * 100));
            const ultimoTreino = [...treinosSessoes]
                .sort((a, b) => (b.inicio_iso || b.data || '').localeCompare(a.inicio_iso || a.data || ''))[0] || null;
            const diasSemTreinar = ultimoTreino
                ? Math.max(0, -calcularDiasParaVencer((ultimoTreino.data || ultimoTreino.inicio_iso || '').slice(0, 10)))
                : null;

            // 4. FINANÇAS
            const totalGanhos = financasGanhos
                .filter((g) => estaNoPeriodo(g.data || g.id))
                .reduce((acc, g) => acc + (Number(g.valor) || 0), 0);
            const totalVar = financasGastos
                .filter((g) => estaNoPeriodo(g.data))
                .reduce((acc, g) => acc + (Number(g.valor) || 0), 0);
            const totalMercado = purchases
                .filter((p) => estaNoPeriodo(p.purchase_date))
                .reduce((acc, p) => acc + (Number(p.total) || 0), 0);
            const totalFixosMes = financasFixos.reduce((acc, f) => acc + (Number(f.valor) || 0), 0);
            const fixosConsiderados = periodo === 'mes' ? totalFixosMes : (periodo === 'semana' ? totalFixosMes / 4 : 0);
            const totalGasto = totalVar + totalMercado + fixosConsiderados;
            const saldoLivre = Math.max(0, totalGanhos - totalGasto);
            const diaHojeNum = new Date().getDate();
            const fixosPendentes = financasFixos
                .filter((f) => !(f.pagos_meses && f.pagos_meses[mesAtual]))
                .sort((a, b) => Number(a.dia_vencimento || 99) - Number(b.dia_vencimento || 99));
            const proxFixo = fixosPendentes[0] || null;

            // 5. COMPRAS & ESTOQUE
            const lotesAtivos = productExpiration.filter((l) => Number(l.quantity) > 0);
            const lotesVencendo = lotesAtivos.filter((l) => {
                const dias = calcularDiasParaVencer(l.expiration_date);
                return dias !== null && dias <= 7;
            });
            const pctEstoqueOk = lotesAtivos.length > 0
                ? Math.round(((lotesAtivos.length - lotesVencendo.length) / lotesAtivos.length) * 100)
                : 100;
            const itensListaQtd = shoppingList.filter((i) => !i.purchased).length;

            // 6. CASA
            const tarefasComDias = casaTarefas.map((t) => ({
                ...t,
                dias: calcularDiasParaVencer((t.proxima_data || '').slice(0, 10))
            }));
            const tarefasAtrasadas = tarefasComDias.filter((t) => t.dias !== null && t.dias < 0);
            const pctCasaOk = tarefasComDias.length > 0
                ? Math.round(((tarefasComDias.length - tarefasAtrasadas.length) / tarefasComDias.length) * 100)
                : 100;
            const tarefaMaisUrgente = [...tarefasComDias]
                .sort((a, b) => (a.proxima_data || '9999').localeCompare(b.proxima_data || '9999'))[0] || null;
            const casaComprasPendentes = casaCompras.filter((c) => c.status !== 'comprado').length;

            // 7. LAZER & SOCIAL
            const metasLz = (lazerConfig && lazerConfig.metas) || {};
            const midiasMes = lazerMidia.filter((m) => m.status === 'concluido' && String(m.concluido_em || '').startsWith(mesAtual)).length;
            const rolesMes = lazerRoles.filter((r) => r.status === 'feito' && String(r.data || '').startsWith(mesAtual)).length;
            const gameplayMes = lazerGameplay.filter((g) => String(g.data || '').startsWith(mesAtual)).length;
            const msgsSem = lazerMensagensLog.filter((l) => String(l.data || '') >= inicioSem).length;
            const alvoLazer = (Number(metasLz.roles) || 4) + (Number(metasLz.gameplay_dias) || 8) + (Number(metasLz.filmes) || 4);
            const feitoLazer = rolesMes + gameplayMes + midiasMes;
            const pctLazer = alvoLazer > 0 ? Math.min(100, Math.round((feitoLazer / alvoLazer) * 100)) : 0;

            const proxRole = [...lazerRoles]
                .filter((r) => r.status !== 'feito' && r.data && r.data >= hoje)
                .sort((a, b) => a.data.localeCompare(b.data))[0] || null;
            const proxEventoGyn = [...eventosGyn]
                .filter((e) => e.data_iso && e.data_iso >= hoje)
                .sort((a, b) => a.data_iso.localeCompare(b.data_iso))[0] || null;
            const midiaEmAndamento = lazerMidia.find((m) => m.status === 'em_andamento') || null;
            const gameplayHojeFeito = lazerGameplay.some((g) => (g.id === hoje || g.data === hoje));

            // ALERTAS "ATENÇÃO AGORA"
            const alertas = [];
            const vencendoUrg = lotesVencendo.filter((l) => (calcularDiasParaVencer(l.expiration_date) ?? 99) <= 5);
            if (vencendoUrg.length > 0) {
                alertas.push({
                    id: 'alerta_estoque',
                    tipo: 'danger',
                    icone: 'alert-triangle',
                    texto: `${vencendoUrg.length} produto(s) vencendo em breve`,
                    modulo: 'compras',
                    subAba: 'estoque'
                });
            }
            if (proxFixo && Number(proxFixo.dia_vencimento || 99) <= diaHojeNum + 3) {
                alertas.push({
                    id: 'alerta_fixo',
                    tipo: Number(proxFixo.dia_vencimento) < diaHojeNum ? 'danger' : 'warn',
                    icone: 'receipt',
                    texto: `${proxFixo.nome} (dia ${proxFixo.dia_vencimento})`,
                    modulo: 'financas',
                    subAba: 'fixos'
                });
            }
            if (proxCompromisso) {
                const diasComp = calcularDiasParaVencer(proxCompromisso.data);
                if (diasComp !== null && diasComp <= 7) {
                    alertas.push({
                        id: 'alerta_estudo',
                        tipo: diasComp <= 2 ? 'danger' : 'warn',
                        icone: 'graduation-cap',
                        texto: `${proxCompromisso.titulo || proxCompromisso.tipo} (${diasComp === 0 ? 'Hoje' : `em ${diasComp}d`})`,
                        modulo: 'estudos',
                        subAba: 'planejamento'
                    });
                }
            }
            if (tarefasAtrasadas.length > 0) {
                alertas.push({
                    id: 'alerta_casa',
                    tipo: 'warn',
                    icone: 'home',
                    texto: `${tarefasAtrasadas.length} tarefa(s) da casa atrasada(s)`,
                    modulo: 'casa',
                    subAba: 'rotina'
                });
            }
            const anivProx = lazerContatos
                .map((c) => ({ ...c, d: diasParaAniversario(c.aniversario_mmdd) }))
                .find((c) => c.d !== null && c.d <= 7);
            if (anivProx) {
                alertas.push({
                    id: 'alerta_aniv',
                    tipo: 'ok',
                    icone: 'cake',
                    texto: `Aniversário: ${anivProx.nome} (${anivProx.d === 0 ? 'Hoje!' : `em ${anivProx.d}d`})`,
                    modulo: 'lazer',
                    subAba: 'social'
                });
            } else if (proxRole && (calcularDiasParaVencer(proxRole.data) ?? 99) <= 3) {
                alertas.push({
                    id: 'alerta_role',
                    tipo: 'ok',
                    icone: 'sparkles',
                    texto: `Rolê: ${proxRole.titulo}`,
                    modulo: 'lazer',
                    subAba: 'social'
                });
            }

            // --- DIETA & HIDRATAÇÃO (hoje) ---
            const diaDietaHoje = dietaDias.find((d) => d.id === hoje) || { agua: [], refeicoes: [] };
            const dietaTot = window.DietaCore && window.DietaCore.totaisDia
                ? window.DietaCore.totaisDia(diaDietaHoje)
                : {
                    agua: (diaDietaHoje.agua || []).reduce((a, x) => a + Number(x.ml || 0), 0),
                    kcal: (diaDietaHoje.refeicoes || []).reduce((a, r) => a + Number(r.kcal || 0), 0)
                };
            const treinouHojeDieta = treinosSessoes.some((s) => s.data === hoje);
            const bonusDieta = Boolean(dietaConfig.bonus_treino_ativo && treinouHojeDieta);
            const metaAguaHoje = Math.max(1, Number(dietaConfig.agua_meta_ml || 2500) + (bonusDieta ? Number(dietaConfig.bonus_agua_ml || 0) : 0));
            const metaKcalHoje = Math.max(1, Number(dietaConfig.kcal_meta || 2000) + (bonusDieta ? Number(dietaConfig.bonus_kcal || 0) : 0));
            const pctAguaHoje = Math.min(100, Math.round((dietaTot.agua / metaAguaHoje) * 100));
            const pctKcalHoje = Math.min(100, Math.round((dietaTot.kcal / metaKcalHoje) * 100));
            const statusAgua = window.DietaCore && window.DietaCore.calcularStatusLembreteAgua
                ? window.DietaCore.calcularStatusLembreteAgua(diaDietaHoje, dietaConfig, bonusDieta)
                : null;
            if (statusAgua && statusAgua.deveNotificar) {
                alertas.unshift({
                    id: 'alerta_agua',
                    tipo: 'warn',
                    icone: 'droplet',
                    texto: `Beber água: faltam ${statusAgua.faltamMl} ml`,
                    modulo: 'dieta',
                    subAba: 'hoje'
                });
            }

            return {
                rotina: { pct: pctRotina, feitos: itensFeitos, total: itensTotais, proximoEvHoje, todosPendentes },
                estudos: { pct: pctEstudos, minFeitos: minEstudados, metaMin: metaEstudoMin, proxCompromisso },
                treinos: { pct: pctTreinos, feitos: treinosPeriodo.length, meta: metaTreino, ultimoTreino, diasSemTreinar },
                dieta: {
                    agua: Math.round(dietaTot.agua || 0),
                    metaAgua: Math.round(metaAguaHoje),
                    pctAgua: pctAguaHoje,
                    kcal: Math.round(dietaTot.kcal || 0),
                    metaKcal: Math.round(metaKcalHoje),
                    pctKcal: pctKcalHoje,
                    refeicoesQtd: (diaDietaHoje.refeicoes || []).length
                },
                financas: { totalGanhos, totalVar, totalMercado, fixosConsiderados, totalGasto, saldoLivre, proxFixo, fixosPendentesQtd: fixosPendentes.length },
                compras: { pctEstoqueOk, qtdLotes: lotesAtivos.length, vencendoQtd: lotesVencendo.length, itensListaQtd, totalMercado },
                casa: { pctCasaOk, atrasadasQtd: tarefasAtrasadas.length, totalTarefas: tarefasComDias.length, tarefaMaisUrgente, casaComprasPendentes },
                lazer: { pctLazer, rolesMes, gameplayMes, midiasMes, msgsSem, proxRole, proxEventoGyn, midiaEmAndamento, gameplayHojeFeito },
                alertas: alertas.slice(0, 6)
            };
        }, [
            periodo, hoje, inicioSem, fimSem, mesAtual,
            agendaEventos, rotinaTodo, estudosSessoes, estudosConfig, estudosCompromissos,
            treinosSessoes, treinosConfig, dietaConfig, dietaDias, financasFixos, financasGanhos, financasGastos, purchases,
            productExpiration, shoppingList, casaTarefas, casaCompras,
            lazerConfig, lazerMidia, lazerRoles, lazerGameplay, lazerMensagensLog, lazerContatos, eventosGyn
        ]);

        // ==================== AÇÕES RÁPIDAS ====================
        const moverCardOrdem = (id, dir) => {
            setOrdemCards((prev) => {
                const idx = prev.indexOf(id);
                if (idx < 0) return prev;
                const alvo = idx + dir;
                if (alvo < 0 || alvo >= prev.length) return prev;
                const next = [...prev];
                const tmp = next[idx];
                next[idx] = next[alvo];
                next[alvo] = tmp;
                if (uid) {
                    try { localStorage.setItem(`cc2_inicio_ordem_${uid}`, JSON.stringify(next)); } catch (e) {}
                }
                return next;
            });
        };

        const adicionarAguaRapido = async () => {
            const atual = dietaDias.find((d) => d.id === hoje) || { agua: [], refeicoes: [] };
            const d = new Date();
            const hora = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
            const novoReg = { id: `ag_${Date.now()}`, ml: 250, hora, ts: Date.now() };
            await executar(async () => {
                await CB.saveDoc('dieta_dias', hoje, {
                    data: hoje,
                    agua: [...(atual.agua || []), novoReg],
                    refeicoes: atual.refeicoes || [],
                    atualizado_em: new Date().toISOString()
                }, escopoPessoal);
                mostrarToast('💧 +250 ml de água registrado!');
            });
        };

        const concluirPrimeiroTodo = async () => {
            const t = resumo.rotina.todosPendentes[0];
            if (!t) {
                setModalRapido('tarefa');
                return;
            }
            await executar(async () => {
                await CB.saveDoc('rotina_todo', t.id, { status: 'concluida' }, escopoPessoal);
                mostrarToast(`"${t.titulo}" concluída!`);
            }, 'Erro ao concluir tarefa.');
        };

        const concluirTarefaCasaUrgente = async () => {
            const t = resumo.casa.tarefaMaisUrgente;
            if (!t) {
                onAbrirModulo('casa', 'rotina');
                return;
            }
            const freq = Math.max(1, Number(t.frequencia_dias) || 7);
            const proxima = somarDiasISO(hoje, freq);
            const novoResp = t.responsavel_modo === 'rodizio'
                ? (membro.id === 'leo' ? 'ana' : 'leo')
                : t.responsavel_atual;
            const hist = [{ data: hoje, por: membro.nome }, ...(Array.isArray(t.historico) ? t.historico : [])].slice(0, 5);

            await executar(async () => {
                await CB.saveDoc('casa_tarefas', t.id, {
                    ...t,
                    ultima_vez_data: hoje,
                    ultima_vez_por: membro.nome,
                    proxima_data: proxima,
                    adiamentos_ciclo: 0,
                    responsavel_atual: novoResp,
                    historico: hist,
                    atualizado_em: Date.now()
                });
                mostrarToast(`"${t.nome}" concluída! Próxima em ${freq}d.`);
            }, 'Erro ao concluir tarefa da Casa.');
        };

        const alternarGameplayHoje = async () => {
            await executar(async () => {
                if (resumo.lazer.gameplayHojeFeito) {
                    await CB.removeDoc('lazer_gameplay', hoje, escopoPessoal);
                    mostrarToast('Gameplay de hoje removida.');
                } else {
                    await CB.saveDoc('lazer_gameplay', hoje, {
                        id: hoje,
                        data: hoje,
                        jogo: (lazerConfig && lazerConfig.jogo_atual) || 'Sessão livre',
                        criado_em: Date.now()
                    }, escopoPessoal);
                    mostrarToast('Gameplay de hoje registrada!');
                }
            }, 'Erro ao registrar gameplay.');
        };

        const salvarGastoRapido = async (e) => {
            e.preventDefault();
            const val = Number(String(gastoValor).replace(',', '.'));
            if (!val || val <= 0) {
                mostrarToast('Informe um valor válido.', 'erro');
                return;
            }
            const id = `gasto_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
            const ok = await executar(async () => {
                await CB.saveDoc('financas_gastos', id, {
                    id,
                    valor: Number(val.toFixed(2)),
                    categoria: gastoCat,
                    descricao: gastoDesc.trim(),
                    data: hoje,
                    pedidos: 1,
                    criado_em: Date.now()
                }, escopoPessoal);
                mostrarToast(`Gasto de R$ ${dinheiro(val)} lançado!`);
            }, 'Erro ao salvar gasto.');
            if (ok) {
                setGastoValor('');
                setGastoDesc('');
                setModalRapido(null);
            }
        };

        const salvarItemCompraRapido = async (e) => {
            e.preventDefault();
            if (!compraNome.trim()) {
                mostrarToast('Informe o nome do item.', 'erro');
                return;
            }
            const qtd = Math.max(1, Number(compraQtd) || 1);
            const ok = await executar(async () => {
                await CB.saveDoc('shopping_list', `item_${Date.now()}`, {
                    product_id: '',
                    product_name: compraNome.trim(),
                    unit: 'unidade',
                    quantity: qtd,
                    default_price: 0,
                    purchased: false
                });
                mostrarToast(`"${compraNome.trim()}" adicionado à lista!`);
            }, 'Erro ao adicionar item.');
            if (ok) {
                setCompraNome('');
                setCompraQtd('1');
                setModalRapido(null);
            }
        };

        const salvarTarefaRapida = async (e) => {
            e.preventDefault();
            if (!tarefaTitulo.trim()) {
                mostrarToast('Informe o título da tarefa.', 'erro');
                return;
            }
            const id = `todo_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
            const ok = await executar(async () => {
                await CB.saveDoc('rotina_todo', id, {
                    id,
                    titulo: tarefaTitulo.trim(),
                    semana_iso: inicioSem,
                    duracao_min: Number(tarefaDuracao) || 30,
                    prioridade: tarefaPrio,
                    energia: 'leve',
                    contexto: 'casa',
                    categoria: 'tarefa',
                    status: 'pendente',
                    evento_id: '',
                    criado_em: Date.now()
                }, escopoPessoal);
                mostrarToast('Tarefa adicionada à Rotina!');
            }, 'Erro ao salvar tarefa.');
            if (ok) {
                setTarefaTitulo('');
                setModalRapido(null);
            }
        };

        // ==================== DADOS DOS ANÉIS & CARDS ====================
        const aneisHero = [
            {
                id: 'rotina',
                modulo: 'rotina',
                nome: 'Rotina',
                pct: resumo.rotina.pct,
                cor: palette.anelRotina,
                detalhe: `${resumo.rotina.feitos}/${resumo.rotina.total} concluídos`
            },
            {
                id: 'estudos',
                modulo: 'estudos',
                nome: 'Estudos',
                pct: resumo.estudos.pct,
                cor: palette.anelEstudos,
                detalhe: `${formatarMinutos(resumo.estudos.minFeitos)} / ${formatarMinutos(resumo.estudos.metaMin)}`
            },
            {
                id: 'treinos',
                modulo: 'treinos',
                nome: 'Treinos',
                pct: resumo.treinos.pct,
                cor: palette.anelTreinos,
                detalhe: `${resumo.treinos.feitos}/${resumo.treinos.meta} sessões`
            }
        ];

        const mediaHero = Math.round(aneisHero.reduce((acc, a) => acc + a.pct, 0) / 3);
        const fraseHero = mediaHero >= 85
            ? 'Ritmo excelente! Seus anéis estão quase fechados.'
            : (mediaHero >= 50
                ? 'Bom progresso até aqui. Falta pouco para fechar o dia!'
                : 'Bora dar o próximo passo em Rotina, Estudos ou Treinos!');

        const finSegmentos = useMemo(() => {
            const f = resumo.financas;
            const segs = [
                { id: 'fixos', label: 'Fixos', valor: f.fixosConsiderados, cor: palette.finFixos, texto: `R$${Math.round(f.fixosConsiderados)}` },
                { id: 'var', label: 'Variáveis', valor: f.totalVar, cor: palette.finVar, texto: `R$${Math.round(f.totalVar)}` },
                { id: 'merc', label: 'Mercado', valor: f.totalMercado, cor: palette.finMerc, texto: `R$${Math.round(f.totalMercado)}` },
                { id: 'livre', label: 'Livre', valor: f.saldoLivre, cor: palette.finLivre, texto: `R$${Math.round(f.saldoLivre)}` }
            ];
            return segs.some((s) => s.valor > 0) ? segs : null;
        }, [resumo.financas, palette]);

        const cardsMap = {
            rotina: {
                id: 'rotina',
                nome: 'Rotina',
                icone: 'calendar',
                arte: artes.rotina,
                badge: resumo.rotina.pct >= 80
                    ? { txt: 'EM DIA', bg: palette.okBg, cor: palette.ok }
                    : { txt: `${resumo.rotina.todosPendentes.length} PEND.`, bg: palette.warnBg, cor: palette.warn },
                donut: {
                    pct: resumo.rotina.pct,
                    cor: palette.anelRotina,
                    valorCentro: `${resumo.rotina.pct}%`,
                    subCentro: `${resumo.rotina.feitos}/${resumo.rotina.total}`
                },
                linhas: [
                    resumo.rotina.proximoEvHoje
                        ? `Próx: ${resumo.rotina.proximoEvHoje.hora_inicio || 'Hoje'} • ${resumo.rotina.proximoEvHoje.titulo}`
                        : 'Sem blocos pendentes hoje',
                    `${resumo.rotina.todosPendentes.length} tarefa(s) no To-Do da semana`
                ],
                acoes: [
                    { label: '+ Tarefa', onClick: () => setModalRapido('tarefa'), destaque: true },
                    ...(resumo.rotina.todosPendentes.length > 0
                        ? [{ label: '✓ Próx.', onClick: concluirPrimeiroTodo }]
                        : [])
                ]
            },
            financas: {
                id: 'financas',
                nome: 'Finanças',
                icone: 'wallet',
                arte: artes.financas,
                badge: resumo.financas.fixosPendentesQtd > 0
                    ? { txt: `${resumo.financas.fixosPendentesQtd} FIXO(S)`, bg: palette.warnBg, cor: palette.warn }
                    : { txt: 'CONTAS OK', bg: palette.okBg, cor: palette.ok },
                donut: {
                    pct: resumo.financas.totalGanhos > 0
                        ? Math.min(100, Math.round((resumo.financas.totalGasto / resumo.financas.totalGanhos) * 100))
                        : 100,
                    cor: palette.finVar,
                    valorCentro: `R$${Math.round(resumo.financas.totalGasto)}`,
                    subCentro: resumo.financas.totalGanhos > 0 ? `de R$${Math.round(resumo.financas.totalGanhos)}` : 'gasto total',
                    segmentos: finSegmentos
                },
                linhas: [
                    resumo.financas.totalGanhos > 0
                        ? `Livre: R$ ${dinheiro(resumo.financas.saldoLivre)}`
                        : `Ganhos no período: R$ ${dinheiro(resumo.financas.totalGanhos)}`,
                    resumo.financas.proxFixo
                        ? `Próx. conta: ${resumo.financas.proxFixo.nome} (dia ${resumo.financas.proxFixo.dia_vencimento})`
                        : 'Todas as contas fixas pagas'
                ],
                acoes: [
                    { label: '+ Gasto', onClick: () => setModalRapido('gasto'), destaque: true }
                ]
            },
            estudos: {
                id: 'estudos',
                nome: 'Estudos',
                icone: 'graduation-cap',
                arte: artes.estudos,
                badge: resumo.estudos.pct >= 100
                    ? { txt: 'META BATIDA', bg: palette.okBg, cor: palette.ok }
                    : { txt: `${resumo.estudos.pct}% META`, bg: palette.warnBg, cor: palette.warn },
                donut: {
                    pct: resumo.estudos.pct,
                    cor: palette.anelEstudos,
                    valorCentro: formatarMinutos(resumo.estudos.minFeitos),
                    subCentro: `meta ${formatarMinutos(resumo.estudos.metaMin)}`
                },
                linhas: [
                    timerEstudo && timerEstudo.rodando
                        ? `Timer ativo: ${timerEstudo.materia_nome || 'Estudo'}`
                        : `Feito: ${formatarMinutos(resumo.estudos.minFeitos)} no período`,
                    resumo.estudos.proxCompromisso
                        ? `Próx: ${resumo.estudos.proxCompromisso.titulo || resumo.estudos.proxCompromisso.tipo} (${formatarDataCurtaBR(resumo.estudos.proxCompromisso.data)})`
                        : 'Sem provas próximas'
                ],
                acoes: [
                    { label: '▶ Estudar', onClick: () => onAbrirModulo('estudos', 'painel', 'timer'), destaque: true }
                ]
            },
            treinos: {
                id: 'treinos',
                nome: 'Treinos',
                icone: 'dumbbell',
                arte: artes.treinos,
                badge: resumo.treinos.pct >= 100
                    ? { txt: 'META BATIDA', bg: palette.okBg, cor: palette.ok }
                    : { txt: `${resumo.treinos.feitos}/${resumo.treinos.meta}`, bg: palette.okBg, cor: palette.ok },
                donut: {
                    pct: resumo.treinos.pct,
                    cor: palette.anelTreinos,
                    valorCentro: `${resumo.treinos.feitos}/${resumo.treinos.meta}`,
                    subCentro: periodo === 'mes' ? 'no mês' : 'na semana'
                },
                linhas: [
                    resumo.treinos.ultimoTreino
                        ? `Último: ${resumo.treinos.ultimoTreino.titulo || resumo.treinos.ultimoTreino.rotina_nome || 'Treino'}`
                        : 'Nenhuma sessão registrada',
                    resumo.treinos.diasSemTreinar !== null
                        ? (resumo.treinos.diasSemTreinar === 0 ? 'Treinou hoje!' : `Há ${resumo.treinos.diasSemTreinar} dia(s)`)
                        : 'Comece sua primeira ficha'
                ],
                acoes: [
                    { label: '▶ Treinar', onClick: () => onAbrirModulo('treinos', 'ao_vivo'), destaque: true }
                ]
            },
            dieta: {
                id: 'dieta',
                nome: 'Dieta & Hidratação',
                icone: 'utensils',
                arte: artes.dieta,
                badge: resumo.dieta.pctAgua >= 100
                    ? { txt: 'ÁGUA OK', bg: palette.okBg, cor: palette.ok }
                    : { txt: `${resumo.dieta.pctAgua}% ÁGUA`, bg: palette.warnBg, cor: palette.warn },
                donut: {
                    pct: resumo.dieta.pctKcal,
                    cor: resumo.dieta.kcal > resumo.dieta.metaKcal ? palette.danger : palette.anelTreinos,
                    valorCentro: `${resumo.dieta.kcal}`,
                    subCentro: `/${resumo.dieta.metaKcal} kcal`
                },
                linhas: [
                    `Água: ${resumo.dieta.agua} / ${resumo.dieta.metaAgua} ml (${resumo.dieta.pctAgua}%)`,
                    `Calorias: ${resumo.dieta.kcal} / ${resumo.dieta.metaKcal} kcal · ${resumo.dieta.refeicoesQtd} refeição(ões)`
                ],
                acoes: [
                    { label: '💧 +250ml', onClick: adicionarAguaRapido, destaque: true },
                    { label: 'Cardápio', onClick: () => onAbrirModulo('dieta', 'cardapio') }
                ]
            },
            compras: {
                id: 'compras',
                nome: 'Compras & Estoque',
                icone: 'shopping-bag',
                arte: artes.compras,
                badge: resumo.compras.vencendoQtd > 0
                    ? { txt: `${resumo.compras.vencendoQtd} VENCENDO`, bg: palette.dangerBg, cor: palette.danger }
                    : { txt: 'ESTOQUE OK', bg: palette.okBg, cor: palette.ok },
                donut: {
                    pct: resumo.compras.pctEstoqueOk,
                    cor: resumo.compras.vencendoQtd > 0 ? palette.danger : palette.ok,
                    valorCentro: `${resumo.compras.pctEstoqueOk}%`,
                    subCentro: 'estoque ok'
                },
                linhas: [
                    `${resumo.compras.itensListaQtd} item(ns) na lista de compras`,
                    `Mercado: R$ ${dinheiro(resumo.compras.totalMercado)}`
                ],
                acoes: [
                    { label: '+ Item', onClick: () => setModalRapido('compra'), destaque: true }
                ]
            },
            casa: {
                id: 'casa',
                nome: 'Casa',
                icone: 'home',
                arte: artes.casa,
                badge: resumo.casa.atrasadasQtd > 0
                    ? { txt: `${resumo.casa.atrasadasQtd} ATRASADA(S)`, bg: palette.dangerBg, cor: palette.danger }
                    : { txt: 'TUDO EM DIA', bg: palette.okBg, cor: palette.ok },
                donut: {
                    pct: resumo.casa.pctCasaOk,
                    cor: resumo.casa.atrasadasQtd > 0 ? palette.warn : palette.ok,
                    valorCentro: `${resumo.casa.pctCasaOk}%`,
                    subCentro: 'em dia'
                },
                linhas: [
                    resumo.casa.tarefaMaisUrgente
                        ? `Próx: ${resumo.casa.tarefaMaisUrgente.nome}`
                        : 'Sem tarefas cadastradas',
                    `${resumo.casa.casaComprasPendentes} item(ns) em compras da casa`
                ],
                acoes: [
                    { label: '✓ Fazer', onClick: concluirTarefaCasaUrgente, destaque: true }
                ]
            },
            lazer: {
                id: 'lazer',
                nome: 'Lazer & Social',
                icone: 'sparkles',
                arte: artes.lazer,
                badge: resumo.lazer.gameplayHojeFeito
                    ? { txt: 'JOGOU HOJE', bg: palette.okBg, cor: palette.ok }
                    : { txt: `${resumo.lazer.rolesMes} ROLÊS/MÊS`, bg: palette.warnBg, cor: palette.warn },
                donut: {
                    pct: resumo.lazer.pctLazer,
                    cor: palette.anelEstudos,
                    valorCentro: `${resumo.lazer.pctLazer}%`,
                    subCentro: 'metas mês'
                },
                linhas: [
                    resumo.lazer.proxRole
                        ? `Rolê: ${resumo.lazer.proxRole.titulo}`
                        : (resumo.lazer.proxEventoGyn ? `Gyn: ${resumo.lazer.proxEventoGyn.titulo}` : `${resumo.lazer.msgsSem} contato(s) na semana`),
                    resumo.lazer.midiaEmAndamento
                        ? `Vendo/Lendo: ${resumo.lazer.midiaEmAndamento.titulo}`
                        : `${resumo.lazer.gameplayMes} dia(s) de jogo no mês`
                ],
                acoes: [
                    { label: resumo.lazer.gameplayHojeFeito ? '✓ Jogado' : '🎮 Hoje', onClick: alternarGameplayHoje, destaque: true },
                    { label: 'Eventos', onClick: () => onAbrirModulo('lazer', 'eventos') }
                ]
            }
        };

        return (
            <div className="inicio-scope max-w-6xl mx-auto px-4 md:px-7 py-4 space-y-5">
                {/* ==================== HERO PULSO DO DIA ==================== */}
                <section className="inicio-hero p-5 sm:p-6">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                        {/* Esquerda: Arte principal + Saudação + Controles */}
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 flex-1 min-w-0">
                            <div className="inicio-hero-art w-24 h-24 sm:w-28 sm:h-28 shrink-0 overflow-hidden">
                                <img src={artes.hero} alt="Central" className="w-full h-full object-cover" />
                            </div>
                            <div className="min-w-0 flex-1 space-y-2">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="inicio-kicker text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5">
                                        Painel Central
                                    </span>
                                    <span className="text-xs font-semibold capitalize" style={{ color: palette.muted }}>
                                        {formatarDataExtenso()}
                                    </span>
                                </div>
                                <h1 className="inicio-title text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                                    {saudacaoPorHora()}, {membro.nome}!
                                </h1>
                                <p className="text-xs sm:text-sm font-medium" style={{ color: palette.muted }}>
                                    {fraseHero}
                                </p>

                                {/* Seletor de Período + Organizar + Sair */}
                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                    <div className="inicio-segmented inline-flex p-1 gap-1">
                                        {[
                                            { id: 'hoje', label: 'Hoje' },
                                            { id: 'semana', label: 'Semana' },
                                            { id: 'mes', label: 'Mês' }
                                        ].map((p) => (
                                            <button
                                                key={p.id}
                                                type="button"
                                                onClick={() => setPeriodo(p.id)}
                                                className={`inicio-seg-btn px-3 py-1 text-xs font-bold transition ${periodo === p.id ? 'ativo' : ''}`}
                                            >
                                                {p.label}
                                            </button>
                                        ))}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => setOrganizando((v) => !v)}
                                        className={`inicio-btn px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 ${organizando ? 'ativo' : ''}`}
                                        title="Reordenar cards"
                                    >
                                        <Icon name="sliders" className="w-3.5 h-3.5" />
                                        <span>{organizando ? 'Concluir ordem' : 'Organizar'}</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={sair}
                                        className="inicio-btn px-2.5 py-1.5 text-xs font-bold flex items-center gap-1"
                                        title="Sair da conta"
                                    >
                                        <Icon name="log-out" className="w-3.5 h-3.5" />
                                    </button>
                                </div>

                                {(timerEstudo || descansoTreino) && (
                                    <div className="flex flex-wrap gap-2 pt-1">
                                        {timerEstudo && (
                                            <button
                                                type="button"
                                                onClick={() => onAbrirModulo('estudos', 'painel')}
                                                className="inicio-chip px-2.5 py-1 text-[11px] font-bold flex items-center gap-1.5"
                                            >
                                                <Icon name="clock" className="w-3.5 h-3.5" />
                                                <span>Estudo {timerEstudo.rodando ? 'rodando' : 'pausado'}: {timerEstudo.materia_nome || 'Geral'}</span>
                                            </button>
                                        )}
                                        {descansoTreino && !descansoTreino.notificado && (
                                            <button
                                                type="button"
                                                onClick={() => onAbrirModulo('treinos', 'ao_vivo')}
                                                className="inicio-chip px-2.5 py-1 text-[11px] font-bold flex items-center gap-1.5"
                                            >
                                                <Icon name="dumbbell" className="w-3.5 h-3.5" />
                                                <span>Descanso ativo: {descansoTreino.exercicio || 'Treino'}</span>
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Direita: 3 Anéis Concêntricos */}
                        <div className="shrink-0">
                            <AneisConcentricosHero
                                aneis={aneisHero}
                                palette={palette}
                                onAbrir={(mod) => onAbrirModulo(mod)}
                            />
                        </div>
                    </div>
                </section>

                {/* ==================== FAIXA ATENÇÃO AGORA ==================== */}
                {resumo.alertas.length > 0 && (
                    <section className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider shrink-0" style={{ color: palette.muted }}>
                            Atenção agora:
                        </span>
                        {resumo.alertas.map((al) => {
                            const bg = al.tipo === 'danger' ? palette.dangerBg : (al.tipo === 'warn' ? palette.warnBg : palette.okBg);
                            const cor = al.tipo === 'danger' ? palette.danger : (al.tipo === 'warn' ? palette.warn : palette.ok);
                            return (
                                <button
                                    key={al.id}
                                    type="button"
                                    onClick={() => onAbrirModulo(al.modulo, al.subAba)}
                                    style={{ background: bg, color: cor }}
                                    className="inicio-alert-pill shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold transition hover:scale-[1.02]"
                                >
                                    <Icon name={al.icone} className="w-3.5 h-3.5" />
                                    <span>{al.texto}</span>
                                    <Icon name="arrow-right" className="w-3 h-3 opacity-75" />
                                </button>
                            );
                        })}
                    </section>
                )}

                {/* ==================== BENTO GRID DOS 8 MÓDULOS ==================== */}
                <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
                    {ordemCards.map((id, idx) => {
                        const card = cardsMap[id];
                        if (!card) return null;
                        const spanClass = 'lg:col-span-3';
                        const capaAltura = 'h-24';

                        return (
                            <div
                                key={card.id}
                                onClick={() => !organizando && onAbrirModulo(card.id)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                    if (!organizando && (e.key === 'Enter' || e.key === ' ')) {
                                        e.preventDefault();
                                        onAbrirModulo(card.id);
                                    }
                                }}
                                className={`inicio-card ${spanClass} overflow-hidden flex flex-col justify-between cursor-pointer group transition-transform duration-200 hover:-translate-y-0.5`}
                            >
                                {/* Capa com arte do módulo */}
                                <div className={`relative ${capaAltura} w-full overflow-hidden ${card.id === 'dieta' ? 'bg-gradient-to-br from-emerald-50 to-lime-100' : ''}`}>
                                    <img
                                        src={card.arte}
                                        alt={card.nome}
                                        className={`w-full h-full ${card.id === 'dieta' ? 'object-contain p-1.5' : 'object-cover'} transition-transform duration-500 group-hover:scale-105`}
                                    />
                                    <div
                                        className="absolute inset-0"
                                        style={{
                                            background: 'linear-gradient(180deg, rgba(15,23,42,0.12) 0%, rgba(15,23,42,0.78) 100%)'
                                        }}
                                    />
                                    <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                                        {organizando ? (
                                            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                                                <button
                                                    type="button"
                                                    disabled={idx === 0}
                                                    onClick={() => moverCardOrdem(card.id, -1)}
                                                    className="w-7 h-7 rounded-lg bg-white/90 text-slate-900 font-bold text-xs flex items-center justify-center disabled:opacity-40"
                                                    title="Mover antes"
                                                >
                                                    <Icon name="chevron-left" className="w-4 h-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={idx === ordemCards.length - 1}
                                                    onClick={() => moverCardOrdem(card.id, 1)}
                                                    className="w-7 h-7 rounded-lg bg-white/90 text-slate-900 font-bold text-xs flex items-center justify-center disabled:opacity-40"
                                                    title="Mover depois"
                                                >
                                                    <Icon name="chevron-right" className="w-4 h-4" />
                                                </button>
                                            </div>
                                        ) : (
                                            <span
                                                style={{ background: card.badge.bg, color: card.badge.cor }}
                                                className="inicio-badge text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5"
                                            >
                                                {card.badge.txt}
                                            </span>
                                        )}
                                    </div>
                                    <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between text-white">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <Icon name={card.icone} className="w-4 h-4 shrink-0" />
                                            <h2 className="inicio-title text-base sm:text-lg font-extrabold truncate leading-none">
                                                {card.nome}
                                            </h2>
                                        </div>
                                        <Icon name="arrow-right" className="w-4 h-4 opacity-80 group-hover:translate-x-0.5 transition-transform shrink-0" />
                                    </div>
                                </div>

                                {/* Corpo: Gráfico redondo + 2 linhas concisas */}
                                <div className="p-3.5 sm:p-4 flex items-center gap-3.5 flex-1">
                                    <DonutCircular
                                        pct={card.donut.pct}
                                        cor={card.donut.cor}
                                        valorCentro={card.donut.valorCentro}
                                        subCentro={card.donut.subCentro}
                                        segmentos={card.donut.segmentos}
                                        palette={palette}
                                    />
                                    <div className="min-w-0 flex-1 space-y-1.5">
                                        {card.linhas.map((ln, lIdx) => (
                                            <p
                                                key={lIdx}
                                                className={`text-xs leading-snug line-clamp-2 ${lIdx === 0 ? 'font-bold' : 'font-medium'}`}
                                                style={{ color: lIdx === 0 ? palette.ink : palette.muted }}
                                            >
                                                {ln}
                                            </p>
                                        ))}
                                    </div>
                                </div>

                                {/* Rodapé: Ações rápidas */}
                                <div
                                    className="px-3.5 pb-3.5 pt-0 flex items-center justify-between gap-2"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: palette.muted }}>
                                        Abrir módulo
                                    </span>
                                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                                        {card.acoes.map((ac, aIdx) => (
                                            <button
                                                key={aIdx}
                                                type="button"
                                                onClick={ac.onClick}
                                                className={`inicio-action-btn px-2.5 py-1 text-[11px] font-bold transition ${ac.destaque ? 'destaque' : ''}`}
                                            >
                                                {ac.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </section>

                {/* ==================== MINI-MODAIS DE AÇÃO RÁPIDA ==================== */}
                {modalRapido === 'gasto' && (
                    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setModalRapido(null)}>
                        <form onSubmit={salvarGastoRapido} onClick={(e) => e.stopPropagation()} className="inicio-modal w-full max-w-sm p-5 space-y-3.5">
                            <div className="flex items-center justify-between">
                                <h3 className="inicio-title text-lg font-extrabold">Lançar Gasto Rápido</h3>
                                <button type="button" onClick={() => setModalRapido(null)} className="text-sm font-bold px-2 py-1">✕</button>
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold uppercase mb-1">Valor (R$)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    required
                                    autoFocus
                                    value={gastoValor}
                                    onChange={(e) => setGastoValor(e.target.value)}
                                    placeholder="0,00"
                                    className="w-full px-3 py-2 rounded-xl text-sm font-bold"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold uppercase mb-1">Categoria</label>
                                <select value={gastoCat} onChange={(e) => setGastoCat(e.target.value)} className="w-full px-3 py-2 rounded-xl text-sm font-semibold">
                                    <option value="delivery">Delivery</option>
                                    <option value="mercado">Mercado</option>
                                    <option value="transporte">Transporte</option>
                                    <option value="lazer">Lazer</option>
                                    <option value="saude">Saúde</option>
                                    <option value="outros">Outros</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold uppercase mb-1">Descrição (opcional)</label>
                                <input
                                    type="text"
                                    value={gastoDesc}
                                    onChange={(e) => setGastoDesc(e.target.value)}
                                    placeholder="Ex: Almoço, Uber..."
                                    className="w-full px-3 py-2 rounded-xl text-sm"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-1">
                                <button type="button" onClick={() => setModalRapido(null)} className="inicio-btn px-3.5 py-2 text-xs font-bold">Cancelar</button>
                                <button type="submit" className="inicio-action-btn destaque px-4 py-2 text-xs font-bold">Salvar Gasto</button>
                            </div>
                        </form>
                    </div>
                )}

                {modalRapido === 'compra' && (
                    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setModalRapido(null)}>
                        <form onSubmit={salvarItemCompraRapido} onClick={(e) => e.stopPropagation()} className="inicio-modal w-full max-w-sm p-5 space-y-3.5">
                            <div className="flex items-center justify-between">
                                <h3 className="inicio-title text-lg font-extrabold">Adicionar na Lista de Compras</h3>
                                <button type="button" onClick={() => setModalRapido(null)} className="text-sm font-bold px-2 py-1">✕</button>
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold uppercase mb-1">Item</label>
                                <input
                                    type="text"
                                    required
                                    autoFocus
                                    value={compraNome}
                                    onChange={(e) => setCompraNome(e.target.value)}
                                    placeholder="Ex: Café, Leite, Arroz..."
                                    className="w-full px-3 py-2 rounded-xl text-sm font-semibold"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold uppercase mb-1">Quantidade</label>
                                <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={compraQtd}
                                    onChange={(e) => setCompraQtd(e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl text-sm font-bold"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-1">
                                <button type="button" onClick={() => setModalRapido(null)} className="inicio-btn px-3.5 py-2 text-xs font-bold">Cancelar</button>
                                <button type="submit" className="inicio-action-btn destaque px-4 py-2 text-xs font-bold">Adicionar Item</button>
                            </div>
                        </form>
                    </div>
                )}

                {modalRapido === 'tarefa' && (
                    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setModalRapido(null)}>
                        <form onSubmit={salvarTarefaRapida} onClick={(e) => e.stopPropagation()} className="inicio-modal w-full max-w-sm p-5 space-y-3.5">
                            <div className="flex items-center justify-between">
                                <h3 className="inicio-title text-lg font-extrabold">Nova Tarefa Rápida (Rotina)</h3>
                                <button type="button" onClick={() => setModalRapido(null)} className="text-sm font-bold px-2 py-1">✕</button>
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold uppercase mb-1">Título</label>
                                <input
                                    type="text"
                                    required
                                    autoFocus
                                    value={tarefaTitulo}
                                    onChange={(e) => setTarefaTitulo(e.target.value)}
                                    placeholder="Ex: Responder e-mails, Pagar boleto..."
                                    className="w-full px-3 py-2 rounded-xl text-sm font-semibold"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-[11px] font-bold uppercase mb-1">Duração (min)</label>
                                    <input
                                        type="number"
                                        min="5"
                                        step="5"
                                        value={tarefaDuracao}
                                        onChange={(e) => setTarefaDuracao(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl text-sm font-bold"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold uppercase mb-1">Prioridade</label>
                                    <select value={tarefaPrio} onChange={(e) => setTarefaPrio(e.target.value)} className="w-full px-3 py-2 rounded-xl text-sm font-semibold">
                                        <option value="alta">Alta</option>
                                        <option value="media">Média</option>
                                        <option value="baixa">Baixa</option>
                                    </select>
                                </div>
                            </div>
                            <div className="flex justify-end gap-2 pt-1">
                                <button type="button" onClick={() => setModalRapido(null)} className="inicio-btn px-3.5 py-2 text-xs font-bold">Cancelar</button>
                                <button type="submit" className="inicio-action-btn destaque px-4 py-2 text-xs font-bold">Salvar Tarefa</button>
                            </div>
                        </form>
                    </div>
                )}
            </div>
        );
    }

    window.ModuloInicio = ModuloInicio;
})();
