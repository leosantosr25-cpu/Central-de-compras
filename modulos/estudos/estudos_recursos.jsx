(function () {
    const { useState, useEffect, useMemo } = React;
    const { Icon, hojeISO } = window;
    const {
        TIPOS_ATIVIDADE_ESTUDO, TIPOS_MATERIAL, STATUS_APRENDIZAGEM,
        formatarDataBR, formatarHorasMin, formatarCronometro, somarDiasISO,
        diffDiasISO, horaParaMin, minParaHora, tocarAlertaEstudo,
        exportarSessoesCSV, baixarArquivoTexto
    } = window.EstudosCore;

    // ==================== CRONÔMETRO + POMODORO ====================
    function ModalCronometroEstudo({
        timerEstudo, setTimerEstudo, materias, conteudos, objetivos, config,
        onFechar, onSalvarSessaoReal
    }) {
        const [agoraMs, setAgoraMs] = useState(Date.now());
        const [etapaFinalizar, setEtapaFinalizar] = useState(false);

        // Campos ao finalizar
        const [concentracao, setConcentracao] = useState(4);
        const [questoesTotal, setQuestoesTotal] = useState('');
        const [questoesAcertos, setQuestoesAcertos] = useState('');
        const [observacoes, setObservacoes] = useState('');
        const [salvando, setSalvando] = useState(false);

        // Campos de configuração se ainda não iniciado
        const [modo, setModo] = useState((timerEstudo && timerEstudo.modo) || 'pomodoro');
        const [focoMin, setFocoMin] = useState((timerEstudo && timerEstudo.foco_min) || (config && config.pomodoro_foco_min) || 25);
        const [pausaMin, setPausaMin] = useState((timerEstudo && timerEstudo.pausa_min) || (config && config.pomodoro_pausa_min) || 5);
        const [materiaId, setMateriaId] = useState((timerEstudo && timerEstudo.materia_id) || '');
        const [conteudoId, setConteudoId] = useState((timerEstudo && timerEstudo.conteudo_id) || '');
        const [tipo, setTipo] = useState((timerEstudo && timerEstudo.tipo) || 'teoria');

        useEffect(() => {
            if (!timerEstudo || !timerEstudo.rodando) return;
            const id = setInterval(() => setAgoraMs(Date.now()), 500);
            return () => clearInterval(id);
        }, [timerEstudo && timerEstudo.rodando]);

        const segTotais = useMemo(() => {
            if (!timerEstudo) return 0;
            const base = Number(timerEstudo.acumulado_seg) || 0;
            if (!timerEstudo.rodando || !timerEstudo.ultimo_inicio_ms) return base;
            return base + Math.max(0, Math.floor((agoraMs - timerEstudo.ultimo_inicio_ms) / 1000));
        }, [timerEstudo, agoraMs]);

        // Alerta ao concluir bloco Pomodoro
        useEffect(() => {
            if (!timerEstudo || !timerEstudo.rodando || timerEstudo.modo !== 'pomodoro') return;
            const alvoSeg = (timerEstudo.fase === 'pausa' ? (timerEstudo.pausa_min || 5) : (timerEstudo.foco_min || 25)) * 60;
            const segFase = Math.max(0, segTotais - (Number(timerEstudo.fase_base_seg) || 0));
            if (segFase >= alvoSeg && !timerEstudo.alerta_disparado) {
                tocarAlertaEstudo();
                setTimerEstudo(prev => prev ? ({ ...prev, alerta_disparado: true, rodando: false, acumulado_seg: segTotais, ultimo_inicio_ms: null }) : null);
            }
        }, [segTotais, timerEstudo]);

        const conteudosMat = useMemo(() => (conteudos || []).filter(c => c.materia_id === (timerEstudo ? timerEstudo.materia_id : materiaId)), [conteudos, timerEstudo, materiaId]);

        const iniciarNovo = () => {
            const mat = (materias || []).find(m => m.id === materiaId);
            const cnt = conteudosMat.find(c => c.id === conteudoId);
            const agora = Date.now();
            setTimerEstudo({
                session_uid: `ses_${agora}_${Math.random().toString(36).slice(2, 7)}`,
                modo,
                fase: 'foco',
                foco_min: Number(focoMin) || 25,
                pausa_min: Number(pausaMin) || 5,
                materia_id: materiaId,
                materia_nome: mat ? mat.nome : 'Estudo Livre',
                conteudo_id: conteudoId,
                conteudo_nome: cnt ? cnt.nome : '',
                objetivo_id: (mat && mat.objetivo_id) || '',
                tipo,
                planejamento_id: '',
                inicio_iso: new Date(agora).toISOString(),
                acumulado_seg: 0,
                fase_base_seg: 0,
                ultimo_inicio_ms: agora,
                rodando: true,
                alerta_disparado: false
            });
        };

        const pausar = () => {
            setTimerEstudo(prev => prev ? ({ ...prev, rodando: false, acumulado_seg: segTotais, ultimo_inicio_ms: null }) : null);
        };

        const retomar = () => {
            setTimerEstudo(prev => prev ? ({ ...prev, rodando: true, ultimo_inicio_ms: Date.now(), alerta_disparado: false }) : null);
        };

        const trocarFasePomodoro = () => {
            setTimerEstudo(prev => {
                if (!prev) return null;
                const proxFase = prev.fase === 'foco' ? 'pausa' : 'foco';
                return {
                    ...prev,
                    fase: proxFase,
                    fase_base_seg: segTotais,
                    acumulado_seg: segTotais,
                    ultimo_inicio_ms: Date.now(),
                    rodando: true,
                    alerta_disparado: false
                };
            });
        };

        const confirmarRegistro = async (e) => {
            e.preventDefault();
            if (!timerEstudo || salvando) return;
            setSalvando(true);
            try {
                const durMin = Math.max(1, Math.round(segTotais / 60));
                const dtIni = new Date(timerEstudo.inicio_iso || Date.now());
                const dtFim = new Date();
                const horaIni = `${String(dtIni.getHours()).padStart(2, '0')}:${String(dtIni.getMinutes()).padStart(2, '0')}`;
                const horaFim = `${String(dtFim.getHours()).padStart(2, '0')}:${String(dtFim.getMinutes()).padStart(2, '0')}`;

                await onSalvarSessaoReal({
                    id: timerEstudo.session_uid,
                    data: hojeISO(),
                    hora_inicio: horaIni,
                    hora_fim: horaFim,
                    duracao_min: durMin,
                    duracao_seg: segTotais,
                    materia_id: timerEstudo.materia_id || '',
                    materia_nome: timerEstudo.materia_nome || 'Estudo Livre',
                    conteudo_id: timerEstudo.conteudo_id || '',
                    conteudo_nome: timerEstudo.conteudo_nome || '',
                    objetivo_id: timerEstudo.objetivo_id || '',
                    planejamento_id: timerEstudo.planejamento_id || '',
                    tipo: timerEstudo.tipo || 'teoria',
                    concentracao: Number(concentracao) || 4,
                    questoes_total: Number(questoesTotal) || 0,
                    questoes_acertos: Number(questoesAcertos) || 0,
                    observacoes: observacoes.trim(),
                    origem: timerEstudo.modo === 'pomodoro' ? 'pomodoro' : 'cronometro',
                    criado_em: new Date().toISOString()
                });
                setTimerEstudo(null);
                onFechar();
            } finally {
                setSalvando(false);
            }
        };

        // Display do tempo (regressivo no Pomodoro ou progressivo no Livre)
        const displayTempo = useMemo(() => {
            if (!timerEstudo) return formatarCronometro(0);
            if (timerEstudo.modo === 'pomodoro') {
                const alvo = (timerEstudo.fase === 'pausa' ? (timerEstudo.pausa_min || 5) : (timerEstudo.foco_min || 25)) * 60;
                const naFase = Math.max(0, segTotais - (Number(timerEstudo.fase_base_seg) || 0));
                return formatarCronometro(Math.max(0, alvo - naFase));
            }
            return formatarCronometro(segTotais);
        }, [timerEstudo, segTotais]);

        return (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-md w-full max-h-[90vh] overflow-y-auto space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-base font-bold text-slate-800">Cronômetro & Pomodoro</h3>
                            <p className="text-[11px] text-slate-500">Continua rodando mesmo se você trocar de aba</p>
                        </div>
                        <button type="button" onClick={onFechar} className="neu-icon-btn p-2 rounded-full"><Icon name="x" className="w-4 h-4" /></button>
                    </div>

                    {!timerEstudo ? (
                        <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-2">
                                <button type="button" onClick={() => setModo('pomodoro')} className={`py-2 rounded-2xl text-xs font-bold ${modo === 'pomodoro' ? 'neu-pill-lime' : 'neu-icon-btn text-slate-600'}`}>
                                    🍅 Pomodoro
                                </button>
                                <button type="button" onClick={() => setModo('livre')} className={`py-2 rounded-2xl text-xs font-bold ${modo === 'livre' ? 'neu-pill-lime' : 'neu-icon-btn text-slate-600'}`}>
                                    ⏱ Cronômetro Livre
                                </button>
                            </div>

                            {modo === 'pomodoro' && (
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="text-[11px] font-bold text-slate-600">Foco (min)</label>
                                        <input type="number" min="5" max="120" value={focoMin} onChange={e => setFocoMin(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                                    </div>
                                    <div>
                                        <label className="text-[11px] font-bold text-slate-600">Descanso (min)</label>
                                        <input type="number" min="1" max="30" value={pausaMin} onChange={e => setPausaMin(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                                    </div>
                                </div>
                            )}

                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Matéria</label>
                                <select value={materiaId} onChange={e => { setMateriaId(e.target.value); setConteudoId(''); }} className="w-full rounded-xl px-3 py-2 text-xs mt-1">
                                    <option value="">Estudo Livre</option>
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

                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Tipo de atividade</label>
                                <select value={tipo} onChange={e => setTipo(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1">
                                    {TIPOS_ATIVIDADE_ESTUDO.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                                </select>
                            </div>

                            <button type="button" onClick={iniciarNovo} className="w-full neu-pill-lime py-3 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 mt-2">
                                <Icon name="play" className="w-4 h-4" /> Iniciar Sessão
                            </button>
                        </div>
                    ) : !etapaFinalizar ? (
                        <div className="space-y-5 text-center">
                            <div className="rounded-3xl neu-inset p-6 space-y-2">
                                <span className={`inline-block text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full ${timerEstudo.fase === 'pausa' ? 'bg-sky-100 text-sky-800' : 'bg-violet-100 text-violet-800'}`}>
                                    {timerEstudo.modo === 'pomodoro' ? (timerEstudo.fase === 'pausa' ? 'Descanso Pomodoro' : 'Foco Pomodoro') : 'Cronômetro Livre'}
                                </span>
                                <p className="text-5xl font-bold text-slate-800 tracking-tight font-mono">{displayTempo}</p>
                                <p className="text-xs font-bold text-slate-700">
                                    {timerEstudo.materia_nome}{timerEstudo.conteudo_nome ? ` — ${timerEstudo.conteudo_nome}` : ''}
                                </p>
                                <p className="text-[11px] text-slate-500">Tempo acumulado total: {formatarCronometro(segTotais)}</p>
                            </div>

                            {timerEstudo.alerta_disparado && (
                                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 font-semibold space-y-2">
                                    <p>Bloco concluído!</p>
                                    <button type="button" onClick={trocarFasePomodoro} className="bg-emerald-600 text-white px-4 py-1.5 rounded-full text-xs font-bold">
                                        Iniciar {timerEstudo.fase === 'foco' ? 'Descanso' : 'Próximo Foco'}
                                    </button>
                                </div>
                            )}

                            <div className="flex items-center justify-center gap-2.5">
                                {timerEstudo.rodando ? (
                                    <button type="button" onClick={pausar} className="neu-icon-btn px-5 py-2.5 rounded-full text-xs font-bold text-slate-700 flex items-center gap-1.5">
                                        <Icon name="pause" className="w-4 h-4" /> Pausar
                                    </button>
                                ) : (
                                    <button type="button" onClick={retomar} className="neu-pill-lime px-5 py-2.5 rounded-full text-xs font-bold flex items-center gap-1.5">
                                        <Icon name="play" className="w-4 h-4" /> Retomar
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => { pausar(); setEtapaFinalizar(true); }}
                                    className="neu-pill-accent px-5 py-2.5 rounded-full text-xs font-bold flex items-center gap-1.5"
                                >
                                    <Icon name="check" className="w-4 h-4" /> Finalizar e Salvar
                                </button>
                            </div>

                            <button
                                type="button"
                                onClick={() => { if (confirm('Descartar esta sessão sem registrar?')) { setTimerEstudo(null); onFechar(); } }}
                                className="text-[11px] text-rose-600 font-semibold hover:underline"
                            >
                                Descartar sessão
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={confirmarRegistro} className="space-y-3">
                            <div className="rounded-2xl bg-violet-50 border border-violet-200 p-3 text-xs text-violet-900">
                                <strong>{timerEstudo.materia_nome}</strong> • Tempo registrado: <strong>{Math.max(1, Math.round(segTotais / 60))} min</strong>
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Nível de concentração ({concentracao}/5)</label>
                                <input type="range" min="1" max="5" value={concentracao} onChange={e => setConcentracao(e.target.value)} className="w-full mt-1" />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-[11px] font-bold text-slate-600">Questões feitas (opcional)</label>
                                    <input type="number" min="0" value={questoesTotal} onChange={e => setQuestoesTotal(e.target.value)} placeholder="0" className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                                </div>
                                <div>
                                    <label className="text-[11px] font-bold text-slate-600">Acertos (opcional)</label>
                                    <input type="number" min="0" max={questoesTotal || undefined} value={questoesAcertos} onChange={e => setQuestoesAcertos(e.target.value)} placeholder="0" className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                                </div>
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Observações / Aproveitamento</label>
                                <textarea rows="2" value={observacoes} onChange={e => setObservacoes(e.target.value)} placeholder="O que rendeu bem ou precisa revisar?" className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setEtapaFinalizar(false)} className="neu-icon-btn px-4 py-2 rounded-full text-xs font-semibold text-slate-600">Voltar</button>
                                <button type="submit" disabled={salvando} className="neu-pill-lime px-5 py-2 rounded-full text-xs font-bold">
                                    {salvando ? 'Salvando...' : 'Confirmar Registro'}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        );
    }

    // ==================== MODAL REGISTRO MANUAL ====================
    function ModalRegistroManual({ materias, conteudos, objetivos, onFechar, onSalvar }) {
        const [data, setData] = useState(hojeISO());
        const [horaInicio, setHoraInicio] = useState('19:00');
        const [duracaoMin, setDuracaoMin] = useState(60);
        const [materiaId, setMateriaId] = useState('');
        const [conteudoId, setConteudoId] = useState('');
        const [tipo, setTipo] = useState('teoria');
        const [concentracao, setConcentracao] = useState(4);
        const [questoesTotal, setQuestoesTotal] = useState('');
        const [questoesAcertos, setQuestoesAcertos] = useState('');
        const [observacoes, setObservacoes] = useState('');

        const conteudosMat = useMemo(() => (conteudos || []).filter(c => c.materia_id === materiaId), [conteudos, materiaId]);

        const submit = (e) => {
            e.preventDefault();
            const mat = (materias || []).find(m => m.id === materiaId);
            const cnt = conteudosMat.find(c => c.id === conteudoId);
            const dur = Math.max(1, Number(duracaoMin) || 30);
            onSalvar({
                id: `ses_man_${Date.now()}`,
                data,
                hora_inicio: horaInicio,
                hora_fim: minParaHora(horaParaMin(horaInicio) + dur),
                duracao_min: dur,
                materia_id: materiaId,
                materia_nome: mat ? mat.nome : 'Estudo Livre',
                conteudo_id: conteudoId,
                conteudo_nome: cnt ? cnt.nome : '',
                objetivo_id: (mat && mat.objetivo_id) || '',
                tipo,
                concentracao: Number(concentracao) || 4,
                questoes_total: Number(questoesTotal) || 0,
                questoes_acertos: Number(questoesAcertos) || 0,
                observacoes: observacoes.trim(),
                origem: 'manual',
                criado_em: new Date().toISOString()
            });
            onFechar();
        };

        return (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
                <form onSubmit={submit} className="bg-white rounded-3xl p-5 sm:p-6 max-w-md w-full max-h-[90vh] overflow-y-auto space-y-3.5">
                    <div className="flex items-center justify-between">
                        <h3 className="text-base font-bold text-slate-800">Registrar Estudo Realizado</h3>
                        <button type="button" onClick={onFechar} className="neu-icon-btn p-2 rounded-full"><Icon name="x" className="w-4 h-4" /></button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Data *</label>
                            <input required type="date" value={data} onChange={e => setData(e.target.value)} className="w-full rounded-xl px-2 py-2 text-xs mt-1" />
                        </div>
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Início</label>
                            <input type="time" value={horaInicio} onChange={e => setHoraInicio(e.target.value)} className="w-full rounded-xl px-2 py-2 text-xs mt-1" />
                        </div>
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Minutos *</label>
                            <input required type="number" min="1" value={duracaoMin} onChange={e => setDuracaoMin(e.target.value)} className="w-full rounded-xl px-2 py-2 text-xs mt-1" />
                        </div>
                    </div>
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
                            <label className="text-[11px] font-bold text-slate-600">Tipo</label>
                            <select value={tipo} onChange={e => setTipo(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1">
                                {TIPOS_ATIVIDADE_ESTUDO.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Concentração ({concentracao}/5)</label>
                            <input type="range" min="1" max="5" value={concentracao} onChange={e => setConcentracao(e.target.value)} className="w-full mt-2.5" />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Questões feitas</label>
                            <input type="number" min="0" value={questoesTotal} onChange={e => setQuestoesTotal(e.target.value)} placeholder="Opcional" className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                        </div>
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Acertos</label>
                            <input type="number" min="0" max={questoesTotal || undefined} value={questoesAcertos} onChange={e => setQuestoesAcertos(e.target.value)} placeholder="Opcional" className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                        </div>
                    </div>
                    <div>
                        <label className="text-[11px] font-bold text-slate-600">Observações</label>
                        <textarea rows="2" value={observacoes} onChange={e => setObservacoes(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={onFechar} className="neu-icon-btn px-4 py-2 rounded-full text-xs font-semibold text-slate-600">Cancelar</button>
                        <button type="submit" className="neu-pill-lime px-5 py-2 rounded-full text-xs font-bold">Registrar Sessão</button>
                    </div>
                </form>
            </div>
        );
    }

    // ==================== ABA REVISÕES ESPAÇADAS ====================
    function RevisoesView({ conteudos, materias, config, onSalvarConteudo, onSalvarConfig }) {
        const [intervalosTxt, setIntervalosTxt] = useState(((config && config.intervalos_revisao) || [1, 7, 15, 30]).join(', '));
        const [modalConcluir, setModalConcluir] = useState(null);
        const [obsRev, setObsRev] = useState('');
        const [novoStatus, setNovoStatus] = useState('revisar');

        const hoje = hojeISO();
        const materiaPorId = useMemo(() => new Map((materias || []).map(m => [m.id, m])), [materias]);
        const intervalos = (config && config.intervalos_revisao) || [1, 7, 15, 30];

        const emRevisao = useMemo(() => {
            return (conteudos || [])
                .filter(c => c.revisao_ativa)
                .sort((a, b) => (a.proxima_revisao || '0000').localeCompare(b.proxima_revisao || '0000'));
        }, [conteudos]);

        const pendentes = emRevisao.filter(c => !c.proxima_revisao || c.proxima_revisao <= hoje);
        const futuras = emRevisao.filter(c => c.proxima_revisao && c.proxima_revisao > hoje);

        const salvarIntervalos = () => {
            const arr = intervalosTxt.split(',').map(x => parseInt(x.trim(), 10)).filter(n => !isNaN(n) && n > 0);
            if (!arr.length) return;
            onSalvarConfig({ ...config, intervalos_revisao: arr });
        };

        const confirmarRevisao = (e) => {
            e.preventDefault();
            if (!modalConcluir) return;
            const estagioAtual = Number(modalConcluir.estagio_revisao) || 0;
            const proxEstagio = estagioAtual + 1;
            const diasProx = intervalos[Math.min(proxEstagio, intervalos.length - 1)] || 30;
            const hist = [...(modalConcluir.historico_revisoes || []), { data: hoje, estagio: estagioAtual + 1, obs: obsRev.trim(), status: novoStatus }];
            onSalvarConteudo({
                ...modalConcluir,
                status: novoStatus,
                ultima_revisao: hoje,
                estagio_revisao: proxEstagio,
                proxima_revisao: novoStatus === 'dominado' ? '' : somarDiasISO(hoje, diasProx),
                revisao_ativa: novoStatus !== 'dominado',
                historico_revisoes: hist,
                atualizado_em: new Date().toISOString()
            });
            setModalConcluir(null);
            setObsRev('');
        };

        return (
            <div className="space-y-5">
                {/* Configuração dos intervalos */}
                <div className="neu-card rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h3 className="text-sm font-bold text-slate-800">Ciclo de Revisão Espaçada (em dias)</h3>
                        <p className="text-[11px] text-slate-500">Intervalos ajustáveis após cada revisão concluída</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <input value={intervalosTxt} onChange={e => setIntervalosTxt(e.target.value)} className="rounded-xl px-3 py-1.5 text-xs w-40" placeholder="1, 7, 15, 30" />
                        <button onClick={salvarIntervalos} className="neu-pill-lime px-4 py-1.5 rounded-full text-xs font-bold">Salvar</button>
                    </div>
                </div>

                {/* Revisões Pendentes */}
                <section className="neu-card rounded-3xl p-5 space-y-3">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-slate-800">Revisões Pendentes ({pendentes.length})</h3>
                        <span className="text-[11px] text-slate-500">Marque conteúdos para revisão na aba Matérias</span>
                    </div>

                    {pendentes.length === 0 ? (
                        <div className="neu-inset rounded-2xl p-6 text-center text-xs text-slate-500">
                            Nenhuma revisão vencida ou para hoje. Ótimo trabalho!
                        </div>
                    ) : (
                        <div className="space-y-2.5">
                            {pendentes.map(c => {
                                const mat = materiaPorId.get(c.materia_id);
                                const atraso = c.proxima_revisao ? diffDiasISO(hoje, c.proxima_revisao) : 0;
                                return (
                                    <div key={c.id} className="rounded-2xl bg-white/70 border border-white p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                        <div>
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className="w-2.5 h-2.5 rounded-full" style={{ background: (mat && mat.cor) || '#467573' }} />
                                                <span className="text-xs font-bold text-slate-800">{c.nome}</span>
                                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-semibold">{mat ? mat.nome : 'Matéria'}</span>
                                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">{(c.estagio_revisao || 0) + 1}ª revisão</span>
                                            </div>
                                            <p className="text-[11px] text-slate-500 mt-0.5">
                                                Recomendada: <strong>{c.proxima_revisao ? formatarDataBR(c.proxima_revisao) : 'Hoje'}</strong>
                                                {atraso > 0 && <span className="text-rose-600 font-bold ml-1">({atraso}d atrasada)</span>}
                                                {c.ultima_revisao && ` • Última: ${formatarDataBR(c.ultima_revisao)}`}
                                            </p>
                                        </div>
                                        <button
                                            onClick={() => { setModalConcluir(c); setNovoStatus(c.status === 'nao_iniciado' ? 'revisar' : (c.status || 'revisar')); setObsRev(''); }}
                                            className="neu-pill-lime px-4 py-2 rounded-full text-xs font-bold shrink-0"
                                        >
                                            ✓ Concluir revisão
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>

                {/* Próximas Revisões */}
                {futuras.length > 0 && (
                    <section className="neu-card rounded-3xl p-5 space-y-2.5">
                        <h3 className="text-sm font-bold text-slate-800">Próximas Revisões Agendadas ({futuras.length})</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {futuras.map(c => {
                                const mat = materiaPorId.get(c.materia_id);
                                return (
                                    <div key={c.id} className="rounded-2xl bg-white/60 border border-white/80 p-3 flex items-center justify-between gap-2 text-xs">
                                        <div className="min-w-0">
                                            <p className="font-bold text-slate-800 truncate">{c.nome}</p>
                                            <p className="text-[11px] text-slate-500">{mat ? mat.nome : ''} • {(c.estagio_revisao || 0) + 1}ª rev.</p>
                                        </div>
                                        <span className="text-[11px] font-bold text-violet-700 shrink-0">{formatarDataBR(c.proxima_revisao)}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                )}

                {modalConcluir && (
                    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
                        <form onSubmit={confirmarRevisao} className="bg-white rounded-3xl p-5 sm:p-6 max-w-md w-full space-y-4">
                            <h3 className="text-base font-bold text-slate-800">Concluir Revisão: {modalConcluir.nome}</h3>
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Como você avalia seu domínio atual?</label>
                                <select value={novoStatus} onChange={e => setNovoStatus(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1">
                                    {STATUS_APRENDIZAGEM.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                                </select>
                                <p className="text-[10px] text-slate-500 mt-1">A revisão continuará agendada automaticamente, a menos que você marque como "Dominado".</p>
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Observações da revisão</label>
                                <textarea rows="2" value={obsRev} onChange={e => setObsRev(e.target.value)} placeholder="Pontos que ainda geraram dúvida..." className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                            </div>
                            <div className="flex justify-end gap-2">
                                <button type="button" onClick={() => setModalConcluir(null)} className="neu-icon-btn px-4 py-2 rounded-full text-xs font-semibold text-slate-600">Cancelar</button>
                                <button type="submit" className="neu-pill-lime px-5 py-2 rounded-full text-xs font-bold">Registrar Revisão</button>
                            </div>
                        </form>
                    </div>
                )}
            </div>
        );
    }

    // ==================== ABA MATERIAIS E ANOTAÇÕES ====================
    function MateriaisView({ materiais, materias, conteudos, objetivos, onSalvarMaterial, onExcluirMaterial }) {
        const [filtroMat, setFiltroMat] = useState('');
        const [filtroTipo, setFiltroTipo] = useState('');
        const [busca, setBusca] = useState('');
        const [modalMat, setModalMat] = useState(null);

        const materiaPorId = useMemo(() => new Map((materias || []).map(m => [m.id, m])), [materias]);

        const lista = useMemo(() => {
            const q = busca.trim().toLowerCase();
            return (materiais || []).filter(m => {
                if (filtroMat && m.materia_id !== filtroMat) return false;
                if (filtroTipo && m.tipo !== filtroTipo) return false;
                if (q && !(m.titulo || '').toLowerCase().includes(q) && !(m.anotacao || '').toLowerCase().includes(q)) return false;
                return true;
            });
        }, [materiais, filtroMat, filtroTipo, busca]);

        return (
            <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                        <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar material ou anotação..." className="rounded-xl px-3 py-1.5 text-xs w-52" />
                        <select value={filtroMat} onChange={e => setFiltroMat(e.target.value)} className="rounded-xl px-2.5 py-1.5 text-xs">
                            <option value="">Todas as matérias</option>
                            {(materias || []).map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}
                        </select>
                        <select value={filtroTipo} onChange={e => setFiltroTipo(e.target.value)} className="rounded-xl px-2.5 py-1.5 text-xs">
                            <option value="">Todos os tipos</option>
                            {TIPOS_MATERIAL.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                        </select>
                    </div>
                    <button onClick={() => setModalMat({})} className="neu-pill-lime px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1">
                        <Icon name="plus" className="w-3.5 h-3.5" /> Novo Material / Nota
                    </button>
                </div>

                {lista.length === 0 ? (
                    <div className="neu-card rounded-3xl p-8 text-center text-xs text-slate-500">
                        Nenhum material ou anotação cadastrado. Salve links, PDFs, aulas, livros e resumos organizados por matéria.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        {lista.map(item => {
                            const mat = materiaPorId.get(item.materia_id);
                            const tipoLbl = (TIPOS_MATERIAL.find(t => t.id === item.tipo) || {}).label || item.tipo;
                            return (
                                <div key={item.id} className="neu-card rounded-3xl p-4 flex flex-col justify-between space-y-3">
                                    <div className="space-y-1.5">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 font-bold">{tipoLbl}</span>
                                                {mat && (
                                                    <span className="text-[10px] px-2 py-0.5 rounded-full text-white font-semibold" style={{ background: mat.cor || '#467573' }}>
                                                        {mat.nome}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-1 shrink-0">
                                                <button onClick={() => setModalMat(item)} className="p-1 text-slate-500 hover:text-slate-800"><Icon name="edit" className="w-3.5 h-3.5" /></button>
                                                <button onClick={() => onExcluirMaterial(item)} className="p-1 text-slate-400 hover:text-rose-600"><Icon name="trash-2" className="w-3.5 h-3.5" /></button>
                                            </div>
                                        </div>
                                        <h4 className="text-sm font-bold text-slate-800">{item.titulo}</h4>
                                        {item.anotacao && <p className="text-xs text-slate-600 whitespace-pre-line line-clamp-4">{item.anotacao}</p>}
                                    </div>
                                    {item.url && (
                                        <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-violet-700 hover:underline pt-2 border-t border-slate-200/60">
                                            <Icon name="external-link" className="w-3.5 h-3.5" /> Abrir recurso
                                        </a>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}

                {modalMat && (
                    <ModalMaterial
                        inicial={modalMat}
                        materias={materias}
                        conteudos={conteudos}
                        objetivos={objetivos}
                        onFechar={() => setModalMat(null)}
                        onSalvar={(dados) => { onSalvarMaterial(dados); setModalMat(null); }}
                    />
                )}
            </div>
        );
    }

    function ModalMaterial({ inicial, materias, conteudos, objetivos, onFechar, onSalvar }) {
        const [titulo, setTitulo] = useState(inicial.titulo || '');
        const [tipo, setTipo] = useState(inicial.tipo || 'link');
        const [url, setUrl] = useState(inicial.url || '');
        const [materiaId, setMateriaId] = useState(inicial.materia_id || '');
        const [objetivoId, setObjetivoId] = useState(inicial.objetivo_id || '');
        const [anotacao, setAnotacao] = useState(inicial.anotacao || '');

        const submit = (e) => {
            e.preventDefault();
            if (!titulo.trim()) return;
            onSalvar({
                ...inicial,
                id: inicial.id || `matl_${Date.now()}`,
                titulo: titulo.trim(),
                tipo,
                url: url.trim(),
                materia_id: materiaId,
                objetivo_id: objetivoId,
                anotacao: anotacao.trim(),
                atualizado_em: new Date().toISOString()
            });
        };

        return (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
                <form onSubmit={submit} className="bg-white rounded-3xl p-5 sm:p-6 max-w-md w-full space-y-3.5">
                    <div className="flex items-center justify-between">
                        <h3 className="text-base font-bold text-slate-800">{inicial.id ? 'Editar Material' : 'Novo Material / Anotação'}</h3>
                        <button type="button" onClick={onFechar} className="neu-icon-btn p-2 rounded-full"><Icon name="x" className="w-4 h-4" /></button>
                    </div>
                    <div>
                        <label className="text-[11px] font-bold text-slate-600">Título *</label>
                        <input required value={titulo} onChange={e => setTitulo(e.target.value)} placeholder="Ex: Apostila de Genética, Resumo de Crase..." className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Tipo</label>
                            <select value={tipo} onChange={e => setTipo(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1">
                                {TIPOS_MATERIAL.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Matéria</label>
                            <select value={materiaId} onChange={e => setMateriaId(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1">
                                <option value="">Geral</option>
                                {(materias || []).map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}
                            </select>
                        </div>
                    </div>
                    <div>
                        <label className="text-[11px] font-bold text-slate-600">Objetivo</label>
                        <select value={objetivoId} onChange={e => setObjetivoId(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1">
                            <option value="">Nenhum</option>
                            {(objetivos || []).map(o => <option key={o.id} value={o.id}>{o.nome}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="text-[11px] font-bold text-slate-600">URL / Link (Drive, PDF, Vídeo, Site)</label>
                        <input type="url" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://..." className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                    </div>
                    <div>
                        <label className="text-[11px] font-bold text-slate-600">Anotações</label>
                        <textarea rows="4" value={anotacao} onChange={e => setAnotacao(e.target.value)} placeholder="Escreva resumos, pontos-chave ou citações..." className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={onFechar} className="neu-icon-btn px-4 py-2 rounded-full text-xs font-semibold text-slate-600">Cancelar</button>
                        <button type="submit" className="neu-pill-lime px-5 py-2 rounded-full text-xs font-bold">Salvar</button>
                    </div>
                </form>
            </div>
        );
    }

    // ==================== ABA RELATÓRIOS & GRÁFICOS (DIÁRIO, SEMANAL, MENSAL) ====================
    function RelatoriosView({
        stats, series, sessoes, materias, objetivos, conteudos, planejamento, compromissos, materiais, config,
        onExcluirSessao, onAbrirRegistroManual
    }) {
        const [periodo, setPeriodo] = useState('diario'); // diario | semanal | mensal
        const [filtroMatHist, setFiltroMatHist] = useState('');
        const [filtroObjHist, setFiltroObjHist] = useState('');

        const dadosPeriodo = periodo === 'diario' ? series.diario : periodo === 'semanal' ? series.semanal : series.mensal;
        const maxHoras = Math.max(1, ...dadosPeriodo.map(d => Math.max(d.horasReal, d.horasPlan)));
        const maxDiaSem = Math.max(1, ...series.porDiaSemana.map(d => d.minReal));
        const totalMinMaterias = series.porMateria.reduce((a, m) => a + m.minReal, 0);

        const historicoFiltrado = useMemo(() => {
            return (sessoes || []).filter(s => {
                if (filtroMatHist && s.materia_id !== filtroMatHist) return false;
                if (filtroObjHist && s.objetivo_id !== filtroObjHist) return false;
                return true;
            });
        }, [sessoes, filtroMatHist, filtroObjHist]);

        const conteudosConcluidos = (conteudos || []).filter(c => c.status === 'estudado' || c.status === 'dominado').length;
        const conteudosPendentes = (conteudos || []).length - conteudosConcluidos;
        const revisoesRealizadas = (conteudos || []).reduce((acc, c) => acc + ((c.historico_revisoes || []).length), 0);

        const exportarJSON = () => {
            const payload = {
                exportado_em: new Date().toISOString(),
                config, objetivos, materias, conteudos, planejamento, sessoes, compromissos, materiais
            };
            baixarArquivoTexto(`backup_estudos_${hojeISO()}.json`, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
        };

        return (
            <div className="space-y-6">
                {/* Cabeçalho + Seletor Diário / Semanal / Mensal + Exportações */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5">
                        {[
                            { id: 'diario', label: 'Diário (14d)' },
                            { id: 'semanal', label: 'Semanal (8 sem)' },
                            { id: 'mensal', label: 'Mensal (6 meses)' }
                        ].map(p => (
                            <button
                                key={p.id}
                                onClick={() => setPeriodo(p.id)}
                                className={`px-3.5 py-2 rounded-full text-xs font-semibold transition ${periodo === p.id ? 'neu-pill-lime font-bold' : 'neu-icon-btn text-slate-600'}`}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button onClick={onAbrirRegistroManual} className="neu-pill-lime px-3.5 py-2 rounded-full text-xs font-bold">+ Registrar Sessão</button>
                        <button onClick={() => exportarSessoesCSV(sessoes)} className="neu-icon-btn px-3 py-2 rounded-full text-xs font-semibold text-slate-700 flex items-center gap-1">
                            <Icon name="download" className="w-3.5 h-3.5" /> CSV
                        </button>
                        <button onClick={exportarJSON} className="neu-icon-btn px-3 py-2 rounded-full text-xs font-semibold text-slate-700 flex items-center gap-1">
                            <Icon name="download" className="w-3.5 h-3.5" /> Backup JSON
                        </button>
                    </div>
                </div>

                {/* Resumo de KPIs */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    <div className="neu-card rounded-2xl p-4">
                        <p className="text-[11px] font-semibold text-slate-500">Horas na Semana</p>
                        <p className="text-xl font-bold text-slate-800 mt-0.5">{formatarHorasMin(stats.minSemana)}</p>
                    </div>
                    <div className="neu-card rounded-2xl p-4">
                        <p className="text-[11px] font-semibold text-slate-500">Horas no Mês</p>
                        <p className="text-xl font-bold text-slate-800 mt-0.5">{formatarHorasMin(stats.minMes)}</p>
                    </div>
                    <div className="neu-card rounded-2xl p-4">
                        <p className="text-[11px] font-semibold text-slate-500">Conteúdos</p>
                        <p className="text-xl font-bold text-slate-800 mt-0.5">{conteudosConcluidos}<span className="text-xs font-normal text-slate-500">/{conteudosConcluidos + conteudosPendentes}</span></p>
                    </div>
                    <div className="neu-card rounded-2xl p-4">
                        <p className="text-[11px] font-semibold text-slate-500">Revisões Feitas</p>
                        <p className="text-xl font-bold text-slate-800 mt-0.5">{revisoesRealizadas}</p>
                    </div>
                    <div className="neu-card rounded-2xl p-4 col-span-2 md:col-span-1">
                        <p className="text-[11px] font-semibold text-slate-500">Acerto Questões</p>
                        <p className="text-xl font-bold text-slate-800 mt-0.5">
                            {stats.taxaAcertoGeral !== null ? `${stats.taxaAcertoGeral}%` : '—'}
                        </p>
                    </div>
                </div>

                {/* GRÁFICO 1: Evolução de Horas — Planejado vs Realizado (Diário / Semanal / Mensal) */}
                <section className="neu-card rounded-3xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h3 className="text-sm font-bold text-slate-800">
                                Evolução de Horas Estudadas — {periodo === 'diario' ? 'Diário (14 dias)' : periodo === 'semanal' ? 'Semanal (8 semanas)' : 'Mensal (6 meses)'}
                            </h3>
                            <p className="text-[11px] text-slate-500">Comparação entre tempo planejado e tempo realmente estudado</p>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] font-semibold">
                            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-slate-300 inline-block" /> Planejado</span>
                            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-[#467573] inline-block" /> Realizado</span>
                        </div>
                    </div>

                    <div className="w-full overflow-x-auto pb-2">
                        <svg viewBox={`0 0 ${Math.max(560, dadosPeriodo.length * 52)} 210`} className="w-full min-w-[500px] h-52">
                            {[0, 0.25, 0.5, 0.75, 1].map((frac, i) => {
                                const y = 170 - frac * 145;
                                return (
                                    <g key={i}>
                                        <line x1="36" y1={y} x2={Math.max(550, dadosPeriodo.length * 52 - 10)} y2={y} stroke="#cbd5e1" strokeDasharray="3 3" strokeWidth="1" />
                                        <text x="30" y={y + 3} textAnchor="end" fontSize="9" fill="#64748b">{(maxHoras * frac).toFixed(1)}h</text>
                                    </g>
                                );
                            })}
                            {dadosPeriodo.map((d, idx) => {
                                const larguraGrupo = (Math.max(560, dadosPeriodo.length * 52) - 50) / dadosPeriodo.length;
                                const xBase = 44 + idx * larguraGrupo;
                                const barW = Math.min(16, larguraGrupo * 0.34);
                                const hPlan = (d.horasPlan / maxHoras) * 145;
                                const hReal = (d.horasReal / maxHoras) * 145;
                                return (
                                    <g key={d.chave}>
                                        <rect x={xBase} y={170 - hPlan} width={barW} height={Math.max(0, hPlan)} rx="4" fill="#cbd5e1">
                                            <title>{d.label}: Planejado {d.horasPlan}h</title>
                                        </rect>
                                        <rect x={xBase + barW + 3} y={170 - hReal} width={barW} height={Math.max(0, hReal)} rx="4" fill="#467573">
                                            <title>{d.label}: Realizado {d.horasReal}h ({d.sessoes} sessões)</title>
                                        </rect>
                                        {d.horasReal > 0 && (
                                            <text x={xBase + barW + 3 + barW / 2} y={165 - hReal} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#1f2a35">
                                                {d.horasReal}h
                                            </text>
                                        )}
                                        <text x={xBase + barW} y="186" textAnchor="middle" fontSize="9" fontWeight="600" fill="#475569">{d.label}</text>
                                        {periodo === 'diario' && (
                                            <text x={xBase + barW} y="198" textAnchor="middle" fontSize="8" fill="#94a3b8">{d.sub}</text>
                                        )}
                                    </g>
                                );
                            })}
                        </svg>
                    </div>
                </section>

                {/* GRÁFICO 2: Desempenho em Questões (% de Acerto no período) */}
                <section className="neu-card rounded-3xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-bold text-slate-800">
                                Desempenho em Questões / Simulados ({periodo === 'diario' ? 'Diário' : periodo === 'semanal' ? 'Semanal' : 'Mensal'})
                            </h3>
                            <p className="text-[11px] text-slate-500">Percentual de acertos registrado nas sessões de questões e simulados</p>
                        </div>
                        {stats.questoesTotal > 0 && (
                            <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800">
                                {stats.acertosTotal}/{stats.questoesTotal} acertos ({stats.taxaAcertoGeral}%)
                            </span>
                        )}
                    </div>
                    {dadosPeriodo.every(d => d.taxaAcerto === null) ? (
                        <div className="neu-inset rounded-2xl p-5 text-center text-xs text-slate-500">
                            Nenhuma sessão com questões registradas neste período. Informe questões/acertos ao finalizar uma sessão para ver a curva de evolução.
                        </div>
                    ) : (
                        <div className="w-full overflow-x-auto pb-1">
                            <svg viewBox={`0 0 ${Math.max(560, dadosPeriodo.length * 52)} 180`} className="w-full min-w-[500px] h-44">
                                {[0, 25, 50, 75, 100].map(pct => {
                                    const y = 148 - (pct / 100) * 125;
                                    return (
                                        <g key={pct}>
                                            <line x1="36" y1={y} x2={Math.max(550, dadosPeriodo.length * 52 - 10)} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
                                            <text x="30" y={y + 3} textAnchor="end" fontSize="9" fill="#64748b">{pct}%</text>
                                        </g>
                                    );
                                })}
                                {(() => {
                                    const largura = (Math.max(560, dadosPeriodo.length * 52) - 50) / dadosPeriodo.length;
                                    const pontos = dadosPeriodo
                                        .map((d, idx) => d.taxaAcerto !== null ? { x: 44 + idx * largura + largura / 2, y: 148 - (d.taxaAcerto / 100) * 125, d } : null)
                                        .filter(Boolean);
                                    const path = pontos.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                                    return (
                                        <>
                                            {pontos.length > 1 && <path d={path} fill="none" stroke="#467573" strokeWidth="2.5" strokeLinejoin="round" />}
                                            {pontos.map((p, i) => (
                                                <g key={i}>
                                                    <circle cx={p.x} cy={p.y} r="5" fill="#c5f01e" stroke="#1f2a35" strokeWidth="1.5">
                                                        <title>{p.d.label}: {p.d.taxaAcerto}% ({p.d.acertos}/{p.d.questoes})</title>
                                                    </circle>
                                                    <text x={p.x} y={p.y - 9} textAnchor="middle" fontSize="9" fontWeight="700" fill="#1f2a35">{p.d.taxaAcerto}%</text>
                                                </g>
                                            ))}
                                            {dadosPeriodo.map((d, idx) => (
                                                <text key={d.chave} x={44 + idx * largura + largura / 2} y="166" textAnchor="middle" fontSize="9" fill="#64748b">{d.label}</text>
                                            ))}
                                        </>
                                    );
                                })()}
                            </svg>
                        </div>
                    )}
                </section>

                {/* GRÁFICOS 3, 4 e 5: Por Matéria + Dia da Semana + Objetivos */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <section className="lg:col-span-6 neu-card rounded-3xl p-5 space-y-3">
                        <h3 className="text-sm font-bold text-slate-800">Distribuição do Tempo por Matéria</h3>
                        {series.porMateria.length === 0 ? (
                            <p className="text-xs text-slate-500">Sem registros de estudo ainda.</p>
                        ) : (
                            <div className="space-y-2.5">
                                {series.porMateria.map(m => {
                                    const pct = totalMinMaterias ? Math.round((m.minReal / totalMinMaterias) * 100) : 0;
                                    return (
                                        <div key={m.id} className="space-y-1">
                                            <div className="flex justify-between text-xs">
                                                <span className="font-bold text-slate-700 truncate">{m.nome}</span>
                                                <span className="text-slate-600 shrink-0">
                                                    <strong>{formatarHorasMin(m.minReal)}</strong> ({pct}%)
                                                    {m.taxaAcerto !== null && <span className="ml-1.5 text-emerald-700 font-bold">• {m.taxaAcerto}%</span>}
                                                </span>
                                            </div>
                                            <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                                                <div className="h-full rounded-full" style={{ width: `${Math.max(2, pct)}%`, background: m.cor }} />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    <section className="lg:col-span-6 neu-card rounded-3xl p-5 space-y-3">
                        <h3 className="text-sm font-bold text-slate-800">Frequência por Dia da Semana</h3>
                        <div className="grid grid-cols-7 gap-2 items-end h-40 pt-4">
                            {series.porDiaSemana.map(d => {
                                const hPct = Math.round((d.minReal / maxDiaSem) * 100);
                                return (
                                    <div key={d.dia} className="flex flex-col items-center justify-end h-full gap-1">
                                        <span className="text-[10px] font-bold text-slate-600">{d.minReal > 0 ? formatarHorasMin(d.minReal) : ''}</span>
                                        <div className="w-full max-w-[34px] bg-slate-200/80 rounded-t-xl flex items-end overflow-hidden h-24">
                                            <div className="w-full bg-[#467573] rounded-t-xl transition-all" style={{ height: `${d.minReal > 0 ? Math.max(10, hPct) : 0}%` }} />
                                        </div>
                                        <span className="text-[10px] font-bold text-slate-500">{d.label}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                </div>

                {/* Progresso dos Objetivos */}
                {series.progressoObjetivos.length > 0 && (
                    <section className="neu-card rounded-3xl p-5 space-y-3">
                        <h3 className="text-sm font-bold text-slate-800">Progresso dos Objetivos</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {series.progressoObjetivos.map(o => (
                                <div key={o.id} className="rounded-2xl bg-white/65 border border-white p-3.5 space-y-1.5">
                                    <div className="flex justify-between text-xs">
                                        <span className="font-bold text-slate-800">{o.nome}</span>
                                        <span className="font-bold text-violet-700">{o.progresso}% • {o.horasEstudadas}h</span>
                                    </div>
                                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                                        <div className="h-full bg-violet-600 rounded-full" style={{ width: `${o.progresso}%` }} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* Histórico Completo */}
                <section className="neu-card rounded-3xl p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-800">Histórico de Sessões Realizadas ({historicoFiltrado.length})</h3>
                        <div className="flex flex-wrap gap-2">
                            <select value={filtroMatHist} onChange={e => setFiltroMatHist(e.target.value)} className="rounded-xl px-2.5 py-1.5 text-xs">
                                <option value="">Todas as matérias</option>
                                {(materias || []).map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}
                            </select>
                            <select value={filtroObjHist} onChange={e => setFiltroObjHist(e.target.value)} className="rounded-xl px-2.5 py-1.5 text-xs">
                                <option value="">Todos os objetivos</option>
                                {(objetivos || []).map(o => <option key={o.id} value={o.id}>{o.nome}</option>)}
                            </select>
                        </div>
                    </div>

                    {historicoFiltrado.length === 0 ? (
                        <p className="text-xs text-slate-500 text-center py-6">Nenhuma sessão registrada ainda.</p>
                    ) : (
                        <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                            {historicoFiltrado.map(s => {
                                const tipoLbl = (TIPOS_ATIVIDADE_ESTUDO.find(t => t.id === s.tipo) || {}).label || s.tipo;
                                return (
                                    <div key={s.id} className="rounded-2xl bg-white/65 border border-white p-3 flex items-center justify-between gap-3 text-xs">
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className="font-bold text-slate-800">{s.materia_nome || 'Estudo'}</span>
                                                {s.conteudo_nome && <span className="text-slate-600">— {s.conteudo_nome}</span>}
                                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-semibold">{tipoLbl}</span>
                                                {Number(s.questoes_total) > 0 && (
                                                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                                                        {s.questoes_acertos}/{s.questoes_total} ({Math.round((s.questoes_acertos / s.questoes_total) * 100)}%)
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-[11px] text-slate-500 mt-0.5">
                                                {formatarDataBR(s.data)} • {s.hora_inicio || '--:--'}–{s.hora_fim || '--:--'} • <strong>{formatarHorasMin(s.duracao_min)}</strong>
                                                {s.concentracao ? ` • Foco ${s.concentracao}/5` : ''}
                                            </p>
                                            {s.observacoes && <p className="text-[11px] text-slate-600 mt-0.5">{s.observacoes}</p>}
                                        </div>
                                        <button onClick={() => onExcluirSessao(s)} className="text-slate-400 hover:text-rose-600 p-1.5 shrink-0" title="Excluir registro">
                                            <Icon name="trash-2" className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>
            </div>
        );
    }

    window.EstudosRecursos = {
        ModalCronometroEstudo,
        ModalRegistroManual,
        RevisoesView,
        MateriaisView,
        RelatoriosView
    };
})();
