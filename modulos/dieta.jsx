(function () {
    const { useState, useEffect, useMemo, useRef } = React;
    const {
        CB, Icon, NavBtn, DesktopNavBtn,
        fmtLocal, hojeISO, normalizar, comprimirImagem, calcularDiasParaVencer, chamarGeminiJSON
    } = window;

    // ==================== CONSTANTES ====================
    const MASCOTE_SRC = 'art/mascote-dieta.png';
    const MASCOTE_NOME = 'Nutri';

    const TIPOS_REFEICAO = [
        { id: 'cafe', label: 'Café da manhã', curto: 'Café', icone: '☕' },
        { id: 'almoco', label: 'Almoço', curto: 'Almoço', icone: '🍛' },
        { id: 'lanche', label: 'Lanche', curto: 'Lanche', icone: '🥪' },
        { id: 'jantar', label: 'Jantar', curto: 'Jantar', icone: '🍲' }
    ];
    const TIPO_MAP = TIPOS_REFEICAO.reduce((acc, t) => { acc[t.id] = t; return acc; }, {});

    const DIAS_SEMANA = [
        { id: 'seg', label: 'Seg' }, { id: 'ter', label: 'Ter' }, { id: 'qua', label: 'Qua' },
        { id: 'qui', label: 'Qui' }, { id: 'sex', label: 'Sex' }, { id: 'sab', label: 'Sáb' }, { id: 'dom', label: 'Dom' }
    ];
    const DIA_POR_GETDAY = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];

    const OBJETIVOS = [
        { id: 'emagrecer', label: 'Emagrecer' },
        { id: 'manter', label: 'Manter' },
        { id: 'ganhar', label: 'Ganhar massa' }
    ];

    const CONFIG_PADRAO = {
        agua_meta_ml: 2500,
        kcal_meta: 2000,
        proteina_meta: 120,
        carbo_meta: 220,
        gordura_meta: 65,
        peso_kg: '',
        objetivo: 'manter',
        restricoes: '',
        bonus_treino_ativo: false,
        bonus_kcal: 300,
        bonus_agua_ml: 500,
        lembrete_agua_ativo: true,
        lembrete_agua_intervalo_h: 3,
        lembrete_agua_inicio_h: 8,
        lembrete_agua_fim_h: 22
    };

    const FRASES_FOTO = [
        'Identificando ingredientes...',
        'Estimando porções...',
        'Calculando calorias e macros...',
        'Hmm, isso parece gostoso...'
    ];
    const FRASES_TEXTO = [
        'Lendo o que você comeu...',
        'Estimando porções...',
        'Calculando calorias e macros...'
    ];
    const FRASES_DESPENSA = [
        'Abrindo a despensa...',
        'Conferindo validades...',
        'Combinando ingredientes...',
        'Montando receitas pra você...'
    ];

    // ==================== HELPERS ====================
    const novoId = (p = 'id') => `${p}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const num = (v) => { const n = Number(String(v === undefined || v === null ? '' : v).replace(',', '.')); return isFinite(n) ? n : 0; };
    const r0 = (v) => Math.round(num(v));
    const r1 = (v) => Math.round(num(v) * 10) / 10;
    const horaAgora = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
    const tipoPorHora = () => {
        const h = new Date().getHours();
        if (h < 10) return 'cafe';
        if (h < 15) return 'almoco';
        if (h < 18) return 'lanche';
        return 'jantar';
    };
    const parseISO = (iso) => { const [y, m, d] = String(iso || '').split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
    const deslocarData = (iso, delta) => { const d = parseISO(iso); d.setDate(d.getDate() + delta); return fmtLocal(d); };
    const rotuloData = (iso) => {
        const hoje = hojeISO();
        if (iso === hoje) return 'Hoje';
        if (iso === deslocarData(hoje, -1)) return 'Ontem';
        if (iso === deslocarData(hoje, 1)) return 'Amanhã';
        return parseISO(iso).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
    };

    const normalizarItemIA = (raw) => {
        const gramas = Math.max(1, r0(raw && raw.gramas) || 100);
        return {
            id: novoId('it'),
            nome: String((raw && raw.nome) || 'Alimento').trim(),
            gramas,
            gramas_base: gramas,
            gramas_ia: gramas,
            kcal_base: Math.max(0, num(raw && raw.kcal)),
            p_base: Math.max(0, num(raw && raw.proteina)),
            c_base: Math.max(0, num(raw && raw.carbo)),
            g_base: Math.max(0, num(raw && raw.gordura))
        };
    };

    const calcItem = (it) => {
        const base = num(it.gramas_base) || 1;
        const f = num(it.gramas) / base;
        return {
            kcal: num(it.kcal_base) * f,
            p: num(it.p_base) * f,
            c: num(it.c_base) * f,
            g: num(it.g_base) * f
        };
    };

    const totaisItens = (itens) => (itens || []).reduce((acc, it) => {
        const v = calcItem(it);
        acc.kcal += v.kcal; acc.p += v.p; acc.c += v.c; acc.g += v.g;
        return acc;
    }, { kcal: 0, p: 0, c: 0, g: 0 });

    const totaisRefeicao = (ref) => {
        if (ref && Array.isArray(ref.itens) && ref.itens.length) return totaisItens(ref.itens);
        return { kcal: num(ref && ref.kcal), p: num(ref && ref.p), c: num(ref && ref.c), g: num(ref && ref.g) };
    };

    const totaisDia = (dia) => {
        const refs = (dia && dia.refeicoes) || [];
        const t = refs.reduce((acc, r) => {
            const v = totaisRefeicao(r);
            acc.kcal += v.kcal; acc.p += v.p; acc.c += v.c; acc.g += v.g;
            return acc;
        }, { kcal: 0, p: 0, c: 0, g: 0 });
        t.agua = ((dia && dia.agua) || []).reduce((a, x) => a + num(x.ml), 0);
        return t;
    };

    const temGeminiKey = () => { try { return Boolean((localStorage.getItem('gemini_api_key') || '').trim()); } catch (e) { return false; } };

    // ==================== NOTIFICAÇÕES DE HIDRATAÇÃO ====================
    const statusPermissaoNotif = () => {
        if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
        return Notification.permission; // 'default' | 'granted' | 'denied'
    };

    const pedirPermissaoNotif = async () => {
        if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
        if (Notification.permission === 'granted') return 'granted';
        if (Notification.permission === 'denied') return 'denied';
        try { return await Notification.requestPermission(); } catch (e) { return 'denied'; }
    };

    const dispararNotificacaoAgua = async (titulo, corpo) => {
        if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') return false;
        try {
            if ('serviceWorker' in navigator) {
                const reg = await navigator.serviceWorker.ready;
                if (reg && reg.active) {
                    reg.active.postMessage({ type: 'SHOW_WATER_REMINDER', title: titulo, body: corpo });
                    return true;
                }
            }
        } catch (e) {}
        try {
            new Notification(titulo, { body: corpo, icon: './art/mascote-dieta.png', badge: './icon.svg', tag: 'lembrete-agua' });
            return true;
        } catch (e) { return false; }
    };

    const calcularStatusLembreteAgua = (diaHoje, cfg, bonusTreino = false, agora = new Date()) => {
        const c = { ...CONFIG_PADRAO, ...(cfg || {}) };
        const ativo = c.lembrete_agua_ativo !== false;
        const intervaloH = Math.max(1, Math.min(12, num(c.lembrete_agua_intervalo_h) || 3));
        const inicioH = Math.max(0, Math.min(23, c.lembrete_agua_inicio_h === undefined ? 8 : num(c.lembrete_agua_inicio_h)));
        const fimH = Math.max(inicioH + 1, Math.min(24, c.lembrete_agua_fim_h === undefined ? 22 : num(c.lembrete_agua_fim_h)));
        const horaAtual = agora.getHours() + agora.getMinutes() / 60;
        const dentroJanela = horaAtual >= inicioH && horaAtual < fimH;
        const meta = Math.max(1, num(c.agua_meta_ml || 2500) + (bonusTreino ? num(c.bonus_agua_ml || 0) : 0));
        const regs = (diaHoje && Array.isArray(diaHoje.agua)) ? diaHoje.agua : [];
        const agua = regs.reduce((a, x) => a + num(x.ml), 0);
        const faltamMl = Math.max(0, Math.round(meta - agua));

        let refMs = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate(), Math.floor(inicioH), 0, 0).getTime();
        if (regs.length > 0) {
            const ult = regs[regs.length - 1];
            if (ult && ult.ts) {
                refMs = Number(ult.ts);
            } else if (ult && ult.hora) {
                const [hh, mm] = String(ult.hora).split(':').map(Number);
                if (isFinite(hh) && isFinite(mm)) {
                    refMs = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate(), hh, mm, 0).getTime();
                }
            }
        }
        const minutosDesdeUltima = Math.max(0, Math.floor((agora.getTime() - refMs) / 60000));
        const intervaloMin = intervaloH * 60;
        const deveNotificar = ativo && dentroJanela && faltamMl > 0 && minutosDesdeUltima >= intervaloMin;
        return { ativo, dentroJanela, faltamMl, agua: Math.round(agua), meta: Math.round(meta), minutosDesdeUltima, intervaloH, intervaloMin, inicioH, fimH, deveNotificar };
    };

    const PROMPT_NUTRI = `Você é um nutricionista brasileiro especialista em estimar porções e composição nutricional (use como referência a Tabela TACO/TBCA).
Identifique CADA alimento separadamente (ex: arroz, feijão, frango grelhado, salada, molho, óleo visível).
Para cada item estime a porção em gramas e os valores nutricionais PARA AQUELA PORÇÃO.
Responda SOMENTE com JSON no formato:
{"titulo_sugerido": "nome curto da refeição", "tipo_sugerido": "cafe|almoco|lanche|jantar", "itens": [{"nome": "Arroz branco", "gramas": 150, "kcal": 190, "proteina": 3.8, "carbo": 42, "gordura": 0.4}]}
Nomes em português, números sem unidade.`;

    // ==================== CSS DO MÓDULO ====================
    const DIETA_CSS = `
    .dieta-scope { --d-agua: #3b82f6; --d-agua-2: #60a5fa; --d-kcal: #a8d10f; --d-p: #e11d48; --d-c: #d97706; --d-g: #467573; --d-trilho: rgba(148,163,184,.25); }
    body.tema-comic .dieta-scope { --d-agua: #00D8FF; --d-agua-2: #7dd3fc; --d-kcal: #F5B800; --d-p: #FF4D2E; --d-c: #C084FC; --d-g: #4ADE80; --d-trilho: rgba(21,19,15,.18); }
    body.tema-aventura .dieta-scope { --d-agua: #29A8DF; --d-agua-2: #7cc8ec; --d-kcal: #6BCB77; --d-p: #FF7EB6; --d-c: #F7C631; --d-g: #CDBCF5; --d-trilho: rgba(31,58,95,.13); }
    @keyframes dieta-flutuar { 0%,100% { transform: translateY(0) rotate(-2deg); } 50% { transform: translateY(-8px) rotate(2deg); } }
    @keyframes dieta-pulso { 0%,100% { transform: scale(1); } 50% { transform: scale(1.06); } }
    @keyframes dieta-festa { 0%,100% { transform: translateY(0) rotate(0); } 25% { transform: translateY(-12px) rotate(-7deg); } 75% { transform: translateY(-12px) rotate(7deg); } }
    @keyframes dieta-scan { 0% { top: -20%; } 100% { top: 100%; } }
    @keyframes dieta-onda { from { transform: translateX(0); } to { transform: translateX(-50%); } }
    @keyframes dieta-brilho { 0%,100% { opacity: .25; } 50% { opacity: .7; } }
    @keyframes dieta-fade { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
    @keyframes dieta-lupa { 0%,100% { transform: translate(0,0) rotate(-10deg); } 25% { transform: translate(14px,-6px) rotate(5deg); } 50% { transform: translate(4px,10px) rotate(-5deg); } 75% { transform: translate(-10px,2px) rotate(8deg); } }
    .dieta-flutuar { animation: dieta-flutuar 2.6s ease-in-out infinite; }
    .dieta-pulso { animation: dieta-pulso 1.6s ease-in-out infinite; }
    .dieta-festa { animation: dieta-festa 1.1s ease-in-out infinite; }
    .dieta-fade { animation: dieta-fade .35s ease both; }
    .dieta-lupa { animation: dieta-lupa 2.4s ease-in-out infinite; }
    .dieta-scan-line { position: absolute; left: 0; right: 0; height: 22%; background: linear-gradient(180deg, transparent, rgba(197,240,30,.55), transparent); animation: dieta-scan 1.8s linear infinite; mix-blend-mode: screen; }
    .dieta-brilho { animation: dieta-brilho 1.8s ease-in-out infinite; }
    .dieta-copo { position: relative; width: 96px; height: 150px; border-radius: 10px 10px 30px 30px; border: 3px solid rgba(59,130,246,.35); background: rgba(255,255,255,.45); overflow: hidden; box-shadow: inset 0 0 0 4px rgba(255,255,255,.35); }
    .dieta-agua { position: absolute; left: 0; right: 0; bottom: 0; background: linear-gradient(180deg, var(--d-agua-2), var(--d-agua)); transition: height .8s cubic-bezier(.2,.8,.2,1); }
    .dieta-onda { position: absolute; top: -9px; left: 0; width: 200%; height: 12px; animation: dieta-onda 2.2s linear infinite; }
    body.tema-comic .dieta-copo { border: 3px solid #15130f; border-radius: 4px 4px 22px 22px; box-shadow: 3px 3px 0 #15130f; }
    body.tema-aventura .dieta-copo { border: 3px solid #1F3A5F; box-shadow: 3px 3px 0 #1F3A5F; }
    .dieta-modal-input { width: 100%; padding: .55rem .75rem; border-radius: .85rem; font-size: .8rem; background: #eef2f6; border: 1px solid rgba(148,163,184,.35); outline: none; }
    .dieta-modal-input:focus { box-shadow: 0 0 0 2px rgba(168,209,15,.55); }
    body.tema-comic .dieta-modal-input { background: #fbf6e6; border: 2px solid #15130f; border-radius: 4px; }
    body.tema-aventura .dieta-modal-input { background: #EBF7FF; border: 2px solid #1F3A5F; }
    .dieta-chip { display: inline-flex; align-items: center; gap: .25rem; padding: .3rem .7rem; border-radius: 999px; font-size: 11px; font-weight: 700; transition: transform .12s ease; }
    .dieta-chip:active { transform: scale(.96); }
    `;

    // ==================== COMPONENTES VISUAIS ====================
    function Mascote({ modo = 'flutuar', className = 'w-24 h-24', titulo }) {
        const [erro, setErro] = useState(false);
        const anim = modo === 'festa' ? 'dieta-festa' : modo === 'pulso' ? 'dieta-pulso' : modo === 'parado' ? '' : 'dieta-flutuar';
        if (erro) {
            return <div className={`${className} ${anim} flex items-center justify-center text-5xl select-none`} title={titulo || MASCOTE_NOME}>🐿️</div>;
        }
        return (
            <img
                src={MASCOTE_SRC}
                alt={titulo || MASCOTE_NOME}
                title={titulo || MASCOTE_NOME}
                onError={() => setErro(true)}
                draggable={false}
                className={`${className} ${anim} object-contain select-none pointer-events-none drop-shadow-[0_8px_12px_rgba(31,42,53,0.25)]`}
            />
        );
    }

    function MascoteLoading({ foto, frases, titulo }) {
        const [i, setI] = useState(0);
        useEffect(() => {
            const id = setInterval(() => setI((v) => (v + 1) % frases.length), 1700);
            return () => clearInterval(id);
        }, [frases]);
        return (
            <div className="fixed inset-0 z-[70] bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl w-full max-w-sm p-5 space-y-4 dieta-fade">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 text-center">{titulo || `${MASCOTE_NOME} está avaliando...`}</p>
                    {foto ? (
                        <div className="relative">
                            <div className="relative h-56 rounded-2xl overflow-hidden bg-slate-200">
                                <img src={foto} alt="Prato" className="w-full h-full object-cover" />
                                <div className="dieta-scan-line" />
                                <div className="absolute inset-0 border-2 border-white/40 rounded-2xl dieta-brilho" />
                                <div className="absolute top-2 left-2 w-6 h-6 border-t-4 border-l-4 border-lime-300 rounded-tl-lg" />
                                <div className="absolute top-2 right-2 w-6 h-6 border-t-4 border-r-4 border-lime-300 rounded-tr-lg" />
                                <div className="absolute bottom-2 left-2 w-6 h-6 border-b-4 border-l-4 border-lime-300 rounded-bl-lg" />
                                <div className="absolute bottom-2 right-2 w-6 h-6 border-b-4 border-r-4 border-lime-300 rounded-br-lg" />
                                <div className="absolute top-1/3 left-1/3 text-4xl dieta-lupa drop-shadow-lg">🔍</div>
                            </div>
                            <div className="absolute -bottom-6 -right-3">
                                <Mascote modo="flutuar" className="w-28 h-28" />
                            </div>
                        </div>
                    ) : (
                        <div className="relative flex justify-center py-4">
                            <Mascote modo="pulso" className="w-36 h-36" />
                            <div className="absolute top-6 right-16 text-3xl dieta-lupa">🔍</div>
                        </div>
                    )}
                    <div className="pt-4 text-center space-y-2">
                        <p key={i} className="text-sm font-bold text-slate-800 dieta-fade">{frases[i]}</p>
                        <div className="flex justify-center gap-1.5">
                            {frases.map((_, k) => (
                                <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? 'w-6 bg-lime-500' : 'w-1.5 bg-slate-300'}`} />
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    function AnelProgresso({ pct, size = 150, stroke = 14, cor = 'var(--d-kcal)', children }) {
        const raio = (size - stroke) / 2;
        const circ = 2 * Math.PI * raio;
        const p = Math.max(0, Math.min(1, (pct || 0) / 100));
        return (
            <div className="relative shrink-0" style={{ width: size, height: size }}>
                <svg width={size} height={size} className="-rotate-90">
                    <circle cx={size / 2} cy={size / 2} r={raio} fill="none" strokeWidth={stroke} style={{ stroke: 'var(--d-trilho)' }} />
                    <circle
                        cx={size / 2} cy={size / 2} r={raio} fill="none" strokeWidth={stroke} strokeLinecap="round"
                        strokeDasharray={circ} strokeDashoffset={circ * (1 - p)}
                        style={{ stroke: pct > 105 ? 'var(--d-p)' : cor, transition: 'stroke-dashoffset .8s cubic-bezier(.2,.8,.2,1)' }}
                    />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
            </div>
        );
    }

    function BarraMacro({ label, valor, meta, cor }) {
        const pct = meta > 0 ? Math.min(100, (valor / meta) * 100) : 0;
        return (
            <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-semibold">
                    <span className="text-slate-600">{label}</span>
                    <span className="text-slate-800 font-bold">{r0(valor)}<span className="text-slate-400 font-medium">/{r0(meta)}g</span></span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--d-trilho)' }}>
                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: cor }} />
                </div>
            </div>
        );
    }

    function CopoAgua({ pct }) {
        const h = Math.max(0, Math.min(100, pct || 0));
        return (
            <div className="dieta-copo shrink-0">
                <div className="dieta-agua" style={{ height: `${h}%` }}>
                    {h > 0 && h < 100 && (
                        <svg className="dieta-onda" viewBox="0 0 200 12" preserveAspectRatio="none">
                            <path d="M0 6 Q 12.5 0 25 6 T 50 6 T 75 6 T 100 6 T 125 6 T 150 6 T 175 6 T 200 6 V12 H0 Z" style={{ fill: 'var(--d-agua-2)' }} />
                        </svg>
                    )}
                </div>
                <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-sm font-extrabold text-slate-800 bg-white/70 px-1.5 rounded-md">{r0(pct)}%</span>
                </div>
            </div>
        );
    }

    function TotaisLinha({ t, className = '' }) {
        return (
            <div className={`flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] font-semibold text-slate-500 ${className}`}>
                <span className="text-slate-800 font-extrabold">{r0(t.kcal)} kcal</span>
                <span>P {r1(t.p)}g</span>
                <span>C {r1(t.c)}g</span>
                <span>G {r1(t.g)}g</span>
            </div>
        );
    }

    function ModalBase({ onClose, children, largura = 'max-w-lg' }) {
        return (
            <div className="fixed inset-0 z-[60] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
                <div
                    onClick={(e) => e.stopPropagation()}
                    className={`bg-white rounded-t-3xl sm:rounded-3xl w-full ${largura} max-h-[92vh] overflow-y-auto p-5 space-y-4 dieta-fade`}
                >
                    {children}
                </div>
            </div>
        );
    }

    // ==================== TELA DE REVISÃO INDIVIDUAL ====================
    function RevisaoRefeicao({ inicial, modo = 'refeicao', onConfirm, onCancel, mostrarToast }) {
        const [titulo, setTitulo] = useState(inicial.titulo || '');
        const [tipo, setTipo] = useState(inicial.tipo || tipoPorHora());
        const [hora, setHora] = useState(inicial.hora || horaAgora());
        const [itens, setItens] = useState(() => (inicial.itens || []).map((it) => ({ ...it, id: it.id || novoId('it') })));
        const [novo, setNovo] = useState(null);
        const [estimando, setEstimando] = useState(false);

        const total = useMemo(() => totaisItens(itens), [itens]);

        const atualizar = (id, patch) => setItens((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
        const setGramas = (it, g) => atualizar(it.id, { gramas: Math.max(0, Math.round(num(g))) });
        const remover = (id) => setItens((prev) => prev.filter((it) => it.id !== id));

        const adicionarNovo = () => {
            if (!novo || !novo.nome.trim()) return;
            const gramas = Math.max(1, r0(novo.gramas) || 1);
            setItens((prev) => [...prev, {
                id: novoId('it'), nome: novo.nome.trim(), gramas, gramas_base: gramas, gramas_ia: gramas,
                kcal_base: num(novo.kcal), p_base: num(novo.p), c_base: num(novo.c), g_base: num(novo.g)
            }]);
            setNovo(null);
        };

        const estimarNovo = async () => {
            if (!novo || !novo.nome.trim()) return;
            if (!temGeminiKey()) { mostrarToast('Configure a chave da Gemini para estimar com IA.', 'erro'); return; }
            setEstimando(true);
            try {
                const res = await chamarGeminiJSON(null, [{ text: `${PROMPT_NUTRI}\n\nItem único: "${novo.nome.trim()}"${num(novo.gramas) > 0 ? `, porção de ${r0(novo.gramas)}g` : ''}.` }], { temperature: 0.1 });
                const it = (res && Array.isArray(res.itens) && res.itens[0]) || null;
                if (!it) throw new Error('sem itens');
                setNovo((prev) => ({ ...prev, gramas: String(r0(it.gramas) || prev.gramas || 100), kcal: String(r0(it.kcal)), p: String(r1(it.proteina)), c: String(r1(it.carbo)), g: String(r1(it.gordura)) }));
            } catch (e) {
                console.warn(e);
                mostrarToast('Não consegui estimar esse item agora.', 'erro');
            } finally {
                setEstimando(false);
            }
        };

        const confirmar = () => {
            if (!itens.length) { mostrarToast('Adicione pelo menos um item.', 'erro'); return; }
            const t = totaisItens(itens);
            onConfirm({
                ...inicial,
                titulo: titulo.trim() || (itens[0] && itens[0].nome) || 'Refeição',
                tipo, hora,
                itens: itens.filter((it) => num(it.gramas) > 0 || num(it.kcal_base) > 0),
                kcal: r0(t.kcal), p: r1(t.p), c: r1(t.c), g: r1(t.g)
            });
        };

        return (
            <ModalBase onClose={onCancel} largura="max-w-2xl">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        {inicial.foto_thumb ? (
                            <img src={inicial.foto_thumb} alt="" className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-white" />
                        ) : (
                            <Mascote modo="parado" className="w-14 h-14 shrink-0" />
                        )}
                        <div className="min-w-0">
                            <h3 className="text-lg font-extrabold tracking-tight">{modo === 'favorito' ? 'Prato favorito' : 'Revisar refeição'}</h3>
                            <p className="text-[11px] text-slate-500">Ajuste a porção de cada item — os valores recalculam na hora.</p>
                        </div>
                    </div>
                    <button type="button" onClick={onCancel} className="p-1.5 neu-icon-btn rounded-xl"><Icon name="x" className="w-4 h-4" /></button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input className="dieta-modal-input sm:col-span-3" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Nome da refeição (ex: Almoço caseiro)" />
                    <select className="dieta-modal-input sm:col-span-2" value={tipo} onChange={(e) => setTipo(e.target.value)}>
                        {TIPOS_REFEICAO.map((t) => <option key={t.id} value={t.id}>{t.icone} {t.label}</option>)}
                    </select>
                    {modo !== 'favorito' && <input type="time" className="dieta-modal-input" value={hora} onChange={(e) => setHora(e.target.value)} />}
                </div>

                <div className="space-y-2.5">
                    {itens.length === 0 && (
                        <div className="text-center text-xs text-slate-500 py-4">Nenhum item ainda. Adicione abaixo.</div>
                    )}
                    {itens.map((it) => {
                        const v = calcItem(it);
                        const ia = num(it.gramas_ia) || num(it.gramas_base) || 100;
                        return (
                            <div key={it.id} className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3 space-y-2 dieta-fade">
                                <div className="flex items-center gap-2">
                                    <input
                                        className="flex-1 min-w-0 bg-transparent font-bold text-sm text-slate-800 outline-none border-b border-transparent focus:border-slate-300"
                                        value={it.nome}
                                        onChange={(e) => atualizar(it.id, { nome: e.target.value })}
                                    />
                                    <span className="text-sm font-extrabold text-slate-900 whitespace-nowrap">{r0(v.kcal)} kcal</span>
                                    <button type="button" onClick={() => remover(it.id)} className="p-1 text-rose-600 hover:bg-rose-50 rounded-lg" title="Remover item">
                                        <Icon name="trash-2" className="w-4 h-4" />
                                    </button>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <button type="button" onClick={() => setGramas(it, num(it.gramas) - 25)} className="dieta-chip neu-icon-btn">-25g</button>
                                    <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-white border border-slate-200">
                                        <input
                                            type="number" inputMode="numeric" min="0"
                                            className="w-14 text-center text-xs font-bold bg-transparent outline-none"
                                            value={it.gramas}
                                            onChange={(e) => setGramas(it, e.target.value)}
                                        />
                                        <span className="text-[10px] font-bold text-slate-400">g</span>
                                    </div>
                                    <button type="button" onClick={() => setGramas(it, num(it.gramas) + 25)} className="dieta-chip neu-icon-btn">+25g</button>
                                    <span className="w-px h-5 bg-slate-200 mx-1" />
                                    {[0.5, 1, 1.5].map((m) => {
                                        const alvo = Math.round(ia * m);
                                        const ativo = r0(it.gramas) === alvo;
                                        return (
                                            <button key={m} type="button" onClick={() => setGramas(it, alvo)} className={`dieta-chip ${ativo ? 'neu-pill-lime' : 'neu-icon-btn'}`}>
                                                {m}x
                                            </button>
                                        );
                                    })}
                                </div>
                                <div className="flex gap-3 text-[11px] font-semibold text-slate-500">
                                    <span style={{ color: 'var(--d-p)' }}>P {r1(v.p)}g</span>
                                    <span style={{ color: 'var(--d-c)' }}>C {r1(v.c)}g</span>
                                    <span style={{ color: 'var(--d-g)' }}>G {r1(v.g)}g</span>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {novo ? (
                    <div className="rounded-2xl border-2 border-dashed border-slate-300 p-3 space-y-2">
                        <div className="grid grid-cols-3 gap-2">
                            <input className="dieta-modal-input col-span-2" placeholder="Item (ex: Azeite)" value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} autoFocus />
                            <input className="dieta-modal-input" type="number" placeholder="g" value={novo.gramas} onChange={(e) => setNovo({ ...novo, gramas: e.target.value })} />
                            <input className="dieta-modal-input" type="number" placeholder="kcal" value={novo.kcal} onChange={(e) => setNovo({ ...novo, kcal: e.target.value })} />
                            <div className="col-span-2 grid grid-cols-3 gap-2">
                                <input className="dieta-modal-input" type="number" placeholder="P g" value={novo.p} onChange={(e) => setNovo({ ...novo, p: e.target.value })} />
                                <input className="dieta-modal-input" type="number" placeholder="C g" value={novo.c} onChange={(e) => setNovo({ ...novo, c: e.target.value })} />
                                <input className="dieta-modal-input" type="number" placeholder="G g" value={novo.g} onChange={(e) => setNovo({ ...novo, g: e.target.value })} />
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2 justify-end">
                            <button type="button" onClick={() => setNovo(null)} className="px-3 py-1.5 text-xs font-bold rounded-xl neu-icon-btn">Cancelar</button>
                            <button type="button" disabled={estimando} onClick={estimarNovo} className="px-3 py-1.5 text-xs font-bold rounded-xl neu-icon-btn flex items-center gap-1.5 disabled:opacity-60">
                                <Icon name="sparkles" className="w-3.5 h-3.5" />{estimando ? 'Estimando...' : 'Estimar com IA'}
                            </button>
                            <button type="button" onClick={adicionarNovo} className="px-3 py-1.5 text-xs font-bold rounded-xl neu-pill-lime">Adicionar</button>
                        </div>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={() => setNovo({ nome: '', gramas: '10', kcal: '', p: '', c: '', g: '' })}
                        className="w-full py-2.5 rounded-2xl border-2 border-dashed border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center justify-center gap-1.5"
                    >
                        <Icon name="plus" className="w-4 h-4" /> Adicionar item esquecido (ex: azeite, molho)
                    </button>
                )}

                <div className="sticky bottom-0 -mx-5 -mb-5 px-5 py-3 bg-white/95 backdrop-blur border-t border-slate-100 flex items-center justify-between gap-3 rounded-b-3xl">
                    <TotaisLinha t={total} />
                    <button type="button" onClick={confirmar} className="neu-pill-lime px-4 py-2.5 rounded-2xl text-xs font-extrabold flex items-center gap-1.5 shrink-0">
                        <Icon name="check" className="w-4 h-4" />{modo === 'favorito' ? 'Salvar prato' : 'Confirmar refeição'}
                    </button>
                </div>
            </ModalBase>
        );
    }

    // ==================== MÓDULO PRINCIPAL ====================
    function ModuloDieta({ user, temaAtivo, mostrarToast, executar, sair, subAbaInicial }) {
        const uid = user && user.uid;
        const escopo = useMemo(() => (uid ? { escopo: 'pessoal', uid } : null), [uid]);
        const modoLocal = CB.mode === 'local';

        const [aba, setAba] = useState('hoje'); // 'hoje' | 'cardapio' | 'historico'
        useEffect(() => { if (subAbaInicial && subAbaInicial.aba) setAba(subAbaInicial.aba); }, [subAbaInicial]);

        const [dataSel, setDataSel] = useState(hojeISO());
        const [loading, setLoading] = useState(true);
        const [erroNuvem, setErroNuvem] = useState('');

        const [config, setConfig] = useState(CONFIG_PADRAO);
        const [dias, setDias] = useState({});
        const [favoritos, setFavoritos] = useState([]);
        const [plano, setPlano] = useState({});
        const [treinosSessoes, setTreinosSessoes] = useState([]);
        const [produtos, setProdutos] = useState([]);
        const [lotes, setLotes] = useState([]);
        const [, setKeyTick] = useState(0);

        const diasRef = useRef({});
        useEffect(() => { diasRef.current = dias; }, [dias]);

        // ---------- Assinaturas ----------
        useEffect(() => {
            if (!uid || !escopo) return;
            setLoading(true);
            setErroNuvem('');
            const prontos = new Set();
            const marcar = (k) => { prontos.add(k); if (prontos.size >= 3) setLoading(false); };
            const falha = (err) => {
                console.error('Erro Dieta:', err);
                setErroNuvem(err && err.code === 'permission-denied'
                    ? 'Sem permissão no Firestore para usuarios/{uid}. Confira as regras no Firebase Console.'
                    : 'Erro ao sincronizar Dieta: ' + ((err && err.message) || 'desconhecido'));
                setLoading(false);
            };
            const silencioso = () => {};
            const unsubs = [
                CB.subscribeCollection('dieta_config', (docs) => {
                    const d = docs.find((x) => x.id === 'principal');
                    setConfig({ ...CONFIG_PADRAO, ...(d || {}) });
                    marcar('config');
                }, falha, escopo),
                CB.subscribeCollection('dieta_dias', (docs) => {
                    const m = {};
                    docs.forEach((d) => { m[d.id] = d; });
                    setDias(m);
                    marcar('dias');
                }, falha, escopo),
                CB.subscribeCollection('dieta_favoritos', (docs) => {
                    setFavoritos(docs.sort((a, b) => (a.titulo || '').localeCompare(b.titulo || '')));
                    marcar('favoritos');
                }, falha, escopo),
                CB.subscribeCollection('dieta_cardapio_semana', (docs) => {
                    const d = docs.find((x) => x.id === 'principal');
                    setPlano((d && d.dias) || {});
                }, silencioso, escopo),
                CB.subscribeCollection('treinos_sessoes', (d) => setTreinosSessoes(d), silencioso, escopo),
                // Compartilhados (estoque da casa)
                CB.subscribeCollection('products', (d) => setProdutos(d), silencioso),
                CB.subscribeCollection('product_expiration', (d) => setLotes(d), silencioso),
                CB.subscribeCollection('settings', (docs) => {
                    const ia = docs.find((x) => x.id === 'ia');
                    try {
                        if (ia && ia.gemini_key && !localStorage.getItem('gemini_api_key')) {
                            localStorage.setItem('gemini_api_key', ia.gemini_key);
                            setKeyTick((v) => v + 1);
                        }
                    } catch (e) {}
                }, silencioso)
            ];
            return () => unsubs.forEach((u) => u && u());
        }, [uid, escopo]);

        // ---------- Derivados ----------
        const diaVazio = { agua: [], refeicoes: [] };
        const diaAtual = dias[dataSel] || diaVazio;
        const totHoje = useMemo(() => totaisDia(diaAtual), [diaAtual]);

        const datasComTreino = useMemo(() => new Set((treinosSessoes || []).map((s) => s.data).filter(Boolean)), [treinosSessoes]);
        const metasDoDia = (iso) => {
            const bonus = config.bonus_treino_ativo && datasComTreino.has(iso);
            return {
                bonus,
                kcal: num(config.kcal_meta) + (bonus ? num(config.bonus_kcal) : 0),
                agua: num(config.agua_meta_ml) + (bonus ? num(config.bonus_agua_ml) : 0),
                p: num(config.proteina_meta),
                c: num(config.carbo_meta),
                g: num(config.gordura_meta)
            };
        };
        const metas = metasDoDia(dataSel);

        const despensa = useMemo(() => {
            return (produtos || []).map((p) => {
                const ls = (lotes || []).filter((l) => l.product_id === p.id);
                const stock = Number(ls.reduce((a, l) => a + num(l.quantity), 0).toFixed(3));
                const datas = ls.map((l) => l.expiration_date).filter(Boolean).sort();
                const diasVencer = datas.length ? calcularDiasParaVencer(datas[0]) : null;
                const local = (ls[0] && ls[0].local_estoque) || p.local_estoque || p.category || 'despensa';
                return { id: p.id, nome: p.name, unidade: p.unit || 'unidade', stock, dias_vencer: diasVencer, local, lotes: ls };
            }).filter((p) => p.stock > 0 && p.nome);
        }, [produtos, lotes]);

        // ---------- Persistência ----------
        const salvarDia = (iso, patch) => {
            const atual = diasRef.current[iso] || {};
            const novo = { data: iso, agua: atual.agua || [], refeicoes: atual.refeicoes || [], ...patch, atualizado_em: new Date().toISOString() };
            diasRef.current = { ...diasRef.current, [iso]: { ...atual, ...novo, id: iso } };
            setDias(diasRef.current);
            return CB.saveDoc('dieta_dias', iso, novo, escopo);
        };

        const addAgua = (ml) => {
            const v = Math.round(num(ml));
            if (v <= 0) return;
            const atual = (diasRef.current[dataSel] && diasRef.current[dataSel].agua) || [];
            const antes = atual.reduce((a, x) => a + num(x.ml), 0);
            executar(async () => {
                await salvarDia(dataSel, { agua: [...atual, { id: novoId('ag'), ml: v, hora: horaAgora(), ts: Date.now() }] });
                if (antes < metas.agua && antes + v >= metas.agua) mostrarToast(`💧 Meta de água batida! ${MASCOTE_NOME} está orgulhoso.`);
                else mostrarToast(`+${v} ml de água`);
            }, 'Não foi possível registrar a água.');
        };
        const desfazerAgua = () => {
            const atual = (diasRef.current[dataSel] && diasRef.current[dataSel].agua) || [];
            if (!atual.length) return;
            executar(() => salvarDia(dataSel, { agua: atual.slice(0, -1) }));
        };
        const removerAgua = (id) => {
            const atual = (diasRef.current[dataSel] && diasRef.current[dataSel].agua) || [];
            executar(() => salvarDia(dataSel, { agua: atual.filter((x) => x.id !== id) }));
        };

        const salvarRefeicao = (ref, iso = dataSel) => executar(async () => {
            const atual = (diasRef.current[iso] && diasRef.current[iso].refeicoes) || [];
            const existe = atual.some((r) => r.id === ref.id);
            const final = { ...ref, id: ref.id || novoId('ref') };
            const lista = existe ? atual.map((r) => (r.id === ref.id ? final : r)) : [...atual, final];
            lista.sort((a, b) => (a.hora || '').localeCompare(b.hora || ''));
            await salvarDia(iso, { refeicoes: lista });
            mostrarToast(existe ? 'Refeição atualizada!' : 'Refeição registrada!');
        }, 'Não foi possível salvar a refeição.');

        const removerRefeicao = (id) => {
            if (!confirm('Excluir esta refeição?')) return;
            const atual = (diasRef.current[dataSel] && diasRef.current[dataSel].refeicoes) || [];
            executar(() => salvarDia(dataSel, { refeicoes: atual.filter((r) => r.id !== id) }));
        };

        const salvarFavorito = (fav) => executar(async () => {
            const id = fav.id && String(fav.id).startsWith('fav_') ? fav.id : novoId('fav');
            const t = totaisItens(fav.itens || []);
            await CB.saveDoc('dieta_favoritos', id, {
                titulo: fav.titulo || 'Prato', tipo: fav.tipo || 'almoco',
                itens: (fav.itens || []).map((it) => ({ ...it })),
                kcal: r0(fav.kcal || t.kcal), p: r1(fav.p || t.p), c: r1(fav.c || t.c), g: r1(fav.g || t.g),
                preparo: fav.preparo || [], atualizado_em: new Date().toISOString()
            }, escopo);
            mostrarToast('Salvo em Meus Pratos ⭐');
        }, 'Não foi possível salvar o favorito.');

        const removerFavorito = (fav) => {
            if (!confirm(`Remover "${fav.titulo}" dos favoritos?`)) return;
            executar(() => CB.removeDoc('dieta_favoritos', fav.id, escopo));
        };

        const registrarFavorito = (fav, iso = dataSel, tipo) => salvarRefeicao({
            id: novoId('ref'), titulo: fav.titulo, tipo: tipo || fav.tipo || tipoPorHora(), hora: horaAgora(), origem: 'favorito',
            itens: (fav.itens || []).map((it) => ({ ...it, id: novoId('it') })),
            kcal: fav.kcal, p: fav.p, c: fav.c, g: fav.g
        }, iso);

        const salvarConfig = (patch) => executar(async () => {
            await CB.saveDoc('dieta_config', 'principal', { ...config, ...patch }, escopo);
            mostrarToast('Metas salvas!');
        }, 'Não foi possível salvar as metas.');

        const salvarPlano = (novoPlano) => {
            setPlano(novoPlano);
            executar(() => CB.saveDoc('dieta_cardapio_semana', 'principal', { dias: novoPlano }, escopo));
        };

        // ---------- Modais ----------
        const [modalRegistrar, setModalRegistrar] = useState(false);
        const [revisao, setRevisao] = useState(null); // { inicial, modo, iso }
        const [carregandoIA, setCarregandoIA] = useState(null); // { foto, frases, titulo }

        // ---------- Despensa → Compras ----------
        const enviarFaltantes = (lista) => executar(async () => {
            const itens = (lista || []).map((x) => String(x || '').trim()).filter(Boolean);
            if (!itens.length) { mostrarToast('Nada faltando nessa receita!'); return; }
            const ops = itens.map((nome, i) => {
                const prod = (produtos || []).find((p) => normalizar(p.name) === normalizar(nome));
                return {
                    type: 'set', col: 'shopping_list', id: `dieta_${Date.now()}_${i}`,
                    data: {
                        product_id: prod ? prod.id : '', product_name: prod ? prod.name : nome,
                        unit: prod ? prod.unit : 'unidade', quantity: 1,
                        default_price: prod ? num(prod.default_price) : 0, purchased: false
                    }
                };
            });
            await CB.batchOps(ops);
            mostrarToast(`${ops.length} item(ns) enviado(s) para a Lista de Compras 🛒`);
        }, 'Não foi possível enviar para a lista de compras.');

        const abaterDespensa = (receita) => {
            const usados = (receita.ingredientes_usados || [])
                .map((u) => ({ ...u, prod: despensa.find((p) => p.id === u.product_id) || despensa.find((p) => normalizar(p.nome) === normalizar(u.nome)) }))
                .filter((u) => u.prod && num(u.quantidade) > 0);
            if (!usados.length) { mostrarToast('Não identifiquei itens da despensa para abater.', 'erro'); return; }
            const resumo = usados.map((u) => `• ${u.prod.nome}: -${r1(Math.min(num(u.quantidade), u.prod.stock))} ${u.prod.unidade}`).join('\n');
            if (!confirm(`Abater da despensa?\n\n${resumo}`)) return;
            executar(async () => {
                for (const u of usados) {
                    let restante = Math.min(num(u.quantidade), u.prod.stock);
                    const ordenados = [...u.prod.lotes].sort((a, b) => (a.expiration_date || '9999').localeCompare(b.expiration_date || '9999'));
                    for (const lote of ordenados) {
                        if (restante <= 0) break;
                        const q = num(lote.quantity);
                        if (q <= restante) {
                            restante = Number((restante - q).toFixed(3));
                            await CB.removeDoc('product_expiration', lote.id);
                        } else {
                            await CB.saveDoc('product_expiration', lote.id, { quantity: Number((q - restante).toFixed(3)) });
                            restante = 0;
                        }
                    }
                    await CB.saveDoc('consumption', `cons_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, {
                        product_id: u.prod.id, product_name: u.prod.nome, quantity: Math.min(num(u.quantidade), u.prod.stock),
                        consumed_at: new Date().toISOString(), notes: `Dieta: ${receita.nome || 'receita'}`
                    });
                }
                mostrarToast('Estoque atualizado!');
            }, 'Não foi possível abater do estoque.');
        };

        // ==================== RENDER ====================
        const ABAS = [
            { id: 'hoje', label: 'Hoje', curto: 'Hoje', icone: 'utensils' },
            { id: 'cardapio', label: 'Cardápio & Despensa', curto: 'Cardápio', icone: 'chef-hat' },
            { id: 'historico', label: 'Histórico & Metas', curto: 'Histórico', icone: 'bar-chart-3' }
        ];
        const pctKcal = metas.kcal > 0 ? (totHoje.kcal / metas.kcal) * 100 : 0;
        const pctAgua = metas.agua > 0 ? (totHoje.agua / metas.agua) * 100 : 0;

        return (
            <div className="dieta-scope min-h-screen md:pl-[264px]">
                <style>{DIETA_CSS}</style>

                {/* Sidebar Desktop */}
                <aside className="hidden md:flex fixed left-3 top-3 bottom-3 w-[240px] neu-sidebar rounded-[28px] p-4 flex-col justify-between z-30">
                    <div className="space-y-5">
                        <div className="px-2 pt-1 flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl neu-pill-lime flex items-center justify-center">
                                <Icon name="utensils" className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                                <h2 className="text-base font-bold leading-tight truncate">Dieta</h2>
                                <p className="text-[10px] opacity-70 truncate">Alimentação & Hidratação</p>
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            {ABAS.map((a) => (
                                <DesktopNavBtn key={a.id} ativo={aba === a.id} onClick={() => setAba(a.id)} icon={a.icone} label={a.label} />
                            ))}
                        </div>
                        <div className="flex justify-center pt-2">
                            <Mascote modo={pctAgua >= 100 && pctKcal >= 80 ? 'festa' : 'flutuar'} className="w-28 h-28" />
                        </div>
                    </div>
                    <div className="space-y-2 pt-3 border-t border-black/10">
                        <div className="px-2.5 py-2 rounded-xl bg-black/5 text-[11px] space-y-1">
                            <div className="flex justify-between"><span className="opacity-70">Água hoje</span><span className="font-bold">{r0(totaisDia(dias[hojeISO()]).agua)} ml</span></div>
                            <div className="flex justify-between"><span className="opacity-70">Calorias hoje</span><span className="font-bold">{r0(totaisDia(dias[hojeISO()]).kcal)} kcal</span></div>
                        </div>
                        {!modoLocal && sair && (
                            <button onClick={sair} className="w-full flex items-center justify-center gap-2 py-2 rounded-xl neu-icon-btn text-xs font-bold">
                                <Icon name="log-out" className="w-3.5 h-3.5" /><span>Sair</span>
                            </button>
                        )}
                    </div>
                </aside>

                <main className="max-w-6xl mx-auto px-4 md:px-7 pt-3 pb-28 md:pb-10 space-y-5">
                    {/* Banner */}
                    <header className="neu-banner rounded-[28px] px-5 py-4 text-white relative overflow-hidden">
                        <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0 relative z-10">
                                <span className="text-[10px] font-extrabold uppercase tracking-wider bg-white/15 px-2.5 py-0.5 rounded-full">🥗 Dieta</span>
                                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1.5">{ABAS.find((a) => a.id === aba).label}</h1>
                                <p className="text-xs opacity-80 mt-0.5">
                                    {aba === 'hoje' && `${MASCOTE_NOME} acompanha sua água, calorias e refeições do dia.`}
                                    {aba === 'cardapio' && `${despensa.length} item(ns) disponíveis em casa para montar refeições.`}
                                    {aba === 'historico' && 'Sua constância e as metas que guiam tudo.'}
                                </p>
                            </div>
                            <Mascote modo="flutuar" className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 relative z-10" />
                        </div>
                    </header>

                    {erroNuvem && (
                        <div className="rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold px-4 py-3">{erroNuvem}</div>
                    )}
                    {loading && !erroNuvem && (
                        <div className="text-xs text-slate-500 flex items-center gap-2"><Mascote modo="pulso" className="w-8 h-8" /> Carregando seus dados...</div>
                    )}

                    {aba === 'hoje' && (
                        <AbaHoje
                            dataSel={dataSel} setDataSel={setDataSel}
                            dia={diaAtual} tot={totHoje} metas={metas} config={config}
                            pctAgua={pctAgua} pctKcal={pctKcal}
                            addAgua={addAgua} desfazerAgua={desfazerAgua} removerAgua={removerAgua}
                            mostrarToast={mostrarToast}
                            onIrMetas={() => setAba('historico')}
                            onRegistrar={() => setModalRegistrar(true)}
                            onEditar={(ref) => setRevisao({ inicial: ref, modo: 'refeicao', iso: dataSel })}
                            onRemover={removerRefeicao}
                            onFavoritar={(ref) => salvarFavorito({ ...ref, id: null })}
                        />
                    )}

                    {aba === 'cardapio' && (
                        <AbaCardapio
                            config={config} despensa={despensa} favoritos={favoritos} plano={plano}
                            mostrarToast={mostrarToast}
                            setCarregandoIA={setCarregandoIA}
                            onRegistrarFavorito={(fav, tipo) => registrarFavorito(fav, hojeISO(), tipo)}
                            onRegistrarReceita={(rec) => salvarRefeicao({
                                id: novoId('ref'), titulo: rec.nome, tipo: rec.tipo || tipoPorHora(), hora: horaAgora(), origem: 'sugestao',
                                itens: [normalizarItemIA({ nome: rec.nome, gramas: rec.porcao_g || 350, kcal: rec.kcal, proteina: rec.proteina, carbo: rec.carbo, gordura: rec.gordura })]
                            }, hojeISO())}
                            onSalvarFavoritoReceita={(rec) => salvarFavorito({
                                titulo: rec.nome, tipo: rec.tipo || 'almoco', preparo: rec.preparo || [],
                                itens: [normalizarItemIA({ nome: rec.nome, gramas: rec.porcao_g || 350, kcal: rec.kcal, proteina: rec.proteina, carbo: rec.carbo, gordura: rec.gordura })]
                            })}
                            onEnviarFaltantes={enviarFaltantes}
                            onAbater={abaterDespensa}
                            onNovoFavorito={() => setRevisao({ inicial: { titulo: '', tipo: 'almoco', itens: [] }, modo: 'favorito' })}
                            onEditarFavorito={(fav) => setRevisao({ inicial: fav, modo: 'favorito' })}
                            onRemoverFavorito={removerFavorito}
                            onSalvarPlano={salvarPlano}
                        />
                    )}

                    {aba === 'historico' && (
                        <AbaHistorico dias={dias} config={config} metasDoDia={metasDoDia} onSalvarConfig={salvarConfig} mostrarToast={mostrarToast} />
                    )}
                </main>

                {/* Mobile Nav */}
                <nav className="fixed bottom-3 left-3 right-3 neu-mobile-nav rounded-[26px] py-2 px-2 z-30 md:hidden">
                    <div className="flex justify-around items-center">
                        {ABAS.map((a) => (
                            <NavBtn key={a.id} ativo={aba === a.id} onClick={() => setAba(a.id)} icon={a.icone} label={a.curto} />
                        ))}
                    </div>
                </nav>

                {modalRegistrar && (
                    <ModalRegistrar
                        favoritos={favoritos}
                        mostrarToast={mostrarToast}
                        setCarregandoIA={setCarregandoIA}
                        onClose={() => setModalRegistrar(false)}
                        onResultadoIA={(inicial) => { setModalRegistrar(false); setRevisao({ inicial, modo: 'refeicao', iso: dataSel }); }}
                        onFavorito={(fav) => { setModalRegistrar(false); registrarFavorito(fav, dataSel); }}
                        onAjustarFavorito={(fav) => {
                            setModalRegistrar(false);
                            setRevisao({ inicial: { titulo: fav.titulo, tipo: fav.tipo || tipoPorHora(), hora: horaAgora(), origem: 'favorito', itens: (fav.itens || []).map((it) => ({ ...it, id: novoId('it') })) }, modo: 'refeicao', iso: dataSel });
                        }}
                        onManual={() => { setModalRegistrar(false); setRevisao({ inicial: { titulo: '', tipo: tipoPorHora(), hora: horaAgora(), origem: 'manual', itens: [] }, modo: 'refeicao', iso: dataSel }); }}
                    />
                )}

                {revisao && (
                    <RevisaoRefeicao
                        inicial={revisao.inicial}
                        modo={revisao.modo}
                        mostrarToast={mostrarToast}
                        onCancel={() => setRevisao(null)}
                        onConfirm={(ref) => {
                            if (revisao.modo === 'favorito') salvarFavorito(ref);
                            else salvarRefeicao({ ...ref, id: ref.id || novoId('ref') }, revisao.iso || dataSel);
                            setRevisao(null);
                        }}
                    />
                )}

                {carregandoIA && <MascoteLoading foto={carregandoIA.foto} frases={carregandoIA.frases} titulo={carregandoIA.titulo} />}
            </div>
        );
    }

    // ==================== ABA HOJE ====================
    function AbaHoje({ dataSel, setDataSel, dia, tot, metas, config, pctAgua, pctKcal, addAgua, desfazerAgua, removerAgua, mostrarToast, onIrMetas, onRegistrar, onEditar, onRemover, onFavoritar }) {
        const [customMl, setCustomMl] = useState('');
        const [mostrarCustom, setMostrarCustom] = useState(false);
        const [expandido, setExpandido] = useState({});
        const [permNotif, setPermNotif] = useState(statusPermissaoNotif);
        const ehHoje = dataSel === hojeISO();
        const restante = Math.max(0, metas.kcal - tot.kcal);
        const aguaBatida = pctAgua >= 100;
        const lembreteAtivo = config && config.lembrete_agua_ativo !== false;
        const intervaloH = Math.max(1, num(config && config.lembrete_agua_intervalo_h) || 3);

        const ativarLembreteRapido = async () => {
            const res = await pedirPermissaoNotif();
            setPermNotif(res);
            if (res === 'granted') {
                await dispararNotificacaoAgua('💧 Lembrete de água ativado!', `${MASCOTE_NOME} vai te lembrar a cada ${intervaloH}h se a meta não estiver batida.`);
                mostrarToast(`🔔 Lembrete a cada ${intervaloH}h ativado!`);
            } else if (res === 'denied') {
                mostrarToast('Notificações bloqueadas no navegador. Libere nas configurações do site.', 'erro');
            } else {
                mostrarToast('Este navegador não suporta notificações.', 'erro');
            }
        };

        const refsPorTipo = TIPOS_REFEICAO.map((t) => ({
            ...t,
            refs: (dia.refeicoes || []).filter((r) => (r.tipo || 'almoco') === t.id)
        }));

        return (
            <div className="space-y-5">
                {/* Seletor de data */}
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => setDataSel(deslocarData(dataSel, -1))} className="neu-icon-btn w-9 h-9 rounded-xl flex items-center justify-center"><Icon name="chevron-left" className="w-4 h-4" /></button>
                        <div className="px-3 py-2 rounded-xl neu-icon-btn text-xs font-extrabold min-w-[120px] text-center capitalize">{rotuloData(dataSel)}</div>
                        <button type="button" onClick={() => setDataSel(deslocarData(dataSel, 1))} className="neu-icon-btn w-9 h-9 rounded-xl flex items-center justify-center"><Icon name="chevron-right" className="w-4 h-4" /></button>
                        {!ehHoje && <button type="button" onClick={() => setDataSel(hojeISO())} className="dieta-chip neu-pill-accent ml-1">Hoje</button>}
                    </div>
                    <input type="date" value={dataSel} onChange={(e) => e.target.value && setDataSel(e.target.value)} className="text-xs font-semibold px-2 py-1.5 rounded-xl" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Hidratação */}
                    <section className="neu-card rounded-[26px] p-5 space-y-4">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                            <h3 className="text-sm font-extrabold flex items-center gap-2"><Icon name="droplet" className="w-4 h-4" /> Hidratação</h3>
                            <div className="flex items-center gap-1.5">
                                {metas.bonus && <span className="dieta-chip bg-lime-100 text-lime-800">🏋️ Dia de treino</span>}
                                {permNotif !== 'unsupported' && (
                                    permNotif !== 'granted' ? (
                                        <button type="button" onClick={ativarLembreteRapido} className="dieta-chip neu-icon-btn text-[10px]" title="Ativar lembretes de água">
                                            <Icon name="bell" className="w-3 h-3" /> Ativar {intervaloH}h
                                        </button>
                                    ) : (
                                        <button type="button" onClick={onIrMetas} className={`dieta-chip text-[10px] ${lembreteAtivo ? 'bg-sky-100 text-sky-800' : 'bg-slate-100 text-slate-500'}`} title="Configurar lembrete de água">
                                            <Icon name="bell" className="w-3 h-3" /> {lembreteAtivo ? `A cada ${intervaloH}h` : 'Off'}
                                        </button>
                                    )
                                )}
                            </div>
                        </div>
                        <div className="flex items-center gap-5">
                            <div className="relative">
                                <CopoAgua pct={pctAgua} />
                                {aguaBatida && (
                                    <div className="absolute -right-12 -bottom-3">
                                        <Mascote modo="festa" className="w-16 h-16" titulo="Meta de água batida!" />
                                    </div>
                                )}
                            </div>
                            <div className="flex-1 min-w-0 space-y-1">
                                <p className="text-3xl font-extrabold tracking-tight">{(tot.agua / 1000).toFixed(2).replace('.', ',')}<span className="text-base font-bold text-slate-500"> L</span></p>
                                <p className="text-xs text-slate-500 font-semibold">de {(metas.agua / 1000).toFixed(2).replace('.', ',')} L {metas.bonus && <span className="text-lime-700">(com bônus de treino)</span>}</p>
                                <p className="text-xs font-bold" style={{ color: aguaBatida ? 'var(--d-g)' : 'var(--d-agua)' }}>
                                    {aguaBatida ? `🎉 Meta batida! ${MASCOTE_NOME} aprova.` : `Faltam ${r0(metas.agua - tot.agua)} ml`}
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {[250, 500, 1000].map((ml) => (
                                <button key={ml} type="button" onClick={() => addAgua(ml)} className="dieta-chip neu-icon-btn !px-3.5 !py-2 text-xs">
                                    💧 +{ml >= 1000 ? `${ml / 1000} L` : `${ml} ml`}
                                </button>
                            ))}
                            <button type="button" onClick={() => setMostrarCustom((v) => !v)} className="dieta-chip neu-icon-btn !px-3.5 !py-2 text-xs">+ Outro</button>
                            <button type="button" disabled={!(dia.agua || []).length} onClick={desfazerAgua} className="dieta-chip neu-icon-btn !px-3 !py-2 text-xs disabled:opacity-40" title="Desfazer último">
                                <Icon name="rotate-ccw" className="w-3.5 h-3.5" /> Desfazer
                            </button>
                        </div>
                        {mostrarCustom && (
                            <form
                                className="flex gap-2 dieta-fade"
                                onSubmit={(e) => { e.preventDefault(); addAgua(customMl); setCustomMl(''); setMostrarCustom(false); }}
                            >
                                <input type="number" inputMode="numeric" min="1" value={customMl} onChange={(e) => setCustomMl(e.target.value)} placeholder="Quantidade em ml" className="flex-1 text-xs px-3 py-2 rounded-xl" autoFocus />
                                <button type="submit" className="neu-pill-lime px-4 rounded-xl text-xs font-bold">Adicionar</button>
                            </form>
                        )}
                        {(dia.agua || []).length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                                {[...(dia.agua || [])].reverse().map((a) => (
                                    <span key={a.id} className="group inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-full bg-sky-50 text-sky-800 border border-sky-100">
                                        {a.hora} · {r0(a.ml)}ml
                                        <button type="button" onClick={() => removerAgua(a.id)} className="opacity-50 hover:opacity-100" title="Excluir">×</button>
                                    </span>
                                ))}
                            </div>
                        )}
                    </section>

                    {/* Calorias & Macros */}
                    <section className="neu-card rounded-[26px] p-5 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-extrabold flex items-center gap-2"><Icon name="flame" className="w-4 h-4" /> Calorias & Macros</h3>
                            {metas.bonus && <span className="dieta-chip bg-lime-100 text-lime-800">🏋️ Dia de treino</span>}
                        </div>
                        <div className="flex items-center gap-5">
                            <AnelProgresso pct={pctKcal}>
                                <span className="text-2xl font-extrabold tracking-tight">{r0(tot.kcal)}</span>
                                <span className="text-[10px] font-bold text-slate-500">de {r0(metas.kcal)} kcal</span>
                                <span className="text-[10px] font-extrabold mt-0.5" style={{ color: tot.kcal > metas.kcal ? 'var(--d-p)' : 'var(--d-g)' }}>
                                    {tot.kcal > metas.kcal ? `+${r0(tot.kcal - metas.kcal)} acima` : `${r0(restante)} restantes`}
                                </span>
                            </AnelProgresso>
                            <div className="flex-1 min-w-0 space-y-3">
                                <BarraMacro label="Proteína" valor={tot.p} meta={metas.p} cor="var(--d-p)" />
                                <BarraMacro label="Carboidrato" valor={tot.c} meta={metas.c} cor="var(--d-c)" />
                                <BarraMacro label="Gordura" valor={tot.g} meta={metas.g} cor="var(--d-g)" />
                            </div>
                        </div>
                        <button type="button" onClick={onRegistrar} className="w-full neu-pill-lime py-3 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2">
                            <Icon name="plus-circle" className="w-4 h-4" /> Registrar refeição
                        </button>
                    </section>
                </div>

                {/* Feed */}
                <section className="space-y-3">
                    <h3 className="text-sm font-extrabold px-1">Refeições {ehHoje ? 'de hoje' : `de ${rotuloData(dataSel)}`}</h3>
                    {(dia.refeicoes || []).length === 0 ? (
                        <div className="neu-card rounded-[26px] p-6 flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
                            <Mascote modo="flutuar" className="w-24 h-24" />
                            <div className="space-y-2">
                                <p className="text-sm font-bold">Nenhuma refeição registrada ainda.</p>
                                <p className="text-xs text-slate-500">Tire uma foto do prato e deixe o {MASCOTE_NOME} avaliar, descreva por texto ou use um prato favorito.</p>
                                <button type="button" onClick={onRegistrar} className="neu-pill-lime px-4 py-2 rounded-xl text-xs font-bold">+ Registrar agora</button>
                            </div>
                        </div>
                    ) : (
                        refsPorTipo.filter((g) => g.refs.length).map((g) => {
                            const tg = g.refs.reduce((acc, r) => { const v = totaisRefeicao(r); acc.kcal += v.kcal; return acc; }, { kcal: 0 });
                            return (
                                <div key={g.id} className="space-y-2">
                                    <div className="flex items-center justify-between px-1">
                                        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">{g.icone} {g.label}</span>
                                        <span className="text-xs font-bold text-slate-500">{r0(tg.kcal)} kcal</span>
                                    </div>
                                    {g.refs.map((r) => {
                                        const t = totaisRefeicao(r);
                                        const aberto = Boolean(expandido[r.id]);
                                        return (
                                            <div key={r.id} className="neu-card rounded-[22px] p-3 dieta-fade">
                                                <div className="flex items-center gap-3">
                                                    {r.foto_thumb ? (
                                                        <img src={r.foto_thumb} alt="" className="w-14 h-14 rounded-2xl object-cover shrink-0 border border-white" />
                                                    ) : (
                                                        <div className="w-14 h-14 rounded-2xl bg-lime-50 border border-lime-100 flex items-center justify-center text-2xl shrink-0">{g.icone}</div>
                                                    )}
                                                    <button type="button" onClick={() => setExpandido((p) => ({ ...p, [r.id]: !aberto }))} className="flex-1 min-w-0 text-left">
                                                        <p className="text-sm font-bold truncate">{r.titulo || 'Refeição'}</p>
                                                        <p className="text-[10px] text-slate-400 font-semibold">{r.hora || '--:--'} · {(r.itens || []).length} item(ns){r.origem === 'foto' ? ' · 📷' : r.origem === 'texto' ? ' · ✍️' : r.origem === 'favorito' ? ' · ⭐' : ''}</p>
                                                        <TotaisLinha t={t} className="mt-0.5" />
                                                    </button>
                                                    <div className="flex flex-col sm:flex-row gap-1 shrink-0">
                                                        <button type="button" onClick={() => onFavoritar(r)} className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-600" title="Salvar como favorito"><Icon name="star" className="w-4 h-4" /></button>
                                                        <button type="button" onClick={() => onEditar(r)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600" title="Editar porções"><Icon name="edit" className="w-4 h-4" /></button>
                                                        <button type="button" onClick={() => onRemover(r.id)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600" title="Excluir"><Icon name="trash-2" className="w-4 h-4" /></button>
                                                    </div>
                                                </div>
                                                {aberto && (r.itens || []).length > 0 && (
                                                    <div className="mt-2 pt-2 border-t border-slate-200/70 space-y-1 dieta-fade">
                                                        {r.itens.map((it) => {
                                                            const v = calcItem(it);
                                                            return (
                                                                <div key={it.id} className="flex items-center justify-between text-[11px]">
                                                                    <span className="font-semibold text-slate-700 truncate">{it.nome} <span className="text-slate-400">({r0(it.gramas)}g)</span></span>
                                                                    <span className="text-slate-500 whitespace-nowrap">{r0(v.kcal)} kcal · P{r1(v.p)} C{r1(v.c)} G{r1(v.g)}</span>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            );
                        })
                    )}
                </section>
            </div>
        );
    }

    // ==================== MODAL REGISTRAR ====================
    function ChaveGeminiAviso({ onSalva }) {
        const [k, setK] = useState('');
        return (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 space-y-2">
                <p className="text-[11px] font-semibold text-amber-800">Para usar a IA, informe sua chave da Gemini API (a mesma usada na aba Compras).</p>
                <div className="flex gap-2">
                    <input className="dieta-modal-input" type="password" placeholder="Cole a GEMINI_API_KEY" value={k} onChange={(e) => setK(e.target.value)} />
                    <button
                        type="button"
                        onClick={() => {
                            if (!k.trim()) return;
                            try { localStorage.setItem('gemini_api_key', k.trim()); } catch (e) {}
                            CB.saveDoc('settings', 'ia', { gemini_key: k.trim() }).catch(() => {});
                            onSalva();
                        }}
                        className="neu-pill-lime px-3 rounded-xl text-xs font-bold"
                    >Salvar</button>
                </div>
            </div>
        );
    }

    function ModalRegistrar({ favoritos, mostrarToast, setCarregandoIA, onClose, onResultadoIA, onFavorito, onAjustarFavorito, onManual }) {
        const [modo, setModo] = useState('foto'); // 'foto' | 'texto' | 'favoritos'
        const [arquivo, setArquivo] = useState(null);
        const [preview, setPreview] = useState('');
        const [obs, setObs] = useState('');
        const [texto, setTexto] = useState('');
        const [temKey, setTemKey] = useState(temGeminiKey());
        const inputCamRef = useRef(null);
        const inputGalRef = useRef(null);

        const escolherArquivo = async (f) => {
            if (!f) return;
            setArquivo(f);
            try { setPreview(await comprimirImagem(f, 640, 0.7)); } catch (e) { setPreview(''); }
        };

        const montarInicial = (res, origem, thumb) => {
            const itens = (res && Array.isArray(res.itens) ? res.itens : []).map(normalizarItemIA);
            if (!itens.length) throw new Error('A IA não identificou alimentos.');
            const tipo = TIPO_MAP[res.tipo_sugerido] ? res.tipo_sugerido : tipoPorHora();
            return { id: null, titulo: res.titulo_sugerido || '', tipo, hora: horaAgora(), origem, foto_thumb: thumb || '', itens };
        };

        const analisarFoto = async () => {
            if (!arquivo) { mostrarToast('Escolha ou tire uma foto do prato.', 'erro'); return; }
            let thumb = '';
            try {
                const [grande, pequena] = await Promise.all([comprimirImagem(arquivo, 1024, 0.8), comprimirImagem(arquivo, 320, 0.6)]);
                thumb = pequena;
                setCarregandoIA({ foto: preview || grande, frases: FRASES_FOTO, titulo: `${MASCOTE_NOME} está avaliando seu prato...` });
                const b64 = grande.split(',')[1];
                const partes = [
                    { text: `${PROMPT_NUTRI}${obs.trim() ? `\n\nObservações do usuário sobre o prato: "${obs.trim()}"` : ''}\n\nAnalise a foto do prato a seguir.` },
                    { inline_data: { mime_type: 'image/jpeg', data: b64 } }
                ];
                const res = await chamarGeminiJSON(null, partes, { temperature: 0.1 });
                setCarregandoIA(null);
                onResultadoIA(montarInicial(res, 'foto', thumb));
            } catch (e) {
                console.error(e);
                setCarregandoIA(null);
                mostrarToast('Não consegui analisar a foto: ' + (e.message || 'erro'), 'erro');
            }
        };

        const analisarTexto = async () => {
            if (!texto.trim()) { mostrarToast('Descreva o que você comeu.', 'erro'); return; }
            try {
                setCarregandoIA({ foto: '', frases: FRASES_TEXTO, titulo: `${MASCOTE_NOME} está calculando...` });
                const res = await chamarGeminiJSON(null, [{ text: `${PROMPT_NUTRI}\n\nRefeição descrita pelo usuário: "${texto.trim()}"\nSe a quantidade não for informada, use porções caseiras típicas brasileiras.` }], { temperature: 0.1 });
                setCarregandoIA(null);
                onResultadoIA(montarInicial(res, 'texto', ''));
            } catch (e) {
                console.error(e);
                setCarregandoIA(null);
                mostrarToast('Não consegui interpretar: ' + (e.message || 'erro'), 'erro');
            }
        };

        const MODOS = [
            { id: 'foto', label: 'Foto do prato', icone: 'camera' },
            { id: 'texto', label: 'Texto livre', icone: 'file-text' },
            { id: 'favoritos', label: 'Meus pratos', icone: 'star' }
        ];

        return (
            <ModalBase onClose={onClose}>
                <div className="flex items-center justify-between">
                    <h3 className="text-lg font-extrabold tracking-tight">Registrar refeição</h3>
                    <button type="button" onClick={onClose} className="p-1.5 neu-icon-btn rounded-xl"><Icon name="x" className="w-4 h-4" /></button>
                </div>

                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-100">
                    {MODOS.map((m) => (
                        <button key={m.id} type="button" onClick={() => setModo(m.id)} className={`py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition ${modo === m.id ? 'neu-pill-lime' : 'text-slate-500'}`}>
                            <Icon name={m.icone} className="w-3.5 h-3.5" /><span className="truncate">{m.label}</span>
                        </button>
                    ))}
                </div>

                {modo !== 'favoritos' && !temKey && <ChaveGeminiAviso onSalva={() => setTemKey(true)} />}

                {modo === 'foto' && (
                    <div className="space-y-3 dieta-fade">
                        <input ref={inputCamRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => escolherArquivo(e.target.files && e.target.files[0])} />
                        <input ref={inputGalRef} type="file" accept="image/*" className="hidden" onChange={(e) => escolherArquivo(e.target.files && e.target.files[0])} />
                        {preview ? (
                            <div className="relative h-52 rounded-2xl overflow-hidden bg-slate-100">
                                <img src={preview} alt="Prato" className="w-full h-full object-cover" />
                                <button type="button" onClick={() => { setArquivo(null); setPreview(''); }} className="absolute top-2 right-2 bg-black/50 text-white rounded-full w-7 h-7 flex items-center justify-center">×</button>
                            </div>
                        ) : (
                            <div className="h-44 rounded-2xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center gap-2 text-center p-4">
                                <Mascote modo="flutuar" className="w-16 h-16" />
                                <p className="text-xs font-semibold text-slate-500">Mostre o prato pro {MASCOTE_NOME} avaliar</p>
                            </div>
                        )}
                        <div className="grid grid-cols-2 gap-2">
                            <button type="button" onClick={() => inputCamRef.current && inputCamRef.current.click()} className="neu-icon-btn py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"><Icon name="camera" className="w-4 h-4" /> Câmera</button>
                            <button type="button" onClick={() => inputGalRef.current && inputGalRef.current.click()} className="neu-icon-btn py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"><Icon name="image" className="w-4 h-4" /> Galeria</button>
                        </div>
                        <input className="dieta-modal-input" value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Observação opcional (ex: sem óleo, arroz integral)" />
                        <button type="button" disabled={!arquivo || !temKey} onClick={analisarFoto} className="w-full neu-pill-lime py-3 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 disabled:opacity-50">
                            <Icon name="sparkles" className="w-4 h-4" /> Analisar prato
                        </button>
                    </div>
                )}

                {modo === 'texto' && (
                    <div className="space-y-3 dieta-fade">
                        <textarea
                            rows={4}
                            className="dieta-modal-input resize-none"
                            value={texto}
                            onChange={(e) => setTexto(e.target.value)}
                            placeholder="Ex: 2 ovos mexidos, 1 pão francês com requeijão e café sem açúcar"
                        />
                        <button type="button" disabled={!texto.trim() || !temKey} onClick={analisarTexto} className="w-full neu-pill-lime py-3 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 disabled:opacity-50">
                            <Icon name="sparkles" className="w-4 h-4" /> Calcular com IA
                        </button>
                    </div>
                )}

                {modo === 'favoritos' && (
                    <div className="space-y-2 dieta-fade max-h-[50vh] overflow-y-auto">
                        {favoritos.length === 0 && (
                            <p className="text-xs text-slate-500 text-center py-6">Nenhum prato salvo ainda. Use a ⭐ em uma refeição ou crie em Cardápio &gt; Meus Pratos.</p>
                        )}
                        {favoritos.map((f) => (
                            <div key={f.id} className="flex items-center gap-2 p-2.5 rounded-2xl border border-slate-200 bg-slate-50/80">
                                <button type="button" onClick={() => onFavorito(f)} className="flex-1 min-w-0 text-left">
                                    <p className="text-sm font-bold truncate">{(TIPO_MAP[f.tipo] || {}).icone} {f.titulo}</p>
                                    <TotaisLinha t={totaisRefeicao(f)} />
                                </button>
                                <button type="button" onClick={() => onAjustarFavorito(f)} className="dieta-chip neu-icon-btn">Ajustar</button>
                                <button type="button" onClick={() => onFavorito(f)} className="dieta-chip neu-pill-lime">+ Add</button>
                            </div>
                        ))}
                    </div>
                )}

                <button type="button" onClick={onManual} className="w-full text-[11px] font-bold text-slate-500 hover:text-slate-800 underline underline-offset-2">
                    Prefiro preencher manualmente
                </button>
            </ModalBase>
        );
    }

    // ==================== ABA CARDÁPIO & DESPENSA ====================
    function AbaCardapio({ config, despensa, favoritos, plano, mostrarToast, setCarregandoIA, onRegistrarFavorito, onRegistrarReceita, onSalvarFavoritoReceita, onEnviarFaltantes, onAbater, onNovoFavorito, onEditarFavorito, onRemoverFavorito, onSalvarPlano }) {
        const [priorizarVencendo, setPriorizarVencendo] = useState(true);
        const [tipo, setTipo] = useState(tipoPorHora());
        const [rapido, setRapido] = useState(false);
        const [sugestoes, setSugestoes] = useState([]);
        const [aberta, setAberta] = useState(null);
        const [temKey, setTemKey] = useState(temGeminiKey());

        const vencendo = useMemo(() => despensa.filter((p) => p.dias_vencer !== null && p.dias_vencer <= 5).sort((a, b) => a.dias_vencer - b.dias_vencer), [despensa]);

        const gerar = async () => {
            if (!despensa.length) { mostrarToast('Sua despensa está vazia na aba Compras.', 'erro'); return; }
            const lista = [...despensa]
                .sort((a, b) => priorizarVencendo ? ((a.dias_vencer === null ? 999 : a.dias_vencer) - (b.dias_vencer === null ? 999 : b.dias_vencer)) : a.nome.localeCompare(b.nome))
                .slice(0, 90)
                .map((p) => ({ product_id: p.id, nome: p.nome, quantidade: p.stock, unidade: p.unidade, local: p.local, vence_em_dias: p.dias_vencer }));
            const objetivo = (OBJETIVOS.find((o) => o.id === config.objetivo) || OBJETIVOS[1]).label;
            const prompt = `Você é um nutricionista e chef brasileiro. Sugira de 3 a 5 receitas de ${(TIPO_MAP[tipo] || TIPO_MAP.almoco).label} usando PRINCIPALMENTE os itens disponíveis na despensa abaixo.
Objetivo do usuário: ${objetivo}. Meta diária: ${r0(config.kcal_meta)} kcal, ${r0(config.proteina_meta)}g proteína.
${config.restricoes ? `Restrições alimentares: ${config.restricoes}.` : ''}
${rapido ? 'Todas as receitas devem ficar prontas em até 15 minutos.' : ''}
${priorizarVencendo ? 'PRIORIZE itens com vence_em_dias pequeno (evitar desperdício).' : ''}
Considere temperos básicos (sal, óleo, alho, cebola) como disponíveis.
Despensa (JSON): ${JSON.stringify(lista)}
Responda SOMENTE com JSON:
{"receitas":[{"nome":"","tipo":"${tipo}","tempo_min":15,"porcao_g":350,"kcal":0,"proteina":0,"carbo":0,"gordura":0,"ingredientes_usados":[{"product_id":"id exato da despensa","nome":"","quantidade":0,"unidade":"mesma unidade do item na despensa"}],"ingredientes_faltantes":["item que precisaria comprar"],"preparo":["passo curto 1","passo curto 2"]}]}
Valores nutricionais por porção individual. Quantidades usadas na MESMA unidade informada na despensa.`;
            try {
                setCarregandoIA({ foto: '', frases: FRASES_DESPENSA, titulo: `${MASCOTE_NOME} está vasculhando a despensa...` });
                const res = await chamarGeminiJSON(null, [{ text: prompt }], { temperature: 0.7 });
                setCarregandoIA(null);
                const recs = (res && Array.isArray(res.receitas) ? res.receitas : []).map((r) => ({ ...r, _id: novoId('rec') }));
                if (!recs.length) throw new Error('Nenhuma receita retornada.');
                setSugestoes(recs);
                setAberta(recs[0]._id);
            } catch (e) {
                console.error(e);
                setCarregandoIA(null);
                mostrarToast('Não consegui gerar sugestões: ' + (e.message || 'erro'), 'erro');
            }
        };

        // Planejador
        const hojeKey = DIA_POR_GETDAY[new Date().getDay()];
        const setCelula = (dia, t, favId) => {
            const novo = { ...plano, [dia]: { ...(plano[dia] || {}), [t]: favId || '' } };
            onSalvarPlano(novo);
        };
        const favPorId = (id) => favoritos.find((f) => f.id === id);

        return (
            <div className="space-y-5">
                {/* Sugestões da despensa */}
                <section className="neu-card rounded-[26px] p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <Mascote modo="parado" className="w-14 h-14" />
                            <div>
                                <h3 className="text-sm font-extrabold">O que dá pra fazer com o que tem em casa?</h3>
                                <p className="text-[11px] text-slate-500">{despensa.length} item(ns) no estoque · {vencendo.length} vencendo em até 5 dias</p>
                            </div>
                        </div>
                    </div>

                    {vencendo.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                            {vencendo.slice(0, 8).map((p) => (
                                <span key={p.id} className={`dieta-chip ${p.dias_vencer < 0 ? 'bg-rose-100 text-rose-700' : p.dias_vencer <= 2 ? 'bg-amber-100 text-amber-800' : 'bg-lime-100 text-lime-800'}`}>
                                    {p.nome} · {p.dias_vencer < 0 ? 'vencido' : p.dias_vencer === 0 ? 'hoje' : `${p.dias_vencer}d`}
                                </span>
                            ))}
                        </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                        {TIPOS_REFEICAO.map((t) => (
                            <button key={t.id} type="button" onClick={() => setTipo(t.id)} className={`dieta-chip ${tipo === t.id ? 'neu-pill-lime' : 'neu-icon-btn'}`}>{t.icone} {t.curto}</button>
                        ))}
                        <span className="w-px h-5 bg-slate-300 mx-1" />
                        <button type="button" onClick={() => setRapido((v) => !v)} className={`dieta-chip ${rapido ? 'neu-pill-accent' : 'neu-icon-btn'}`}>⚡ &lt;15 min</button>
                        <button type="button" onClick={() => setPriorizarVencendo((v) => !v)} className={`dieta-chip ${priorizarVencendo ? 'neu-pill-accent' : 'neu-icon-btn'}`}>⏳ Priorizar vencendo</button>
                    </div>
                    {(config.restricoes || config.objetivo) && (
                        <p className="text-[10px] text-slate-500">Usando seu objetivo ({(OBJETIVOS.find((o) => o.id === config.objetivo) || OBJETIVOS[1]).label}){config.restricoes ? ` e restrições: ${config.restricoes}` : ''}.</p>
                    )}

                    {!temKey && <ChaveGeminiAviso onSalva={() => setTemKey(true)} />}

                    <button type="button" disabled={!temKey} onClick={gerar} className="w-full neu-pill-lime py-3 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 disabled:opacity-50">
                        <Icon name="wand-2" className="w-4 h-4" /> Sugerir refeições
                    </button>

                    {sugestoes.length > 0 && (
                        <div className="space-y-2.5">
                            {sugestoes.map((r) => {
                                const open = aberta === r._id;
                                const faltantes = (r.ingredientes_faltantes || []).filter(Boolean);
                                return (
                                    <div key={r._id} className="rounded-2xl border border-slate-200 bg-white/70 p-3 dieta-fade">
                                        <button type="button" onClick={() => setAberta(open ? null : r._id)} className="w-full flex items-center justify-between gap-2 text-left">
                                            <div className="min-w-0">
                                                <p className="text-sm font-bold truncate">{r.nome}</p>
                                                <div className="flex flex-wrap gap-x-3 text-[11px] font-semibold text-slate-500">
                                                    <span>⏱ {r0(r.tempo_min) || '?'} min</span>
                                                    <span className="text-slate-800 font-extrabold">{r0(r.kcal)} kcal</span>
                                                    <span>P {r1(r.proteina)}g</span><span>C {r1(r.carbo)}g</span><span>G {r1(r.gordura)}g</span>
                                                </div>
                                            </div>
                                            <Icon name={open ? 'chevron-up' : 'chevron-down'} className="w-4 h-4 text-slate-400" />
                                        </button>
                                        {open && (
                                            <div className="mt-3 space-y-3 dieta-fade">
                                                <div className="flex flex-wrap gap-1.5">
                                                    {(r.ingredientes_usados || []).map((u, i) => (
                                                        <span key={i} className="dieta-chip bg-emerald-50 text-emerald-800 border border-emerald-100">✓ {u.nome}{num(u.quantidade) ? ` · ${r1(u.quantidade)} ${u.unidade || ''}` : ''}</span>
                                                    ))}
                                                    {faltantes.map((f, i) => (
                                                        <span key={`f${i}`} className="dieta-chip bg-rose-50 text-rose-700 border border-rose-100">+ {f}</span>
                                                    ))}
                                                </div>
                                                {(r.preparo || []).length > 0 && (
                                                    <ol className="list-decimal pl-5 space-y-0.5 text-xs text-slate-600">
                                                        {r.preparo.map((p, i) => <li key={i}>{p}</li>)}
                                                    </ol>
                                                )}
                                                <div className="flex flex-wrap gap-2">
                                                    <button type="button" onClick={() => onRegistrarReceita(r)} className="dieta-chip neu-pill-lime !py-2">✓ Registrar hoje</button>
                                                    <button type="button" onClick={() => onSalvarFavoritoReceita(r)} className="dieta-chip neu-icon-btn !py-2">⭐ Favoritar</button>
                                                    {faltantes.length > 0 && (
                                                        <button type="button" onClick={() => onEnviarFaltantes(faltantes)} className="dieta-chip neu-icon-btn !py-2">🛒 Faltantes p/ lista</button>
                                                    )}
                                                    {(r.ingredientes_usados || []).length > 0 && (
                                                        <button type="button" onClick={() => onAbater(r)} className="dieta-chip neu-icon-btn !py-2">📦 Abater da despensa</button>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>

                {/* Meus pratos */}
                <section className="neu-card rounded-[26px] p-5 space-y-3">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-extrabold flex items-center gap-2"><Icon name="star" className="w-4 h-4" /> Meus Pratos</h3>
                        <button type="button" onClick={onNovoFavorito} className="dieta-chip neu-pill-lime !py-1.5">+ Novo prato</button>
                    </div>
                    {favoritos.length === 0 ? (
                        <p className="text-xs text-slate-500">Salve refeições que você come sempre para registrar com 1 clique.</p>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {favoritos.map((f) => (
                                <div key={f.id} className="flex items-center gap-2 p-2.5 rounded-2xl border border-slate-200 bg-white/60">
                                    <div className="w-10 h-10 rounded-xl bg-lime-50 flex items-center justify-center text-xl shrink-0">{(TIPO_MAP[f.tipo] || TIPO_MAP.almoco).icone}</div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-bold truncate">{f.titulo}</p>
                                        <TotaisLinha t={totaisRefeicao(f)} />
                                    </div>
                                    <button type="button" onClick={() => onRegistrarFavorito(f)} className="p-1.5 rounded-lg hover:bg-lime-50 text-lime-700" title="Registrar hoje"><Icon name="plus-circle" className="w-4 h-4" /></button>
                                    <button type="button" onClick={() => onEditarFavorito(f)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600" title="Editar"><Icon name="edit" className="w-4 h-4" /></button>
                                    <button type="button" onClick={() => onRemoverFavorito(f)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600" title="Excluir"><Icon name="trash-2" className="w-4 h-4" /></button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Planejador semanal */}
                <section className="neu-card rounded-[26px] p-5 space-y-3">
                    <h3 className="text-sm font-extrabold flex items-center gap-2"><Icon name="calendar" className="w-4 h-4" /> Planejador da semana</h3>
                    {favoritos.length === 0 ? (
                        <p className="text-xs text-slate-500">Crie alguns pratos em "Meus Pratos" para montar o cardápio da semana.</p>
                    ) : (
                        <div className="overflow-x-auto no-scrollbar -mx-1 px-1">
                            <table className="w-full min-w-[640px] text-xs border-separate" style={{ borderSpacing: '4px' }}>
                                <thead>
                                    <tr>
                                        <th className="w-20"></th>
                                        {DIAS_SEMANA.map((d) => (
                                            <th key={d.id} className={`py-1 rounded-lg font-extrabold ${d.id === hojeKey ? 'neu-pill-lime' : 'text-slate-500'}`}>{d.label}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {TIPOS_REFEICAO.map((t) => (
                                        <tr key={t.id}>
                                            <td className="text-[11px] font-bold text-slate-500 whitespace-nowrap">{t.icone} {t.curto}</td>
                                            {DIAS_SEMANA.map((d) => {
                                                const favId = (plano[d.id] || {})[t.id] || '';
                                                const fav = favPorId(favId);
                                                return (
                                                    <td key={d.id} className="align-top">
                                                        <div className={`rounded-xl p-1 ${fav ? 'bg-lime-50 border border-lime-100' : 'bg-slate-50 border border-slate-100'}`}>
                                                            <select
                                                                value={favId}
                                                                onChange={(e) => setCelula(d.id, t.id, e.target.value)}
                                                                className="w-full bg-transparent text-[10px] font-semibold outline-none !shadow-none !border-0 !p-0.5"
                                                                style={{ background: 'transparent' }}
                                                            >
                                                                <option value="">—</option>
                                                                {favoritos.map((f) => <option key={f.id} value={f.id}>{f.titulo}</option>)}
                                                            </select>
                                                            {fav && d.id === hojeKey && (
                                                                <button type="button" onClick={() => onRegistrarFavorito(fav, t.id)} className="w-full mt-1 text-[9px] font-extrabold text-lime-800 hover:underline">+ registrar</button>
                                                            )}
                                                        </div>
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>
        );
    }

    // ==================== ABA HISTÓRICO & METAS ====================
    function AbaHistorico({ dias, config, metasDoDia, onSalvarConfig, mostrarToast }) {
        const [janela, setJanela] = useState(7);
        const [form, setForm] = useState(config);
        const [permNotif, setPermNotif] = useState(statusPermissaoNotif);
        useEffect(() => { setForm(config); }, [config]);

        const testarNotificacao = async () => {
            const res = await pedirPermissaoNotif();
            setPermNotif(res);
            if (res === 'granted') {
                await dispararNotificacaoAgua('💧 Hora de beber água!', `${MASCOTE_NOME} passando para lembrar da sua hidratação!`);
                if (mostrarToast) mostrarToast('Notificação de teste enviada!');
            } else if (res === 'denied') {
                if (mostrarToast) mostrarToast('Notificações bloqueadas no navegador. Libere nas configurações do site.', 'erro');
            } else {
                if (mostrarToast) mostrarToast('Este navegador não suporta notificações.', 'erro');
            }
        };

        const serie = useMemo(() => {
            const hoje = hojeISO();
            const arr = [];
            for (let i = janela - 1; i >= 0; i--) {
                const iso = deslocarData(hoje, -i);
                const t = totaisDia(dias[iso]);
                const m = metasDoDia(iso);
                const registrado = Boolean(dias[iso] && (((dias[iso].refeicoes || []).length) || ((dias[iso].agua || []).length)));
                arr.push({ iso, ...t, metaKcal: m.kcal, metaAgua: m.agua, registrado });
            }
            return arr;
        }, [dias, janela, config]);

        const registrados = serie.filter((d) => d.registrado);
        const mediaKcal = registrados.length ? registrados.reduce((a, d) => a + d.kcal, 0) / registrados.length : 0;
        const mediaAgua = registrados.length ? registrados.reduce((a, d) => a + d.agua, 0) / registrados.length : 0;
        const diasAguaOk = serie.filter((d) => d.agua >= d.metaAgua && d.metaAgua > 0).length;

        const streak = useMemo(() => {
            let n = 0;
            let iso = hojeISO();
            const tem = (x) => Boolean(dias[x] && (((dias[x].refeicoes || []).length) || ((dias[x].agua || []).length)));
            if (!tem(iso)) iso = deslocarData(iso, -1);
            while (tem(iso) && n < 3650) { n++; iso = deslocarData(iso, -1); }
            return n;
        }, [dias]);

        const Grafico = ({ campo, metaCampo, cor, unidade }) => {
            const max = Math.max(1, ...serie.map((d) => Math.max(d[campo], d[metaCampo]))) * 1.15;
            const W = serie.length * 24;
            const H = 110;
            return (
                <svg viewBox={`0 0 ${W} ${H + 16}`} className="w-full h-36" preserveAspectRatio="none">
                    {serie.map((d, i) => {
                        const h = (d[campo] / max) * H;
                        const hm = (d[metaCampo] / max) * H;
                        const bw = 14;
                        const x = i * 24 + 5;
                        const ok = d[campo] >= d[metaCampo] * 0.9 && (campo !== 'kcal' || d[campo] <= d[metaCampo] * 1.1);
                        return (
                            <g key={d.iso}>
                                <title>{`${parseISO(d.iso).toLocaleDateString('pt-BR')}: ${r0(d[campo])} ${unidade} / meta ${r0(d[metaCampo])}`}</title>
                                <rect x={x} y={H - h} width={bw} height={Math.max(0, h)} rx="4" style={{ fill: cor, opacity: ok ? 1 : 0.55 }} />
                                <line x1={x - 3} x2={x + bw + 3} y1={H - hm} y2={H - hm} strokeWidth="2" strokeDasharray="3 2" style={{ stroke: 'var(--d-p)' }} />
                                {(janela <= 7 || i % 5 === 0) && (
                                    <text x={x + bw / 2} y={H + 12} textAnchor="middle" fontSize="8" fill="#64748b">{parseISO(d.iso).getDate()}</text>
                                )}
                            </g>
                        );
                    })}
                </svg>
            );
        };

        const setF = (k, v) => setForm((p) => ({ ...p, [k]: v }));
        const pesoNum = num(form.peso_kg);

        return (
            <div className="space-y-5">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {[
                        { t: 'Sequência', v: `${streak} dia(s)`, s: 'registrando seguidos', i: '🔥' },
                        { t: 'Média kcal', v: r0(mediaKcal), s: `meta ${r0(config.kcal_meta)}`, i: '🍽️' },
                        { t: 'Média água', v: `${(mediaAgua / 1000).toFixed(1).replace('.', ',')} L`, s: `meta ${(num(config.agua_meta_ml) / 1000).toFixed(1).replace('.', ',')} L`, i: '💧' },
                        { t: 'Água na meta', v: `${diasAguaOk}/${janela}`, s: 'dias no período', i: '🎯' }
                    ].map((c) => (
                        <div key={c.t} className="neu-card rounded-[22px] p-4">
                            <p className="text-[11px] font-bold text-slate-500">{c.i} {c.t}</p>
                            <p className="text-xl font-extrabold tracking-tight mt-1">{c.v}</p>
                            <p className="text-[10px] text-slate-400">{c.s}</p>
                        </div>
                    ))}
                </div>

                <section className="neu-card rounded-[26px] p-5 space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-extrabold">Evolução</h3>
                        <div className="flex gap-1 p-1 rounded-xl bg-slate-100">
                            {[7, 30].map((n) => (
                                <button key={n} type="button" onClick={() => setJanela(n)} className={`px-3 py-1 rounded-lg text-xs font-bold ${janela === n ? 'neu-pill-lime' : 'text-slate-500'}`}>{n} dias</button>
                            ))}
                        </div>
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        <div>
                            <p className="text-[11px] font-bold text-slate-500 mb-1">🔥 Calorias vs. meta <span className="text-slate-400">(linha tracejada)</span></p>
                            <Grafico campo="kcal" metaCampo="metaKcal" cor="var(--d-kcal)" unidade="kcal" />
                        </div>
                        <div>
                            <p className="text-[11px] font-bold text-slate-500 mb-1">💧 Hidratação vs. meta</p>
                            <Grafico campo="agua" metaCampo="metaAgua" cor="var(--d-agua)" unidade="ml" />
                        </div>
                    </div>
                </section>

                <section className="neu-card rounded-[26px] p-5 space-y-4">
                    <div className="flex items-center gap-3">
                        <Mascote modo="parado" className="w-12 h-12" />
                        <div>
                            <h3 className="text-sm font-extrabold">Metas & preferências</h3>
                            <p className="text-[11px] text-slate-500">Usadas no painel do dia e nas sugestões de cardápio.</p>
                        </div>
                    </div>
                    <form
                        className="space-y-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            onSalvarConfig({
                                agua_meta_ml: r0(form.agua_meta_ml), kcal_meta: r0(form.kcal_meta),
                                proteina_meta: r0(form.proteina_meta), carbo_meta: r0(form.carbo_meta), gordura_meta: r0(form.gordura_meta),
                                peso_kg: form.peso_kg === '' ? '' : r1(form.peso_kg), objetivo: form.objetivo, restricoes: String(form.restricoes || '').trim(),
                                bonus_treino_ativo: Boolean(form.bonus_treino_ativo), bonus_kcal: r0(form.bonus_kcal), bonus_agua_ml: r0(form.bonus_agua_ml),
                                lembrete_agua_ativo: form.lembrete_agua_ativo !== false,
                                lembrete_agua_intervalo_h: Math.max(1, Math.min(12, r0(form.lembrete_agua_intervalo_h) || 3)),
                                lembrete_agua_inicio_h: Math.max(0, Math.min(23, form.lembrete_agua_inicio_h === '' ? 8 : r0(form.lembrete_agua_inicio_h))),
                                lembrete_agua_fim_h: Math.max(1, Math.min(24, form.lembrete_agua_fim_h === '' ? 22 : r0(form.lembrete_agua_fim_h)))
                            });
                        }}
                    >
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            <label className="space-y-1">
                                <span className="text-[11px] font-bold text-slate-500">Peso (kg)</span>
                                <input type="number" step="0.1" className="w-full text-xs px-3 py-2 rounded-xl" value={form.peso_kg} onChange={(e) => setF('peso_kg', e.target.value)} />
                            </label>
                            <label className="space-y-1">
                                <span className="text-[11px] font-bold text-slate-500">Meta de água (ml)</span>
                                <input type="number" className="w-full text-xs px-3 py-2 rounded-xl" value={form.agua_meta_ml} onChange={(e) => setF('agua_meta_ml', e.target.value)} />
                            </label>
                            <div className="flex items-end">
                                <button type="button" disabled={!pesoNum} onClick={() => setF('agua_meta_ml', Math.round(pesoNum * 35))} className="w-full neu-icon-btn py-2 rounded-xl text-[11px] font-bold disabled:opacity-40">
                                    💧 Calcular pelo peso ({pesoNum ? `${Math.round(pesoNum * 35)} ml` : 'peso × 35 ml'})
                                </button>
                            </div>
                            <label className="space-y-1">
                                <span className="text-[11px] font-bold text-slate-500">Calorias (kcal)</span>
                                <input type="number" className="w-full text-xs px-3 py-2 rounded-xl" value={form.kcal_meta} onChange={(e) => setF('kcal_meta', e.target.value)} />
                            </label>
                            <label className="space-y-1">
                                <span className="text-[11px] font-bold text-slate-500">Proteína (g)</span>
                                <input type="number" className="w-full text-xs px-3 py-2 rounded-xl" value={form.proteina_meta} onChange={(e) => setF('proteina_meta', e.target.value)} />
                            </label>
                            <label className="space-y-1">
                                <span className="text-[11px] font-bold text-slate-500">Carboidrato (g)</span>
                                <input type="number" className="w-full text-xs px-3 py-2 rounded-xl" value={form.carbo_meta} onChange={(e) => setF('carbo_meta', e.target.value)} />
                            </label>
                            <label className="space-y-1">
                                <span className="text-[11px] font-bold text-slate-500">Gordura (g)</span>
                                <input type="number" className="w-full text-xs px-3 py-2 rounded-xl" value={form.gordura_meta} onChange={(e) => setF('gordura_meta', e.target.value)} />
                            </label>
                        </div>

                        <div className="space-y-2">
                            <span className="text-[11px] font-bold text-slate-500">Objetivo</span>
                            <div className="flex flex-wrap gap-2">
                                {OBJETIVOS.map((o) => (
                                    <button key={o.id} type="button" onClick={() => setF('objetivo', o.id)} className={`dieta-chip ${form.objetivo === o.id ? 'neu-pill-lime' : 'neu-icon-btn'}`}>{o.label}</button>
                                ))}
                            </div>
                        </div>

                        <label className="block space-y-1">
                            <span className="text-[11px] font-bold text-slate-500">Restrições alimentares</span>
                            <input className="w-full text-xs px-3 py-2 rounded-xl" placeholder="Ex: sem lactose, vegetariano, sem amendoim" value={form.restricoes} onChange={(e) => setF('restricoes', e.target.value)} />
                        </label>

                        <div className="rounded-2xl bg-black/5 p-3 space-y-2">
                            <label className="flex items-center gap-2 text-xs font-bold">
                                <input type="checkbox" checked={Boolean(form.bonus_treino_ativo)} onChange={(e) => setF('bonus_treino_ativo', e.target.checked)} className="w-4 h-4 accent-lime-600" />
                                🏋️ Bônus em dia de treino (detecta treinos registrados na aba Treinos)
                            </label>
                            {form.bonus_treino_ativo && (
                                <div className="grid grid-cols-2 gap-3">
                                    <label className="space-y-1">
                                        <span className="text-[11px] font-bold text-slate-500">+ kcal</span>
                                        <input type="number" className="w-full text-xs px-3 py-2 rounded-xl" value={form.bonus_kcal} onChange={(e) => setF('bonus_kcal', e.target.value)} />
                                    </label>
                                    <label className="space-y-1">
                                        <span className="text-[11px] font-bold text-slate-500">+ água (ml)</span>
                                        <input type="number" className="w-full text-xs px-3 py-2 rounded-xl" value={form.bonus_agua_ml} onChange={(e) => setF('bonus_agua_ml', e.target.value)} />
                                    </label>
                                </div>
                            )}
                        </div>

                        <div className="rounded-2xl bg-black/5 p-3 space-y-2.5">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                                <label className="flex items-center gap-2 text-xs font-bold">
                                    <input type="checkbox" checked={form.lembrete_agua_ativo !== false} onChange={(e) => setF('lembrete_agua_ativo', e.target.checked)} className="w-4 h-4 accent-sky-600" />
                                    🔔 Lembrete de beber água (quando a meta ainda não foi batida)
                                </label>
                                <button type="button" onClick={testarNotificacao} className="dieta-chip neu-icon-btn text-[10px]">
                                    <Icon name="bell" className="w-3 h-3" /> {permNotif === 'granted' ? 'Testar notificação' : 'Ativar notificações'}
                                </button>
                            </div>
                            {form.lembrete_agua_ativo !== false && (
                                <div className="grid grid-cols-3 gap-2">
                                    <label className="space-y-1">
                                        <span className="text-[11px] font-bold text-slate-500">A cada (horas)</span>
                                        <input type="number" min="1" max="12" className="w-full text-xs px-3 py-2 rounded-xl" value={form.lembrete_agua_intervalo_h ?? 3} onChange={(e) => setF('lembrete_agua_intervalo_h', e.target.value)} />
                                    </label>
                                    <label className="space-y-1">
                                        <span className="text-[11px] font-bold text-slate-500">Das (h)</span>
                                        <input type="number" min="0" max="23" className="w-full text-xs px-3 py-2 rounded-xl" value={form.lembrete_agua_inicio_h ?? 8} onChange={(e) => setF('lembrete_agua_inicio_h', e.target.value)} />
                                    </label>
                                    <label className="space-y-1">
                                        <span className="text-[11px] font-bold text-slate-500">Até (h)</span>
                                        <input type="number" min="1" max="24" className="w-full text-xs px-3 py-2 rounded-xl" value={form.lembrete_agua_fim_h ?? 22} onChange={(e) => setF('lembrete_agua_fim_h', e.target.value)} />
                                    </label>
                                </div>
                            )}
                            <p className="text-[10px] text-slate-500">
                                {permNotif === 'denied'
                                    ? 'Notificações bloqueadas nas configurações do navegador; o aviso visual no app continua ativo.'
                                    : 'Dispara notificação do sistema e aviso no app enquanto ele estiver aberto ou em segundo plano.'}
                            </p>
                        </div>

                        <button type="submit" className="neu-pill-lime px-5 py-2.5 rounded-2xl text-xs font-extrabold">Salvar metas</button>
                    </form>
                </section>
            </div>
        );
    }

    // ==================== MONITOR GLOBAL DE LEMBRETE DE ÁGUA ====================
    function MonitorLembreteAguaGlobal({ user, mostrarToast }) {
        const uid = user && user.uid;
        const escopo = useMemo(() => (uid ? { escopo: 'pessoal', uid } : null), [uid]);
        const [config, setConfig] = useState(CONFIG_PADRAO);
        const [dias, setDias] = useState([]);
        const [treinos, setTreinos] = useState([]);

        useEffect(() => {
            if (!uid || !escopo) return;
            const sil = () => {};
            const unsubs = [
                CB.subscribeCollection('dieta_config', (docs) => {
                    const d = docs.find((x) => x.id === 'principal');
                    setConfig({ ...CONFIG_PADRAO, ...(d || {}) });
                }, sil, escopo),
                CB.subscribeCollection('dieta_dias', (d) => setDias(d), sil, escopo),
                CB.subscribeCollection('treinos_sessoes', (d) => setTreinos(d), sil, escopo)
            ];
            return () => unsubs.forEach((u) => u && u());
        }, [uid, escopo]);

        useEffect(() => {
            if (!uid) return;
            const chaveUlt = `cc2_agua_lembrete_ms_${uid}`;
            const checar = () => {
                const hoje = hojeISO();
                const diaHoje = dias.find((d) => d.id === hoje) || { agua: [], refeicoes: [] };
                const bonus = Boolean(config.bonus_treino_ativo && treinos.some((s) => s.data === hoje));
                const st = calcularStatusLembreteAgua(diaHoje, config, bonus, new Date());
                if (!st.deveNotificar) return;
                let ultMs = 0;
                try { ultMs = Number(localStorage.getItem(chaveUlt) || 0); } catch (e) {}
                const agoraMs = Date.now();
                if (agoraMs - ultMs < st.intervaloMin * 60000) return;
                try { localStorage.setItem(chaveUlt, String(agoraMs)); } catch (e) {}
                const corpo = `Faltam ${st.faltamMl} ml para sua meta de hoje (${st.agua}/${st.meta} ml).`;
                dispararNotificacaoAgua('💧 Hora de beber água!', corpo);
                if (mostrarToast) mostrarToast(`💧 Hora de beber água! Faltam ${st.faltamMl} ml hoje.`);
            };
            checar();
            const id = setInterval(checar, 60000);
            const onVis = () => { if (!document.hidden) checar(); };
            document.addEventListener('visibilitychange', onVis);
            return () => {
                clearInterval(id);
                document.removeEventListener('visibilitychange', onVis);
            };
        }, [uid, config, dias, treinos]);

        return null;
    }

    // Exporta utilitários usados pelo card do Início e pelo App
    window.DietaCore = {
        totaisDia, CONFIG_PADRAO, MASCOTE_SRC, MASCOTE_NOME,
        calcularStatusLembreteAgua, dispararNotificacaoAgua, pedirPermissaoNotif
    };
    window.MonitorLembreteAguaGlobal = MonitorLembreteAguaGlobal;
    window.ModuloDieta = ModuloDieta;
})();
