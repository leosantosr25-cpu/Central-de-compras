const { useState, useEffect, useMemo } = React;
const {
    CB, Icon, NavBtn, DesktopNavBtn,
    fmtLocal, hojeISO, dinheiro
} = window;

// ==================== CONFIGURAÇÃO VISUAL POR TEMA / E-MAIL ====================
// leosantos.r25@gmail.com -> temaAtivo === 'comic' (estética fiel aos prints)
// anatherezafnbf@gmail.com -> temaAtivo === 'aventura' (espaço reservado para estética da Ana)
const FIN_THEMES = {
    comic: {
        isComic: true,
        stroke: '#141310',
        strokeW: 2.5,
        green: '#4c8c32',
        red: '#c9382b',
        orange: '#db5c26',
        blue: '#2d6b99',
        ochre: '#e0a319',
        track: '#e6dac0',
        muted: '#5a5242',
        heroWave1: '#4c8c32',
        heroWave2: '#d99b18',
    },
    // Estética Hora de Aventura / Sticker Book para anatherezafnbf@gmail.com
    aventura: {
        isComic: false,
        isAventura: true,
        stroke: '#1f3a5f',
        strokeW: 2.5,
        green: '#68c96b',
        red: '#ff7b72',
        orange: '#ff9e4f',
        blue: '#5db7e8',
        ochre: '#ffd24c',
        track: '#e6f4fc',
        muted: '#4a6384',
        heroWave1: '#7fd37d',
        heroWave2: '#ffd966',
    },
    padrao: {
        isComic: false,
        stroke: '#1f2a35',
        strokeW: 1.5,
        green: '#2f855a',
        red: '#c53030',
        orange: '#dd6b20',
        blue: '#2b6cb0',
        ochre: '#d69e2e',
        track: '#dbe4ec',
        muted: '#64748b',
        heroWave1: '#467573',
        heroWave2: '#c5f01e',
    }
};

const CATEGORIAS_GASTO = [
    { id: 'delivery',   label: 'Delivery',   icon: 'utensils', corKey: 'orange' },
    { id: 'transporte', label: 'Transporte', icon: 'car',      corKey: 'ochre' },
    { id: 'lazer',      label: 'Lazer',      icon: 'smile',    corKey: 'blue' },
    { id: 'saude',      label: 'Saúde',      icon: 'heart',    corKey: 'red' },
    { id: 'outros',     label: 'Outros',     icon: 'tag',      corKey: 'green' },
];

const FIXOS_MODELO = [
    { nome: 'Aluguel / Moradia', valor: 1200, categoria: 'Moradia', dia_vencimento: 5 },
    { nome: 'Internet + Celular', valor: 150, categoria: 'Contas', dia_vencimento: 10 },
    { nome: 'Energia / Água', valor: 180, categoria: 'Contas', dia_vencimento: 15 },
    { nome: 'Academia', valor: 110, categoria: 'Saúde', dia_vencimento: 10 },
    { nome: 'Assinaturas', valor: 65, categoria: 'Serviços', dia_vencimento: 20 },
];

const MESES_PT = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const MESES_CURTOS = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const DIAS_SEG_DOM = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const DIAS_EXTENSO = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

// ==================== UTILITÁRIOS DE DATA E MOEDA ====================
function brl(valor, comCentavos = true) {
    const n = Number(valor || 0);
    return n.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
        minimumFractionDigits: comCentavos ? 2 : 0,
        maximumFractionDigits: comCentavos ? 2 : 0,
    });
}

function parseISO(iso) {
    if (!iso) return new Date();
    const [y, m, d] = String(iso).split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
}

function inicioSemanaSeg(dataRef) {
    const d = new Date(dataRef.getFullYear(), dataRef.getMonth(), dataRef.getDate());
    const dow = d.getDay(); // 0=Dom, 1=Seg...
    const diff = dow === 0 ? -6 : 1 - dow;
    d.setDate(d.getDate() + diff);
    return d;
}

function diasDaSemanaISO(segundaDate) {
    const arr = [];
    for (let i = 0; i < 7; i++) {
        const d = new Date(segundaDate.getFullYear(), segundaDate.getMonth(), segundaDate.getDate() + i);
        arr.push(fmtLocal(d));
    }
    return arr;
}

function chaveMes(dateObj) {
    return `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}`;
}

function formatarDiaCurto(iso) {
    if (!iso) return '';
    const d = parseISO(iso);
    return `${String(d.getDate()).padStart(2, '0')} ${MESES_CURTOS[d.getMonth()]}`;
}

function saudacaoAtual() {
    const h = new Date().getHours();
    if (h < 12) return 'BOM DIA!';
    if (h < 18) return 'BOA TARDE!';
    return 'BOA NOITE!';
}

function dataCabecalhoPT() {
    const d = new Date();
    return `${DIAS_EXTENSO[d.getDay()]}, ${d.getDate()} De ${MESES_PT[d.getMonth()]}`;
}

function semanasRestantesNoMes(mesChave) {
    const hoje = new Date();
    const [y, m] = mesChave.split('-').map(Number);
    const ultimoDia = new Date(y, m, 0).getDate();
    if (hoje.getFullYear() === y && hoje.getMonth() + 1 === m) {
        const diasRest = Math.max(1, ultimoDia - hoje.getDate() + 1);
        return Math.max(1, Math.ceil(diasRest / 7));
    }
    return 4;
}

// ==================== ILUSTRAÇÕES SVG TEMÁTICAS ====================
function IlustracaoDelivery({ palette }) {
    if (palette.isAventura) {
        return (
            <svg viewBox="0 0 88 76" className="w-16 h-14 shrink-0" fill="none">
                <rect x="4" y="6" width="80" height="64" rx="18" fill="#cdbcf5" stroke={palette.stroke} strokeWidth={palette.strokeW} />
                <circle cx="18" cy="18" r="2.2" fill="#fffdf5" />
                <circle cx="72" cy="20" r="2.5" fill="#ffd966" stroke={palette.stroke} strokeWidth="1.5" />
                <path d="M20 44 C20 26, 68 26, 68 44 Z" fill="#ffa95c" stroke={palette.stroke} strokeWidth={palette.strokeW} />
                <path d="M18 44 Q26 50 34 44 Q42 50 50 44 Q58 50 70 44 L70 50 L18 50 Z" fill="#7fd37d" stroke={palette.stroke} strokeWidth={palette.strokeW} strokeLinejoin="round" />
                <rect x="21" y="50" width="46" height="9" rx="4.5" fill="#ffd966" stroke={palette.stroke} strokeWidth={palette.strokeW} />
                {/* Rostinho cartoon Hora de Aventura */}
                <circle cx="37" cy="36" r="2.1" fill={palette.stroke} />
                <circle cx="51" cy="36" r="2.1" fill={palette.stroke} />
                <path d="M40 39 Q44 43 48 39" stroke={palette.stroke} strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="32" cy="38" r="2.2" fill="#ff8f85" opacity="0.85" />
                <circle cx="56" cy="38" r="2.2" fill="#ff8f85" opacity="0.85" />
            </svg>
        );
    }
    return (
        <svg viewBox="0 0 88 72" className="w-16 h-14 shrink-0" fill="none">
            <rect x="4" y="6" width="80" height="60" rx="6" fill={palette.ochre} stroke={palette.stroke} strokeWidth={palette.strokeW} />
            <path d="M18 46 C18 32, 70 32, 70 46 Z" fill={palette.orange} stroke={palette.stroke} strokeWidth={palette.strokeW} />
            <rect x="16" y="46" width="56" height="8" rx="3" fill={palette.green} stroke={palette.stroke} strokeWidth={palette.strokeW} />
            <rect x="20" y="54" width="48" height="7" rx="3" fill="#fbf7ea" stroke={palette.stroke} strokeWidth={palette.strokeW} />
            <circle cx="34" cy="36" r="2.2" fill="#fbf7ea" />
            <circle cx="46" cy="34" r="2.2" fill="#fbf7ea" />
            <circle cx="56" cy="37" r="2.2" fill="#fbf7ea" />
            <path d="M32 23 Q34 17 32 13 M44 22 Q46 16 44 12 M56 23 Q58 17 56 13" stroke={palette.stroke} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
    );
}

function IlustracaoTrabalho({ palette }) {
    if (palette.isAventura) {
        return (
            <svg viewBox="0 0 88 76" className="w-16 h-14 shrink-0" fill="none">
                <rect x="4" y="6" width="80" height="64" rx="18" fill="#bfe6fa" stroke={palette.stroke} strokeWidth={palette.strokeW} />
                {/* Mochila verde estilo Finn + moeda dourada sorridente */}
                <rect x="22" y="20" width="44" height="40" rx="14" fill="#7fd37d" stroke={palette.stroke} strokeWidth={palette.strokeW} />
                <path d="M22 36 Q44 43 66 36" stroke={palette.stroke} strokeWidth={palette.strokeW} />
                <rect x="30" y="42" width="28" height="13" rx="6" fill="#4fb868" stroke={palette.stroke} strokeWidth={palette.strokeW} />
                <circle cx="64" cy="22" r="10" fill="#ffd966" stroke={palette.stroke} strokeWidth={palette.strokeW} />
                <circle cx="61.5" cy="21" r="1.4" fill={palette.stroke} />
                <circle cx="66.5" cy="21" r="1.4" fill={palette.stroke} />
                <path d="M62 24.5 Q64 26.5 66 24.5" stroke={palette.stroke} strokeWidth="1.6" strokeLinecap="round" />
            </svg>
        );
    }
    return (
        <svg viewBox="0 0 88 72" className="w-16 h-14 shrink-0" fill="none">
            <rect x="4" y="6" width="80" height="60" rx="6" fill={palette.green} stroke={palette.stroke} strokeWidth={palette.strokeW} />
            <rect x="16" y="24" width="56" height="34" rx="4" fill="#fbf7ea" stroke={palette.stroke} strokeWidth={palette.strokeW} />
            <path d="M33 24 V17 C33 15 35 14 37 14 H51 C53 14 55 15 55 17 V24" stroke={palette.stroke} strokeWidth={palette.strokeW} fill={palette.ochre} />
            <path d="M16 39 H72" stroke={palette.stroke} strokeWidth={palette.strokeW} />
            <rect x="39" y="34" width="10" height="10" rx="2" fill={palette.ochre} stroke={palette.stroke} strokeWidth={palette.strokeW} />
            <path d="M62 15 L68 11 L70 17" stroke="#fbf7ea" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

function IlustracaoMercado({ palette }) {
    if (palette.isAventura) {
        return (
            <svg viewBox="0 0 88 76" className="w-16 h-14 shrink-0" fill="none">
                <rect x="4" y="6" width="80" height="64" rx="18" fill="#c4ecd6" stroke={palette.stroke} strokeWidth={palette.strokeW} />
                {/* Cestinha fofa de Ooo com frutinhas sorridentes */}
                <circle cx="35" cy="31" r="8" fill="#ff8f85" stroke={palette.stroke} strokeWidth={palette.strokeW} />
                <circle cx="53" cy="30" r="8" fill="#ffd966" stroke={palette.stroke} strokeWidth={palette.strokeW} />
                <path d="M35 23 Q37 17 41 19" stroke={palette.stroke} strokeWidth="2" strokeLinecap="round" />
                <path d="M22 36 H66 L60 58 C59 60 57 61 55 61 H33 C31 61 29 60 28 58 Z" fill="#fffdf5" stroke={palette.stroke} strokeWidth={palette.strokeW} strokeLinejoin="round" />
                <circle cx="38" cy="48" r="2" fill={palette.stroke} />
                <circle cx="50" cy="48" r="2" fill={palette.stroke} />
                <path d="M41 51.5 Q44 54.5 47 51.5" stroke={palette.stroke} strokeWidth="2" strokeLinecap="round" />
            </svg>
        );
    }
    return (
        <svg viewBox="0 0 88 72" className="w-16 h-14 shrink-0" fill="none">
            <rect x="4" y="6" width="80" height="60" rx="6" fill={palette.blue} stroke={palette.stroke} strokeWidth={palette.strokeW} />
            <path d="M22 28 H68 L62 50 H28 Z" fill="#fbf7ea" stroke={palette.stroke} strokeWidth={palette.strokeW} strokeLinejoin="round" />
            <path d="M15 20 H22 L28 50" stroke={palette.stroke} strokeWidth={palette.strokeW} strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="33" cy="57" r="4.5" fill={palette.ochre} stroke={palette.stroke} strokeWidth={palette.strokeW} />
            <circle cx="57" cy="57" r="4.5" fill={palette.ochre} stroke={palette.stroke} strokeWidth={palette.strokeW} />
            <circle cx="40" cy="24" r="5" fill={palette.green} stroke={palette.stroke} strokeWidth="2" />
            <circle cx="52" cy="24" r="5" fill={palette.red} stroke={palette.stroke} strokeWidth="2" />
        </svg>
    );
}

// ==================== COMPONENTES DE GRÁFICOS SVG (ESTILO PRINT) ====================
function RingGauge({ percent, color, palette, size = 94, label }) {
    const clamped = Math.max(0, Math.min(100, Math.round(percent || 0)));
    const r = (size - 20) / 2;
    const cx = size / 2;
    const cy = size / 2;
    const circ = 2 * Math.PI * r;
    const offset = circ - (clamped / 100) * circ;
    return (
        <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                {/* Anel base com bordas marcadas */}
                <circle cx={cx} cy={cy} r={r + 7} fill="none" stroke={palette.stroke} strokeWidth={palette.strokeW} />
                <circle cx={cx} cy={cy} r={r} fill="none" stroke={palette.track} strokeWidth="12" />
                <circle
                    cx={cx}
                    cy={cy}
                    r={r}
                    fill="none"
                    stroke={color}
                    strokeWidth="12"
                    strokeDasharray={circ}
                    strokeDashoffset={offset}
                    strokeLinecap="butt"
                    transform={`rotate(-90 ${cx} ${cy})`}
                    style={{ transition: 'stroke-dashoffset 0.45s ease' }}
                />
                <circle cx={cx} cy={cy} r={r - 6} fill="none" stroke={palette.stroke} strokeWidth={palette.strokeW} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-none">
                <span className="fin-num-big text-xl" style={{ color: 'var(--fin-ink)' }}>{clamped}%</span>
                {label && <span className="text-[9px] font-bold uppercase tracking-wider mt-0.5" style={{ color: palette.muted }}>{label}</span>}
            </div>
        </div>
    );
}

function GraficoBarrasSemanas({ series, palette }) {
    const maxVal = Math.max(200, ...series.map(s => Math.max(s.ganhos, s.gastos)));
    const teto = Math.ceil(maxVal / 200) * 200;
    const ticks = [teto, Math.round(teto * 0.66), Math.round(teto * 0.33), 0];

    return (
        <div className="w-full">
            <div className="relative flex gap-2 pt-2">
                {/* Eixo Y */}
                <div className="flex flex-col justify-between text-[10px] font-bold pb-6 pr-1 text-right shrink-0 w-10" style={{ color: palette.muted }}>
                    {ticks.map((t, i) => (
                        <span key={i}>{t >= 1000 ? `${(t / 1000).toFixed(1).replace('.0', '')}k` : t}</span>
                    ))}
                </div>
                {/* Área com hachura */}
                <div className="flex-1">
                    <div className="fin-hatch-bg relative h-44 flex items-end justify-around px-2 pt-3 border-b-[2.5px]" style={{ borderColor: palette.stroke }}>
                        {series.map((s, idx) => {
                            const hGanho = Math.max(s.ganhos > 0 ? 6 : 0, Math.round((s.ganhos / teto) * 100));
                            const hGasto = Math.max(s.gastos > 0 ? 6 : 0, Math.round((s.gastos / teto) * 100));
                            return (
                                <div key={idx} className="flex flex-col items-center h-full justify-end group relative flex-1 max-w-[68px]">
                                    <div className="flex items-end gap-1.5 h-full w-full justify-center">
                                        <div
                                            title={`Ganhos (${s.label}): ${brl(s.ganhos)}`}
                                            className="w-4 sm:w-5 transition-all duration-300"
                                            style={{
                                                height: `${hGanho}%`,
                                                background: palette.green,
                                                border: `${palette.strokeW}px solid ${palette.stroke}`,
                                                borderBottom: 'none',
                                                borderRadius: palette.isComic ? '2px 2px 0 0' : '6px 6px 0 0'
                                            }}
                                        />
                                        <div
                                            title={`Gastos (${s.label}): ${brl(s.gastos)}`}
                                            className="w-4 sm:w-5 transition-all duration-300"
                                            style={{
                                                height: `${hGasto}%`,
                                                background: palette.red,
                                                border: `${palette.strokeW}px solid ${palette.stroke}`,
                                                borderBottom: 'none',
                                                borderRadius: palette.isComic ? '2px 2px 0 0' : '6px 6px 0 0'
                                            }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    {/* Eixo X */}
                    <div className="flex justify-around px-2 pt-2">
                        {series.map((s, idx) => (
                            <div key={idx} className="text-center flex-1 max-w-[68px]">
                                <span className={`text-[10px] font-extrabold uppercase block ${s.atual ? 'underline decoration-2' : ''}`} style={{ color: s.atual ? 'var(--fin-ink)' : palette.muted }}>
                                    {s.label}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

function GraficoGanhosDiarios({ dias, metaDiaria, palette }) {
    const maxVal = Math.max(metaDiaria * 1.25 || 100, ...dias.map(d => d.valor));
    const teto = Math.max(50, Math.ceil(maxVal / 50) * 50);
    const pctLinhaMeta = Math.min(96, Math.max(4, Math.round((metaDiaria / teto) * 100)));

    return (
        <div className="w-full">
            <div className="fin-hatch-bg relative h-40 flex items-end justify-around px-2 pt-4 border-b-[2.5px]" style={{ borderColor: palette.stroke }}>
                {/* Linha da meta diária */}
                {metaDiaria > 0 && (
                    <div
                        className="absolute left-0 right-0 border-t-2 border-dashed pointer-events-none z-10 flex justify-end"
                        style={{ bottom: `${pctLinhaMeta}%`, borderColor: palette.ochre }}
                    >
                        <span
                            className="text-[9px] font-extrabold px-1.5 py-0.5 -mt-3 mr-1"
                            style={{
                                background: palette.ochre,
                                color: '#141310',
                                border: `1.5px solid ${palette.stroke}`,
                                borderRadius: palette.isComic ? '2px' : '6px'
                            }}
                        >
                            Meta/dia: {brl(metaDiaria, false)}
                        </span>
                    </div>
                )}
                {dias.map((d) => {
                    const pct = Math.max(d.valor > 0 ? 7 : 0, Math.round((d.valor / teto) * 100));
                    const bateu = metaDiaria > 0 && d.valor >= metaDiaria;
                    return (
                        <div key={d.iso} className="flex flex-col items-center justify-end h-full flex-1 max-w-[54px] z-0">
                            {d.valor > 0 && (
                                <span className="text-[9px] font-extrabold mb-1 whitespace-nowrap" style={{ color: 'var(--fin-ink)' }}>
                                    {d.valor >= 1000 ? `${(d.valor / 1000).toFixed(1)}k` : Math.round(d.valor)}
                                </span>
                            )}
                            <div
                                title={`${d.label} (${formatarDiaCurto(d.iso)}): ${brl(d.valor)}`}
                                className="w-6 sm:w-8 transition-all duration-300"
                                style={{
                                    height: `${pct}%`,
                                    background: bateu ? palette.green : palette.ochre,
                                    border: d.valor > 0 ? `${palette.strokeW}px solid ${palette.stroke}` : 'none',
                                    borderBottom: 'none',
                                    borderRadius: palette.isComic ? '2px 2px 0 0' : '8px 8px 0 0'
                                }}
                            />
                        </div>
                    );
                })}
            </div>
            <div className="flex justify-around px-2 pt-2">
                {dias.map((d) => (
                    <div key={d.iso} className="text-center flex-1 max-w-[54px]">
                        <span className={`text-[10px] font-extrabold uppercase block ${d.ehHoje ? 'px-1 rounded' : ''}`} style={{
                            background: d.ehHoje ? palette.ochre : 'transparent',
                            color: d.ehHoje ? '#141310' : palette.muted
                        }}>
                            {d.label}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}

function GraficoDonutDistribuicao({ fatias, total, palette }) {
    const size = 160;
    const r = 56;
    const cx = size / 2;
    const cy = size / 2;
    const circ = 2 * Math.PI * r;
    const ativas = fatias.filter(f => f.valor > 0);
    let acumulado = 0;

    return (
        <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="relative shrink-0" style={{ width: size, height: size }}>
                <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                    <circle cx={cx} cy={cy} r={r + 12} fill="none" stroke={palette.stroke} strokeWidth={palette.strokeW} />
                    <circle cx={cx} cy={cy} r={r} fill="none" stroke={palette.track} strokeWidth="22" />
                    {total > 0 && ativas.map((f, idx) => {
                        const frac = f.valor / total;
                        const len = frac * circ;
                        const dashOffset = circ - acumulado;
                        acumulado += len;
                        return (
                            <circle
                                key={idx}
                                cx={cx}
                                cy={cy}
                                r={r}
                                fill="none"
                                stroke={f.cor}
                                strokeWidth="22"
                                strokeDasharray={`${len} ${circ - len}`}
                                strokeDashoffset={dashOffset}
                                transform={`rotate(-90 ${cx} ${cy})`}
                            />
                        );
                    })}
                    <circle cx={cx} cy={cy} r={r - 11} fill="var(--fin-surface)" stroke={palette.stroke} strokeWidth={palette.strokeW} />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                    <span className="text-[9px] font-extrabold uppercase tracking-wider" style={{ color: palette.muted }}>Total Mês</span>
                    <span className="fin-num-big text-lg leading-tight" style={{ color: 'var(--fin-ink)' }}>
                        {brl(total, false)}
                    </span>
                </div>
            </div>
            <div className="flex-1 w-full space-y-2">
                {fatias.map((f, idx) => {
                    const pct = total > 0 ? Math.round((f.valor / total) * 100) : 0;
                    return (
                        <div key={idx} className="flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                                <span
                                    className="w-3.5 h-3.5 shrink-0"
                                    style={{
                                        background: f.cor,
                                        border: `2px solid ${palette.stroke}`,
                                        borderRadius: palette.isComic ? '2px' : '4px'
                                    }}
                                />
                                <span className="font-bold truncate" style={{ color: 'var(--fin-ink)' }}>{f.label}</span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                <span className="fin-num font-extrabold" style={{ color: 'var(--fin-ink)' }}>{brl(f.valor, false)}</span>
                                <span className="text-[10px] font-bold w-8 text-right" style={{ color: palette.muted }}>{pct}%</span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// ==================== MÓDULO PRINCIPAL ====================
function ModuloFinancas({ user, temaAtivo = 'padrao', mostrarToast, executar, sair, subAbaInicial }) {
    const uid = user && user.uid;
    const modoLocal = CB && CB.mode === 'local';
    const escopoPessoal = useMemo(() => (uid ? { escopo: 'pessoal', uid } : null), [uid]);
    const palette = FIN_THEMES[temaAtivo] || FIN_THEMES.padrao;

    const [abaAtiva, setAbaAtiva] = useState('painel');
    useEffect(() => {
        if (subAbaInicial && subAbaInicial.aba) setAbaAtiva(subAbaInicial.aba);
    }, [subAbaInicial]);
    const [loading, setLoading] = useState(true);
    const [erroNuvem, setErroNuvem] = useState('');

    // Navegação temporal (Mês + Semana Seg–Dom)
    const [mesRef, setMesRef] = useState(() => chaveMes(new Date()));
    const [semanaInicioISO, setSemanaInicioISO] = useState(() => fmtLocal(inicioSemanaSeg(new Date())));

    // Coleções pessoais
    const [configDoc, setConfigDoc] = useState({
        meta_semanal_trabalho: 1000,
        meta_mensal_delivery: 400,
        meta_reserva_mensal: 800,
        ajustes_mercado: {}
    });
    const [fixos, setFixos] = useState([]);
    const [ganhos, setGanhos] = useState([]);
    const [gastos, setGastos] = useState([]);

    // Coleção compartilhada de Compras (integração automática de supermercado)
    const [comprasMercado, setComprasMercado] = useState([]);

    // Estados de edição rápida (Quick Add, Metas inline, Novo Fixo, Delivery rápido)
    const [qaValor, setQaValor] = useState('');
    const [qaCat, setQaCat] = useState('delivery');
    const [qaDesc, setQaDesc] = useState('');
    const [qaData, setQaData] = useState(() => hojeISO());
    const [qaPedidos, setQaPedidos] = useState(1);

    const [delivValor, setDelivValor] = useState('');
    const [delivPedidos, setDelivPedidos] = useState(1);
    const [delivNota, setDelivNota] = useState('');

    const [novoFixoNome, setNovoFixoNome] = useState('');
    const [novoFixoValor, setNovoFixoValor] = useState('');
    const [novoFixoCat, setNovoFixoCat] = useState('Moradia');
    const [novoFixoDia, setNovoFixoDia] = useState('10');

    const [editMeta, setEditMeta] = useState(null); // 'trabalho' | 'delivery' | 'reserva' | 'ajuste_mercado'
    const [editMetaVal, setEditMetaVal] = useState('');
    const [editandoDia, setEditandoDia] = useState({}); // { 'YYYY-MM-DD': string }
    const [editandoGastoId, setEditandoGastoId] = useState(null);

    // ==================== ASSINATURAS FIRESTORE ====================
    useEffect(() => {
        if (!uid || !escopoPessoal) return;
        setLoading(true);
        setErroNuvem('');
        const prontos = new Set();
        const marcar = (k) => {
            prontos.add(k);
            if (prontos.size >= 4) setLoading(false);
        };
        const falha = (err) => {
            console.error('Erro Finanças:', err);
            setErroNuvem(err && err.code === 'permission-denied'
                ? 'Sem permissão no Firestore para a área pessoal de Finanças.'
                : 'Erro ao sincronizar Finanças: ' + ((err && err.message) || 'desconhecido'));
            setLoading(false);
        };

        const unsubs = [
            CB.subscribeCollection('financas_config', (docs) => {
                const doc = docs.find(d => d.id === 'principal');
                if (doc) {
                    setConfigDoc(prev => ({
                        ...prev,
                        ...doc,
                        ajustes_mercado: doc.ajustes_mercado || {}
                    }));
                }
                marcar('config');
            }, falha, escopoPessoal),
            CB.subscribeCollection('financas_fixos', (docs) => {
                setFixos(docs.sort((a, b) => Number(a.dia_vencimento || 99) - Number(b.dia_vencimento || 99)));
                marcar('fixos');
            }, falha, escopoPessoal),
            CB.subscribeCollection('financas_ganhos', (docs) => {
                setGanhos(docs);
                marcar('ganhos');
            }, falha, escopoPessoal),
            CB.subscribeCollection('financas_gastos', (docs) => {
                setGastos(docs.sort((a, b) => (b.data || '').localeCompare(a.data || '') || (b.criado_em || 0) - (a.criado_em || 0)));
                marcar('gastos');
            }, falha, escopoPessoal),
            // Integração automática com a aba de Compras (escopo casa)
            CB.subscribeCollection('purchases', (docs) => {
                setComprasMercado(docs.sort((a, b) => (b.purchase_date || '').localeCompare(a.purchase_date || '')));
            }, (err) => console.warn('Aviso leitura purchases:', err))
        ];

        return () => unsubs.forEach(u => u && u());
    }, [uid, escopoPessoal]);

    // ==================== AÇÕES DE PERSISTÊNCIA ====================
    const salvarConfigParcial = async (patch, msgToast) => {
        const novo = { ...configDoc, ...patch, id: 'principal' };
        setConfigDoc(novo);
        await executar(async () => {
            await CB.saveDoc('financas_config', 'principal', novo, escopoPessoal);
            if (msgToast) mostrarToast(msgToast);
        }, 'Não foi possível salvar configuração.');
    };

    const salvarGanhoDia = async (dataISO, valorNum) => {
        const val = Math.max(0, Number(String(valorNum).replace(',', '.')) || 0);
        await executar(async () => {
            await CB.saveDoc('financas_ganhos', dataISO, {
                id: dataISO,
                data: dataISO,
                valor: val,
                atualizado_em: Date.now()
            }, escopoPessoal);
        }, 'Erro ao salvar ganho do dia.');
    };

    const somarGanhoHoje = async (delta) => {
        const hoje = hojeISO();
        const atual = ganhos.find(g => g.id === hoje || g.data === hoje);
        const novoVal = Number(((atual ? Number(atual.valor || 0) : 0) + delta).toFixed(2));
        await salvarGanhoDia(hoje, novoVal);
        mostrarToast(`+${brl(delta)} registrado nos ganhos de hoje!`);
    };

    const adicionarGasto = async ({ valor, categoria, descricao, data, pedidos = 1 }) => {
        const val = Number(String(valor).replace(',', '.'));
        if (!val || val <= 0) {
            mostrarToast('Informe um valor válido maior que zero.', 'erro');
            return false;
        }
        const id = `gasto_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
        const payload = {
            id,
            valor: Number(val.toFixed(2)),
            categoria: categoria || 'outros',
            descricao: (descricao || '').trim(),
            data: data || hojeISO(),
            pedidos: categoria === 'delivery' ? Math.max(1, Number(pedidos) || 1) : 1,
            criado_em: Date.now()
        };
        return executar(async () => {
            await CB.saveDoc('financas_gastos', id, payload, escopoPessoal);
            mostrarToast(`${CATEGORIAS_GASTO.find(c => c.id === payload.categoria)?.label || 'Gasto'} de ${brl(payload.valor)} lançado!`);
        }, 'Erro ao registrar gasto.');
    };

    const excluirGasto = async (id) => {
        await executar(async () => {
            await CB.removeDoc('financas_gastos', id, escopoPessoal);
            mostrarToast('Lançamento removido.');
        }, 'Erro ao remover lançamento.');
    };

    const adicionarFixo = async (e) => {
        e.preventDefault();
        const val = Number(String(novoFixoValor).replace(',', '.'));
        if (!novoFixoNome.trim() || !val || val <= 0) {
            mostrarToast('Preencha nome e valor do gasto fixo.', 'erro');
            return;
        }
        const id = `fixo_${Date.now()}`;
        await executar(async () => {
            await CB.saveDoc('financas_fixos', id, {
                id,
                nome: novoFixoNome.trim(),
                valor: Number(val.toFixed(2)),
                categoria: novoFixoCat || 'Contas',
                dia_vencimento: Math.min(31, Math.max(1, Number(novoFixoDia) || 10)),
                pagos_meses: {}
            }, escopoPessoal);
            setNovoFixoNome('');
            setNovoFixoValor('');
            mostrarToast('Gasto fixo adicionado!');
        }, 'Erro ao salvar gasto fixo.');
    };

    const togglePagoFixo = async (item) => {
        const mapa = { ...(item.pagos_meses || {}) };
        mapa[mesRef] = !mapa[mesRef];
        await executar(async () => {
            await CB.saveDoc('financas_fixos', item.id, { pagos_meses: mapa }, escopoPessoal);
        }, 'Erro ao atualizar status de pagamento.');
    };

    const atualizarValorFixo = async (item, novoValor) => {
        const val = Number(String(novoValor).replace(',', '.'));
        if (!val || val <= 0 || val === Number(item.valor)) return;
        await executar(async () => {
            await CB.saveDoc('financas_fixos', item.id, { valor: Number(val.toFixed(2)) }, escopoPessoal);
            mostrarToast('Valor atualizado.');
        }, 'Erro ao editar valor.');
    };

    const excluirFixo = async (item) => {
        if (!confirm(`Remover "${item.nome}" da base de gastos fixos?`)) return;
        await executar(async () => {
            await CB.removeDoc('financas_fixos', item.id, escopoPessoal);
            mostrarToast('Gasto fixo removido.');
        }, 'Erro ao remover gasto fixo.');
    };

    const aplicarModeloFixos = async () => {
        await executar(async () => {
            const ops = FIXOS_MODELO.map((m, idx) => ({
                type: 'set',
                col: 'financas_fixos',
                id: `fixo_tpl_${Date.now()}_${idx}`,
                data: { ...m, pagos_meses: {} }
            }));
            await CB.batchOps(ops, escopoPessoal);
            mostrarToast('Base de gastos fixos criada! Ajuste os valores como quiser.');
        }, 'Erro ao criar base de fixos.');
    };

    // ==================== NAVEGAÇÃO MÊS / SEMANA ====================
    const navegarMes = (delta) => {
        const [y, m] = mesRef.split('-').map(Number);
        const novo = new Date(y, m - 1 + delta, 1);
        const chave = chaveMes(novo);
        setMesRef(chave);
        setSemanaInicioISO(fmtLocal(inicioSemanaSeg(novo)));
    };

    const navegarSemana = (deltaSem) => {
        const base = parseISO(semanaInicioISO);
        base.setDate(base.getDate() + deltaSem * 7);
        setSemanaInicioISO(fmtLocal(base));
        // Mantém mês sincronizado com a quinta-feira da semana (ISO week)
        const meio = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 3);
        setMesRef(chaveMes(meio));
    };

    const irParaHoje = () => {
        const agora = new Date();
        setMesRef(chaveMes(agora));
        setSemanaInicioISO(fmtLocal(inicioSemanaSeg(agora)));
    };

    // ==================== CÁLCULOS E MÉTRICAS ====================
    const diasSemana = useMemo(() => {
        const seg = parseISO(semanaInicioISO);
        const isos = diasDaSemanaISO(seg);
        const hoje = hojeISO();
        const mapaGanhos = new Map(ganhos.map(g => [g.data || g.id, Number(g.valor || 0)]));
        return isos.map((iso, idx) => ({
            iso,
            label: DIAS_SEG_DOM[idx],
            diaNum: Number(iso.slice(8, 10)),
            ehHoje: iso === hoje,
            passouOuHoje: iso <= hoje,
            valor: mapaGanhos.get(iso) || 0
        }));
    }, [semanaInicioISO, ganhos]);

    const setSemanaISOs = useMemo(() => new Set(diasSemana.map(d => d.iso)), [diasSemana]);

    const metricas = useMemo(() => {
        const ehMes = (iso) => String(iso || '').startsWith(mesRef);

        // Ganhos
        const ganhosMes = ganhos.filter(g => ehMes(g.data || g.id)).reduce((s, g) => s + Number(g.valor || 0), 0);
        const ganhosSemana = diasSemana.reduce((s, d) => s + d.valor, 0);
        const metaSemTrabalho = Number(configDoc.meta_semanal_trabalho || 0);
        const pctMetaTrabalho = metaSemTrabalho > 0 ? Math.round((ganhosSemana / metaSemTrabalho) * 100) : 0;
        const faltaMetaTrabalho = Math.max(0, metaSemTrabalho - ganhosSemana);
        const hoje = hojeISO();
        const diasRestantesSem = Math.max(1, diasSemana.filter(d => d.iso >= hoje).length || 1);
        const mediaDiariaNecessaria = faltaMetaTrabalho > 0 ? faltaMetaTrabalho / diasRestantesSem : 0;
        const metaDiariaTrabalho = metaSemTrabalho > 0 ? metaSemTrabalho / 7 : 0;

        // Gastos Fixos
        const totalFixosMes = fixos.reduce((s, f) => s + Number(f.valor || 0), 0);
        const fixosPagosMes = fixos.filter(f => f.pagos_meses && f.pagos_meses[mesRef]).reduce((s, f) => s + Number(f.valor || 0), 0);
        const qtdFixosPagos = fixos.filter(f => f.pagos_meses && f.pagos_meses[mesRef]).length;

        // Supermercado integrado da aba de Compras + ajuste manual
        const comprasDoMes = comprasMercado.filter(c => ehMes(c.purchase_date));
        const comprasDaSemana = comprasMercado.filter(c => setSemanaISOs.has(c.purchase_date));
        const mercadoComprasMes = comprasDoMes.reduce((s, c) => s + Number(c.total || 0), 0);
        const mercadoComprasSemana = comprasDaSemana.reduce((s, c) => s + Number(c.total || 0), 0);
        const ajusteMercadoMes = Number((configDoc.ajustes_mercado && configDoc.ajustes_mercado[mesRef]) || 0);
        const totalMercadoMes = mercadoComprasMes + ajusteMercadoMes;

        // Gastos Variáveis (manuais)
        const gastosMesLista = gastos.filter(g => ehMes(g.data));
        const gastosSemanaLista = gastos.filter(g => setSemanaISOs.has(g.data));
        const totalVariaveisMes = gastosMesLista.reduce((s, g) => s + Number(g.valor || 0), 0);
        const totalVariaveisSemana = gastosSemanaLista.reduce((s, g) => s + Number(g.valor || 0), 0);

        // Por categoria no mês
        const porCatMes = { delivery: 0, transporte: 0, lazer: 0, saude: 0, outros: 0 };
        gastosMesLista.forEach(g => {
            const k = porCatMes[g.categoria] !== undefined ? g.categoria : 'outros';
            porCatMes[k] += Number(g.valor || 0);
        });

        // Delivery detalhado
        const delivMesLista = gastosMesLista.filter(g => g.categoria === 'delivery');
        const delivSemLista = gastosSemanaLista.filter(g => g.categoria === 'delivery');
        const delivTotalMes = delivMesLista.reduce((s, g) => s + Number(g.valor || 0), 0);
        const delivPedidosMes = delivMesLista.reduce((s, g) => s + Math.max(1, Number(g.pedidos || 1)), 0);
        const delivTotalSem = delivSemLista.reduce((s, g) => s + Number(g.valor || 0), 0);
        const delivPedidosSem = delivSemLista.reduce((s, g) => s + Math.max(1, Number(g.pedidos || 1)), 0);
        const delivTicketMedio = delivPedidosMes > 0 ? delivTotalMes / delivPedidosMes : 0;
        const metaDelivery = Number(configDoc.meta_mensal_delivery || 0);
        const pctDelivery = metaDelivery > 0 ? Math.round((delivTotalMes / metaDelivery) * 100) : 0;

        // Totais gerais & Saldo Livre
        const totalSaidasMes = totalFixosMes + totalMercadoMes + totalVariaveisMes;
        const saldoLivreMes = ganhosMes - totalSaidasMes;
        const semRestantes = semanasRestantesNoMes(mesRef);
        const tetoSeguroSemana = saldoLivreMes / semRestantes;
        const totalGastosSemana = totalVariaveisSemana + mercadoComprasSemana;

        // Meta de Reserva / Economia
        const metaReserva = Number(configDoc.meta_reserva_mensal || 0);
        const economiaAtual = Math.max(0, saldoLivreMes);
        const pctReserva = metaReserva > 0 ? Math.round((economiaAtual / metaReserva) * 100) : 0;

        // Série das últimas 6 semanas (Ganhos vs Gastos)
        const baseSeg = parseISO(semanaInicioISO);
        const seriesSemanas = [];
        for (let w = 5; w >= 0; w--) {
            const seg = new Date(baseSeg.getFullYear(), baseSeg.getMonth(), baseSeg.getDate() - w * 7);
            const isos = new Set(diasDaSemanaISO(seg));
            const gSem = ganhos.filter(g => isos.has(g.data || g.id)).reduce((s, g) => s + Number(g.valor || 0), 0);
            const varSem = gastos.filter(g => isos.has(g.data)).reduce((s, g) => s + Number(g.valor || 0), 0);
            const mktSem = comprasMercado.filter(c => isos.has(c.purchase_date)).reduce((s, c) => s + Number(c.total || 0), 0);
            seriesSemanas.push({
                label: `${String(seg.getDate()).padStart(2, '0')}/${String(seg.getMonth() + 1).padStart(2, '0')}`,
                ganhos: gSem,
                gastos: varSem + mktSem,
                atual: w === 0
            });
        }

        // Movimentos unificados da semana (Variáveis + Compras de Supermercado)
        const movimentosSemana = [
            ...gastosSemanaLista.map(g => ({
                id: g.id,
                origem: 'manual',
                data: g.data,
                titulo: g.descricao || (CATEGORIAS_GASTO.find(c => c.id === g.categoria)?.label || 'Gasto'),
                categoria: g.categoria,
                valor: Number(g.valor || 0),
                pedidos: g.pedidos || 1,
                raw: g
            })),
            ...comprasDaSemana.map(c => ({
                id: `mkt_${c.id}`,
                origem: 'compras',
                data: c.purchase_date,
                titulo: c.notes || 'Supermercado (Aba Compras)',
                categoria: 'mercado',
                valor: Number(c.total || 0),
                raw: c
            }))
        ].sort((a, b) => (b.data || '').localeCompare(a.data || ''));

        return {
            ganhosMes, ganhosSemana, metaSemTrabalho, pctMetaTrabalho,
            faltaMetaTrabalho, mediaDiariaNecessaria, metaDiariaTrabalho, diasRestantesSem,
            totalFixosMes, fixosPagosMes, qtdFixosPagos,
            comprasDoMes, comprasDaSemana, mercadoComprasMes, mercadoComprasSemana, ajusteMercadoMes, totalMercadoMes,
            gastosMesLista, gastosSemanaLista, totalVariaveisMes, totalVariaveisSemana, porCatMes,
            delivTotalMes, delivPedidosMes, delivTotalSem, delivPedidosSem, delivTicketMedio, metaDelivery, pctDelivery,
            totalSaidasMes, saldoLivreMes, tetoSeguroSemana, semRestantes, totalGastosSemana,
            metaReserva, economiaAtual, pctReserva,
            seriesSemanas, movimentosSemana
        };
    }, [mesRef, semanaInicioISO, diasSemana, setSemanaISOs, ganhos, fixos, gastos, comprasMercado, configDoc]);

    // Cor semáforo Delivery
    const corSemaforoDelivery = metricas.pctDelivery > 100
        ? palette.red
        : metricas.pctDelivery >= 75
            ? palette.ochre
            : palette.green;

    const statusDeliveryTxt = metricas.pctDelivery > 100
        ? 'ACIMA DA META!'
        : metricas.pctDelivery >= 75
            ? 'ATENÇÃO AO LIMITE'
            : 'DENTRO DA META';

    // Label do mês e semana selecionados
    const [anoSel, mesSelNum] = mesRef.split('-').map(Number);
    const labelMes = `${MESES_PT[(mesSelNum || 1) - 1]} ${anoSel}`;
    const labelSemana = `${formatarDiaCurto(diasSemana[0].iso)} – ${formatarDiaCurto(diasSemana[6].iso)}`;

    // Fatias do Donut
    const fatiasDonut = [
        { label: 'Fixos', valor: metricas.totalFixosMes, cor: palette.blue },
        { label: 'Mercado', valor: metricas.totalMercadoMes, cor: palette.green },
        { label: 'Delivery', valor: metricas.delivTotalMes, cor: palette.orange },
        { label: 'Outros', valor: metricas.porCatMes.transporte + metricas.porCatMes.lazer + metricas.porCatMes.saude + metricas.porCatMes.outros, cor: palette.red },
    ];

    // Cards de Categorias (inspirados no Print 1)
    const cardsCategorias = [
        {
            id: 'mercado', nome: 'MERCADO', icon: 'shopping-cart', cor: palette.green,
            valor: metricas.totalMercadoMes,
            sub: `${metricas.comprasDoMes.length} compra(s) integrada(s)`,
            pct: metricas.totalSaidasMes > 0 ? Math.min(100, Math.round((metricas.totalMercadoMes / metricas.totalSaidasMes) * 100)) : 0
        },
        {
            id: 'delivery', nome: 'DELIVERY', icon: 'utensils', cor: palette.orange,
            valor: metricas.delivTotalMes,
            sub: `${metricas.delivPedidosMes} pedido(s) no mês`,
            pct: Math.min(100, metricas.pctDelivery)
        },
        {
            id: 'fixos', nome: 'FIXOS', icon: 'home', cor: palette.blue,
            valor: metricas.totalFixosMes,
            sub: `${metricas.qtdFixosPagos}/${fixos.length} pago(s)`,
            pct: metricas.totalFixosMes > 0 ? Math.round((metricas.fixosPagosMes / metricas.totalFixosMes) * 100) : 0
        },
        {
            id: 'transporte', nome: 'TRANSPORTE', icon: 'car', cor: palette.ochre,
            valor: metricas.porCatMes.transporte,
            sub: 'Gastos do mês',
            pct: metricas.totalSaidasMes > 0 ? Math.min(100, Math.round((metricas.porCatMes.transporte / metricas.totalSaidasMes) * 100)) : 0
        },
        {
            id: 'outros', nome: 'LAZER & OUTROS', icon: 'heart', cor: palette.red,
            valor: metricas.porCatMes.lazer + metricas.porCatMes.saude + metricas.porCatMes.outros,
            sub: 'Lazer, saúde e extras',
            pct: metricas.totalSaidasMes > 0 ? Math.min(100, Math.round(((metricas.porCatMes.lazer + metricas.porCatMes.saude + metricas.porCatMes.outros) / metricas.totalSaidasMes) * 100)) : 0
        },
    ];

    // Handler para salvar meta inline
    const confirmarMetaInline = async () => {
        const val = Math.max(0, Number(String(editMetaVal).replace(',', '.')) || 0);
        if (editMeta === 'trabalho') await salvarConfigParcial({ meta_semanal_trabalho: val }, 'Meta semanal de trabalho atualizada!');
        else if (editMeta === 'delivery') await salvarConfigParcial({ meta_mensal_delivery: val }, 'Meta mensal de delivery atualizada!');
        else if (editMeta === 'reserva') await salvarConfigParcial({ meta_reserva_mensal: val }, 'Meta de economia atualizada!');
        else if (editMeta === 'ajuste_mercado') {
            const novosAjustes = { ...(configDoc.ajustes_mercado || {}), [mesRef]: val };
            await salvarConfigParcial({ ajustes_mercado: novosAjustes }, 'Ajuste extra de mercado atualizado!');
        }
        setEditMeta(null);
    };

    const abrirEditMeta = (tipo, atual) => {
        setEditMeta(tipo);
        setEditMetaVal(String(atual || 0));
    };

    const handleQuickAdd = async (e) => {
        e.preventDefault();
        const ok = await adicionarGasto({
            valor: qaValor,
            categoria: qaCat,
            descricao: qaDesc,
            data: qaData,
            pedidos: qaPedidos
        });
        if (ok) {
            setQaValor('');
            setQaDesc('');
            setQaPedidos(1);
        }
    };

    const handleDeliveryQuick = async (e) => {
        e.preventDefault();
        const ok = await adicionarGasto({
            valor: delivValor,
            categoria: 'delivery',
            descricao: delivNota || 'Delivery',
            data: hojeISO(),
            pedidos: delivPedidos
        });
        if (ok) {
            setDelivValor('');
            setDelivNota('');
            setDelivPedidos(1);
        }
    };

    const badgeCatInfo = (catId) => {
        if (catId === 'mercado') return { label: 'MERCADO', icon: 'shopping-cart', cor: palette.green };
        const found = CATEGORIAS_GASTO.find(c => c.id === catId) || CATEGORIAS_GASTO[4];
        return { label: found.label.toUpperCase(), icon: found.icon, cor: palette[found.corKey] || palette.ochre };
    };

    // ==================== RENDER ====================
    return (
        <div className="fin-scope min-h-screen md:pl-[264px]">
            {/* Desktop Sidebar (mantém o padrão dos demais módulos) */}
            <aside className="hidden md:flex fixed left-3 top-3 bottom-3 w-[240px] neu-sidebar rounded-[28px] p-4 flex-col justify-between z-30">
                <div className="space-y-5">
                    <div className="px-2 pt-1 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl neu-pill-lime flex items-center justify-center">
                            <Icon name="wallet" className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-base font-bold leading-tight truncate">Finanças</h2>
                            <p className="text-[10px] text-slate-500 truncate">Painel Pessoal</p>
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <DesktopNavBtn ativo={abaAtiva === 'painel'} onClick={() => setAbaAtiva('painel')} icon="home" label="Panorama Geral" />
                        <DesktopNavBtn ativo={abaAtiva === 'ganhos'} onClick={() => setAbaAtiva('ganhos')} icon="briefcase" label="Ganhos (Semana)" />
                        <DesktopNavBtn ativo={abaAtiva === 'delivery'} onClick={() => setAbaAtiva('delivery')} icon="utensils" label="Delivery & Metas" badge={metricas.delivPedidosSem} />
                        <DesktopNavBtn ativo={abaAtiva === 'fixos'} onClick={() => setAbaAtiva('fixos')} icon="receipt" label="Gastos Fixos" badge={Math.max(0, fixos.length - metricas.qtdFixosPagos)} />
                        <DesktopNavBtn ativo={abaAtiva === 'movimentos'} onClick={() => setAbaAtiva('movimentos')} icon="bar-chart-3" label="Lançamentos" />
                    </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-black/10">
                    <div className="px-2.5 py-2 rounded-xl bg-black/5 text-[11px] space-y-1">
                        <div className="flex justify-between">
                            <span className="opacity-70">Saldo Livre</span>
                            <span className="font-bold">{brl(metricas.saldoLivreMes, false)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="opacity-70">Semana</span>
                            <span className="font-bold">{brl(metricas.ganhosSemana, false)}</span>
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
            <main className="max-w-6xl mx-auto px-4 md:px-7 pt-3 pb-24 md:pb-10 space-y-6">
                {/* Banner Superior (Estilo Halftone Mostarda no tema Comic) */}
                <header className="fin-banner px-5 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h1 className="fin-display text-2xl sm:text-3xl leading-none tracking-tight">{saudacaoAtual()}</h1>
                            <span className="fin-kicker">FINANÇAS PESSOAIS</span>
                        </div>
                        <p className="text-xs font-bold opacity-85 mt-1">{dataCabecalhoPT()}</p>
                    </div>

                    {/* Seletores de Mês e Semana (Seg–Dom) */}
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="fin-card px-2 py-1.5 flex items-center gap-1.5 text-xs font-extrabold">
                            <button type="button" onClick={() => navegarMes(-1)} className="p-1 hover:opacity-70" title="Mês anterior">
                                <Icon name="chevron-left" className="w-4 h-4" />
                            </button>
                            <span className="flex items-center gap-1.5 px-1 whitespace-nowrap">
                                <Icon name="calendar" className="w-3.5 h-3.5" />
                                {labelMes}
                            </span>
                            <button type="button" onClick={() => navegarMes(1)} className="p-1 hover:opacity-70" title="Próximo mês">
                                <Icon name="chevron-right" className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="fin-card px-2 py-1.5 flex items-center gap-1.5 text-xs font-extrabold">
                            <button type="button" onClick={() => navegarSemana(-1)} className="p-1 hover:opacity-70" title="Semana anterior">
                                <Icon name="chevron-left" className="w-4 h-4" />
                            </button>
                            <span className="px-1 whitespace-nowrap">{labelSemana}</span>
                            <button type="button" onClick={() => navegarSemana(1)} className="p-1 hover:opacity-70" title="Próxima semana">
                                <Icon name="chevron-right" className="w-4 h-4" />
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={irParaHoje}
                            className="fin-btn px-3 py-2 text-xs uppercase tracking-wide"
                            style={{ background: '#fbf7ea', color: '#141310' }}
                        >
                            Hoje
                        </button>
                    </div>
                </header>

                {erroNuvem && (
                    <div className="fin-card p-4 text-xs font-bold" style={{ borderColor: palette.red, color: palette.red }}>
                        {erroNuvem}
                    </div>
                )}

                {loading ? (
                    <div className="fin-card p-10 text-center text-sm font-bold opacity-70">
                        Carregando seu painel financeiro...
                    </div>
                ) : (
                    <>
                        {/* ==================== VISÃO: PANORAMA GERAL ==================== */}
                        {abaAtiva === 'painel' && (
                            <div className="space-y-7">
                                {/* Título da Seção */}
                                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                                    <div>
                                        <span className="fin-kicker mb-1.5">RESUMO DO MÊS & SEMANA</span>
                                        <h2 className="fin-section-title fin-title-green text-3xl sm:text-4xl block mt-1">
                                            SEU PANORAMA
                                        </h2>
                                    </div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <button
                                            type="button"
                                            onClick={() => somarGanhoHoje(100)}
                                            className="fin-btn px-3 py-2 text-xs flex items-center gap-1.5"
                                            style={{ background: palette.green, color: '#fbf7ea' }}
                                        >
                                            <Icon name="plus" className="w-3.5 h-3.5" />
                                            <span>+R$ 100 Hoje</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setAbaAtiva('fixos')}
                                            className="fin-btn px-3 py-2 text-xs flex items-center gap-1.5"
                                            style={{ background: palette.ochre, color: '#141310' }}
                                        >
                                            <Icon name="check-circle" className="w-3.5 h-3.5" />
                                            <span>Fixos ({metricas.qtdFixosPagos}/{fixos.length})</span>
                                        </button>
                                    </div>
                                </div>

                                {/* 3 HERO CARDS (Fiel ao Print 2) */}
                                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                                    {/* Hero Dark Card: Saldo Livre */}
                                    <div className="fin-hero-card p-5 flex flex-col justify-between min-h-[168px]">
                                        {/* Ondas SVG decorativas no fundo (Comic ou Colinas de Ooo no tema Aventura) */}
                                        <svg viewBox="0 0 360 170" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
                                            {palette.isAventura && (
                                                <>
                                                    <circle cx="290" cy="24" r="3" fill="#ffd966" />
                                                    <circle cx="328" cy="18" r="2.2" fill="#fffdf5" />
                                                    <circle cx="242" cy="34" r="2" fill="#bfe6fa" />
                                                    <circle cx="195" cy="22" r="2.5" fill="#ffd966" opacity="0.85" />
                                                </>
                                            )}
                                            <path
                                                d="M 110 170 L 110 105 C 155 62, 210 92, 255 58 C 295 28, 330 22, 360 28 L 360 170 Z"
                                                fill={palette.heroWave1}
                                                stroke={palette.stroke}
                                                strokeWidth="3"
                                            />
                                            <path
                                                d="M 110 170 L 110 125 C 170 112, 220 124, 270 96 C 312 72, 338 80, 360 76 L 360 170 Z"
                                                fill={palette.heroWave2}
                                                stroke={palette.stroke}
                                                strokeWidth="3"
                                            />
                                        </svg>

                                        <div className="relative z-10 flex items-center justify-between">
                                            <span className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: palette.ochre }}>
                                                SALDO LIVRE DO MÊS
                                            </span>
                                            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-black/50 text-white border border-white/20">
                                                Teto: {brl(Math.max(0, metricas.tetoSeguroSemana), false)}/sem
                                            </span>
                                        </div>

                                        <div className="relative z-10 my-2">
                                            <div className="fin-num-big text-4xl sm:text-5xl text-white drop-shadow-[2px_2px_0_#000]">
                                                {brl(metricas.saldoLivreMes)}
                                            </div>
                                        </div>

                                        <div className="relative z-10 flex items-center justify-between gap-2 flex-wrap">
                                            <span
                                                className="fin-pill-badge inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-extrabold"
                                                style={{
                                                    background: metricas.saldoLivreMes >= 0 ? palette.green : palette.red,
                                                    color: '#fbf7ea'
                                                }}
                                            >
                                                <Icon name={metricas.saldoLivreMes >= 0 ? 'trending-up' : 'trending-down'} className="w-3.5 h-3.5" />
                                                <span>
                                                    {metricas.saldoLivreMes >= 0
                                                        ? `${metricas.semRestantes} sem. restantes no mês`
                                                        : 'Orçamento estourado no mês'}
                                                </span>
                                            </span>
                                        </div>
                                    </div>

                                    {/* Card 2: Entradas / Trabalho */}
                                    <div className="fin-card p-5 flex flex-col justify-between min-h-[168px]">
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <span className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: palette.muted }}>
                                                    ENTRADAS (TRABALHO)
                                                </span>
                                                <p className="text-[11px] font-semibold mt-0.5" style={{ color: palette.muted }}>
                                                    Semana atual: <strong style={{ color: 'var(--fin-ink)' }}>{brl(metricas.ganhosSemana)}</strong>
                                                </p>
                                            </div>
                                            <div className="fin-icon-box w-10 h-10 shrink-0" style={{ background: palette.green }}>
                                                <Icon name="trending-up" className="w-5 h-5" />
                                            </div>
                                        </div>

                                        <div className="fin-num-big text-3xl sm:text-4xl my-2" style={{ color: 'var(--fin-ink)' }}>
                                            {brl(metricas.ganhosMes)}
                                        </div>

                                        <div className="flex items-center justify-between text-xs font-extrabold">
                                            <span style={{ color: palette.green }}>
                                                {metricas.pctMetaTrabalho}% da meta semanal ({brl(metricas.metaSemTrabalho, false)})
                                            </span>
                                            <button type="button" onClick={() => setAbaAtiva('ganhos')} className="underline text-[11px]">
                                                Lançar →
                                            </button>
                                        </div>
                                    </div>

                                    {/* Card 3: Saídas Totais */}
                                    <div className="fin-card p-5 flex flex-col justify-between min-h-[168px]">
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <span className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: palette.muted }}>
                                                    SAÍDAS TOTAIS (MÊS)
                                                </span>
                                                <p className="text-[11px] font-semibold mt-0.5" style={{ color: palette.muted }}>
                                                    Na semana: <strong style={{ color: 'var(--fin-ink)' }}>{brl(metricas.totalGastosSemana)}</strong>
                                                </p>
                                            </div>
                                            <div className="fin-icon-box w-10 h-10 shrink-0" style={{ background: palette.red }}>
                                                <Icon name="trending-down" className="w-5 h-5" />
                                            </div>
                                        </div>

                                        <div className="fin-num-big text-3xl sm:text-4xl my-2" style={{ color: 'var(--fin-ink)' }}>
                                            {brl(metricas.totalSaidasMes)}
                                        </div>

                                        <div className="flex items-center justify-between text-[11px] font-extrabold gap-2 flex-wrap">
                                            <span style={{ color: palette.red }}>
                                                Fixos {brl(metricas.totalFixosMes, false)} • Mercado {brl(metricas.totalMercadoMes, false)}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* QUICK ADD — REGISTRO RÁPIDO EM < 5 SEGUNDOS */}
                                <form onSubmit={handleQuickAdd} className="fin-card p-4 sm:p-5 space-y-3">
                                    <div className="flex items-center justify-between flex-wrap gap-2">
                                        <div className="flex items-center gap-2">
                                            <span className="fin-kicker">LANÇAMENTO RÁPIDO</span>
                                            <span className="text-xs font-bold" style={{ color: palette.muted }}>
                                                Registre um gasto da semana em 2 cliques
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            {CATEGORIAS_GASTO.map(c => {
                                                const ativo = qaCat === c.id;
                                                return (
                                                    <button
                                                        key={c.id}
                                                        type="button"
                                                        onClick={() => setQaCat(c.id)}
                                                        className="fin-chip px-2.5 py-1 text-[11px] flex items-center gap-1"
                                                        style={{
                                                            background: ativo ? palette[c.corKey] : 'var(--fin-surface-alt)',
                                                            color: ativo ? '#fbf7ea' : 'var(--fin-ink)'
                                                        }}
                                                    >
                                                        <Icon name={c.icon} className="w-3 h-3" />
                                                        <span>{c.label}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                                        <div className="sm:col-span-3">
                                            <input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                required
                                                placeholder="Valor R$ (ex: 42.90)"
                                                value={qaValor}
                                                onChange={e => setQaValor(e.target.value)}
                                                className="w-full px-3 py-2 text-sm font-bold"
                                            />
                                        </div>
                                        <div className={qaCat === 'delivery' ? 'sm:col-span-3' : 'sm:col-span-4'}>
                                            <input
                                                type="text"
                                                placeholder="Descrição opcional (ex: iFood, Uber...)"
                                                value={qaDesc}
                                                onChange={e => setQaDesc(e.target.value)}
                                                className="w-full px-3 py-2 text-sm"
                                            />
                                        </div>
                                        {qaCat === 'delivery' && (
                                            <div className="sm:col-span-2 flex items-center gap-1.5">
                                                <span className="text-[10px] font-extrabold uppercase whitespace-nowrap" style={{ color: palette.muted }}>Pedidos:</span>
                                                <input
                                                    type="number"
                                                    min="1"
                                                    max="20"
                                                    value={qaPedidos}
                                                    onChange={e => setQaPedidos(Number(e.target.value) || 1)}
                                                    className="w-full px-2 py-2 text-sm font-bold text-center"
                                                />
                                            </div>
                                        )}
                                        <div className={qaCat === 'delivery' ? 'sm:col-span-2' : 'sm:col-span-3'}>
                                            <input
                                                type="date"
                                                value={qaData}
                                                onChange={e => setQaData(e.target.value)}
                                                className="w-full px-2.5 py-2 text-xs font-bold"
                                            />
                                        </div>
                                        <div className="sm:col-span-2">
                                            <button
                                                type="submit"
                                                className="fin-btn w-full py-2.5 px-3 text-xs uppercase tracking-wider flex items-center justify-center gap-1.5"
                                                style={{ background: palette.ochre, color: '#141310' }}
                                            >
                                                <Icon name="plus" className="w-4 h-4" />
                                                <span>Lançar</span>
                                            </button>
                                        </div>
                                    </div>
                                </form>

                                {/* GRID PRINCIPAL: PAINEL DE GANHOS DA SEMANA + CONTROLE DE DELIVERY */}
                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                                    {/* Painel de Ganhos Semanais (Trabalho) */}
                                    <div className="lg:col-span-7 fin-card p-5 space-y-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-center gap-3">
                                                <IlustracaoTrabalho palette={palette} />
                                                <div>
                                                    <span className="fin-kicker">TRABALHO • {labelSemana}</span>
                                                    <h3 className="fin-section-title text-2xl mt-1">GANHOS DA SEMANA</h3>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <span className="text-[10px] font-extrabold uppercase block" style={{ color: palette.muted }}>Meta Semanal</span>
                                                {editMeta === 'trabalho' ? (
                                                    <div className="flex items-center gap-1 mt-1">
                                                        <input
                                                            type="number"
                                                            value={editMetaVal}
                                                            onChange={e => setEditMetaVal(e.target.value)}
                                                            onKeyDown={e => e.key === 'Enter' && confirmarMetaInline()}
                                                            className="w-24 px-2 py-1 text-xs font-bold"
                                                            autoFocus
                                                        />
                                                        <button type="button" onClick={confirmarMetaInline} className="fin-btn px-2 py-1 text-xs" style={{ background: palette.green, color: '#fff' }}>OK</button>
                                                    </div>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => abrirEditMeta('trabalho', metricas.metaSemTrabalho)}
                                                        className="fin-num-big text-xl hover:underline flex items-center gap-1 ml-auto"
                                                        title="Clique para editar a meta semanal"
                                                    >
                                                        <span>{brl(metricas.metaSemTrabalho, false)}</span>
                                                        <Icon name="edit" className="w-3.5 h-3.5 opacity-70" />
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        {/* KPIs de ritmo */}
                                        <div className="grid grid-cols-3 gap-2.5">
                                            <div className="p-2.5 rounded border-2" style={{ background: 'var(--fin-surface-alt)', borderColor: palette.stroke }}>
                                                <span className="text-[10px] font-extrabold uppercase block" style={{ color: palette.muted }}>Feito</span>
                                                <span className="fin-num-big text-xl" style={{ color: palette.green }}>{brl(metricas.ganhosSemana, false)}</span>
                                            </div>
                                            <div className="p-2.5 rounded border-2" style={{ background: 'var(--fin-surface-alt)', borderColor: palette.stroke }}>
                                                <span className="text-[10px] font-extrabold uppercase block" style={{ color: palette.muted }}>Falta p/ meta</span>
                                                <span className="fin-num-big text-xl" style={{ color: metricas.faltaMetaTrabalho > 0 ? palette.red : palette.green }}>
                                                    {metricas.faltaMetaTrabalho > 0 ? brl(metricas.faltaMetaTrabalho, false) : 'BATIDA!'}
                                                </span>
                                            </div>
                                            <div className="p-2.5 rounded border-2" style={{ background: 'var(--fin-surface-alt)', borderColor: palette.stroke }}>
                                                <span className="text-[10px] font-extrabold uppercase block" style={{ color: palette.muted }}>Média/dia rest.</span>
                                                <span className="fin-num-big text-xl" style={{ color: 'var(--fin-ink)' }}>
                                                    {brl(metricas.mediaDiariaNecessaria, false)}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Gráfico de Barras Diárias com linha de Meta */}
                                        <GraficoGanhosDiarios dias={diasSemana} metaDiaria={metricas.metaDiariaTrabalho} palette={palette} />

                                        {/* Preenchimento Diário Direto (Seg a Dom) */}
                                        <div className="space-y-1.5">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: palette.muted }}>
                                                    Preenchimento rápido por dia (digite e aperte Enter)
                                                </span>
                                                <div className="flex gap-1">
                                                    {[50, 100, 200].map(v => (
                                                        <button
                                                            key={v}
                                                            type="button"
                                                            onClick={() => somarGanhoHoje(v)}
                                                            className="fin-chip px-2 py-0.5 text-[10px]"
                                                            style={{ background: palette.green, color: '#fbf7ea' }}
                                                        >
                                                            +{v} hoje
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-7 gap-1.5">
                                                {diasSemana.map(d => {
                                                    const valInput = editandoDia[d.iso] !== undefined ? editandoDia[d.iso] : (d.valor > 0 ? String(d.valor) : '');
                                                    return (
                                                        <div
                                                            key={d.iso}
                                                            className="p-1.5 text-center rounded border-2"
                                                            style={{
                                                                background: d.ehHoje ? '#fff2c2' : 'var(--fin-surface-alt)',
                                                                borderColor: d.ehHoje ? palette.stroke : 'rgba(20,19,16,0.25)'
                                                            }}
                                                        >
                                                            <span className="text-[10px] font-extrabold block leading-none">{d.label}</span>
                                                            <span className="text-[9px] font-bold opacity-60 block mb-1">{d.diaNum}</span>
                                                            <input
                                                                type="number"
                                                                step="1"
                                                                min="0"
                                                                placeholder="0"
                                                                value={valInput}
                                                                onChange={e => setEditandoDia(prev => ({ ...prev, [d.iso]: e.target.value }))}
                                                                onBlur={() => {
                                                                    if (editandoDia[d.iso] !== undefined) {
                                                                        salvarGanhoDia(d.iso, editandoDia[d.iso]);
                                                                        setEditandoDia(prev => { const n = { ...prev }; delete n[d.iso]; return n; });
                                                                    }
                                                                }}
                                                                onKeyDown={e => {
                                                                    if (e.key === 'Enter') e.target.blur();
                                                                }}
                                                                className="w-full px-1 py-1 text-[11px] font-extrabold text-center"
                                                            />
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Card Dedicado: Controle de Delivery (Foco Visual) */}
                                    <div className="lg:col-span-5 fin-card p-5 flex flex-col justify-between space-y-4">
                                        <div className="space-y-4">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="flex items-center gap-3">
                                                    <IlustracaoDelivery palette={palette} />
                                                    <div>
                                                        <span className="fin-kicker">CONTROLE DE DELIVERY</span>
                                                        <h3 className="fin-section-title text-2xl mt-1">META MENSAL</h3>
                                                    </div>
                                                </div>
                                                <span
                                                    className="fin-pill-badge px-2 py-1 text-[10px] font-extrabold whitespace-nowrap"
                                                    style={{ background: corSemaforoDelivery, color: '#fbf7ea' }}
                                                >
                                                    {statusDeliveryTxt}
                                                </span>
                                            </div>

                                            {/* Valor gasto vs Meta + Ring Gauge */}
                                            <div className="flex items-center justify-between gap-3 py-1">
                                                <div className="space-y-1">
                                                    <div className="fin-num-big text-3xl sm:text-4xl" style={{ color: 'var(--fin-ink)' }}>
                                                        {brl(metricas.delivTotalMes)}
                                                    </div>
                                                    <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: palette.muted }}>
                                                        <span>de</span>
                                                        {editMeta === 'delivery' ? (
                                                            <span className="inline-flex items-center gap-1">
                                                                <input
                                                                    type="number"
                                                                    value={editMetaVal}
                                                                    onChange={e => setEditMetaVal(e.target.value)}
                                                                    onKeyDown={e => e.key === 'Enter' && confirmarMetaInline()}
                                                                    className="w-20 px-1.5 py-0.5 text-xs font-bold"
                                                                    autoFocus
                                                                />
                                                                <button type="button" onClick={confirmarMetaInline} className="fin-btn px-2 py-0.5 text-[10px]" style={{ background: palette.green, color: '#fff' }}>OK</button>
                                                            </span>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                onClick={() => abrirEditMeta('delivery', metricas.metaDelivery)}
                                                                className="font-extrabold underline inline-flex items-center gap-1"
                                                                style={{ color: 'var(--fin-ink)' }}
                                                            >
                                                                {brl(metricas.metaDelivery, false)}
                                                                <Icon name="edit" className="w-3 h-3" />
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                                <RingGauge percent={metricas.pctDelivery} color={corSemaforoDelivery} palette={palette} size={90} label="da meta" />
                                            </div>

                                            {/* Barra de progresso semáforo */}
                                            <div className="space-y-1">
                                                <div className="fin-bar-track">
                                                    <div
                                                        className="fin-bar-fill"
                                                        style={{ width: `${Math.min(100, metricas.pctDelivery)}%`, background: corSemaforoDelivery }}
                                                    />
                                                </div>
                                                <div className="flex justify-between text-[10px] font-extrabold" style={{ color: palette.muted }}>
                                                    <span>Restante: {brl(Math.max(0, metricas.metaDelivery - metricas.delivTotalMes), false)}</span>
                                                    <span>Semana: {brl(metricas.delivTotalSem, false)}</span>
                                                </div>
                                            </div>

                                            {/* Mini KPIs: Pedidos Semana / Mês / Ticket Médio */}
                                            <div className="grid grid-cols-3 gap-2">
                                                <div className="p-2 rounded border-2 text-center" style={{ background: 'var(--fin-surface-alt)', borderColor: palette.stroke }}>
                                                    <span className="text-[9px] font-extrabold uppercase block" style={{ color: palette.muted }}>Pedidos Sem.</span>
                                                    <span className="fin-num-big text-xl">{metricas.delivPedidosSem}</span>
                                                </div>
                                                <div className="p-2 rounded border-2 text-center" style={{ background: 'var(--fin-surface-alt)', borderColor: palette.stroke }}>
                                                    <span className="text-[9px] font-extrabold uppercase block" style={{ color: palette.muted }}>Pedidos Mês</span>
                                                    <span className="fin-num-big text-xl">{metricas.delivPedidosMes}</span>
                                                </div>
                                                <div className="p-2 rounded border-2 text-center" style={{ background: 'var(--fin-surface-alt)', borderColor: palette.stroke }}>
                                                    <span className="text-[9px] font-extrabold uppercase block" style={{ color: palette.muted }}>Ticket Médio</span>
                                                    <span className="fin-num-big text-xl">{brl(metricas.delivTicketMedio, false)}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Lançamento ultra-rápido de Delivery */}
                                        <div className="pt-3 border-t-2 space-y-2" style={{ borderColor: palette.stroke }}>
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] font-extrabold uppercase" style={{ color: palette.muted }}>Atalho 1 clique (hoje):</span>
                                                <div className="flex gap-1.5">
                                                    {[30, 45, 65].map(v => (
                                                        <button
                                                            key={v}
                                                            type="button"
                                                            onClick={() => adicionarGasto({ valor: v, categoria: 'delivery', descricao: 'Delivery rápido', data: hojeISO(), pedidos: 1 })}
                                                            className="fin-chip px-2 py-0.5 text-[10px]"
                                                            style={{ background: palette.orange, color: '#fbf7ea' }}
                                                        >
                                                            +R$ {v}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                            <form onSubmit={handleDeliveryQuick} className="flex gap-1.5">
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    min="0"
                                                    placeholder="R$ valor"
                                                    value={delivValor}
                                                    onChange={e => setDelivValor(e.target.value)}
                                                    className="w-24 px-2 py-1.5 text-xs font-bold"
                                                />
                                                <input
                                                    type="number"
                                                    min="1"
                                                    max="10"
                                                    value={delivPedidos}
                                                    onChange={e => setDelivPedidos(Number(e.target.value) || 1)}
                                                    className="w-14 px-2 py-1.5 text-xs font-bold text-center"
                                                    title="Quantidade de pedidos"
                                                />
                                                <button
                                                    type="submit"
                                                    className="fin-btn flex-1 px-3 py-1.5 text-xs uppercase"
                                                    style={{ background: palette.orange, color: '#fbf7ea' }}
                                                >
                                                    + Pedido
                                                </button>
                                            </form>
                                        </div>
                                    </div>
                                </div>

                                {/* GRID GRÁFICOS: VISÃO SEMANAL (6 SEMANAS) + META ECONOMIA + MERCADO INTEGRADO */}
                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                                    {/* Visão Semanal (Ganhos vs Gastos) — fiel ao Print 2 */}
                                    <div className="lg:col-span-7 fin-card p-5 space-y-3">
                                        <div className="flex items-center justify-between flex-wrap gap-2">
                                            <h3 className="fin-section-title text-2xl">VISÃO SEMANAL (6 SEMANAS)</h3>
                                            <div className="flex items-center gap-3 text-[11px] font-extrabold uppercase">
                                                <span className="flex items-center gap-1.5">
                                                    <span className="w-3 h-3 inline-block" style={{ background: palette.green, border: `2px solid ${palette.stroke}` }} />
                                                    Ganhos
                                                </span>
                                                <span className="flex items-center gap-1.5">
                                                    <span className="w-3 h-3 inline-block" style={{ background: palette.red, border: `2px solid ${palette.stroke}` }} />
                                                    Gastos
                                                </span>
                                            </div>
                                        </div>
                                        <GraficoBarrasSemanas series={metricas.seriesSemanas} palette={palette} />
                                    </div>

                                    {/* Coluna Direita: Meta de Economia (Ring) + Supermercado Integrado */}
                                    <div className="lg:col-span-5 flex flex-col gap-5">
                                        {/* Card Meta • Reserva / Economia (fiel ao Print 2) */}
                                        <div className="fin-card p-5 flex items-center justify-between gap-4">
                                            <div className="space-y-1 min-w-0">
                                                <span className="text-[10px] font-extrabold uppercase tracking-wider block" style={{ color: palette.muted }}>
                                                    META • RESERVA / SOBRA DO MÊS
                                                </span>
                                                <div className="fin-num-big text-3xl" style={{ color: 'var(--fin-ink)' }}>
                                                    {brl(metricas.economiaAtual, false)}
                                                </div>
                                                <div className="text-xs font-bold flex items-center gap-1" style={{ color: palette.muted }}>
                                                    <span>de</span>
                                                    {editMeta === 'reserva' ? (
                                                        <span className="inline-flex items-center gap-1">
                                                            <input
                                                                type="number"
                                                                value={editMetaVal}
                                                                onChange={e => setEditMetaVal(e.target.value)}
                                                                onKeyDown={e => e.key === 'Enter' && confirmarMetaInline()}
                                                                className="w-20 px-1.5 py-0.5 text-xs font-bold"
                                                                autoFocus
                                                            />
                                                            <button type="button" onClick={confirmarMetaInline} className="fin-btn px-2 py-0.5 text-[10px]" style={{ background: palette.green, color: '#fff' }}>OK</button>
                                                        </span>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() => abrirEditMeta('reserva', metricas.metaReserva)}
                                                            className="font-extrabold underline inline-flex items-center gap-1"
                                                            style={{ color: 'var(--fin-ink)' }}
                                                        >
                                                            {brl(metricas.metaReserva, false)}
                                                            <Icon name="edit" className="w-3 h-3" />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                            <RingGauge percent={metricas.pctReserva} color={palette.green} palette={palette} size={92} />
                                        </div>

                                        {/* Card Supermercado Integrado com Aba de Compras */}
                                        <div className="fin-card p-5 flex-1 flex flex-col justify-between gap-3">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex items-center gap-3">
                                                    <IlustracaoMercado palette={palette} />
                                                    <div>
                                                        <span className="fin-kicker">INTEGRADO • ABA COMPRAS</span>
                                                        <h4 className="fin-section-title text-xl mt-1">SUPERMERCADO</h4>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="fin-num-big text-2xl">{brl(metricas.totalMercadoMes)}</div>
                                                    <span className="text-[10px] font-bold" style={{ color: palette.muted }}>
                                                        Semana: {brl(metricas.mercadoComprasSemana, false)}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between text-xs pt-2 border-t-2" style={{ borderColor: palette.stroke }}>
                                                <span className="font-bold" style={{ color: palette.muted }}>
                                                    {metricas.comprasDoMes.length} nota(s) puxadas automaticamente
                                                </span>
                                                {editMeta === 'ajuste_mercado' ? (
                                                    <span className="inline-flex items-center gap-1">
                                                        <input
                                                            type="number"
                                                            value={editMetaVal}
                                                            onChange={e => setEditMetaVal(e.target.value)}
                                                            onKeyDown={e => e.key === 'Enter' && confirmarMetaInline()}
                                                            className="w-20 px-1.5 py-0.5 text-xs font-bold"
                                                            placeholder="Extra R$"
                                                            autoFocus
                                                        />
                                                        <button type="button" onClick={confirmarMetaInline} className="fin-btn px-2 py-0.5 text-[10px]" style={{ background: palette.blue, color: '#fff' }}>OK</button>
                                                    </span>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => abrirEditMeta('ajuste_mercado', metricas.ajusteMercadoMes)}
                                                        className="text-[11px] font-extrabold underline"
                                                    >
                                                        {metricas.ajusteMercadoMes > 0 ? `Extra: +${brl(metricas.ajusteMercadoMes, false)}` : '+ Ajuste extra'}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* ONDE FOI O DINHEIRO — 5 CARDS DE CATEGORIAS (Fiel ao Print 1) */}
                                <section className="space-y-3">
                                    <div>
                                        <span className="fin-kicker">ONDE FOI O DINHEIRO</span>
                                        <h3 className="fin-section-title fin-title-underline text-3xl mt-1.5 block">CATEGORIAS</h3>
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                                        {cardsCategorias.map(c => (
                                            <div key={c.id} className="fin-card p-4 flex flex-col justify-between gap-3">
                                                <div className="fin-icon-box w-10 h-10" style={{ background: c.cor }}>
                                                    <Icon name={c.icon} className="w-5 h-5" />
                                                </div>
                                                <div>
                                                    <span className="text-[10px] font-extrabold uppercase tracking-wider block" style={{ color: palette.muted }}>
                                                        {c.nome}
                                                    </span>
                                                    <div className="fin-num-big text-2xl mt-0.5" style={{ color: 'var(--fin-ink)' }}>
                                                        {brl(c.valor, false)}
                                                    </div>
                                                    <span className="text-[10px] font-bold block mt-0.5 truncate" style={{ color: palette.muted }}>
                                                        {c.sub}
                                                    </span>
                                                </div>
                                                <div className="fin-bar-track">
                                                    <div className="fin-bar-fill" style={{ width: `${c.pct}%`, background: c.cor }} />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </section>

                                {/* DISTRIBUIÇÃO (DONUT) + BASE RÁPIDA DE GASTOS FIXOS */}
                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                                    {/* Donut Distribuição do Mês */}
                                    <div className="lg:col-span-5 fin-card p-5 space-y-4">
                                        <div>
                                            <span className="fin-kicker">PROPORÇÃO MENSAL</span>
                                            <h3 className="fin-section-title text-2xl mt-1">DISTRIBUIÇÃO DO MÊS</h3>
                                        </div>
                                        <GraficoDonutDistribuicao fatias={fatiasDonut} total={metricas.totalSaidasMes} palette={palette} />
                                    </div>

                                    {/* Base de Gastos Fixos (1 clique para marcar Pago) */}
                                    <div className="lg:col-span-7 fin-card p-5 space-y-4">
                                        <div className="flex items-start justify-between gap-2 flex-wrap">
                                            <div>
                                                <span className="fin-kicker">BASE MENSAL • 1 CLIQUE</span>
                                                <h3 className="fin-section-title text-2xl mt-1">GASTOS FIXOS</h3>
                                            </div>
                                            <div className="text-right">
                                                <span className="fin-num-big text-xl block">{brl(metricas.fixosPagosMes, false)} / {brl(metricas.totalFixosMes, false)}</span>
                                                <button type="button" onClick={() => setAbaAtiva('fixos')} className="text-[11px] font-extrabold underline">
                                                    Gerenciar base →
                                                </button>
                                            </div>
                                        </div>

                                        {fixos.length === 0 ? (
                                            <div className="p-4 rounded border-2 border-dashed text-center space-y-2" style={{ borderColor: palette.stroke }}>
                                                <p className="text-xs font-bold">Nenhum gasto fixo cadastrado ainda.</p>
                                                <button
                                                    type="button"
                                                    onClick={aplicarModeloFixos}
                                                    className="fin-btn px-3.5 py-2 text-xs uppercase"
                                                    style={{ background: palette.ochre, color: '#141310' }}
                                                >
                                                    + Criar Base Inicial (Aluguel, Internet, Energia...)
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                                                {fixos.map(f => {
                                                    const pago = Boolean(f.pagos_meses && f.pagos_meses[mesRef]);
                                                    return (
                                                        <div
                                                            key={f.id}
                                                            onClick={() => togglePagoFixo(f)}
                                                            className="flex items-center justify-between gap-3 p-2.5 rounded border-2 cursor-pointer transition"
                                                            style={{
                                                                background: pago ? 'rgba(76, 140, 50, 0.14)' : 'var(--fin-surface-alt)',
                                                                borderColor: palette.stroke
                                                            }}
                                                        >
                                                            <div className="flex items-center gap-2.5 min-w-0">
                                                                <div
                                                                    className="w-5 h-5 flex items-center justify-center shrink-0 rounded-sm border-2"
                                                                    style={{
                                                                        background: pago ? palette.green : '#fbf7ea',
                                                                        borderColor: palette.stroke,
                                                                        color: '#fbf7ea'
                                                                    }}
                                                                >
                                                                    {pago && <Icon name="check" className="w-3.5 h-3.5" />}
                                                                </div>
                                                                <div className="min-w-0">
                                                                    <p className={`text-xs font-extrabold truncate ${pago ? 'line-through opacity-70' : ''}`}>{f.nome}</p>
                                                                    <p className="text-[10px] font-bold" style={{ color: palette.muted }}>
                                                                        Dia {f.dia_vencimento || '—'} • {f.categoria || 'Fixo'}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center gap-2 shrink-0">
                                                                <span className="fin-num-big text-base">{brl(f.valor, false)}</span>
                                                                <span
                                                                    className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded border"
                                                                    style={{
                                                                        background: pago ? palette.green : palette.ochre,
                                                                        color: pago ? '#fbf7ea' : '#141310',
                                                                        borderColor: palette.stroke
                                                                    }}
                                                                >
                                                                    {pago ? 'Pago' : 'Pendente'}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* ÚLTIMOS MOVIMENTOS — TRANSAÇÕES DA SEMANA (Fiel ao Print 1) */}
                                <section className="space-y-3">
                                    <div className="flex items-end justify-between gap-2">
                                        <div>
                                            <span className="fin-kicker">ÚLTIMOS MOVIMENTOS ({labelSemana})</span>
                                            <h3 className="fin-section-title fin-title-underline text-3xl mt-1.5 block">TRANSAÇÕES</h3>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setAbaAtiva('movimentos')}
                                            className="fin-btn px-3 py-1.5 text-xs flex items-center gap-1"
                                            style={{ background: 'var(--fin-surface)', color: 'var(--fin-ink)' }}
                                        >
                                            <span>Ver tudo</span>
                                            <Icon name="external-link" className="w-3.5 h-3.5" />
                                        </button>
                                    </div>

                                    <div className="fin-card overflow-hidden">
                                        {metricas.movimentosSemana.length === 0 ? (
                                            <div className="p-8 text-center text-xs font-bold" style={{ color: palette.muted }}>
                                                Nenhum gasto registrado nesta semana ({labelSemana}). Use o Lançamento Rápido acima!
                                            </div>
                                        ) : (
                                            <div className="divide-y-2" style={{ borderColor: palette.stroke }}>
                                                {metricas.movimentosSemana.slice(0, 8).map(mov => {
                                                    const info = badgeCatInfo(mov.categoria);
                                                    return (
                                                        <div key={mov.id} className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3" style={{ borderColor: palette.stroke }}>
                                                            <div className="flex items-center gap-3 min-w-0">
                                                                <div className="fin-icon-box w-10 h-10 shrink-0" style={{ background: info.cor }}>
                                                                    <Icon name={info.icon} className="w-5 h-5" />
                                                                </div>
                                                                <div className="min-w-0">
                                                                    <p className="text-sm font-extrabold truncate">{mov.titulo}</p>
                                                                    <p className="text-[11px] font-bold" style={{ color: palette.muted }}>
                                                                        {formatarDiaCurto(mov.data)}
                                                                        {mov.categoria === 'delivery' && mov.pedidos > 1 ? ` • ${mov.pedidos} pedidos` : ''}
                                                                        {mov.origem === 'compras' ? ' • via Aba Compras' : ''}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center gap-3 shrink-0">
                                                                <span className="fin-tag-outline hidden sm:inline-block px-2.5 py-0.5 text-[10px]">
                                                                    {info.label}
                                                                </span>
                                                                <span className="fin-num-big text-lg sm:text-xl" style={{ color: palette.red }}>
                                                                    -{brl(mov.valor)}
                                                                </span>
                                                                {mov.origem === 'manual' && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => excluirGasto(mov.id)}
                                                                        className="p-1.5 opacity-60 hover:opacity-100"
                                                                        title="Excluir lançamento"
                                                                    >
                                                                        <Icon name="trash-2" className="w-4 h-4" />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                </section>
                            </div>
                        )}

                        {/* ==================== VISÃO DEDICADA: GANHOS ==================== */}
                        {abaAtiva === 'ganhos' && (
                            <div className="space-y-5">
                                <div className="flex items-end justify-between flex-wrap gap-2">
                                    <div>
                                        <span className="fin-kicker">TRABALHO & METAS</span>
                                        <h2 className="fin-section-title fin-title-green text-3xl mt-1">GANHOS DA SEMANA</h2>
                                    </div>
                                    <button type="button" onClick={() => setAbaAtiva('painel')} className="fin-btn px-3 py-1.5 text-xs" style={{ background: 'var(--fin-surface)' }}>
                                        ← Voltar ao Panorama
                                    </button>
                                </div>

                                <div className="fin-card p-5 space-y-5">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            <IlustracaoTrabalho palette={palette} />
                                            <div>
                                                <p className="text-xs font-extrabold uppercase" style={{ color: palette.muted }}>Total na semana ({labelSemana})</p>
                                                <p className="fin-num-big text-4xl" style={{ color: palette.green }}>{brl(metricas.ganhosSemana)}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="text-xs font-extrabold uppercase" style={{ color: palette.muted }}>Meta Semanal:</span>
                                            <input
                                                type="number"
                                                defaultValue={metricas.metaSemTrabalho}
                                                onBlur={e => salvarConfigParcial({ meta_semanal_trabalho: Number(e.target.value) || 0 }, 'Meta semanal salva!')}
                                                className="w-28 px-3 py-1.5 text-sm font-extrabold"
                                            />
                                        </div>
                                    </div>

                                    <GraficoGanhosDiarios dias={diasSemana} metaDiaria={metricas.metaDiariaTrabalho} palette={palette} />

                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5">
                                        {diasSemana.map(d => {
                                            const valInput = editandoDia[d.iso] !== undefined ? editandoDia[d.iso] : (d.valor > 0 ? String(d.valor) : '');
                                            return (
                                                <div key={d.iso} className="p-3 rounded border-2 space-y-2" style={{ background: d.ehHoje ? '#fff2c2' : 'var(--fin-surface-alt)', borderColor: palette.stroke }}>
                                                    <div className="flex justify-between items-center">
                                                        <span className="text-xs font-extrabold uppercase">{d.label}</span>
                                                        <span className="text-[10px] font-bold opacity-70">{formatarDiaCurto(d.iso)}</span>
                                                    </div>
                                                    <input
                                                        type="number"
                                                        step="0.01"
                                                        min="0"
                                                        placeholder="R$ 0,00"
                                                        value={valInput}
                                                        onChange={e => setEditandoDia(prev => ({ ...prev, [d.iso]: e.target.value }))}
                                                        onBlur={() => {
                                                            if (editandoDia[d.iso] !== undefined) {
                                                                salvarGanhoDia(d.iso, editandoDia[d.iso]);
                                                                setEditandoDia(prev => { const n = { ...prev }; delete n[d.iso]; return n; });
                                                            }
                                                        }}
                                                        onKeyDown={e => e.key === 'Enter' && e.target.blur()}
                                                        className="w-full px-2 py-1.5 text-sm font-extrabold"
                                                    />
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ==================== VISÃO DEDICADA: DELIVERY ==================== */}
                        {abaAtiva === 'delivery' && (
                            <div className="space-y-5">
                                <div className="flex items-end justify-between flex-wrap gap-2">
                                    <div>
                                        <span className="fin-kicker">FOCO DE ECONOMIA</span>
                                        <h2 className="fin-section-title fin-title-green text-3xl mt-1">CONTROLE DE DELIVERY</h2>
                                    </div>
                                    <button type="button" onClick={() => setAbaAtiva('painel')} className="fin-btn px-3 py-1.5 text-xs" style={{ background: 'var(--fin-surface)' }}>
                                        ← Voltar ao Panorama
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                                    <div className="lg:col-span-5 fin-card p-5 space-y-4">
                                        <div className="flex items-center justify-between">
                                            <IlustracaoDelivery palette={palette} />
                                            <RingGauge percent={metricas.pctDelivery} color={corSemaforoDelivery} palette={palette} size={100} label="meta mês" />
                                        </div>
                                        <div>
                                            <p className="text-xs font-extrabold uppercase" style={{ color: palette.muted }}>Total em {labelMes}</p>
                                            <p className="fin-num-big text-4xl">{brl(metricas.delivTotalMes)}</p>
                                            <p className="text-xs font-bold mt-1" style={{ color: palette.muted }}>
                                                {metricas.delivPedidosMes} pedido(s) no mês • Ticket médio {brl(metricas.delivTicketMedio)}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-extrabold uppercase">Meta mensal (R$):</span>
                                            <input
                                                type="number"
                                                defaultValue={metricas.metaDelivery}
                                                onBlur={e => salvarConfigParcial({ meta_mensal_delivery: Number(e.target.value) || 0 }, 'Meta de delivery salva!')}
                                                className="w-28 px-2.5 py-1.5 text-sm font-extrabold"
                                            />
                                        </div>
                                        <form onSubmit={handleDeliveryQuick} className="space-y-2 pt-3 border-t-2" style={{ borderColor: palette.stroke }}>
                                            <p className="text-xs font-extrabold uppercase">Registrar pedido agora</p>
                                            <div className="grid grid-cols-2 gap-2">
                                                <input type="number" step="0.01" placeholder="Valor R$" value={delivValor} onChange={e => setDelivValor(e.target.value)} className="px-3 py-2 text-sm font-bold" required />
                                                <input type="number" min="1" placeholder="Qtd pedidos" value={delivPedidos} onChange={e => setDelivPedidos(Number(e.target.value) || 1)} className="px-3 py-2 text-sm font-bold" />
                                            </div>
                                            <input type="text" placeholder="Restaurante / observação (opcional)" value={delivNota} onChange={e => setDelivNota(e.target.value)} className="w-full px-3 py-2 text-sm" />
                                            <button type="submit" className="fin-btn w-full py-2.5 text-xs uppercase" style={{ background: palette.orange, color: '#fbf7ea' }}>
                                                + Lançar Delivery
                                            </button>
                                        </form>
                                    </div>

                                    <div className="lg:col-span-7 fin-card p-5 space-y-3">
                                        <h3 className="fin-section-title text-2xl">PEDIDOS DE {labelMes.toUpperCase()}</h3>
                                        <div className="divide-y-2" style={{ borderColor: palette.stroke }}>
                                            {metricas.gastosMesLista.filter(g => g.categoria === 'delivery').length === 0 ? (
                                                <p className="py-8 text-center text-xs font-bold" style={{ color: palette.muted }}>Nenhum pedido de delivery neste mês. Boa!</p>
                                            ) : (
                                                metricas.gastosMesLista.filter(g => g.categoria === 'delivery').map(g => (
                                                    <div key={g.id} className="py-3 flex items-center justify-between gap-2" style={{ borderColor: palette.stroke }}>
                                                        <div>
                                                            <p className="text-sm font-extrabold">{g.descricao || 'Delivery'}</p>
                                                            <p className="text-[11px] font-bold" style={{ color: palette.muted }}>
                                                                {formatarDiaCurto(g.data)} • {g.pedidos || 1} pedido(s)
                                                            </p>
                                                        </div>
                                                        <div className="flex items-center gap-3">
                                                            <span className="fin-num-big text-lg" style={{ color: palette.red }}>-{brl(g.valor)}</span>
                                                            <button type="button" onClick={() => excluirGasto(g.id)} className="p-1 opacity-60 hover:opacity-100">
                                                                <Icon name="trash-2" className="w-4 h-4" />
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ==================== VISÃO DEDICADA: GASTOS FIXOS ==================== */}
                        {abaAtiva === 'fixos' && (
                            <div className="space-y-5">
                                <div className="flex items-end justify-between flex-wrap gap-2">
                                    <div>
                                        <span className="fin-kicker">BASE EDITÁVEL MENSAL</span>
                                        <h2 className="fin-section-title fin-title-green text-3xl mt-1">GASTOS FIXOS</h2>
                                    </div>
                                    <button type="button" onClick={() => setAbaAtiva('painel')} className="fin-btn px-3 py-1.5 text-xs" style={{ background: 'var(--fin-surface)' }}>
                                        ← Voltar ao Panorama
                                    </button>
                                </div>

                                <form onSubmit={adicionarFixo} className="fin-card p-5 space-y-3">
                                    <h3 className="fin-section-title text-xl">ADICIONAR CONTA FIXA</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                                        <input type="text" placeholder="Nome (ex: Aluguel, Internet...)" value={novoFixoNome} onChange={e => setNovoFixoNome(e.target.value)} className="sm:col-span-4 px-3 py-2 text-sm font-bold" required />
                                        <input type="number" step="0.01" placeholder="Valor R$" value={novoFixoValor} onChange={e => setNovoFixoValor(e.target.value)} className="sm:col-span-3 px-3 py-2 text-sm font-bold" required />
                                        <input type="text" placeholder="Categoria" value={novoFixoCat} onChange={e => setNovoFixoCat(e.target.value)} className="sm:col-span-2 px-3 py-2 text-sm" />
                                        <input type="number" min="1" max="31" placeholder="Dia" value={novoFixoDia} onChange={e => setNovoFixoDia(e.target.value)} className="sm:col-span-1 px-2 py-2 text-sm text-center font-bold" title="Dia de vencimento" />
                                        <button type="submit" className="fin-btn sm:col-span-2 py-2 px-3 text-xs uppercase" style={{ background: palette.green, color: '#fbf7ea' }}>
                                            + Salvar
                                        </button>
                                    </div>
                                </form>

                                <div className="fin-card p-5 space-y-3">
                                    <div className="flex items-center justify-between flex-wrap gap-2">
                                        <span className="text-xs font-extrabold uppercase">
                                            Pago em {labelMes}: {brl(metricas.fixosPagosMes)} de {brl(metricas.totalFixosMes)}
                                        </span>
                                        {fixos.length === 0 && (
                                            <button type="button" onClick={aplicarModeloFixos} className="fin-btn px-3 py-1.5 text-xs" style={{ background: palette.ochre, color: '#141310' }}>
                                                + Carregar Modelo Inicial
                                            </button>
                                        )}
                                    </div>
                                    <div className="fin-bar-track">
                                        <div
                                            className="fin-bar-fill"
                                            style={{
                                                width: `${metricas.totalFixosMes > 0 ? Math.round((metricas.fixosPagosMes / metricas.totalFixosMes) * 100) : 0}%`,
                                                background: palette.blue
                                            }}
                                        />
                                    </div>

                                    <div className="space-y-2 pt-2">
                                        {fixos.map(f => {
                                            const pago = Boolean(f.pagos_meses && f.pagos_meses[mesRef]);
                                            return (
                                                <div key={f.id} className="p-3 rounded border-2 flex flex-wrap items-center justify-between gap-3" style={{ background: pago ? 'rgba(76,140,50,0.12)' : 'var(--fin-surface-alt)', borderColor: palette.stroke }}>
                                                    <button type="button" onClick={() => togglePagoFixo(f)} className="flex items-center gap-3 text-left min-w-0 flex-1">
                                                        <div className="w-6 h-6 rounded-sm border-2 flex items-center justify-center shrink-0" style={{ background: pago ? palette.green : '#fbf7ea', borderColor: palette.stroke, color: '#fbf7ea' }}>
                                                            {pago && <Icon name="check" className="w-4 h-4" />}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className={`text-sm font-extrabold truncate ${pago ? 'line-through opacity-70' : ''}`}>{f.nome}</p>
                                                            <p className="text-[11px] font-bold" style={{ color: palette.muted }}>Vencimento dia {f.dia_vencimento || '—'} • {f.categoria || 'Fixo'}</p>
                                                        </div>
                                                    </button>
                                                    <div className="flex items-center gap-2">
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            defaultValue={f.valor}
                                                            onBlur={e => atualizarValorFixo(f, e.target.value)}
                                                            className="w-24 px-2 py-1 text-xs font-extrabold text-right"
                                                            title="Edite o valor direto aqui"
                                                        />
                                                        <button type="button" onClick={() => excluirFixo(f)} className="p-1.5 opacity-60 hover:opacity-100" title="Remover">
                                                            <Icon name="trash-2" className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ==================== VISÃO DEDICADA: TODOS OS LANÇAMENTOS ==================== */}
                        {abaAtiva === 'movimentos' && (
                            <div className="space-y-5">
                                <div className="flex items-end justify-between flex-wrap gap-2">
                                    <div>
                                        <span className="fin-kicker">HISTÓRICO DE {labelMes.toUpperCase()}</span>
                                        <h2 className="fin-section-title fin-title-green text-3xl mt-1">TODOS OS LANÇAMENTOS</h2>
                                    </div>
                                    <button type="button" onClick={() => setAbaAtiva('painel')} className="fin-btn px-3 py-1.5 text-xs" style={{ background: 'var(--fin-surface)' }}>
                                        ← Voltar ao Panorama
                                    </button>
                                </div>

                                <div className="fin-card overflow-hidden">
                                    <div className="divide-y-2" style={{ borderColor: palette.stroke }}>
                                        {[
                                            ...metricas.gastosMesLista.map(g => ({
                                                id: g.id, origem: 'manual', data: g.data,
                                                titulo: g.descricao || (CATEGORIAS_GASTO.find(c => c.id === g.categoria)?.label || 'Gasto'),
                                                categoria: g.categoria, valor: Number(g.valor || 0), pedidos: g.pedidos || 1
                                            })),
                                            ...metricas.comprasDoMes.map(c => ({
                                                id: `mkt_${c.id}`, origem: 'compras', data: c.purchase_date,
                                                titulo: c.notes || 'Supermercado (Aba Compras)',
                                                categoria: 'mercado', valor: Number(c.total || 0)
                                            }))
                                        ].sort((a, b) => (b.data || '').localeCompare(a.data || '')).map(mov => {
                                            const info = badgeCatInfo(mov.categoria);
                                            return (
                                                <div key={mov.id} className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3" style={{ borderColor: palette.stroke }}>
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <div className="fin-icon-box w-10 h-10 shrink-0" style={{ background: info.cor }}>
                                                            <Icon name={info.icon} className="w-5 h-5" />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="text-sm font-extrabold truncate">{mov.titulo}</p>
                                                            <p className="text-[11px] font-bold" style={{ color: palette.muted }}>
                                                                {formatarDiaCurto(mov.data)}
                                                                {mov.origem === 'compras' ? ' • Integrado da Aba Compras' : ''}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-3 shrink-0">
                                                        <span className="fin-tag-outline hidden sm:inline-block px-2.5 py-0.5 text-[10px]">{info.label}</span>
                                                        <span className="fin-num-big text-lg" style={{ color: palette.red }}>-{brl(mov.valor)}</span>
                                                        {mov.origem === 'manual' && (
                                                            <button type="button" onClick={() => excluirGasto(mov.id)} className="p-1.5 opacity-60 hover:opacity-100">
                                                                <Icon name="trash-2" className="w-4 h-4" />
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                        {metricas.gastosMesLista.length === 0 && metricas.comprasDoMes.length === 0 && (
                                            <div className="p-8 text-center text-xs font-bold" style={{ color: palette.muted }}>
                                                Nenhum movimento registrado em {labelMes}.
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </main>

            {/* Mobile Bottom Nav */}
            <nav className="fixed bottom-3 left-3 right-3 neu-mobile-nav rounded-[26px] py-2 px-1 z-30 md:hidden overflow-x-auto no-scrollbar">
                <div className="flex justify-around items-center min-w-max px-2 space-x-1">
                    <NavBtn ativo={abaAtiva === 'painel'} onClick={() => setAbaAtiva('painel')} icon="home" label="Geral" />
                    <NavBtn ativo={abaAtiva === 'ganhos'} onClick={() => setAbaAtiva('ganhos')} icon="briefcase" label="Ganhos" />
                    <NavBtn ativo={abaAtiva === 'delivery'} onClick={() => setAbaAtiva('delivery')} icon="utensils" label="Delivery" badge={metricas.delivPedidosSem} />
                    <NavBtn ativo={abaAtiva === 'fixos'} onClick={() => setAbaAtiva('fixos')} icon="receipt" label="Fixos" />
                    <NavBtn ativo={abaAtiva === 'movimentos'} onClick={() => setAbaAtiva('movimentos')} icon="bar-chart-3" label="Extrato" />
                </div>
            </nav>
        </div>
    );
}

window.ModuloFinancas = ModuloFinancas;
