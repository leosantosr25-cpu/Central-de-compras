(function () {
    const { useState, useMemo } = React;
    const { Icon, hojeISO, comprimirImagem } = window;
    const {
        ESTUDOS_CORES, STATUS_APRENDIZAGEM, CATEGORIAS_OBJETIVO, PRIORIDADES,
        calcularProgressoObjetivo, formatarDataBR, formatarHorasMin, diffDiasISO, somarDiasISO
    } = window.EstudosCore;

    // ==================== ABA OBJETIVOS E METAS ====================
    function ObjetivosView({ objetivos, materias, sessoes, onSalvarObjetivo, onExcluirObjetivo, mostrarToast }) {
        const [filtroStatus, setFiltroStatus] = useState('todos');
        const [modalObj, setModalObj] = useState(null);
        const [novaEtapaTexto, setNovaEtapaTexto] = useState({});

        const listaFiltrada = useMemo(() => {
            return (objetivos || []).filter(o => {
                if (filtroStatus === 'ativos') return o.status !== 'concluido' && o.status !== 'arquivado';
                if (filtroStatus === 'concluidos') return o.status === 'concluido';
                return true;
            });
        }, [objetivos, filtroStatus]);

        const horasPorObjetivo = useMemo(() => {
            const mapa = {};
            (objetivos || []).forEach(o => {
                const matsIds = (materias || []).filter(m => m.objetivo_id === o.id).map(m => m.id);
                const min = (sessoes || [])
                    .filter(s => s.objetivo_id === o.id || matsIds.includes(s.materia_id))
                    .reduce((acc, s) => acc + (Number(s.duracao_min) || 0), 0);
                mapa[o.id] = min;
            });
            return mapa;
        }, [objetivos, materias, sessoes]);

        const alternarEtapa = (obj, etapaId) => {
            const proxStatus = { pendente: 'em_andamento', em_andamento: 'concluida', concluida: 'pendente' };
            const etapas = (obj.etapas || []).map(e => e.id === etapaId ? { ...e, status: proxStatus[e.status || 'pendente'] } : e);
            onSalvarObjetivo({ ...obj, etapas });
        };

        const adicionarEtapa = (obj) => {
            const txt = (novaEtapaTexto[obj.id] || '').trim();
            if (!txt) return;
            const etapas = [...(obj.etapas || []), { id: `et_${Date.now()}`, titulo: txt, status: 'pendente' }];
            onSalvarObjetivo({ ...obj, etapas });
            setNovaEtapaTexto(prev => ({ ...prev, [obj.id]: '' }));
        };

        const removerEtapa = (obj, etapaId) => {
            const etapas = (obj.etapas || []).filter(e => e.id !== etapaId);
            onSalvarObjetivo({ ...obj, etapas });
        };

        return (
            <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5">
                        {[
                            { id: 'todos', label: `Todos (${objetivos.length})` },
                            { id: 'ativos', label: 'Em andamento' },
                            { id: 'concluidos', label: 'Concluídos' }
                        ].map(f => (
                            <button
                                key={f.id}
                                onClick={() => setFiltroStatus(f.id)}
                                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${filtroStatus === f.id ? 'neu-pill-lime font-bold' : 'neu-icon-btn text-slate-600'}`}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>
                    <button onClick={() => setModalObj({})} className="neu-pill-lime px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5">
                        <Icon name="plus" className="w-3.5 h-3.5" /> Novo Objetivo
                    </button>
                </div>

                {listaFiltrada.length === 0 ? (
                    <div className="neu-card rounded-3xl p-8 text-center space-y-2">
                        <p className="text-sm font-semibold text-slate-700">Nenhum objetivo encontrado</p>
                        <p className="text-xs text-slate-500">Crie metas de curto, médio ou longo prazo (concursos, idiomas, cursos, graduação) e divida em etapas.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {listaFiltrada.map(obj => {
                            const prog = calcularProgressoObjetivo(obj);
                            const etapas = obj.etapas || [];
                            const concluidas = etapas.filter(e => e.status === 'concluida').length;
                            const prio = PRIORIDADES.find(p => p.id === (obj.prioridade || 'media')) || PRIORIDADES[1];
                            const diasPrazo = obj.prazo ? diffDiasISO(obj.prazo, hojeISO()) : null;
                            const matsVinc = (materias || []).filter(m => m.objetivo_id === obj.id);

                            return (
                                <div key={obj.id} className="neu-card rounded-3xl overflow-hidden flex flex-col">
                                    {obj.capa && (
                                        <div className="h-28 w-full overflow-hidden relative">
                                            <img src={obj.capa} alt={obj.nome} className="w-full h-full object-cover" />
                                            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent" />
                                        </div>
                                    )}
                                    <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                                        <div className="space-y-2">
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 font-bold">{obj.categoria || 'Geral'}</span>
                                                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${prio.cor}`}>{prio.label}</span>
                                                        {obj.status === 'concluido' && <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">Concluído</span>}
                                                    </div>
                                                    <h3 className="text-base font-bold text-slate-800">{obj.nome}</h3>
                                                </div>
                                                <div className="flex items-center gap-1 shrink-0">
                                                    <button onClick={() => setModalObj(obj)} className="neu-icon-btn p-2 rounded-full text-slate-600" title="Editar">
                                                        <Icon name="edit" className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button onClick={() => onExcluirObjetivo(obj)} className="neu-icon-btn p-2 rounded-full text-rose-600" title="Excluir">
                                                        <Icon name="trash-2" className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </div>
                                            {obj.descricao && <p className="text-xs text-slate-600">{obj.descricao}</p>}

                                            <div className="flex flex-wrap gap-3 text-[11px] text-slate-500 pt-1">
                                                <span>Meta: <strong className="text-slate-700">{obj.horas_semanais || 0}h/sem</strong></span>
                                                <span>Realizado: <strong className="text-slate-700">{formatarHorasMin(horasPorObjetivo[obj.id] || 0)}</strong></span>
                                                {obj.prazo && (
                                                    <span>Prazo: <strong className={diasPrazo !== null && diasPrazo <= 14 ? 'text-rose-600' : 'text-slate-700'}>{formatarDataBR(obj.prazo)}</strong></span>
                                                )}
                                                {matsVinc.length > 0 && <span>{matsVinc.length} matéria(s)</span>}
                                            </div>

                                            {/* Barra de progresso */}
                                            <div className="pt-1">
                                                <div className="flex justify-between text-[11px] mb-1">
                                                    <span className="text-slate-600 font-semibold">
                                                        {etapas.length > 0 ? `${concluidas} de ${etapas.length} etapas concluídas` : 'Progresso geral'}
                                                    </span>
                                                    <span className="font-bold text-slate-800">{prog}%</span>
                                                </div>
                                                <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                                                    <div className="h-full bg-violet-600 rounded-full transition-all" style={{ width: `${prog}%` }} />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Etapas */}
                                        <div className="space-y-2 pt-2 border-t border-slate-200/70">
                                            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Etapas</p>
                                            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                                                {etapas.map(et => {
                                                    const st = et.status || 'pendente';
                                                    return (
                                                        <div key={et.id} className="flex items-center justify-between gap-2 rounded-xl bg-white/60 px-2.5 py-1.5">
                                                            <button
                                                                onClick={() => alternarEtapa(obj, et.id)}
                                                                className="flex items-center gap-2 text-left min-w-0 flex-1"
                                                                title="Clique para alternar: Pendente → Em andamento → Concluída"
                                                            >
                                                                <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                                                                    st === 'concluida' ? 'bg-emerald-600 text-white' : st === 'em_andamento' ? 'bg-amber-400 text-slate-900' : 'border border-slate-400 text-transparent'
                                                                }`}>
                                                                    {st === 'concluida' ? '✓' : st === 'em_andamento' ? '•' : ''}
                                                                </span>
                                                                <span className={`text-xs truncate ${st === 'concluida' ? 'line-through text-slate-400' : 'text-slate-700 font-medium'}`}>
                                                                    {et.titulo}
                                                                </span>
                                                            </button>
                                                            <button onClick={() => removerEtapa(obj, et.id)} className="text-slate-400 hover:text-rose-600 p-0.5">
                                                                <Icon name="x" className="w-3.5 h-3.5" />
                                                            </button>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                            <div className="flex gap-1.5 pt-1">
                                                <input
                                                    type="text"
                                                    value={novaEtapaTexto[obj.id] || ''}
                                                    onChange={e => setNovaEtapaTexto(prev => ({ ...prev, [obj.id]: e.target.value }))}
                                                    onKeyDown={e => e.key === 'Enter' && adicionarEtapa(obj)}
                                                    placeholder="Adicionar nova etapa..."
                                                    className="flex-1 rounded-xl px-3 py-1.5 text-xs"
                                                />
                                                <button onClick={() => adicionarEtapa(obj)} className="neu-icon-btn px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700">+</button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {modalObj && (
                    <ModalObjetivo
                        inicial={modalObj}
                        onFechar={() => setModalObj(null)}
                        onSalvar={(dados) => {
                            onSalvarObjetivo(dados);
                            setModalObj(null);
                        }}
                        mostrarToast={mostrarToast}
                    />
                )}
            </div>
        );
    }

    function ModalObjetivo({ inicial, onFechar, onSalvar, mostrarToast }) {
        const [nome, setNome] = useState(inicial.nome || '');
        const [descricao, setDescricao] = useState(inicial.descricao || '');
        const [categoria, setCategoria] = useState(inicial.categoria || CATEGORIAS_OBJETIVO[0]);
        const [dataInicio, setDataInicio] = useState(inicial.data_inicio || hojeISO());
        const [prazo, setPrazo] = useState(inicial.prazo || '');
        const [prioridade, setPrioridade] = useState(inicial.prioridade || 'alta');
        const [horasSemanais, setHorasSemanais] = useState(inicial.horas_semanais || 8);
        const [status, setStatus] = useState(inicial.status || 'ativo');
        const [progressoManual, setProgressoManual] = useState(inicial.progresso_manual || 0);
        const [capa, setCapa] = useState(inicial.capa || '');

        const handleCapaFile = async (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            try {
                const b64 = await comprimirImagem(file, 900, 0.75);
                setCapa(b64);
            } catch (err) {
                mostrarToast && mostrarToast('Erro ao processar imagem da capa.', 'erro');
            }
        };

        const submit = (e) => {
            e.preventDefault();
            if (!nome.trim()) return;
            onSalvar({
                ...inicial,
                id: inicial.id || `obj_${Date.now()}`,
                nome: nome.trim(),
                descricao: descricao.trim(),
                categoria,
                data_inicio: dataInicio,
                prazo,
                prioridade,
                horas_semanais: Number(horasSemanais) || 0,
                status,
                progresso_manual: Number(progressoManual) || 0,
                capa,
                etapas: inicial.etapas || [],
                atualizado_em: new Date().toISOString()
            });
        };

        return (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
                <form onSubmit={submit} className="bg-white rounded-3xl p-5 sm:p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-base font-bold text-slate-800">{inicial.id ? 'Editar Objetivo' : 'Novo Objetivo de Estudo'}</h3>
                        <button type="button" onClick={onFechar} className="neu-icon-btn p-2 rounded-full"><Icon name="x" className="w-4 h-4" /></button>
                    </div>

                    <div className="space-y-3">
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Nome do objetivo *</label>
                            <input required value={nome} onChange={e => setNome(e.target.value)} placeholder="Ex: Aprovação no Concurso X, Fluência em Inglês..." className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                        </div>
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Descrição</label>
                            <textarea rows="2" value={descricao} onChange={e => setDescricao(e.target.value)} placeholder="Detalhes, motivação ou escopo" className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Categoria</label>
                                <select value={categoria} onChange={e => setCategoria(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1">
                                    {CATEGORIAS_OBJETIVO.map(c => <option key={c} value={c}>{c}</option>)}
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
                                <label className="text-[11px] font-bold text-slate-600">Data de início</label>
                                <input type="date" value={dataInicio} onChange={e => setDataInicio(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Prazo final</label>
                                <input type="date" value={prazo} onChange={e => setPrazo(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Horas semanais desejadas</label>
                                <input type="number" min="0" step="0.5" value={horasSemanais} onChange={e => setHorasSemanais(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Status</label>
                                <select value={status} onChange={e => setStatus(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1">
                                    <option value="ativo">Em andamento</option>
                                    <option value="pausado">Pausado</option>
                                    <option value="concluido">Concluído</option>
                                </select>
                            </div>
                        </div>
                        {!(inicial.etapas && inicial.etapas.length > 0) && (
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Progresso manual ({progressoManual}%)</label>
                                <input type="range" min="0" max="100" value={progressoManual} onChange={e => setProgressoManual(e.target.value)} className="w-full mt-1" />
                            </div>
                        )}
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Capa personalizada (opcional)</label>
                            <div className="flex items-center gap-2 mt-1">
                                <input type="file" accept="image/*" onChange={handleCapaFile} className="text-xs flex-1" />
                                {capa && <button type="button" onClick={() => setCapa('')} className="text-[11px] text-rose-600 font-bold">Remover</button>}
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={onFechar} className="neu-icon-btn px-4 py-2 rounded-full text-xs font-semibold text-slate-600">Cancelar</button>
                        <button type="submit" className="neu-pill-lime px-5 py-2 rounded-full text-xs font-bold">Salvar Objetivo</button>
                    </div>
                </form>
            </div>
        );
    }

    // ==================== ABA MATÉRIAS E CONTEÚDOS ====================
    function MateriasView({
        materias, conteudos, objetivos, sessoes, config,
        onSalvarMateria, onExcluirMateria, onSalvarConteudo, onExcluirConteudo, onIniciarTimerMateria
    }) {
        const [materiaSelId, setMateriaSelId] = useState(null);
        const [filtroStatus, setFiltroStatus] = useState('todos');
        const [busca, setBusca] = useState('');
        const [modalMat, setModalMat] = useState(null);
        const [modalCont, setModalCont] = useState(null);

        const materiaAtiva = useMemo(() => {
            if (!materias.length) return null;
            return materias.find(m => m.id === materiaSelId) || materias[0];
        }, [materias, materiaSelId]);

        const horasPorMateria = useMemo(() => {
            const mapa = {};
            (sessoes || []).forEach(s => {
                if (s.materia_id) mapa[s.materia_id] = (mapa[s.materia_id] || 0) + (Number(s.duracao_min) || 0);
            });
            return mapa;
        }, [sessoes]);

        const conteudosDaMateria = useMemo(() => {
            if (!materiaAtiva) return [];
            const q = busca.trim().toLowerCase();
            return (conteudos || [])
                .filter(c => c.materia_id === materiaAtiva.id)
                .filter(c => filtroStatus === 'todos' || c.status === filtroStatus)
                .filter(c => !q || (c.nome || '').toLowerCase().includes(q) || (c.descricao || '').toLowerCase().includes(q));
        }, [conteudos, materiaAtiva, filtroStatus, busca]);

        const resumoGeral = useMemo(() => {
            const todos = materiaAtiva ? (conteudos || []).filter(c => c.materia_id === materiaAtiva.id) : [];
            return {
                total: todos.length,
                naoIniciados: todos.filter(c => !c.status || c.status === 'nao_iniciado').length,
                revisar: todos.filter(c => c.status === 'revisar').length,
                dominados: todos.filter(c => c.status === 'dominado' || c.status === 'estudado').length
            };
        }, [conteudos, materiaAtiva]);

        const alternarRevisaoEspacada = (cnt) => {
            const intervalos = (config && config.intervalos_revisao) || [1, 7, 15, 30];
            const ativar = !cnt.revisao_ativa;
            onSalvarConteudo({
                ...cnt,
                revisao_ativa: ativar,
                estagio_revisao: ativar ? (cnt.estagio_revisao || 0) : cnt.estagio_revisao,
                proxima_revisao: ativar ? somarDiasISO(hojeISO(), intervalos[0] || 1) : ''
            });
        };

        const alternarSubtopico = (cnt, idx) => {
            const subs = (cnt.subtopicos || []).map((s, i) => {
                if (i !== idx) return s;
                return typeof s === 'string' ? { titulo: s, feito: true } : { ...s, feito: !s.feito };
            });
            onSalvarConteudo({ ...cnt, subtopicos: subs });
        };

        return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Coluna esquerda: Lista de Matérias */}
                <aside className="lg:col-span-4 space-y-3">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-slate-800">Suas Matérias ({materias.length})</h3>
                        <button onClick={() => setModalMat({})} className="neu-pill-lime px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1">
                            <Icon name="plus" className="w-3.5 h-3.5" /> Matéria
                        </button>
                    </div>

                    {materias.length === 0 ? (
                        <div className="neu-card rounded-3xl p-6 text-center space-y-2">
                            <p className="text-xs text-slate-500">Nenhuma matéria cadastrada.</p>
                            <button onClick={() => setModalMat({})} className="neu-icon-btn px-4 py-2 rounded-full text-xs font-bold text-slate-700">+ Adicionar primeira matéria</button>
                        </div>
                    ) : (
                        <div className="space-y-2.5">
                            {materias.map(m => {
                                const selecionada = materiaAtiva && materiaAtiva.id === m.id;
                                const totalC = (conteudos || []).filter(c => c.materia_id === m.id).length;
                                const feitosC = (conteudos || []).filter(c => c.materia_id === m.id && (c.status === 'estudado' || c.status === 'dominado')).length;
                                const pct = totalC ? Math.round((feitosC / totalC) * 100) : 0;
                                return (
                                    <div
                                        key={m.id}
                                        onClick={() => setMateriaSelId(m.id)}
                                        className={`rounded-2xl p-3.5 cursor-pointer transition border ${
                                            selecionada
                                                ? 'bg-white shadow-md border-violet-300 ring-2 ring-[#c5f01e]/70'
                                                : 'neu-card hover:-translate-y-0.5 border-white/70'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <span className="w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0 text-white font-bold" style={{ background: m.cor || '#467573' }}>
                                                    {m.icone || '📚'}
                                                </span>
                                                <div className="min-w-0">
                                                    <p className="text-xs font-bold text-slate-800 truncate">{m.nome}</p>
                                                    <p className="text-[10px] text-slate-500">
                                                        {formatarHorasMin(horasPorMateria[m.id] || 0)} estudadas • {feitosC}/{totalC} tópicos
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                                                <button onClick={() => setModalMat(m)} className="p-1.5 text-slate-500 hover:text-slate-800" title="Editar matéria">
                                                    <Icon name="edit" className="w-3.5 h-3.5" />
                                                </button>
                                                <button onClick={() => onExcluirMateria(m)} className="p-1.5 text-slate-400 hover:text-rose-600" title="Excluir matéria">
                                                    <Icon name="trash-2" className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                        {totalC > 0 && (
                                            <div className="mt-2.5 w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: m.cor || '#467573' }} />
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </aside>

                {/* Coluna direita: Conteúdos da Matéria selecionada */}
                <section className="lg:col-span-8 space-y-4">
                    {!materiaAtiva ? (
                        <div className="neu-card rounded-3xl p-8 text-center text-xs text-slate-500">
                            Selecione ou crie uma matéria ao lado para gerenciar seus conteúdos e tópicos.
                        </div>
                    ) : (
                        <div className="neu-card rounded-3xl p-5 space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/70">
                                <div className="flex items-center gap-3">
                                    <span className="w-11 h-11 rounded-2xl flex items-center justify-center text-xl text-white shrink-0" style={{ background: materiaAtiva.cor || '#467573' }}>
                                        {materiaAtiva.icone || '📚'}
                                    </span>
                                    <div>
                                        <h3 className="text-base font-bold text-slate-800">{materiaAtiva.nome}</h3>
                                        <p className="text-[11px] text-slate-500">
                                            {materiaAtiva.descricao || 'Conteúdo programático e controle de aprendizagem'}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button onClick={() => onIniciarTimerMateria(materiaAtiva.id)} className="neu-icon-btn px-3 py-2 rounded-full text-xs font-bold text-slate-700 flex items-center gap-1">
                                        <Icon name="play" className="w-3.5 h-3.5" /> Estudar
                                    </button>
                                    <button onClick={() => setModalCont({ materia_id: materiaAtiva.id })} className="neu-pill-lime px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1">
                                        <Icon name="plus" className="w-3.5 h-3.5" /> Conteúdo
                                    </button>
                                </div>
                            </div>

                            {/* Resumo + Filtros */}
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap gap-1.5">
                                    <button onClick={() => setFiltroStatus('todos')} className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${filtroStatus === 'todos' ? 'neu-pill-lime font-bold' : 'bg-slate-200/70 text-slate-600'}`}>
                                        Todos ({resumoGeral.total})
                                    </button>
                                    {STATUS_APRENDIZAGEM.map(st => (
                                        <button
                                            key={st.id}
                                            onClick={() => setFiltroStatus(st.id)}
                                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${filtroStatus === st.id ? 'neu-pill-lime font-bold' : 'bg-slate-200/70 text-slate-600'}`}
                                        >
                                            {st.label}
                                        </button>
                                    ))}
                                </div>
                                <input
                                    type="text"
                                    value={busca}
                                    onChange={e => setBusca(e.target.value)}
                                    placeholder="Buscar conteúdo..."
                                    className="rounded-xl px-3 py-1.5 text-xs w-full sm:w-48"
                                />
                            </div>

                            {/* Lista de Conteúdos */}
                            {conteudosDaMateria.length === 0 ? (
                                <div className="neu-inset rounded-2xl p-6 text-center text-xs text-slate-500">
                                    Nenhum conteúdo nesta visualização. Clique em "+ Conteúdo" para cadastrar tópicos desta matéria.
                                </div>
                            ) : (
                                <div className="space-y-2.5">
                                    {conteudosDaMateria.map(cnt => {
                                        const stObj = STATUS_APRENDIZAGEM.find(s => s.id === (cnt.status || 'nao_iniciado')) || STATUS_APRENDIZAGEM[0];
                                        const subs = cnt.subtopicos || [];
                                        return (
                                            <div key={cnt.id} className="rounded-2xl bg-white/65 border border-white/80 p-3.5 space-y-2">
                                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                            <h4 className="text-xs sm:text-sm font-bold text-slate-800">{cnt.nome}</h4>
                                                            <select
                                                                value={cnt.status || 'nao_iniciado'}
                                                                onChange={e => onSalvarConteudo({ ...cnt, status: e.target.value })}
                                                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border-0 cursor-pointer ${stObj.cor}`}
                                                            >
                                                                {STATUS_APRENDIZAGEM.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                                                            </select>
                                                            {cnt.revisao_ativa && (
                                                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">
                                                                    Rev: {cnt.proxima_revisao ? formatarDataBR(cnt.proxima_revisao) : 'Hoje'}
                                                                </span>
                                                            )}
                                                        </div>
                                                        {cnt.descricao && <p className="text-[11px] text-slate-600 mt-0.5">{cnt.descricao}</p>}
                                                        <div className="flex flex-wrap gap-3 text-[10px] text-slate-500 mt-1">
                                                            {cnt.data_prevista && <span>Previsto: {formatarDataBR(cnt.data_prevista)}</span>}
                                                            {Number(cnt.tempo_dedicado_min) > 0 && <span>Tempo: {formatarHorasMin(cnt.tempo_dedicado_min)}</span>}
                                                            {cnt.referencia && (
                                                                <a href={cnt.referencia} target="_blank" rel="noopener noreferrer" className="text-violet-700 font-semibold hover:underline">
                                                                    Material ↗
                                                                </a>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-1 shrink-0">
                                                        <button
                                                            onClick={() => alternarRevisaoEspacada(cnt)}
                                                            className={`px-2.5 py-1.5 rounded-full text-[10px] font-bold transition ${cnt.revisao_ativa ? 'bg-amber-200 text-amber-900' : 'neu-icon-btn text-slate-600'}`}
                                                            title="Ativar/desativar revisão espaçada"
                                                        >
                                                            <Icon name="refresh-cw" className="w-3 h-3 inline mr-1" />
                                                            {cnt.revisao_ativa ? 'Em revisão' : 'Revisar'}
                                                        </button>
                                                        <button onClick={() => onIniciarTimerMateria(materiaAtiva.id, null, cnt.id)} className="neu-icon-btn p-1.5 rounded-full text-emerald-700" title="Estudar este conteúdo">
                                                            <Icon name="play" className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button onClick={() => setModalCont(cnt)} className="neu-icon-btn p-1.5 rounded-full text-slate-600" title="Editar">
                                                            <Icon name="edit" className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button onClick={() => onExcluirConteudo(cnt)} className="neu-icon-btn p-1.5 rounded-full text-rose-600" title="Excluir">
                                                            <Icon name="trash-2" className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                </div>

                                                {/* Subtópicos */}
                                                {subs.length > 0 && (
                                                    <div className="pl-3 pt-1.5 border-t border-slate-200/60 flex flex-wrap gap-1.5">
                                                        {subs.map((sub, idx) => {
                                                            const tit = typeof sub === 'string' ? sub : sub.titulo;
                                                            const feito = typeof sub === 'object' && !!sub.feito;
                                                            return (
                                                                <button
                                                                    key={idx}
                                                                    onClick={() => alternarSubtopico(cnt, idx)}
                                                                    className={`text-[10px] px-2.5 py-1 rounded-full border transition ${feito ? 'bg-emerald-100 border-emerald-200 text-emerald-800 line-through' : 'bg-white border-slate-200 text-slate-700'}`}
                                                                >
                                                                    {feito ? '✓ ' : '○ '}{tit}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </section>

                {modalMat && (
                    <ModalMateria
                        inicial={modalMat}
                        objetivos={objetivos}
                        onFechar={() => setModalMat(null)}
                        onSalvar={(dados) => {
                            onSalvarMateria(dados);
                            setMateriaSelId(dados.id);
                            setModalMat(null);
                        }}
                    />
                )}

                {modalCont && (
                    <ModalConteudo
                        inicial={modalCont}
                        onFechar={() => setModalCont(null)}
                        onSalvar={(dados) => {
                            onSalvarConteudo(dados);
                            setModalCont(null);
                        }}
                    />
                )}
            </div>
        );
    }

    function ModalMateria({ inicial, objetivos, onFechar, onSalvar }) {
        const [nome, setNome] = useState(inicial.nome || '');
        const [descricao, setDescricao] = useState(inicial.descricao || '');
        const [cor, setCor] = useState(inicial.cor || ESTUDOS_CORES[0].hex);
        const [icone, setIcone] = useState(inicial.icone || '📚');
        const [objetivoId, setObjetivoId] = useState(inicial.objetivo_id || '');
        const [prioridade, setPrioridade] = useState(inicial.prioridade || 'media');
        const [cargaHoraria, setCargaHoraria] = useState(inicial.carga_horaria || 20);
        const [status, setStatus] = useState(inicial.status || 'ativa');

        const submit = (e) => {
            e.preventDefault();
            if (!nome.trim()) return;
            onSalvar({
                ...inicial,
                id: inicial.id || `mat_${Date.now()}`,
                nome: nome.trim(),
                descricao: descricao.trim(),
                cor,
                icone: icone || '📚',
                objetivo_id: objetivoId,
                prioridade,
                carga_horaria: Number(cargaHoraria) || 0,
                status,
                atualizado_em: new Date().toISOString()
            });
        };

        return (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
                <form onSubmit={submit} className="bg-white rounded-3xl p-5 sm:p-6 max-w-md w-full max-h-[90vh] overflow-y-auto space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-base font-bold text-slate-800">{inicial.id ? 'Editar Matéria' : 'Nova Matéria'}</h3>
                        <button type="button" onClick={onFechar} className="neu-icon-btn p-2 rounded-full"><Icon name="x" className="w-4 h-4" /></button>
                    </div>
                    <div className="space-y-3">
                        <div className="grid grid-cols-4 gap-2">
                            <div className="col-span-3">
                                <label className="text-[11px] font-bold text-slate-600">Nome *</label>
                                <input required value={nome} onChange={e => setNome(e.target.value)} placeholder="Ex: Biologia, Português..." className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Ícone</label>
                                <input value={icone} onChange={e => setIcone(e.target.value)} maxLength={4} className="w-full rounded-xl px-2 py-2 text-center text-sm mt-1" />
                            </div>
                        </div>
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Descrição</label>
                            <input value={descricao} onChange={e => setDescricao(e.target.value)} placeholder="Resumo ou ementa" className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                        </div>
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Cor de identificação</label>
                            <div className="flex flex-wrap gap-2 mt-1.5">
                                {ESTUDOS_CORES.map(c => (
                                    <button
                                        key={c.id}
                                        type="button"
                                        onClick={() => setCor(c.hex)}
                                        className={`w-7 h-7 rounded-full transition ${cor === c.hex ? 'ring-2 ring-offset-2 ring-slate-800 scale-110' : ''}`}
                                        style={{ background: c.hex }}
                                        title={c.nome}
                                    />
                                ))}
                            </div>
                        </div>
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Objetivo relacionado</label>
                            <select value={objetivoId} onChange={e => setObjetivoId(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1">
                                <option value="">Nenhum</option>
                                {(objetivos || []).map(o => <option key={o.id} value={o.id}>{o.nome}</option>)}
                            </select>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Prioridade</label>
                                <select value={prioridade} onChange={e => setPrioridade(e.target.value)} className="w-full rounded-xl px-2 py-2 text-xs mt-1">
                                    {PRIORIDADES.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Carga (h)</label>
                                <input type="number" min="0" value={cargaHoraria} onChange={e => setCargaHoraria(e.target.value)} className="w-full rounded-xl px-2 py-2 text-xs mt-1" />
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Status</label>
                                <select value={status} onChange={e => setStatus(e.target.value)} className="w-full rounded-xl px-2 py-2 text-xs mt-1">
                                    <option value="ativa">Ativa</option>
                                    <option value="pausada">Pausada</option>
                                    <option value="concluida">Concluída</option>
                                </select>
                            </div>
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={onFechar} className="neu-icon-btn px-4 py-2 rounded-full text-xs font-semibold text-slate-600">Cancelar</button>
                        <button type="submit" className="neu-pill-lime px-5 py-2 rounded-full text-xs font-bold">Salvar Matéria</button>
                    </div>
                </form>
            </div>
        );
    }

    function ModalConteudo({ inicial, onFechar, onSalvar }) {
        const [nome, setNome] = useState(inicial.nome || '');
        const [descricao, setDescricao] = useState(inicial.descricao || '');
        const [status, setStatus] = useState(inicial.status || 'nao_iniciado');
        const [prioridade, setPrioridade] = useState(inicial.prioridade || 'media');
        const [dataPrevista, setDataPrevista] = useState(inicial.data_prevista || '');
        const [referencia, setReferencia] = useState(inicial.referencia || '');
        const [observacoes, setObservacoes] = useState(inicial.observacoes || '');
        const [subtopicosTxt, setSubtopicosTxt] = useState(
            (inicial.subtopicos || []).map(s => typeof s === 'string' ? s : s.titulo).join(', ')
        );

        const submit = (e) => {
            e.preventDefault();
            if (!nome.trim()) return;
            const subsAnteriores = new Map((inicial.subtopicos || []).map(s => [typeof s === 'string' ? s : s.titulo, typeof s === 'object' ? !!s.feito : false]));
            const subtopicos = subtopicosTxt
                .split(',')
                .map(s => s.trim())
                .filter(Boolean)
                .map(titulo => ({ titulo, feito: subsAnteriores.get(titulo) || false }));

            onSalvar({
                ...inicial,
                id: inicial.id || `cnt_${Date.now()}`,
                materia_id: inicial.materia_id,
                nome: nome.trim(),
                descricao: descricao.trim(),
                status,
                prioridade,
                data_prevista: dataPrevista,
                referencia: referencia.trim(),
                observacoes: observacoes.trim(),
                subtopicos,
                atualizado_em: new Date().toISOString()
            });
        };

        return (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
                <form onSubmit={submit} className="bg-white rounded-3xl p-5 sm:p-6 max-w-md w-full max-h-[90vh] overflow-y-auto space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-base font-bold text-slate-800">{inicial.id ? 'Editar Conteúdo' : 'Novo Conteúdo / Tópico'}</h3>
                        <button type="button" onClick={onFechar} className="neu-icon-btn p-2 rounded-full"><Icon name="x" className="w-4 h-4" /></button>
                    </div>
                    <div className="space-y-3">
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Nome do conteúdo *</label>
                            <input required value={nome} onChange={e => setNome(e.target.value)} placeholder="Ex: Citologia, Genética, Crase..." className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                        </div>
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Descrição / Observações</label>
                            <textarea rows="2" value={descricao} onChange={e => setDescricao(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Status de aprendizagem</label>
                                <select value={status} onChange={e => setStatus(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1">
                                    {STATUS_APRENDIZAGEM.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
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
                                <label className="text-[11px] font-bold text-slate-600">Data prevista</label>
                                <input type="date" value={dataPrevista} onChange={e => setDataPrevista(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-slate-600">Link de referência</label>
                                <input type="url" value={referencia} onChange={e => setReferencia(e.target.value)} placeholder="https://..." className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                            </div>
                        </div>
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Subtópicos (separados por vírgula)</label>
                            <input value={subtopicosTxt} onChange={e => setSubtopicosTxt(e.target.value)} placeholder="Ex: Membrana, Organelas, Mitose" className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                        </div>
                        <div>
                            <label className="text-[11px] font-bold text-slate-600">Notas extras</label>
                            <input value={observacoes} onChange={e => setObservacoes(e.target.value)} className="w-full rounded-xl px-3 py-2 text-xs mt-1" />
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={onFechar} className="neu-icon-btn px-4 py-2 rounded-full text-xs font-semibold text-slate-600">Cancelar</button>
                        <button type="submit" className="neu-pill-lime px-5 py-2 rounded-full text-xs font-bold">Salvar Conteúdo</button>
                    </div>
                </form>
            </div>
        );
    }

    window.EstudosAcademico = { ObjetivosView, MateriasView };
})();
