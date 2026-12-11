(function () {
    const { useState, useMemo, useEffect } = React;
    const { Icon, hojeISO, fmtLocal } = window;
    const {
        TIPOS_ATIVIDADE_ESTUDO, TIPOS_COMPROMISSO, PRIORIDADES,
        DIAS_SEMANA_CURTO, DIAS_SEMANA_COMPLETO, MESES_CURTO,
        parseISO, somarDiasISO, diffDiasISO, inicioSemanaISO,
        formatarDataBR, formatarDataCurtaBR, formatarHorasMin,
        horaParaMin, minParaHora,
        detectarConflitosHorario, gerarPropostaCronograma,
        proporRedistribuicaoAtrasos, gerarPlanoPreparacaoProva
    } = window.EstudosCore;

    function PlanejamentoView({
        planejamento, materias, conteudos, objetivos, compromissos,
        agendaEventos, treinosSessoes, config, subAbaInicial, abrirRedistribuirTrigger,
        onSalvarSessaoPlan, onExcluirSessaoPlan, onConcluirSessaoPlan,
        onAprovarLotePlan, onAplicarRedistribuicao,
        onSalvarCompromisso, onExcluirCompromisso,
        onSalvarConfig, onIniciarPlanNoTimer, onAbrirImportador
    }) {
        const [visao, setVisao] = useState(subAbaInicial || 'semanal'); // diaria | semanal | mensal | provas | rotina
        const [dataRef, setDataRef] = useState(hojeISO());
        const [filtroMat, setFiltroMat] = useState('');
        const [filtroObj, setFiltroObj] = useState('');

        const [modalSessao, setModalSessao] = useState(null);
        const [modalAssistente, setModalAssistente] = useState(false);
        const [modalProposta, setModalProposta] = useState(null); // { titulo, itens: [...] }
        const [modalRedist, setModalRedist] = useState(null); // [...]
        const [modalComp, setModalComp] = useState(null);

        useEffect(() => {
            if (subAbaInicial) setVisao(subAbaInicial);
        }, [subAbaInicial]);

        const hoje = hojeISO();
        const materiaPorId = useMemo(() => new Map((materias || []).map(m => [m.id, m])), [materias]);
        const ctxConflito = useMemo(() => ({ planejamento, agendaEventos, treinosSessoes, config, conteudos }), [planejamento, agendaEventos, treinosSessoes, config, conteudos]);

        const atrasadas = useMemo(() => (planejamento || []).filter(p => p.status !== 'concluida' && p.data && p.data < hoje), [planejamento, hoje]);

        const abrirRedistribuicao = () => {
            const props = proporRedistribuicaoAtrasos({ atrasadas, ctx: ctxConflito });
            setModalRedist(props);
        };

        useEffect(() => {
            if (abrirRedistribuirTrigger > 0 && atrasadas.length > 0) {
                abrirRedistribuicao();
            }
        }, [abrirRedistribuirTrigger]);

        const planFiltrado = useMemo(() => {
            return (planejamento || []).filter(p => {
                if (filtroMat && p.materia_id !== filtroMat) return false;
                if (filtroObj && p.objetivo_id !== filtroObj) return false;
                return true;
            });
        }, [planejamento, filtroMat, filtroObj]);

        const duplicarSessao = (s) => {
            const proxDia = somarDiasISO(s.data || hoje, 1);
            setModalSessao({
                ...s,
                id: '',
                data: proxDia,
                status: 'pendente'
            });
        };

        // Dias da semana atual (Seg..Dom)
        const diasSemana = useMemo(() => {
            const ini = inicioSemanaISO(dataRef);
            return Array.from({ length: 7 }, (_, i) => somarDiasISO(ini, i));
        }, [dataRef]);

        // Grid do mês atual
        const diasMes = useMemo(() => {
            const dt = parseISO(dataRef) || new Date();
            const ano = dt.getFullYear();
            const mes = dt.getMonth();
            const primeiro = new Date(ano, mes, 1);
            const ultimo = new Date(ano, mes + 1, 0);
            const inicioDow = primeiro.getDay();
            const celulas = [];
            for (let i = 0; i < inicioDow; i++) celulas.push(null);
            for (let d = 1; d <= ultimo.getDate(); d++) {
                celulas.push(fmtLocal(new Date(ano, mes, d)));
            }
            return { ano, mes, celulas };
        }, [dataRef]);

        const horasSemanaPorMateria = useMemo(() => {
            const ini = diasSemana[0];
            const fim = diasSemana[6];
            const mapa = {};
            planFiltrado.filter(p => p.data >= ini && p.data <= fim).forEach(p => {
                const k = p.materia_nome || (materiaPorId.get(p.materia_id)?.nome) || 'Outros';
                mapa[k] = (mapa[k] || 0) + (Number(p.duracao_min) || 0);
            });
            return Object.entries(mapa).sort((a, b) => b[1] - a[1]);
        }, [planFiltrado, diasSemana, materiaPorId]);

        return (
            <div className="space-y-5">
                {/* Barra de ações e sub-abas */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {[
                            { id: 'diaria', label: 'Diário' },
                            { id: 'semanal', label: 'Semanal' },
                            { id: 'mensal', label: 'Mensal' },
                            { id: 'provas', label: `Provas & Prazos (${(compromissos || []).filter(c => c.status !== 'concluido').length})` },
                            { id: 'rotina', label: 'Ciclo & Horários' }
                        ].map(v => (
                            <button
                                key={v.id}
                                onClick={() => setVisao(v.id)}
                                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${visao === v.id ? 'neu-pill-lime font-bold' : 'neu-icon-btn text-slate-600'}`}
                            >
                                {v.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button onClick={() => setModalAssistente(true)} className="neu-pill-accent px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5">
                            <Icon name="sparkles" className="w-3.5 h-3.5" /> Assistente de Cronograma
                        </button>
                        <button onClick={onAbrirImportador} className="neu-icon-btn px-3 py-2 rounded-full text-xs font-semibold text-slate-700 flex items-center gap-1">
                            <Icon name="upload" className="w-3.5 h-3.5" /> Importar Plano
                        </button>
                        <button onClick={() => setModalSessao({ data: dataRef })} className="neu-pill-lime px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1">
                            <Icon name="plus" className="w-3.5 h-3.5" /> Sessão
                        </button>
                    </div>
                </div>

                {/* Banner de atividades atrasadas */}
                {atrasadas.length > 0 && (
                    <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                            <Icon name="alert-triangle" className="w-5 h-5 text-amber-600 mt-0.5" />
                            <div>
                                <p className="text-xs font-bold text-amber-900">
                                    Você tem {atrasadas.length} atividade(s) planejada(s) em atraso.
                                </p>
                                <p className="text-[11px] text-amber-800">
                                    Deseja que o assistente proponha uma redistribuição equilibrada nos próximos dias livres?
                                </p>
                            </div>
                        </div>
                        <button onClick={abrirRedistribuicao} className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-full text-xs font-bold shrink-0">
                            Propor redistribuição
                        </button>
                    </div>
                )}

                {/* Filtros para Diário / Semanal / Mensal */}
                {(visao === 'diaria' || visao === 'semanal' || visao === 'mensal') && (
                    <div className="neu-card rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setDataRef(visao === 'diaria' ? somarDiasISO(dataRef, -1) : visao === 'semanal' ? somarDiasISO(dataRef, -7) : fmtLocal(new Date(diasMes.ano, diasMes.mes - 1, 1)))}
                                className="neu-icon-btn p-2 rounded-full text-slate-700"
                            >
                                <Icon name="chevron-left" className="w-4 h-4" />
                            </button>
                            <button onClick={() => setDataRef(hoje)} className="neu-icon-btn px-3 py-1.5 rounded-full text-xs font-bold text-slate-700">
                                Hoje
                            </button>
                            <button
                                onClick={() => setDataRef(visao === 'diaria' ? somarDiasISO(dataRef, 1) : visao === 'semanal' ? somarDiasISO(dataRef, 7) : fmtLocal(new Date(diasMes.ano, diasMes.mes + 1, 1)))}
                                className="neu-icon-btn p-2 rounded-full text-slate-700"
                            >
                                <Icon name="chevron-right" className="w-4 h-4" />
                            </button>
                            <span className="text-xs sm:text-sm font-bold text-slate-800 ml-1">
                                {visao === 'diaria' && `${DIAS_SEMANA_COMPLETO[parseISO(dataRef).getDay()]}, ${formatarDataBR(dataRef)}`}
                                {visao === 'semanal' && `Semana ${formatarDataCurtaBR(diasSemana[0])} a ${formatarDataCurtaBR(diasSemana[6])}`}
                                {visao === 'mensal' && `${MESES_CURTO[diasMes.mes]} de ${diasMes.ano}`}
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <select value={filtroMat} onChange={e => setFiltroMat(e.target.value)} className="rounded-xl px-2.5 py-1.5 text-xs">
                                <option value="">Todas as matérias</option>
                                {(materias || []).map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}
                            </select>
                            <select value={filtroObj} onChange={e => setFiltroObj(e.target.value)} className="rounded-xl px-2.5 py-1.5 text-xs">
                                <option value="">Todos os objetivos</option>
                                {(objetivos || []).map(o => <option key={o.id} value={o.id}>{o.nome}</option>)}
                            </select>
                        </div>
                    </div>
                )}

                {/* VISÃO DIÁRIA */}
                {visao === 'diaria' && (
                    <div className="neu-card rounded-3xl p-5 space-y-3">
                        {(() => {
                            const listaDia = planFiltrado
                                .filter(p => p.data === dataRef)
                                .sort((a, b) => (a.hora_inicio || '').localeCompare(b.hora_inicio || ''));
                            const totalMin = listaDia.reduce((acc, p) => acc + (Number(p.duracao_min) || 0), 0);
                            return (
                                <>
                                    <div className="flex items-center justify-between pb-2 border-b border-slate-200/70">
                                        <p className="text-xs font-semibold text-slate-600">
                                            {listaDia.length} atividade(s) • Carga planejada: <strong className="text-slate-800">{formatarHorasMin(totalMin)}</strong>
                                        </p>
                                        <button onClick={() => setModalSessao({ data: dataRef })} className="text-xs font-bold text-violet-700 hover:underline">
                                            + Adicionar neste dia
                                        </button>
                                    </div>
                                    {listaDia.length === 0 ? (
                                        <div className="neu-inset rounded-2xl p-6 text-center text-xs text-slate-500">
                                            Nenhuma atividade planejada para este dia.
                                        </div>
                                    ) : (
                                        <div className="space-y-2.5">
                                            {listaDia.map(p => {
                                                const mat = materiaPorId.get(p.materia_id);
                                                const conflitos = detectarConflitosHorario(p.data, p.hora_inicio, p.duracao_min, { ...ctxConflito, ignorarId: p.id });
                                                const tipoLabel = (TIPOS_ATIVIDADE_ESTUDO.find(t => t.id === p.tipo) || {}).label || p.tipo;
                                                return (
                                                    <div key={p.id} className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${p.status === 'concluida' ? 'bg-emerald-50/60 border-emerald-200' : 'bg-white/70 border-white'}`}>
                                                        <div className="flex items-start gap-3 min-w-0">
                                                            <div className="text-center px-2.5 py-1.5 rounded-xl bg-slate-100 shrink-0">
                                                                <p className="text-xs font-bold text-slate-800">{p.hora_inicio || '--:--'}</p>
                                                                <p className="text-[10px] text-slate-500">{formatarHorasMin(p.duracao_min)}</p>
                                                            </div>
                                                            <div className="min-w-0">
                                                                <div className="flex flex-wrap items-center gap-1.5">
                                                                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: (mat && mat.cor) || '#467573' }} />
                                                                    <h4 className={`text-sm font-bold ${p.status === 'concluida' ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                                                                        {mat ? mat.nome : (p.materia_nome || 'Estudo')}
                                                                    </h4>
                                                                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-700 font-semibold">{tipoLabel}</span>
                                                                </div>
                                                                {p.conteudo_nome && <p className="text-xs text-slate-600 mt-0.5">{p.conteudo_nome}</p>}
                                                                {p.observacoes && <p className="text-[11px] text-slate-500 mt-0.5">{p.observacoes}</p>}
                                                                {conflitos.length > 0 && (
                                                                    <p className="text-[10px] text-amber-700 font-semibold mt-1">
                                                                        ⚠ Conflito com: {conflitos.map(c => c.titulo).join(', ')}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-1.5 shrink-0">
                                                            {p.status !== 'concluida' && (
                                                                <button onClick={() => onIniciarPlanNoTimer(p)} className="neu-pill-lime px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1">
                                                                    <Icon name="play" className="w-3 h-3" /> Iniciar
                                                                </button>
                                                            )}
                                                            <button onClick={() => onConcluirSessaoPlan(p)} className={`neu-icon-btn p-2 rounded-full ${p.status === 'concluida' ? 'text-emerald-700' : 'text-slate-600'}`} title="Alternar concluída">
                                                                <Icon name="check" className="w-3.5 h-3.5" />
                                                            </button>
                                                            <button onClick={() => duplicarSessao(p)} className="neu-icon-btn p-2 rounded-full text-slate-600" title="Duplicar">
                                                                <Icon name="copy" className="w-3.5 h-3.5" />
                                                            </button>
                                                            <button onClick={() => setModalSessao(p)} className="neu-icon-btn p-2 rounded-full text-slate-600" title="Editar / Reagendar">
                                                                <Icon name="edit" className="w-3.5 h-3.5" />
                                                            </button>
                                                            <button onClick={() => onExcluirSessaoPlan(p)} className="neu-icon-btn p-2 rounded-full text-rose-600" title="Excluir">
                                                                <Icon name="trash-2" className="w-3.5 h-3.5" />
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </>
                            );
                        })()}
                    </div>
                )}

                {/* VISÃO SEMANAL */}
                {visao === 'semanal' && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-7 gap-2.5">
                            {diasSemana.map(dia => {
                                const dt = parseISO(dia);
                                const ehHoje = dia === hoje;
                                const lista = planFiltrado
                                    .filter(p => p.data === dia)
                                    .sort((a, b) => (a.hora_inicio || '').localeCompare(b.hora_inicio || ''));
                                const totalMin = lista.reduce((a, p) => a + (Number(p.duracao_min) || 0), 0);
                                return (
                                    <div key={dia} className={`rounded-2xl p-3 flex flex-col min-h-[190px] border ${ehHoje ? 'bg-white border-violet-300 ring-2 ring-[#c5f01e]/70 shadow-sm' : 'neu-card border-white/70'}`}>
                                        <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200/70">
                                            <div>
                                                <p className="text-[10px] font-bold uppercase text-slate-500">{DIAS_SEMANA_CURTO[dt.getDay()]}</p>
                                                <p className="text-xs font-bold text-slate-800">{formatarDataCurtaBR(dia)}</p>
                                            </div>
                                            <button onClick={() => setModalSessao({ data: dia })} className="w-6 h-6 rounded-full neu-icon-btn flex items-center justify-center text-xs font-bold text-slate-700" title="Adicionar sessão">+</button>
                                        </div>
                                        <div className="space-y-1.5 flex-1">
                                            {lista.map(p => {
                                                const mat = materiaPorId.get(p.materia_id);
                                                return (
                                                    <div
                                                        key={p.id}
                                                        onClick={() => setModalSessao(p)}
                                                        className={`rounded-xl p-2 cursor-pointer border-l-4 transition text-[11px] ${p.status === 'concluida' ? 'bg-emerald-50/70 opacity-70' : 'bg-white/85 hover:bg-white'}`}
                                                        style={{ borderLeftColor: (mat && mat.cor) || '#467573' }}
                                                    >
                                                        <p className="font-bold text-slate-800 truncate">{mat ? mat.nome : p.materia_nome}</p>
                                                        {p.conteudo_nome && <p className="text-[10px] text-slate-500 truncate">{p.conteudo_nome}</p>}
                                                        <p className="text-[10px] text-slate-500 mt-0.5">{p.hora_inicio} • {formatarHorasMin(p.duracao_min)}</p>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                        {totalMin > 0 && (
                                            <p className="text-[10px] font-bold text-slate-500 text-right pt-2 mt-1 border-t border-slate-200/60">
                                                {formatarHorasMin(totalMin)}
                                            </p>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        {/* Resumo de horas por matéria na semana */}
                        {horasSemanaPorMateria.length > 0 && (
                            <div className="neu-card rounded-2xl p-4">
                                <p className="text-xs font-bold text-slate-700 mb-2">Carga horária planejada na semana por matéria</p>
                                <div className="flex flex-wrap gap-2">
                                    {horasSemanaPorMateria.map(([nome, min]) => (
                                        <span key={nome} className="px-3 py-1 rounded-full bg-white/75 border border-white text-xs font-semibold text-slate-700">
                                            {nome}: <strong>{formatarHorasMin(min)}</strong>
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* VISÃO MENSAL */}
                {visao === 'mensal' && (
                    <div className="neu-card rounded-3xl p-4 sm:p-5">
                        <div className="grid grid-cols-7 gap-1.5 mb-2 text-center">
                            {DIAS_SEMANA_CURTO.map(d => (
                                <span key={d} className="text-[10px] font-bold uppercase text-slate-500 py-1">{d}</span>
                            ))}
                        </div>
                        <div className="grid grid-cols-7 gap-1.5">
                            {diasMes.celulas.map((dia, idx) => {
                                if (!dia) return <div key={`v_${idx}`} className="min-h-[68px]" />;
                                const ehHoje = dia === hoje;
                                const sessDia = planFiltrado.filter(p => p.data === dia);
                                const compsDia = (compromissos || []).filter(c => c.data === dia);
                                const totalMin = sessDia.reduce((a, p) => a + (Number(p.duracao_min) || 0), 0);
                                return (
                                    <div
                                        key={dia}
                                        onClick={() => { setDataRef(dia); setVisao('diaria'); }}
                                        className={`min-h-[72px] rounded-xl p-1.5 cursor-pointer transition border ${ehHoje ? 'bg-white border-violet-400 ring-1 ring-[#c5f01e]' : 'bg-white/55 hover:bg-white border-white/80'}`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className={`text-[11px] font-bold ${ehHoje ? 'text-violet-700' : 'text-slate-700'}`}>{Number(dia.slice(8))}</span>
                                            {totalMin > 0 && <span className="text-[9px] font-semibold text-slate-500">{formatarHorasMin(totalMin)}</span>}
                                        </div>
                                        <div className="mt-1 space-y-0.5">
                                            {compsDia.slice(0, 1).map(c => (
                                                <div key={c.id} className="text-[9px] px-1 py-0.5 rounded bg-rose-100 text-rose-800 font-bold truncate">★ {c.nome}</div>
                                            ))}
                                            {sessDia.slice(0, 2).map(p => {
                                                const mat = materiaPorId.get(p.materia_id);
                                                return (
                                                    <div key={p.id} className="text-[9px] px-1 py-0.5 rounded text-white truncate" style={{ background: (mat && mat.cor) || '#467573' }}>
                                                        {mat ? mat.nome : p.materia_nome}
                                                    </div>
                                                );
                                            })}
                                            {sessDia.length > 2 && <p className="text-[9px] text-slate-500 font-semibold">+{sessDia.length - 2} mais</p>}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* PROVAS, PRAZOS E COMPROMISSOS */}
                {visao === 'provas' && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-sm font-bold text-slate-800">Provas, Trabalhos, Simulados e Prazos</h3>
                                <p className="text-[11px] text-slate-500">Sincronizados automaticamente com a agenda pessoal</p>
                            </div>
                            <button onClick={() => setModalComp({})} className="neu-pill-lime px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1">
                                <Icon name="plus" className="w-3.5 h-3.5" /> Novo Compromisso
                            </button>
                        </div>

                        {(compromissos || []).length === 0 ? (
                            <div className="neu-card rounded-3xl p-8 text-center text-xs text-slate-500">
                                Nenhuma prova ou prazo cadastrado. Adicione suas datas importantes para gerar planos de preparação automáticos.
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                {[...(compromissos || [])].sort((a, b) => (a.data || '').localeCompare(b.data || '')).map(c => {
                                    const d = diffDiasISO(c.data, hoje);
                                    const prio = PRIORIDADES.find(p => p.id === (c.prioridade || 'alta')) || PRIORIDADES[0];
                                    const matsNomes = (c.materias_ids || []).map(id => materiaPorId.get(id)?.nome).filter(Boolean);
                                    return (
                                        <div key={c.id} className="neu-card rounded-3xl p-4 space-y-3">
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold">{c.tipo || 'Prova'}</span>
                                                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${prio.cor}`}>{prio.label}</span>
                                                        {c.status === 'concluido' && <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">Concluído</span>}
                                                    </div>
                                                    <h4 className="text-sm font-bold text-slate-800">{c.nome}</h4>
                                                    <p className="text-xs text-slate-600 mt-0.5">
                                                        {formatarDataBR(c.data)}{c.hora ? ` às ${c.hora}` : ''}
                                                        {d !== null && c.status !== 'concluido' && (
                                                            <span className={`ml-2 font-bold ${d <= 7 ? 'text-rose-600' : 'text-amber-700'}`}>
                                                                ({d < 0 ? 'Passou' : d === 0 ? 'É hoje!' : `em ${d} dias`})
                                                            </span>
                                                        )}
                                                    </p>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <button onClick={() => setModalComp(c)} className="neu-icon-btn p-1.5 rounded-full text-slate-600"><Icon name="edit" className="w-3.5 h-3.5" /></button>
                                                    <button onClick={() => onExcluirCompromisso(c)} className="neu-icon-btn p-1.5 rounded-full text-rose-600"><Icon name="trash-2" className="w-3.5 h-3.5" /></button>
                                                </div>
                                            </div>
                                            {c.descricao && <p className="text-[11px] text-slate-600">{c.descricao}</p>}
                                            {matsNomes.length > 0 && (
                                                <div className="flex flex-wrap gap-1">
                                                    {matsNomes.map(nm => <span key={nm} className="text-[10px] px-2 py-0.5 rounded-full bg-white/75 text-slate-700 font-medium">{nm}</span>)}
                                                </div>
                                            )}
                                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                                                <button
                                                    onClick={() => onSalvarCompromisso({ ...c, status: c.status === 'concluido' ? 'pendente' : 'concluido' })}
                                                    className="text-xs font-bold text-slate-600 hover:text-slate-900"
                                                >
                                                    {c.status === 'concluido' ? 'Reabrir' : '✓ Marcar concluído'}
                                                </button>
                                                {c.status !== 'concluido' && d !== null && d > 0 && (
                                                    <button
                                                        onClick={() => {
                                                            const itens = gerarPlanoPreparacaoProva({ compromisso: c, materias, conteudos, ctx: ctxConflito });
                                                            setModalProposta({ titulo: `Preparação para ${c.nome}`, itens });
                                                        }}
                                                        className="neu-pill-accent px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1"
                                                    >
                                                        <Icon name="sparkles" className="w-3 h-3" /> Gerar plano de preparação
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}

                {/* CICLO DE ESTUDOS & HORÁRIOS FIXOS DA ROTINA */}
                {visao === 'rotina' && (
                    <ConfigRotinaECiclo
                        config={config}
                        materias={materias}
                        treinosSessoes={treinosSessoes}
                        onSalvarConfig={onSalvarConfig}
                    />
                )}

                {/* MODAIS */}
                {modalSessao && (
                    <ModalSessaoPlanejada
                        inicial={modalSessao}
                        materias={materias}
                        conteudos={conteudos}
                        objetivos={objetivos}
                        ctxConflito={ctxConflito}
                        onFechar={() => setModalSessao(null)}
                        onSalvar={(dados) => {
                            onSalvarSessaoPlan(dados);
                            setModalSessao(null);
                        }}
                    />
                )}

                {modalAssistente && (
                    <ModalAssistentePlanejamento
                        objetivos={objetivos}
                        materias={materias}
                        config={config}
                        ctxConflito={ctxConflito}
                        onFechar={() => setModalAssistente(false)}
                        onGerar={(propostas) => {
                            setModalAssistente(false);
                            setModalProposta({ titulo: 'Proposta do Assistente de Planejamento', itens: propostas });
                        }}
                    />
                )}

                {modalProposta && (
                    <ModalAprovarProposta
                        titulo={modalProposta.titulo}
                        itensIniciais={modalProposta.itens}
                        onFechar={() => setModalProposta(null)}
                        onAprovar={(listaFinal) => {
                            onAprovarLotePlan(listaFinal);
                            setModalProposta(null);
                        }}
                    />
                )}

                {modalRedist && (
                    <ModalRedistribuirAtrasos
                        propostas={modalRedist}
                        onFechar={() => setModalRedist(null)}
                        onAprovar={(lista) => {
                            onAplicarRedistribuicao(lista);
                            setModalRedist(null);
                        }}
                    />
                )}

                {modalComp && (
                    <ModalCompromisso
                        inicial={modalComp}
                        materias={materias}
                        onFechar={() => setModalComp(null)}
                        onSalvar={(dados) => {
                            onSalvarCompromisso(dados);
                            setModalComp(null);
                        }}
                    />
                )}
            </div>
        );
    }

    // ==================== CONFIGURAÇÃO DE DISPONIBILIDADE, HORÁRIOS FIXOS E CICLO ====================
    function ConfigRotinaECiclo({ config, materias, treinosSessoes, onSalvarConfig }) {
        const [metaSem, setMetaSem] = useState(config.meta_semanal_horas || 10);
        const [disp, setDisp] = useState(config.disponibilidade || {});
        const [fixos, setFixos] = useState(config.horarios_fixos || []);
        const [novoFixo, setNovoFixo] = useState({ titulo: '', inicio: '08:00', fim: '17:00', dias: [1, 2, 3, 4, 5] });

        const [cicloAtivo, setCicloAtivo] = useState(!!config.ciclo_ativo);
        const [cicloFila, setCicloFila] = useState(config.ciclo_fila || []);
        const [cicloMatId, setCicloMatId] = useState('');
        const [cicloMin, setCicloMin] = useState(60);

        const salvarTudo = () => {
            onSalvarConfig({
                ...config,
                meta_semanal_horas: Number(metaSem) || 10,
                disponibilidade: disp,
                horarios_fixos: fixos,
                ciclo_ativo: cicloAtivo,
                ciclo_fila: cicloFila
            });
        };

        const addFixo = () => {
            if (!novoFixo.titulo.trim() || !novoFixo.dias.length) return;
            setFixos([...fixos, { ...novoFixo, id: `hf_${Date.now()}` }]);
            setNovoFixo({ titulo: '', inicio: '18:00', fim: '19:30', dias: [1, 3, 5] });
        };

        const addCiclo = () => {
            const m = (materias || []).find(x => x.id === cicloMatId);
            if (!m) return;
            setCicloFila([...cicloFila, { id: `cic_${Date.now()}`, materia_id: m.id, materia_nome: m.nome, minutos: Number(cicloMin) || 60 }]);
        };

        return (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Disponibilidade e Horários Fixos */}
                <div className="neu-card rounded-3xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-bold text-slate-800">Disponibilidade & Rotina Fixa</h3>
                            <p className="text-[11px] text-slate-500">Usado pelo Assistente para encaixar estudos sem conflitos</p>
                        </div>
                        <button onClick={salvarTudo} className="neu-pill-lime px-4 py-1.5 rounded-full text-xs font-bold">Salvar</button>
                    </div>

                    <div>
                        <label className="text-[11px] font-bold text-slate-600">Meta semanal de estudo (horas)</label>
                        <input type="number" min="1" step="0.5" value={metaSem} onChange={e => setMetaSem(e.target.value)} className="w-28 rounded-xl px-3 py-1.5 text-xs ml-2" />
                    </div>

                    <div className="space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Janelas disponíveis para estudar</p>
                        {[1, 2, 3, 4, 5, 6, 0].map(dow => {
                            const d = disp[dow] || { ativo: false, inicio: '19:00', fim: '22:00' };
                            return (
                                <div key={dow} className="flex items-center justify-between gap-2 rounded-xl bg-white/60 px-3 py-2 text-xs">
                                    <label className="flex items-center gap-2 font-semibold text-slate-700 w-24">
                                        <input
                                            type="checkbox"
                                            checked={!!d.ativo}
                                            onChange={e => setDisp({ ...disp, [dow]: { ...d, ativo: e.target.checked } })}
                                        />
                                        <span>{DIAS_SEMANA_CURTO[dow]}</span>
                                    </label>
                                    <div className="flex items-center gap-1.5">
                                        <input type="time" value={d.inicio} onChange={e => setDisp({ ...disp, [dow]: { ...d, inicio: e.target.value } })} className="rounded-lg px-2 py-1 text-xs" />
                                        <span className="text-slate-400">até</span>
                                        <input type="time" value={d.fim} onChange={e => setDisp({ ...disp, [dow]: { ...d, fim: e.target.value } })} className="rounded-lg px-2 py-1 text-xs" />
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="space-y-2 pt-2 border-t border-slate-200/70">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Horários fixos ocupados (Trabalho, Aulas, Treino)</p>
                        {fixos.map(f => (
                            <div key={f.id} className="flex items-center justify-between rounded-xl bg-white/60 px-3 py-2 text-xs">
                                <div>
                                    <p className="font-bold text-slate-700">{f.titulo} ({f.inicio}–{f.fim})</p>
                                    <p className="text-[10px] text-slate-500">{(f.dias || []).map(d => DIAS_SEMANA_CURTO[d]).join(', ')}</p>
                                </div>
                                <button onClick={() => setFixos(fixos.filter(x => x.id !== f.id))} className="text-rose-600 p-1"><Icon name="trash-2" className="w-3.5 h-3.5" /></button>
                            </div>
                        ))}
                        <div className="rounded-2xl neu-inset p-3 space-y-2">
                            <input value={novoFixo.titulo} onChange={e => setNovoFixo({ ...novoFixo, titulo: e.target.value })} placeholder="Ex: Trabalho, Faculdade, Academia..." className="w-full rounded-xl px-3 py-1.5 text-xs" />
                            <div className="flex items-center gap-2">
                                <input type="time" value={novoFixo.inicio} onChange={e => setNovoFixo({ ...novoFixo, inicio: e.target.value })} className="rounded-lg px-2 py-1 text-xs" />
                                <span className="text-xs text-slate-500">até</span>
                                <input type="time" value={novoFixo.fim} onChange={e => setNovoFixo({ ...novoFixo, fim: e.target.value })} className="rounded-lg px-2 py-1 text-xs" />
                            </div>
                            <div className="flex flex-wrap gap-1">
                                {DIAS_SEMANA_CURTO.map((lbl, idx) => {
                                    const ativo = novoFixo.dias.includes(idx);
                                    return (
                                        <button
                                            key={idx}
                                            type="button"
                                            onClick={() => setNovoFixo({ ...novoFixo, dias: ativo ? novoFixo.dias.filter(x => x !== idx) : [...novoFixo.dias, idx] })}
                                            className={`px-2 py-1 rounded-lg text-[10px] font-bold ${ativo ? 'bg-violet-700 text-white' : 'bg-white text-slate-600'}`}
                                        >
                                            {lbl}
                                        </button>
                                    );
                                })}
                            </div>
                            <button type="button" onClick={addFixo} className="neu-icon-btn px-3 py-1.5 rounded-full text-xs font-bold text-slate-700">+ Adicionar bloqueio fixo</button>
                        </div>
                        {(treinosSessoes || []).length > 0 && (
                            <p className="text-[11px] text-emerald-700 font-medium">
                                ✓ Integração ativa: {treinosSessoes.length} sessão(ões) do módulo Treinos lidas para detectar horários habituais de treino.
                            </p>
                        )}
                    </div>
                </div>

                {/* Ciclo de Estudos */}
                <div className="neu-card rounded-3xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-bold text-slate-800">Ciclo de Estudos (Fila Rotativa)</h3>
                            <p className="text-[11px] text-slate-500">Alternativa flexível ao cronograma fixo por hora</p>
                        </div>
                        <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                            <input type="checkbox" checked={cicloAtivo} onChange={e => setCicloAtivo(e.target.checked)} />
                            <span>Ativar</span>
                        </label>
                    </div>

                    <div className="flex gap-2">
                        <select value={cicloMatId} onChange={e => setCicloMatId(e.target.value)} className="flex-1 rounded-xl px-3 py-2 text-xs">
                            <option value="">Escolha uma matéria...</option>
                            {(materias || []).map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}
                        </select>
                        <input type="number" min="15" step="15" value={cicloMin} onChange={e => setCicloMin(e.target.value)} className="w-20 rounded-xl px-2 py-2 text-xs text-center" title="Minutos" />
                        <button type="button" onClick={addCiclo} className="neu-pill-lime px-3.5 py-2 rounded-full text-xs font-bold">+</button>
                    </div>

                    {cicloFila.length === 0 ? (
                        <div className="neu-inset rounded-2xl p-6 text-center text-xs text-slate-500">
                            Adicione matérias na ordem desejada. Quando falhar um dia, você apenas retoma do próximo item da fila.
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {cicloFila.map((item, idx) => (
                                <div key={item.id || idx} className="flex items-center justify-between rounded-2xl bg-white/65 px-3.5 py-2.5 text-xs">
                                    <div className="flex items-center gap-2.5">
                                        <span className="w-6 h-6 rounded-full bg-violet-700 text-white flex items-center justify-center text-[10px] font-bold">{idx + 1}</span>
                                        <span className="font-bold text-slate-800">{item.materia_nome}</span>
                                        <span className="text-slate-500">({item.minutos} min)</span>
                                    </div>
                                    <button onClick={() => setCicloFila(cicloFila.filter((_, i) => i !== idx))} className="text-rose-600 p-1">
                                        <Icon name="trash-2" className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="flex justify-end pt-2">
                        <button onClick={salvarTudo} className="neu-pill-lime px-5 py-2 rounded-full text-xs font-bold">Salvar Ciclo & Rotina</button>
                    </div>
                </div>
            </div>
        );
    }

    // ==================== MODAL SESSÃO PLANEJADA ====================
    function ModalSessaoPlanejada({ inicial, materias, conteudos, objetivos, ctxConflito, onFechar, onSalvar }) {
        const [materiaId, setMateriaId] = useState(inicial.materia_id || '');
        const [conteudoId, setConteudoId] = useState(inicial.conteudo_id || '');
        const [objetivoId, setObjetivoId] = useState(inicial.objetivo_id || '');
        const [data, setData] = useState(inicial.data || hojeISO());
        const [horaInicio, setHoraInicio] = useState(inicial.hora_inicio || '19:00');
        const [duracaoMin, setDuracaoMin] = useState(inicial.duracao_min || 60);
        const [tipo, setTipo] = useState(inicial.tipo || 'teoria');
        const [observacoes, setObservacoes] = useState(inicial.observacoes || '');

        const conteudosMat = useMemo(() => (conteudos || []).filter(c => c.materia_id === materiaId), [conteudos, materiaId]);
        const conflitos = useMemo(() => detectarConflitosHorario(data, horaInicio, duracaoMin, { ...ctxConflito, ignorarId: inicial.id }), [data, horaInicio, duracaoMin, ctxConflito, inicial.id]);

        const submit = (e) => {
            e.preventDefault();
            const mat = (materias || []).find(m => m.id === materiaId);
            const cnt = conteudosMat.find(c => c.id === conteudoId);
            const dur = Math.max(10, Number(duracaoMin) || 60);
            onSalvar({
                ...inicial,
                id: inicial.id || `pln_${Date.now()}`,
                materia_id: materiaId,
                materia_nome: mat ? mat.nome : (inicial.materia_nome || 'Estudo Geral'),
                conteudo_id: conteudoId,
                conteudo_nome: cnt ? cnt.nome : '',
                objetivo_id: objetivoId || (mat && mat.objetivo_id) || '',
                data,
                hora_inicio: horaInicio,
                hora_fim: minParaHora(horaParaMin(horaInicio) + dur),
                duracao_min: dur,
                tipo,
                status: inicial.status || 'pendente',
                observacoes: observacoes.trim(),
                atualizado_em: new Date().toISOString()
            });
        };

        return (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
                <form onSubmit={submit} className="bg-white rounded-3xl p-5 sm:p-6 max-w-md w-full max-h-[90vh] overflow-y-auto space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-base font-bold text-slate-800">{inicial.id ? 'Editar Sessão Planejada' : 'Agendar Sessão de Estudo'}</h3>
                        <button type="button" onClick={onFechar} className="neu-icon-btn p-2 rounded-full"><Icon name="x" className="w-4 h-4" /></button>
                    </div>
                    <div className="space-y-3">
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Matéria *</label>
                            <select required value={materiaId} onChange={e => { setMateriaId(e.target.value); setConteudoId(''); }} className="w-full rounded-xl px-3 py-2 text-xs mt-1">
                                <option value="">Selecione...</option>
                                {(materias || []).map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}
                            </select>
                        </div>
                        {conteudosMat.length > 0 && (
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Conteúdo</label>
                                <select value={conteudoId} onChange={e => setConteudoId(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1">
                                    <option value="">Geral da matéria</option>
                                    {conteudosMat.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
                                </select>
                            </div>
                        )}
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Tipo de atividade</label>
                                <select value={tipo} onChange={e => setTipo(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1">
                                    {TIPOS_ATIVIDADE_ESTUDO.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Objetivo</label>
                                <select value={objetivoId} onChange={e => setObjetivoId(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1">
                                    <option value="">Automático</option>
                                    {(objetivos || []).map(o => <option key={o.id} value={o.id}>{o.nome}</option>)}
                                </select>
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Data *</label>
                                <input required type="date" value={data} onChange={e => setData(e.target.value)} className="w-full rounded-xl px-2 py-2 text-xs mt-1" />
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Início *</label>
                                <input required type="time" value={horaInicio} onChange={e => setHoraInicio(e.target.value)} className="w-full rounded-xl px-2 py-2 text-xs mt-1" />
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Duração (min)</label>
                                <input type="number" min="15" step="5" value={duracaoMin} onChange={e => setDuracaoMin(e.target.value)} className="w-full rounded-xl px-2 py-2 text-xs mt-1" />
                            </div>
                        </div>
                        {conflitos.length > 0 && (
                            <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-[11px] text-amber-800">
                                <strong>Atenção — conflito detectado:</strong> {conflitos.map(c => `${c.titulo} (${minParaHora(c.inicio)}–${minParaHora(c.fim)})`).join('; ')}
                            </div>
                        )}
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Observações</label>
                            <textarea rows="2" value={observacoes} onChange={e => setObservacoes(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={onFechar} className="neu-icon-btn px-4 py-2 rounded-full text-xs font-semibold text-slate-600">Cancelar</button>
                        <button type="submit" className="neu-pill-lime px-5 py-2 rounded-full text-xs font-bold">Salvar na Agenda</button>
                    </div>
                </form>
            </div>
        );
    }

    // ==================== MODAL ASSISTENTE INTELIGENTE ====================
    function ModalAssistentePlanejamento({ objetivos, materias, config, ctxConflito, onFechar, onGerar }) {
        const [objetivoId, setObjetivoId] = useState('');
        const [matIds, setMatIds] = useState((materias || []).filter(m => m.status !== 'concluida').map(m => m.id));
        const [horasSemanais, setHorasSemanais] = useState(config.meta_semanal_horas || 10);
        const [dataInicio, setDataInicio] = useState(hojeISO());
        const [numDias, setNumDias] = useState(7);
        const [duracaoSessao, setDuracaoSessao] = useState(60);

        const toggleMat = (id) => setMatIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

        const gerar = (e) => {
            e.preventDefault();
            const matsSel = (materias || []).filter(m => matIds.includes(m.id));
            const propostas = gerarPropostaCronograma({
                objetivoId,
                materiasSelecionadas: matsSel,
                horasSemanais,
                dataInicio,
                numDias,
                duracaoSessaoMin: duracaoSessao,
                ctx: ctxConflito
            });
            onGerar(propostas);
        };

        return (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
                <form onSubmit={gerar} className="bg-white rounded-3xl p-5 sm:p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-base font-bold text-slate-800">Assistente de Planejamento</h3>
                            <p className="text-[11px] text-slate-500">Respeita sua disponibilidade, horários fixos, agenda e treinos</p>
                        </div>
                        <button type="button" onClick={onFechar} className="neu-icon-btn p-2 rounded-full"><Icon name="x" className="w-4 h-4" /></button>
                    </div>

                    <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Objetivo (opcional)</label>
                                <select value={objetivoId} onChange={e => setObjetivoId(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1">
                                    <option value="">Todos os objetivos</option>
                                    {(objetivos || []).map(o => <option key={o.id} value={o.id}>{o.nome}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Horas por semana</label>
                                <input type="number" min="1" max="60" value={horasSemanais} onChange={e => setHorasSemanais(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Início</label>
                                <input type="date" value={dataInicio} onChange={e => setDataInicio(e.target.value)} className="w-full rounded-xl px-2 py-2 text-xs mt-1" />
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Período</label>
                                <select value={numDias} onChange={e => setNumDias(Number(e.target.value))} className="w-full rounded-xl px-2 py-2 text-xs mt-1">
                                    <option value={7}>7 dias</option>
                                    <option value={14}>14 dias</option>
                                    <option value={30}>30 dias</option>
                                </select>
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Bloco (min)</label>
                                <select value={duracaoSessao} onChange={e => setDuracaoSessao(Number(e.target.value))} className="w-full rounded-xl px-2 py-2 text-xs mt-1">
                                    <option value={45}>45 min</option>
                                    <option value={60}>60 min</option>
                                    <option value={90}>90 min</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Matérias para distribuir ({matIds.length} selecionadas)</label>
                            <div className="flex flex-wrap gap-1.5 mt-1.5 max-h-36 overflow-y-auto">
                                {(materias || []).map(m => {
                                    const sel = matIds.includes(m.id);
                                    return (
                                        <button
                                            key={m.id}
                                            type="button"
                                            onClick={() => toggleMat(m.id)}
                                            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${sel ? 'bg-violet-700 text-white border-violet-700' : 'bg-slate-100 text-slate-600 border-slate-200'}`}
                                        >
                                            {m.nome} ({m.prioridade || 'média'})
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={onFechar} className="neu-icon-btn px-4 py-2 rounded-full text-xs font-semibold text-slate-600">Cancelar</button>
                        <button type="submit" disabled={!matIds.length} className="neu-pill-lime px-5 py-2 rounded-full text-xs font-bold disabled:opacity-50">
                            Gerar Proposta para Revisão
                        </button>
                    </div>
                </form>
            </div>
        );
    }

    function ModalAprovarProposta({ titulo, itensIniciais, onFechar, onAprovar }) {
        const [itens, setItens] = useState(itensIniciais || []);
        return (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-xl w-full max-h-[88vh] flex flex-col space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-base font-bold text-slate-800">{titulo}</h3>
                            <p className="text-[11px] text-slate-500">Revise antes de aprovar. Nada foi salvo ainda na sua agenda.</p>
                        </div>
                        <button onClick={onFechar} className="neu-icon-btn p-2 rounded-full"><Icon name="x" className="w-4 h-4" /></button>
                    </div>

                    <div className="overflow-y-auto space-y-2 flex-1 pr-1">
                        {itens.length === 0 ? (
                            <p className="text-xs text-slate-500 text-center py-6">
                                Não há horários livres suficientes na sua disponibilidade atual. Ajuste em "Ciclo & Horários".
                            </p>
                        ) : itens.map((it, idx) => (
                            <div key={it.id || idx} className="rounded-2xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-between gap-2 text-xs">
                                <div>
                                    <p className="font-bold text-slate-800">{it.materia_nome}{it.conteudo_nome ? ` — ${it.conteudo_nome}` : ''}</p>
                                    <p className="text-[11px] text-slate-500">
                                        {formatarDataBR(it.data)} • {it.hora_inicio} às {it.hora_fim} ({formatarHorasMin(it.duracao_min)})
                                    </p>
                                </div>
                                <button onClick={() => setItens(itens.filter((_, i) => i !== idx))} className="text-rose-600 p-1.5" title="Remover da proposta">
                                    <Icon name="trash-2" className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        ))}
                    </div>

                    <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                        <button onClick={onFechar} className="neu-icon-btn px-4 py-2 rounded-full text-xs font-semibold text-slate-600">Rejeitar</button>
                        <button onClick={() => onAprovar(itens)} disabled={!itens.length} className="neu-pill-lime px-5 py-2 rounded-full text-xs font-bold disabled:opacity-50">
                            Aprovar e Adicionar ({itens.length})
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    function ModalRedistribuirAtrasos({ propostas, onFechar, onAprovar }) {
        const [lista, setLista] = useState(propostas || []);
        return (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-xl w-full max-h-[85vh] flex flex-col space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-base font-bold text-slate-800">Proposta de Redistribuição</h3>
                            <p className="text-[11px] text-slate-500">Distribuímos as atividades atrasadas em horários livres sem acumular tudo amanhã.</p>
                        </div>
                        <button onClick={onFechar} className="neu-icon-btn p-2 rounded-full"><Icon name="x" className="w-4 h-4" /></button>
                    </div>
                    <div className="overflow-y-auto space-y-2 flex-1">
                        {lista.length === 0 ? (
                            <p className="text-xs text-slate-500 text-center py-6">Não encontramos janelas livres nos próximos dias.</p>
                        ) : lista.map((item, idx) => (
                            <div key={item.id} className="rounded-2xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-between gap-2 text-xs">
                                <div>
                                    <p className="font-bold text-slate-800">{item.materia_nome}{item.conteudo_nome ? ` — ${item.conteudo_nome}` : ''}</p>
                                    <p className="text-[11px] text-slate-500">
                                        De <span className="line-through">{formatarDataBR(item.data_anterior)}</span> → <strong className="text-emerald-700">{formatarDataBR(item.nova_data)} às {item.nova_hora_inicio}</strong>
                                    </p>
                                </div>
                                <button onClick={() => setLista(lista.filter((_, i) => i !== idx))} className="text-rose-600 p-1"><Icon name="x" className="w-3.5 h-3.5" /></button>
                            </div>
                        ))}
                    </div>
                    <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                        <button onClick={onFechar} className="neu-icon-btn px-4 py-2 rounded-full text-xs font-semibold text-slate-600">Cancelar</button>
                        <button onClick={() => onAprovar(lista)} disabled={!lista.length} className="neu-pill-lime px-5 py-2 rounded-full text-xs font-bold disabled:opacity-50">
                            Aplicar Reagendamento ({lista.length})
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    function ModalCompromisso({ inicial, materias, onFechar, onSalvar }) {
        const [nome, setNome] = useState(inicial.nome || '');
        const [tipo, setTipo] = useState(inicial.tipo || TIPOS_COMPROMISSO[0]);
        const [descricao, setDescricao] = useState(inicial.descricao || '');
        const [data, setData] = useState(inicial.data || hojeISO());
        const [hora, setHora] = useState(inicial.hora || '');
        const [prioridade, setPrioridade] = useState(inicial.prioridade || 'alta');
        const [materiasIds, setMateriasIds] = useState(inicial.materias_ids || []);

        const toggleM = (id) => setMateriasIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

        const submit = (e) => {
            e.preventDefault();
            if (!nome.trim() || !data) return;
            onSalvar({
                ...inicial,
                id: inicial.id || `cmp_${Date.now()}`,
                nome: nome.trim(),
                tipo,
                descricao: descricao.trim(),
                data,
                hora,
                prioridade,
                materias_ids: materiasIds,
                status: inicial.status || 'pendente',
                atualizado_em: new Date().toISOString()
            });
        };

        return (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
                <form onSubmit={submit} className="bg-white rounded-3xl p-5 sm:p-6 max-w-md w-full max-h-[90vh] overflow-y-auto space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-base font-bold text-slate-800">{inicial.id ? 'Editar Compromisso' : 'Nova Prova / Prazo'}</h3>
                        <button type="button" onClick={onFechar} className="neu-icon-btn p-2 rounded-full"><Icon name="x" className="w-4 h-4" /></button>
                    </div>
                    <div className="space-y-3">
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Nome *</label>
                            <input required value={nome} onChange={e => setNome(e.target.value)} placeholder="Ex: Prova de Biologia, Entrega TCC..." className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Tipo</label>
                                <select value={tipo} onChange={e => setTipo(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1">
                                    {TIPOS_COMPROMISSO.map(t => <option key={t} value={t}>{t}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Prioridade</label>
                                <select value={prioridade} onChange={e => setPrioridade(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1">
                                    {PRIORIDADES.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                                </select>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Data *</label>
                                <input required type="date" value={data} onChange={e => setData(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Horário (opcional)</label>
                                <input type="time" value={hora} onChange={e => setHora(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                            </div>
                        </div>
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Matérias relacionadas</label>
                            <div className="flex flex-wrap gap-1.5 mt-1">
                                {(materias || []).map(m => (
                                    <button
                                        key={m.id}
                                        type="button"
                                        onClick={() => toggleM(m.id)}
                                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${materiasIds.includes(m.id) ? 'bg-violet-700 text-white' : 'bg-slate-100 text-slate-600'}`}
                                    >
                                        {m.nome}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Descrição</label>
                            <textarea rows="2" value={descricao} onChange={e => setDescricao(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={onFechar} className="neu-icon-btn px-4 py-2 rounded-full text-xs font-semibold text-slate-600">Cancelar</button>
                        <button type="submit" className="neu-pill-lime px-5 py-2 rounded-full text-xs font-bold">Salvar Compromisso</button>
                    </div>
                </form>
            </div>
        );
    }

    window.EstudosPlanejamento = { PlanejamentoView, ModalSessaoPlanejada };
})();
