(function () {
    const { useState, useMemo } = React;
    const { Icon, CardInd, hojeISO, chamarGeminiJSON } = window;
    const {
        saudacaoHorario, formatarDataBR, formatarDataCurtaBR, formatarHorasMin,
        calcularProgressoObjetivo, diffDiasISO, PRIORIDADES, TIPOS_ATIVIDADE_ESTUDO
    } = window.EstudosCore;

    function PainelEstudos({
        user, stats, recomendacoes, objetivos, materias, conteudos, planejamento,
        compromissos, config, timerEstudo,
        onAbrirNovaSessaoPlan, onAbrirTimer, onAbrirRegistroManual, onIrAba,
        onAbrirImportador, onConcluirPlan, onIniciarPlanNoTimer, onAvancarCiclo,
        onRedistribuirAtrasos, onIniciarMateriaNoTimer, mostrarToast
    }) {
        const [dicaIA, setDicaIA] = useState(null);
        const [carregandoIA, setCarregandoIA] = useState(false);

        const nomeUsuario = (user && (user.displayName || (user.email ? user.email.split('@')[0] : ''))) || 'Estudante';
        const hoje = hojeISO();
        const dataFormatada = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });

        const objetivoPrincipal = useMemo(() => {
            const ativos = (objetivos || []).filter(o => o.status !== 'concluido' && o.status !== 'arquivado');
            if (!ativos.length) return null;
            const ordem = { alta: 0, media: 1, baixa: 2 };
            return [...ativos].sort((a, b) => (ordem[a.prioridade || 'media'] - ordem[b.prioridade || 'media']) || (a.prazo || '9999').localeCompare(b.prazo || '9999'))[0];
        }, [objetivos]);

        const proximasAtividades = useMemo(() => {
            return (planejamento || [])
                .filter(p => p.status !== 'concluida' && p.data >= hoje)
                .sort((a, b) => `${a.data} ${a.hora_inicio || ''}`.localeCompare(`${b.data} ${b.hora_inicio || ''}`))
                .slice(0, 6);
        }, [planejamento, hoje]);

        const objetivosAtivos = useMemo(() => {
            return (objetivos || [])
                .filter(o => o.status !== 'concluido' && o.status !== 'arquivado')
                .slice(0, 4);
        }, [objetivos]);

        const materiaPorId = useMemo(() => new Map((materias || []).map(m => [m.id, m])), [materias]);

        const cicloAtual = useMemo(() => {
            if (!config || !config.ciclo_ativo || !(config.ciclo_fila || []).length) return null;
            const idx = (Number(config.ciclo_indice) || 0) % config.ciclo_fila.length;
            return { item: config.ciclo_fila[idx], idx, total: config.ciclo_fila.length };
        }, [config]);

        const temChaveGemini = !!(typeof localStorage !== 'undefined' && (localStorage.getItem('gemini_api_key') || '').trim());

        const analisarComGemini = async () => {
            setCarregandoIA(true);
            try {
                const resumo = {
                    horas_semana: stats.horasSemana,
                    meta_semanal: config.meta_semanal_horas || 10,
                    sequencia_dias: stats.sequencia,
                    atrasadas: stats.atrasadas.length,
                    revisoes_pendentes: stats.revisoesPendentes.length,
                    proximas_provas: stats.compromissosProximos.slice(0, 3).map(c => ({ nome: c.nome, data: c.data })),
                    objetivo_principal: objetivoPrincipal ? { nome: objetivoPrincipal.nome, prazo: objetivoPrincipal.prazo, progresso: calcularProgressoObjetivo(objetivoPrincipal) } : null
                };
                const resp = await chamarGeminiJSON('', [{
                    text: `Você é o assistente de estudos da Central Pessoal. Com base estritamente nestes dados reais do usuário, retorne JSON {"resumo": "frase direta de 1 linha", "acoes": ["acao pratica 1", "acao pratica 2", "acao pratica 3"]}. Dados: ${JSON.stringify(resumo)}`
                }], { temperature: 0.3 });
                setDicaIA(resp);
            } catch (e) {
                mostrarToast && mostrarToast('Não foi possível consultar a Gemini API: ' + e.message, 'erro');
            } finally {
                setCarregandoIA(false);
            }
        };

        const executarAcaoRec = (rec) => {
            if (rec.acao === 'redistribuir') onRedistribuirAtrasos();
            else if (rec.acao === 'provas') onIrAba('planejamento', 'provas');
            else if (rec.acao === 'revisoes') onIrAba('revisoes');
            else if (rec.acao === 'planejamento') onIrAba('planejamento');
            else if (rec.acao === 'importar') onAbrirImportador();
            else if (rec.acao === 'iniciar_materia' && rec.materiaId) onIniciarMateriaNoTimer(rec.materiaId);
        };

        return (
            <div className="space-y-6">
                {/* Banner de Saudação + Objetivo Principal */}
                <section className="neu-banner rounded-[28px] p-5 sm:p-6 text-white relative overflow-hidden">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="space-y-1.5 min-w-0">
                            <p className="text-[11px] uppercase tracking-wider text-white/70 font-semibold capitalize">{dataFormatada}</p>
                            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                                {saudacaoHorario()}, {nomeUsuario}!
                            </h2>
                            {objetivoPrincipal ? (
                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                    <span className="inline-flex items-center gap-1.5 bg-white/15 px-3 py-1 rounded-full text-xs font-medium">
                                        <Icon name="target" className="w-3.5 h-3.5 text-[#c5f01e]" />
                                        <span>Foco: <strong>{objetivoPrincipal.nome}</strong></span>
                                    </span>
                                    <span className="text-xs text-white/80 font-semibold">{calcularProgressoObjetivo(objetivoPrincipal)}% concluído</span>
                                    {objetivoPrincipal.prazo && (
                                        <span className="text-[11px] text-white/70">• Prazo {formatarDataBR(objetivoPrincipal.prazo)}</span>
                                    )}
                                </div>
                            ) : (
                                <p className="text-xs text-white/75">Cadastre um objetivo principal ou importe seu plano de estudos para começar.</p>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <button onClick={onAbrirTimer} className="neu-pill-lime px-4 py-2.5 rounded-full text-xs font-bold flex items-center gap-1.5">
                                <Icon name="play" className="w-3.5 h-3.5" />
                                <span>{timerEstudo ? 'Cronômetro Ativo' : 'Iniciar Estudo'}</span>
                            </button>
                            <button onClick={onAbrirNovaSessaoPlan} className="bg-white/15 hover:bg-white/25 text-white px-3.5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition">
                                <Icon name="plus" className="w-3.5 h-3.5" />
                                <span>Nova Atividade</span>
                            </button>
                            <button onClick={() => onIrAba('planejamento')} className="bg-white/15 hover:bg-white/25 text-white px-3.5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition">
                                <Icon name="calendar" className="w-3.5 h-3.5" />
                                <span>Semana</span>
                            </button>
                            <button onClick={onAbrirImportador} className="bg-white/15 hover:bg-white/25 text-white px-3.5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition">
                                <Icon name="upload" className="w-3.5 h-3.5" />
                                <span>Importar Plano</span>
                            </button>
                        </div>
                    </div>

                    {/* Barra da Meta Semanal */}
                    <div className="mt-5 pt-4 border-t border-white/15">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                            <span className="text-white/80 font-medium">Meta semanal ({formatarHorasMin(stats.minSemana)} de {config.meta_semanal_horas || 10}h)</span>
                            <span className="font-bold text-[#c5f01e]">{stats.pctMetaSemana}%</span>
                        </div>
                        <div className="w-full h-2.5 bg-white/15 rounded-full overflow-hidden">
                            <div className="h-full bg-[#c5f01e] rounded-full transition-all duration-500" style={{ width: `${stats.pctMetaSemana}%` }} />
                        </div>
                    </div>
                </section>

                {/* Indicadores Principais */}
                <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
                    <CardInd
                        titulo="Semana"
                        valor={formatarHorasMin(stats.minSemana)}
                        sub={`Hoje: ${formatarHorasMin(stats.minHoje)}`}
                        icone="clock"
                        tom="linear-gradient(145deg, #eff4f4, #dfe9e8)"
                        onClick={() => onIrAba('relatorios')}
                    />
                    <CardInd
                        titulo="Mês"
                        valor={formatarHorasMin(stats.minMes)}
                        sub={`${stats.totalSessoes} sessões no total`}
                        icone="bar-chart-3"
                        tom="linear-gradient(145deg, #eef2f6, #dfe7ef)"
                        onClick={() => onIrAba('relatorios')}
                    />
                    <CardInd
                        titulo="Sequência"
                        valor={`${stats.sequencia} ${stats.sequencia === 1 ? 'dia' : 'dias'}`}
                        sub={stats.sequencia > 0 ? 'Ritmo ativo!' : 'Estude hoje'}
                        icone="flame"
                        tom="linear-gradient(145deg, #f6f1ed, #ece1d8)"
                        onClick={onAbrirTimer}
                    />
                    <CardInd
                        titulo="Pendentes"
                        valor={stats.tarefasPendentes}
                        sub={`${stats.tarefasConcluidas} concluídas`}
                        icone="list-checks"
                        tom="linear-gradient(145deg, #eff3f7, #e0e6ec)"
                        onClick={() => onIrAba('planejamento')}
                    />
                    <CardInd
                        titulo="Objetivos"
                        valor={`${stats.progressoObjetivos}%`}
                        sub={`${objetivosAtivos.length} em andamento`}
                        icone="target"
                        tom="linear-gradient(145deg, #eef4f0, #dfe9e3)"
                        onClick={() => onIrAba('objetivos')}
                    />
                    <CardInd
                        titulo="Revisões"
                        valor={stats.revisoesPendentes.length}
                        sub={stats.taxaAcertoGeral !== null ? `Acerto: ${stats.taxaAcertoGeral}%` : 'Revisões hoje'}
                        icone="refresh-cw"
                        tom="linear-gradient(145deg, #f4f2ee, #e8e2d8)"
                        onClick={() => onIrAba('revisoes')}
                    />
                </section>

                {/* Ciclo de Estudos Ativo (atalho) */}
                {cicloAtual && (
                    <section className="neu-card rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-2xl neu-pill-lime flex items-center justify-center shrink-0">
                                <Icon name="refresh-cw" className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                    Ciclo de Estudos • Passo {cicloAtual.idx + 1} de {cicloAtual.total}
                                </p>
                                <h3 className="text-base font-bold text-slate-800">
                                    Agora: {cicloAtual.item.materia_nome} ({cicloAtual.item.minutos} min)
                                </h3>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => onIniciarMateriaNoTimer(cicloAtual.item.materia_id, cicloAtual.item.minutos)}
                                className="neu-pill-lime px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5"
                            >
                                <Icon name="play" className="w-3.5 h-3.5" /> Estudar agora
                            </button>
                            <button
                                onClick={onAvancarCiclo}
                                className="neu-icon-btn px-3.5 py-2 rounded-full text-xs font-semibold text-slate-700"
                            >
                                Próxima da fila →
                            </button>
                        </div>
                    </section>
                )}

                {/* Grid Principal: Assistente + Próximos Compromissos */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    {/* CENTRAL — ASSISTENTE DE ESTUDOS */}
                    <section className="lg:col-span-5 neu-card rounded-3xl p-5 space-y-4">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                                <div className="w-9 h-9 rounded-2xl neu-pill-accent flex items-center justify-center">
                                    <Icon name="sparkles" className="w-4 h-4" />
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold text-slate-800">CENTRAL — Assistente de Estudos</h3>
                                    <p className="text-[11px] text-slate-500">Recomendações baseadas nos seus registros reais</p>
                                </div>
                            </div>
                            {temChaveGemini && (
                                <button
                                    onClick={analisarComGemini}
                                    disabled={carregandoIA}
                                    className="neu-icon-btn px-3 py-1.5 rounded-full text-[11px] font-bold text-violet-700"
                                    title="Gerar análise complementar com Gemini"
                                >
                                    {carregandoIA ? 'Analisando...' : '✨ IA'}
                                </button>
                            )}
                        </div>

                        {dicaIA && (
                            <div className="rounded-2xl bg-violet-50 border border-violet-200 p-3.5 space-y-1.5">
                                <p className="text-xs font-bold text-violet-900">Análise Gemini: {dicaIA.resumo}</p>
                                {(dicaIA.acoes || []).map((a, i) => (
                                    <p key={i} className="text-[11px] text-violet-800">• {a}</p>
                                ))}
                            </div>
                        )}

                        <div className="space-y-2.5">
                            {recomendacoes.map(rec => {
                                const cores = {
                                    urgente: 'border-l-4 border-rose-500 bg-rose-50/70',
                                    alerta: 'border-l-4 border-amber-500 bg-amber-50/70',
                                    sucesso: 'border-l-4 border-emerald-500 bg-emerald-50/70',
                                    info: 'border-l-4 border-violet-500 bg-white/60'
                                };
                                return (
                                    <div key={rec.id} className={`rounded-2xl p-3.5 ${cores[rec.tipo] || cores.info}`}>
                                        <p className="text-xs font-bold text-slate-800">{rec.titulo}</p>
                                        <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">{rec.texto}</p>
                                        {rec.acaoLabel && (
                                            <button
                                                onClick={() => executarAcaoRec(rec)}
                                                className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-violet-700 hover:underline"
                                            >
                                                {rec.acaoLabel} →
                                            </button>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </section>

                    {/* Próximas Atividades de Estudo */}
                    <section className="lg:col-span-7 neu-card rounded-3xl p-5 space-y-4">
                        <div className="flex items-center justify-between gap-2">
                            <div>
                                <h3 className="text-sm font-bold text-slate-800">Próximos Compromissos de Estudo</h3>
                                <p className="text-[11px] text-slate-500">O que está programado para hoje e próximos dias</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button onClick={onAbrirRegistroManual} className="neu-icon-btn px-3 py-1.5 rounded-full text-[11px] font-semibold text-slate-700">
                                    + Registrar feito
                                </button>
                                <button onClick={() => onIrAba('planejamento')} className="text-xs font-bold text-violet-700 hover:underline">
                                    Ver tudo
                                </button>
                            </div>
                        </div>

                        {proximasAtividades.length === 0 ? (
                            <div className="neu-inset rounded-2xl p-6 text-center space-y-2">
                                <p className="text-xs text-slate-500">Nenhuma sessão planejada para os próximos dias.</p>
                                <button onClick={onAbrirNovaSessaoPlan} className="neu-pill-lime px-4 py-2 rounded-full text-xs font-bold">
                                    + Agendar sessão
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-2.5">
                                {proximasAtividades.map(p => {
                                    const mat = materiaPorId.get(p.materia_id);
                                    const ehHoje = p.data === hoje;
                                    const tipoLabel = (TIPOS_ATIVIDADE_ESTUDO.find(t => t.id === p.tipo) || {}).label || p.tipo || 'Estudo';
                                    return (
                                        <div key={p.id} className="rounded-2xl bg-white/60 border border-white/80 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                            <div className="flex items-start gap-3 min-w-0">
                                                <span className="w-2.5 h-10 rounded-full shrink-0 mt-0.5" style={{ background: (mat && mat.cor) || '#467573' }} />
                                                <div className="min-w-0">
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <span className="text-xs font-bold text-slate-800 truncate">{mat ? mat.nome : (p.materia_nome || 'Estudo')}</span>
                                                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-600 font-semibold">{tipoLabel}</span>
                                                        {ehHoje && <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#c5f01e] text-slate-900 font-bold">HOJE</span>}
                                                    </div>
                                                    {p.conteudo_nome && <p className="text-xs text-slate-600 truncate mt-0.5">{p.conteudo_nome}</p>}
                                                    <p className="text-[11px] text-slate-500 mt-0.5">
                                                        {formatarDataCurtaBR(p.data)} • {p.hora_inicio || '--:--'} ({formatarHorasMin(p.duracao_min)})
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <button onClick={() => onIniciarPlanNoTimer(p)} className="neu-pill-lime px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1">
                                                    <Icon name="play" className="w-3 h-3" /> Iniciar
                                                </button>
                                                <button onClick={() => onConcluirPlan(p)} className="neu-icon-btn p-2 rounded-full text-emerald-700" title="Marcar como concluída">
                                                    <Icon name="check" className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>
                </div>

                {/* Objetivos em Andamento + Próximas Provas */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <section className="lg:col-span-8 neu-card rounded-3xl p-5 space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-sm font-bold text-slate-800">Objetivos em Andamento</h3>
                                <p className="text-[11px] text-slate-500">Acompanhamento de metas e próximas etapas</p>
                            </div>
                            <button onClick={() => onIrAba('objetivos')} className="text-xs font-bold text-violet-700 hover:underline">
                                Gerenciar objetivos
                            </button>
                        </div>

                        {objetivosAtivos.length === 0 ? (
                            <div className="neu-inset rounded-2xl p-6 text-center space-y-2">
                                <p className="text-xs text-slate-500">Nenhum objetivo cadastrado ainda.</p>
                                <button onClick={() => onIrAba('objetivos')} className="neu-icon-btn px-4 py-2 rounded-full text-xs font-bold text-slate-700">
                                    + Criar objetivo
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                {objetivosAtivos.map(obj => {
                                    const prog = calcularProgressoObjetivo(obj);
                                    const proxEtapa = (obj.etapas || []).find(e => e.status !== 'concluida');
                                    const prio = PRIORIDADES.find(p => p.id === (obj.prioridade || 'media')) || PRIORIDADES[1];
                                    const diasPrazo = obj.prazo ? diffDiasISO(obj.prazo, hoje) : null;
                                    return (
                                        <div key={obj.id} className="rounded-2xl bg-white/60 border border-white/80 p-4 flex flex-col justify-between space-y-3">
                                            <div>
                                                <div className="flex items-start justify-between gap-2">
                                                    <h4 className="text-sm font-bold text-slate-800 leading-snug">{obj.nome}</h4>
                                                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 ${prio.cor}`}>{prio.label}</span>
                                                </div>
                                                {obj.descricao && <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{obj.descricao}</p>}
                                            </div>
                                            <div className="space-y-1.5">
                                                <div className="flex justify-between text-[11px]">
                                                    <span className="text-slate-600 font-semibold">Progresso</span>
                                                    <span className="font-bold text-slate-800">{prog}%</span>
                                                </div>
                                                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                                                    <div className="h-full bg-violet-600 rounded-full" style={{ width: `${prog}%` }} />
                                                </div>
                                                <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
                                                    <span className="truncate pr-2">
                                                        {proxEtapa ? `Próx: ${proxEtapa.titulo}` : 'Sem etapas pendentes'}
                                                    </span>
                                                    {diasPrazo !== null && (
                                                        <span className={`shrink-0 font-bold ${diasPrazo <= 14 ? 'text-rose-600' : 'text-slate-600'}`}>
                                                            {diasPrazo < 0 ? 'Atrasado' : diasPrazo === 0 ? 'Hoje' : `${diasPrazo}d`}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    <section className="lg:col-span-4 neu-card rounded-3xl p-5 space-y-3">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-bold text-slate-800">Provas e Prazos</h3>
                            <button onClick={() => onIrAba('planejamento', 'provas')} className="text-xs font-bold text-violet-700 hover:underline">
                                Ver todos
                            </button>
                        </div>
                        {stats.compromissosProximos.length === 0 ? (
                            <p className="text-xs text-slate-500 neu-inset rounded-2xl p-4 text-center">Nenhuma prova ou prazo próximo.</p>
                        ) : (
                            <div className="space-y-2.5">
                                {stats.compromissosProximos.slice(0, 4).map(c => {
                                    const d = diffDiasISO(c.data, hoje);
                                    return (
                                        <div key={c.id} className="rounded-2xl bg-white/60 border border-white/80 p-3 flex items-center justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="text-xs font-bold text-slate-800 truncate">{c.nome}</p>
                                                <p className="text-[11px] text-slate-500">{c.tipo} • {formatarDataBR(c.data)}{c.hora ? ` às ${c.hora}` : ''}</p>
                                            </div>
                                            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0 ${d <= 7 ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>
                                                {d === 0 ? 'Hoje' : `${d}d`}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>
                </div>
            </div>
        );
    }

    window.EstudosPainel = { PainelEstudos };
})();
