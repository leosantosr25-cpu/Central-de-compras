(function () {
    const { useState, useEffect, useMemo } = React;
    const { CB, Icon, NavBtn, DesktopNavBtn, hojeISO, chamarGeminiJSON } = window;
    const {
        CONFIG_ESTUDOS_PADRAO,
        calcularEstatisticasEstudos,
        calcularSeriesGraficos,
        gerarRecomendacoesAssistente,
        criarDocAgendaDeSessao,
        criarDocAgendaDeCompromisso,
        TEMPLATE_JSON_PLANO,
        PROMPT_MODELO_IA_PLANO,
        normalizarPlanoImportado
    } = window.EstudosCore;
    const { PainelEstudos } = window.EstudosPainel;
    const { ObjetivosView, MateriasView } = window.EstudosAcademico;
    const { PlanejamentoView, ModalSessaoPlanejada } = window.EstudosPlanejamento;
    const { ModalCronometroEstudo, ModalRegistroManual, RevisoesView, MateriaisView, RelatoriosView } = window.EstudosRecursos;

    const TITULOS_ESTUDOS = {
        painel: 'Visão Geral de Estudos',
        planejamento: 'Planejamento & Cronograma',
        materias: 'Matérias & Conteúdos',
        objetivos: 'Objetivos & Metas',
        revisoes: 'Revisões Espaçadas',
        materiais: 'Materiais & Anotações',
        relatorios: 'Relatórios & Evolução'
    };

    function ModuloEstudos({ user, mostrarToast, executar, sair, timerEstudo, setTimerEstudo, subAbaInicial }) {
        const [loading, setLoading] = useState(true);
        const [erroNuvem, setErroNuvem] = useState('');
        const [abaAtiva, setAbaAtiva] = useState('painel');
        const [subAbaPlan, setSubAbaPlan] = useState(null);
        const [redistTrigger, setRedistTrigger] = useState(0);

        const [objetivos, setObjetivos] = useState([]);
        const [materias, setMaterias] = useState([]);
        const [conteudos, setConteudos] = useState([]);
        const [planejamento, setPlanejamento] = useState([]);
        const [sessoes, setSessoes] = useState([]);
        const [compromissos, setCompromissos] = useState([]);
        const [materiais, setMateriais] = useState([]);
        const [configDoc, setConfigDoc] = useState(CONFIG_ESTUDOS_PADRAO);
        const [agendaEventos, setAgendaEventos] = useState([]);
        const [treinosSessoes, setTreinosSessoes] = useState([]);

        // Modais globais do módulo
        const [modalTimerAberto, setModalTimerAberto] = useState(false);
        const [modalManualAberto, setModalManualAberto] = useState(false);
        const [modalNovaPlan, setModalNovaPlan] = useState(null);
        const [modalImportar, setModalImportar] = useState(false);

        useEffect(() => {
            if (!subAbaInicial) return;
            if (subAbaInicial.aba) setAbaAtiva(subAbaInicial.aba);
            if (subAbaInicial.acao === 'timer') setModalTimerAberto(true);
        }, [subAbaInicial]);

        const uid = user ? user.uid : null;
        // Escopo ESTRITAMENTE pessoal, vinculado ao UID autenticado
        const escopoPessoal = useMemo(() => (uid ? { escopo: 'pessoal', uid } : null), [uid]);

        useEffect(() => {
            if (!uid || !escopoPessoal) return;
            setLoading(true);
            setErroNuvem('');
            const carregados = new Set();
            const totalObrig = 8;
            const marcar = (nome) => {
                carregados.add(nome);
                if (carregados.size >= totalObrig) setLoading(false);
            };
            const falha = (err) => {
                console.error(err);
                setErroNuvem(err && err.code === 'permission-denied'
                    ? 'Sem permissão no Firestore para usuarios/{uid}. Configure as Firestore Security Rules no Firebase Console para liberar usuarios/{uid} apenas para o próprio usuário autenticado.'
                    : 'Erro ao carregar dados de Estudos: ' + ((err && err.message) || 'desconhecido'));
                setLoading(false);
            };
            const falhaSilenciosa = () => {};

            const unsubs = [
                CB.subscribeCollection('estudos_objetivos', (d) => {
                    setObjetivos(d.sort((a, b) => (a.prazo || '9999').localeCompare(b.prazo || '9999')));
                    marcar('estudos_objetivos');
                }, falha, escopoPessoal),
                CB.subscribeCollection('estudos_materias', (d) => {
                    setMaterias(d.sort((a, b) => (a.nome || '').localeCompare(b.nome || '')));
                    marcar('estudos_materias');
                }, falha, escopoPessoal),
                CB.subscribeCollection('estudos_conteudos', (d) => {
                    setConteudos(d.sort((a, b) => (a.nome || '').localeCompare(b.nome || '')));
                    marcar('estudos_conteudos');
                }, falha, escopoPessoal),
                CB.subscribeCollection('estudos_planejamento', (d) => {
                    setPlanejamento(d.sort((a, b) => `${a.data || ''} ${a.hora_inicio || ''}`.localeCompare(`${b.data || ''} ${b.hora_inicio || ''}`)));
                    marcar('estudos_planejamento');
                }, falha, escopoPessoal),
                CB.subscribeCollection('estudos_sessoes', (d) => {
                    setSessoes(d.sort((a, b) => `${b.data || ''} ${b.hora_inicio || ''}`.localeCompare(`${a.data || ''} ${a.hora_inicio || ''}`)));
                    marcar('estudos_sessoes');
                }, falha, escopoPessoal),
                CB.subscribeCollection('estudos_compromissos', (d) => {
                    setCompromissos(d.sort((a, b) => (a.data || '').localeCompare(b.data || '')));
                    marcar('estudos_compromissos');
                }, falha, escopoPessoal),
                CB.subscribeCollection('estudos_materiais', (d) => {
                    setMateriais(d.sort((a, b) => (b.atualizado_em || '').localeCompare(a.atualizado_em || '')));
                    marcar('estudos_materiais');
                }, falha, escopoPessoal),
                CB.subscribeCollection('estudos_config', (d) => {
                    const principal = d.find(x => x.id === 'principal');
                    setConfigDoc(principal ? { ...CONFIG_ESTUDOS_PADRAO, ...principal } : CONFIG_ESTUDOS_PADRAO);
                    marcar('estudos_config');
                }, falha, escopoPessoal),
                // Integração com Agenda pessoal e Treinos (somente leitura dos treinos)
                CB.subscribeCollection('agenda_eventos', (d) => setAgendaEventos(d), falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('treinos_sessoes', (d) => setTreinosSessoes(d), falhaSilenciosa, escopoPessoal)
            ];
            return () => unsubs.forEach(u => u && u());
        }, [uid, escopoPessoal]);

        const materiaPorId = useMemo(() => new Map(materias.map(m => [m.id, m])), [materias]);

        const stats = useMemo(() => calcularEstatisticasEstudos({
            sessoes, planejamento, objetivos, materias, conteudos, compromissos, config: configDoc
        }), [sessoes, planejamento, objetivos, materias, conteudos, compromissos, configDoc]);

        const series = useMemo(() => calcularSeriesGraficos({
            sessoes, planejamento, materias, conteudos, objetivos
        }), [sessoes, planejamento, materias, conteudos, objetivos]);

        const recomendacoes = useMemo(() => gerarRecomendacoesAssistente({
            sessoes, planejamento, objetivos, materias, conteudos, compromissos, config: configDoc, stats
        }), [sessoes, planejamento, objetivos, materias, conteudos, compromissos, configDoc, stats]);

        // ==================== AÇÕES DE PERSISTÊNCIA (100% escopoPessoal) ====================
        const salvarObjetivo = (obj) => executar(async () => {
            await CB.saveDoc('estudos_objetivos', obj.id, obj, escopoPessoal);
            mostrarToast('Objetivo salvo!');
        });

        const excluirObjetivo = (obj) => {
            if (!confirm(`Excluir o objetivo "${obj.nome}"? O histórico de sessões será preservado.`)) return;
            executar(async () => {
                await CB.removeDoc('estudos_objetivos', obj.id, escopoPessoal);
                mostrarToast('Objetivo excluído.');
            });
        };

        const salvarMateria = (mat) => executar(async () => {
            await CB.saveDoc('estudos_materias', mat.id, mat, escopoPessoal);
            mostrarToast('Matéria salva!');
        });

        const excluirMateria = (mat) => {
            if (!confirm(`Excluir a matéria "${mat.nome}"?`)) return;
            executar(async () => {
                await CB.removeDoc('estudos_materias', mat.id, escopoPessoal);
                mostrarToast('Matéria excluída.');
            });
        };

        const salvarConteudo = (cnt) => executar(async () => {
            await CB.saveDoc('estudos_conteudos', cnt.id, cnt, escopoPessoal);
            mostrarToast('Conteúdo atualizado!');
        });

        const excluirConteudo = (cnt) => {
            if (!confirm(`Excluir o conteúdo "${cnt.nome}"?`)) return;
            executar(async () => {
                await CB.removeDoc('estudos_conteudos', cnt.id, escopoPessoal);
                mostrarToast('Conteúdo excluído.');
            });
        };

        const salvarSessaoPlan = (sess) => executar(async () => {
            const mat = materiaPorId.get(sess.materia_id);
            const evAgenda = criarDocAgendaDeSessao(sess, mat);
            await CB.batchOps([
                { col: 'estudos_planejamento', id: sess.id, data: sess },
                { col: 'agenda_eventos', id: evAgenda.id, data: evAgenda }
            ], escopoPessoal);
            mostrarToast('Sessão salva e sincronizada com a agenda!');
        });

        const excluirSessaoPlan = (sess) => {
            if (!confirm('Excluir esta sessão planejada?')) return;
            executar(async () => {
                await CB.batchOps([
                    { type: 'delete', col: 'estudos_planejamento', id: sess.id },
                    { type: 'delete', col: 'agenda_eventos', id: `est_plan_${sess.id}` }
                ], escopoPessoal);
                mostrarToast('Sessão removida.');
            });
        };

        const concluirSessaoPlan = (sess) => {
            const novoSt = sess.status === 'concluida' ? 'pendente' : 'concluida';
            salvarSessaoPlan({ ...sess, status: novoSt, atualizado_em: new Date().toISOString() });
        };

        const aprovarLotePlan = (lista) => executar(async () => {
            const ops = [];
            lista.forEach((s, idx) => {
                const id = `pln_${Date.now()}_${idx}`;
                const doc = { ...s, id, atualizado_em: new Date().toISOString() };
                const mat = materiaPorId.get(doc.materia_id);
                const ev = criarDocAgendaDeSessao(doc, mat);
                ops.push({ col: 'estudos_planejamento', id, data: doc });
                ops.push({ col: 'agenda_eventos', id: ev.id, data: ev });
            });
            await CB.batchOps(ops, escopoPessoal);
            mostrarToast(`${lista.length} sessão(ões) aprovadas e adicionadas à agenda!`);
        });

        const aplicarRedistribuicao = (lista) => executar(async () => {
            const ops = [];
            lista.forEach(item => {
                const atualizado = {
                    ...item,
                    data: item.nova_data,
                    hora_inicio: item.nova_hora_inicio,
                    hora_fim: item.nova_hora_fim,
                    atualizado_em: new Date().toISOString()
                };
                delete atualizado.data_anterior;
                delete atualizado.nova_data;
                delete atualizado.nova_hora_inicio;
                delete atualizado.nova_hora_fim;
                const mat = materiaPorId.get(atualizado.materia_id);
                const ev = criarDocAgendaDeSessao(atualizado, mat);
                ops.push({ col: 'estudos_planejamento', id: atualizado.id, data: atualizado });
                ops.push({ col: 'agenda_eventos', id: ev.id, data: ev });
            });
            await CB.batchOps(ops, escopoPessoal);
            mostrarToast(`${lista.length} atividade(s) reagendadas com sucesso!`);
        });

        const salvarSessaoReal = (sessReal) => executar(async () => {
            const ops = [{ col: 'estudos_sessoes', id: sessReal.id, data: sessReal }];
            // Se vinculada a sessão planejada, marca como concluída
            if (sessReal.planejamento_id) {
                const pl = planejamento.find(p => p.id === sessReal.planejamento_id);
                if (pl) {
                    const plAtt = { ...pl, status: 'concluida', atualizado_em: new Date().toISOString() };
                    const ev = criarDocAgendaDeSessao(plAtt, materiaPorId.get(pl.materia_id));
                    ops.push({ col: 'estudos_planejamento', id: pl.id, data: plAtt });
                    ops.push({ col: 'agenda_eventos', id: ev.id, data: ev });
                }
            }
            // Se vinculada a conteúdo, soma tempo dedicado
            if (sessReal.conteudo_id) {
                const cnt = conteudos.find(c => c.id === sessReal.conteudo_id);
                if (cnt) {
                    ops.push({
                        col: 'estudos_conteudos',
                        id: cnt.id,
                        data: {
                            ...cnt,
                            tempo_dedicado_min: (Number(cnt.tempo_dedicado_min) || 0) + (Number(sessReal.duracao_min) || 0),
                            status: (!cnt.status || cnt.status === 'nao_iniciado') ? 'em_andamento' : cnt.status,
                            atualizado_em: new Date().toISOString()
                        }
                    });
                }
            }
            await CB.batchOps(ops, escopoPessoal);
            mostrarToast(`Sessão de ${sessReal.duracao_min} min registrada!`);
        });

        const excluirSessaoReal = (s) => {
            if (!confirm('Excluir este registro do histórico?')) return;
            executar(async () => {
                await CB.removeDoc('estudos_sessoes', s.id, escopoPessoal);
                mostrarToast('Registro excluído.');
            });
        };

        const salvarCompromisso = (comp) => executar(async () => {
            const ev = criarDocAgendaDeCompromisso(comp);
            await CB.batchOps([
                { col: 'estudos_compromissos', id: comp.id, data: comp },
                { col: 'agenda_eventos', id: ev.id, data: ev }
            ], escopoPessoal);
            mostrarToast('Compromisso salvo e sincronizado com a agenda!');
        });

        const excluirCompromisso = (comp) => {
            if (!confirm(`Excluir "${comp.nome}"?`)) return;
            executar(async () => {
                await CB.batchOps([
                    { type: 'delete', col: 'estudos_compromissos', id: comp.id },
                    { type: 'delete', col: 'agenda_eventos', id: `est_comp_${comp.id}` }
                ], escopoPessoal);
                mostrarToast('Compromisso excluído.');
            });
        };

        const salvarMaterial = (m) => executar(async () => {
            await CB.saveDoc('estudos_materiais', m.id, m, escopoPessoal);
            mostrarToast('Material salvo!');
        });

        const excluirMaterial = (m) => {
            if (!confirm(`Excluir "${m.titulo}"?`)) return;
            executar(async () => {
                await CB.removeDoc('estudos_materiais', m.id, escopoPessoal);
                mostrarToast('Material removido.');
            });
        };

        const salvarConfig = (cfg) => executar(async () => {
            await CB.saveDoc('estudos_config', 'principal', { ...cfg, id: 'principal', atualizado_em: new Date().toISOString() }, escopoPessoal);
            mostrarToast('Configurações de Estudos salvas!');
        });

        const avancarCiclo = () => {
            const fila = configDoc.ciclo_fila || [];
            if (!fila.length) return;
            const prox = ((Number(configDoc.ciclo_indice) || 0) + 1) % fila.length;
            salvarConfig({ ...configDoc, ciclo_indice: prox });
        };

        const iniciarTimerComContexto = ({ materiaId, conteudoId, planejamentoId, tipo, duracaoMin }) => {
            if (timerEstudo && !confirm('Já existe um cronômetro em andamento. Deseja substituí-lo?')) {
                setModalTimerAberto(true);
                return;
            }
            const mat = materiaPorId.get(materiaId);
            const cnt = conteudos.find(c => c.id === conteudoId);
            const agora = Date.now();
            setTimerEstudo({
                session_uid: `ses_${agora}_${Math.random().toString(36).slice(2, 7)}`,
                modo: 'pomodoro',
                fase: 'foco',
                foco_min: Number(duracaoMin) || Number(configDoc.pomodoro_foco_min) || 25,
                pausa_min: Number(configDoc.pomodoro_pausa_min) || 5,
                materia_id: materiaId || '',
                materia_nome: mat ? mat.nome : 'Estudo Livre',
                conteudo_id: conteudoId || '',
                conteudo_nome: cnt ? cnt.nome : '',
                objetivo_id: (mat && mat.objetivo_id) || '',
                planejamento_id: planejamentoId || '',
                tipo: tipo || 'teoria',
                inicio_iso: new Date(agora).toISOString(),
                acumulado_seg: 0,
                fase_base_seg: 0,
                ultimo_inicio_ms: agora,
                rodando: true,
                alerta_disparado: false
            });
            setModalTimerAberto(true);
        };

        const irParaAba = (aba, sub = null) => {
            setAbaAtiva(aba);
            if (sub) setSubAbaPlan(sub);
        };

        const modoLocal = CB.mode === 'local';
        const nomeCurto = (user && (user.displayName || user.email)) || 'Conta Local';

        return (
            <div className="min-h-screen md:pl-[264px]">
                {/* Sidebar Desktop */}
                <aside className="hidden md:flex flex-col justify-between fixed top-4 left-4 bottom-4 w-[240px] neu-sidebar rounded-[28px] p-4 z-30">
                    <div>
                        <div className="flex items-center gap-3 px-2 py-2">
                            <div className="w-10 h-10 rounded-2xl neu-pill-accent flex items-center justify-center shrink-0">
                                <Icon name="graduation-cap" className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                                <h2 className="text-sm font-bold text-slate-800 truncate">Central de Estudos</h2>
                                <p className="text-[10px] text-slate-500 truncate" title={nomeCurto}>👤 {nomeCurto}</p>
                            </div>
                        </div>

                        <div className="mt-2 px-2">
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                                🔒 Espaço Individual
                            </span>
                        </div>

                        <nav className="mt-4 space-y-1">
                            <DesktopNavBtn ativo={abaAtiva === 'painel'} onClick={() => setAbaAtiva('painel')} icon="home" label="Visão Geral" />
                            <DesktopNavBtn ativo={abaAtiva === 'planejamento'} onClick={() => setAbaAtiva('planejamento')} icon="calendar" label="Planejamento" badge={stats.atrasadas.length} />
                            <DesktopNavBtn ativo={abaAtiva === 'materias'} onClick={() => setAbaAtiva('materias')} icon="book-open" label="Matérias" badge={materias.length} />
                            <DesktopNavBtn ativo={abaAtiva === 'objetivos'} onClick={() => setAbaAtiva('objetivos')} icon="target" label="Objetivos" />
                            <DesktopNavBtn ativo={abaAtiva === 'revisoes'} onClick={() => setAbaAtiva('revisoes')} icon="refresh-cw" label="Revisões" badge={stats.revisoesPendentes.length} />
                            <DesktopNavBtn ativo={abaAtiva === 'materiais'} onClick={() => setAbaAtiva('materiais')} icon="folder" label="Materiais" />
                            <DesktopNavBtn ativo={abaAtiva === 'relatorios'} onClick={() => setAbaAtiva('relatorios')} icon="bar-chart-3" label="Relatórios" />
                        </nav>
                    </div>

                    <div className="mt-4 rounded-2xl neu-inset p-3 text-center space-y-2">
                        <button onClick={() => setModalTimerAberto(true)} className="w-full py-2 rounded-full text-xs font-bold neu-pill-lime transition">
                            {timerEstudo ? '⏱ Cronômetro Ativo' : '▶ Iniciar Estudo'}
                        </button>
                        <button onClick={() => setModalImportar(true)} className="w-full py-2 rounded-full text-xs font-semibold neu-icon-btn text-slate-700 transition">
                            Importar / Atualizar Plano
                        </button>
                    </div>
                </aside>

                {/* Header Mobile */}
                <header className="md:hidden px-4 pt-3 pb-2 flex justify-between items-center gap-2">
                    <div className="min-w-0">
                        <h1 className="text-base font-bold text-slate-800 truncate">{TITULOS_ESTUDOS[abaAtiva]}</h1>
                        <p className="text-[10px] text-slate-500 truncate">🔒 Individual • {nomeCurto}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <button onClick={() => setModalImportar(true)} className="neu-icon-btn p-2 rounded-full text-slate-700" title="Importar Plano">
                            <Icon name="upload" className="w-4 h-4" />
                        </button>
                        <button onClick={() => setModalTimerAberto(true)} className="neu-pill-lime px-3 py-1.5 rounded-full text-xs font-bold">
                            {timerEstudo ? '⏱ Ativo' : '▶ Estudar'}
                        </button>
                    </div>
                </header>

                <main className="max-w-6xl mx-auto px-4 md:px-7 py-4 md:py-6">
                    {/* Topbar Desktop */}
                    <div className="hidden md:flex items-center justify-between gap-4 mb-6">
                        <h1 className="text-2xl font-bold text-slate-800 tracking-tight">{TITULOS_ESTUDOS[abaAtiva]}</h1>
                        <div className="flex items-center gap-2">
                            <button onClick={() => setModalManualAberto(true)} className="neu-icon-btn px-3.5 py-2 rounded-full text-xs font-bold text-slate-700">
                                + Registrar Estudo
                            </button>
                            <button onClick={() => setModalTimerAberto(true)} className="neu-pill-lime px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5">
                                <Icon name="clock" className="w-3.5 h-3.5" />
                                <span>{timerEstudo ? 'Abrir Cronômetro' : 'Cronômetro'}</span>
                            </button>
                            {!modoLocal && sair && (
                                <button onClick={sair} className="neu-icon-btn w-10 h-10 rounded-full flex items-center justify-center text-slate-700" title="Sair da conta">
                                    <Icon name="log-out" className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                    </div>

                    {erroNuvem && (
                        <div className="mb-5 rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-800 space-y-1">
                            <p className="font-bold">Aviso de Permissão / Sincronização</p>
                            <p>{erroNuvem}</p>
                        </div>
                    )}

                    {loading ? (
                        <div className="neu-card rounded-3xl p-10 text-center text-sm text-slate-500">
                            Carregando seu espaço individual de estudos...
                        </div>
                    ) : (
                        <>
                            {abaAtiva === 'painel' && (
                                <PainelEstudos
                                    user={user}
                                    stats={stats}
                                    recomendacoes={recomendacoes}
                                    objetivos={objetivos}
                                    materias={materias}
                                    conteudos={conteudos}
                                    planejamento={planejamento}
                                    compromissos={compromissos}
                                    config={configDoc}
                                    timerEstudo={timerEstudo}
                                    onAbrirNovaSessaoPlan={() => setModalNovaPlan({ data: hojeISO() })}
                                    onAbrirTimer={() => setModalTimerAberto(true)}
                                    onAbrirRegistroManual={() => setModalManualAberto(true)}
                                    onIrAba={irParaAba}
                                    onAbrirImportador={() => setModalImportar(true)}
                                    onConcluirPlan={concluirSessaoPlan}
                                    onIniciarPlanNoTimer={(p) => iniciarTimerComContexto({
                                        materiaId: p.materia_id,
                                        conteudoId: p.conteudo_id,
                                        planejamentoId: p.id,
                                        tipo: p.tipo,
                                        duracaoMin: p.duracao_min
                                    })}
                                    onIniciarMateriaNoTimer={(matId, dur) => iniciarTimerComContexto({ materiaId: matId, duracaoMin: dur })}
                                    onAvancarCiclo={avancarCiclo}
                                    onRedistribuirAtrasos={() => { setAbaAtiva('planejamento'); setRedistTrigger(t => t + 1); }}
                                    mostrarToast={mostrarToast}
                                />
                            )}

                            {abaAtiva === 'planejamento' && (
                                <PlanejamentoView
                                    planejamento={planejamento}
                                    materias={materias}
                                    conteudos={conteudos}
                                    objetivos={objetivos}
                                    compromissos={compromissos}
                                    agendaEventos={agendaEventos}
                                    treinosSessoes={treinosSessoes}
                                    config={configDoc}
                                    subAbaInicial={subAbaPlan}
                                    abrirRedistribuirTrigger={redistTrigger}
                                    onSalvarSessaoPlan={salvarSessaoPlan}
                                    onExcluirSessaoPlan={excluirSessaoPlan}
                                    onConcluirSessaoPlan={concluirSessaoPlan}
                                    onAprovarLotePlan={aprovarLotePlan}
                                    onAplicarRedistribuicao={aplicarRedistribuicao}
                                    onSalvarCompromisso={salvarCompromisso}
                                    onExcluirCompromisso={excluirCompromisso}
                                    onSalvarConfig={salvarConfig}
                                    onIniciarPlanNoTimer={(p) => iniciarTimerComContexto({
                                        materiaId: p.materia_id,
                                        conteudoId: p.conteudo_id,
                                        planejamentoId: p.id,
                                        tipo: p.tipo,
                                        duracaoMin: p.duracao_min
                                    })}
                                    onAbrirImportador={() => setModalImportar(true)}
                                />
                            )}

                            {abaAtiva === 'materias' && (
                                <MateriasView
                                    materias={materias}
                                    conteudos={conteudos}
                                    objetivos={objetivos}
                                    sessoes={sessoes}
                                    config={configDoc}
                                    onSalvarMateria={salvarMateria}
                                    onExcluirMateria={excluirMateria}
                                    onSalvarConteudo={salvarConteudo}
                                    onExcluirConteudo={excluirConteudo}
                                    onIniciarTimerMateria={(matId, dur, cntId) => iniciarTimerComContexto({ materiaId: matId, duracaoMin: dur, conteudoId: cntId })}
                                />
                            )}

                            {abaAtiva === 'objetivos' && (
                                <ObjetivosView
                                    objetivos={objetivos}
                                    materias={materias}
                                    sessoes={sessoes}
                                    onSalvarObjetivo={salvarObjetivo}
                                    onExcluirObjetivo={excluirObjetivo}
                                    mostrarToast={mostrarToast}
                                />
                            )}

                            {abaAtiva === 'revisoes' && (
                                <RevisoesView
                                    conteudos={conteudos}
                                    materias={materias}
                                    config={configDoc}
                                    onSalvarConteudo={salvarConteudo}
                                    onSalvarConfig={salvarConfig}
                                />
                            )}

                            {abaAtiva === 'materiais' && (
                                <MateriaisView
                                    materiais={materiais}
                                    materias={materias}
                                    conteudos={conteudos}
                                    objetivos={objetivos}
                                    onSalvarMaterial={salvarMaterial}
                                    onExcluirMaterial={excluirMaterial}
                                />
                            )}

                            {abaAtiva === 'relatorios' && (
                                <RelatoriosView
                                    stats={stats}
                                    series={series}
                                    sessoes={sessoes}
                                    materias={materias}
                                    objetivos={objetivos}
                                    conteudos={conteudos}
                                    planejamento={planejamento}
                                    compromissos={compromissos}
                                    materiais={materiais}
                                    config={configDoc}
                                    onExcluirSessao={excluirSessaoReal}
                                    onAbrirRegistroManual={() => setModalManualAberto(true)}
                                />
                            )}
                        </>
                    )}
                </main>

                {/* Mobile Bottom Nav */}
                <nav className="fixed bottom-3 left-3 right-3 neu-mobile-nav rounded-[26px] py-2 px-1 z-30 md:hidden overflow-x-auto no-scrollbar">
                    <div className="flex justify-around items-center min-w-max px-2 space-x-1">
                        <NavBtn ativo={abaAtiva === 'painel'} onClick={() => setAbaAtiva('painel')} icon="home" label="Geral" />
                        <NavBtn ativo={abaAtiva === 'planejamento'} onClick={() => setAbaAtiva('planejamento')} icon="calendar" label="Plano" badge={stats.atrasadas.length} />
                        <NavBtn ativo={abaAtiva === 'materias'} onClick={() => setAbaAtiva('materias')} icon="book-open" label="Matérias" />
                        <NavBtn ativo={abaAtiva === 'objetivos'} onClick={() => setAbaAtiva('objetivos')} icon="target" label="Metas" />
                        <NavBtn ativo={abaAtiva === 'revisoes'} onClick={() => setAbaAtiva('revisoes')} icon="refresh-cw" label="Revisões" badge={stats.revisoesPendentes.length} />
                        <NavBtn ativo={abaAtiva === 'materiais'} onClick={() => setAbaAtiva('materiais')} icon="folder" label="Notas" />
                        <NavBtn ativo={abaAtiva === 'relatorios'} onClick={() => setAbaAtiva('relatorios')} icon="bar-chart-3" label="Gráficos" />
                    </div>
                </nav>

                {/* MODAIS GLOBAIS */}
                {modalTimerAberto && (
                    <ModalCronometroEstudo
                        timerEstudo={timerEstudo}
                        setTimerEstudo={setTimerEstudo}
                        materias={materias}
                        conteudos={conteudos}
                        objetivos={objetivos}
                        config={configDoc}
                        onFechar={() => setModalTimerAberto(false)}
                        onSalvarSessaoReal={salvarSessaoReal}
                    />
                )}

                {modalManualAberto && (
                    <ModalRegistroManual
                        materias={materias}
                        conteudos={conteudos}
                        objetivos={objetivos}
                        onFechar={() => setModalManualAberto(false)}
                        onSalvar={salvarSessaoReal}
                    />
                )}

                {modalNovaPlan && (
                    <ModalSessaoPlanejada
                        inicial={modalNovaPlan}
                        materias={materias}
                        conteudos={conteudos}
                        objetivos={objetivos}
                        ctxConflito={{ planejamento, agendaEventos, treinosSessoes, config: configDoc }}
                        onFechar={() => setModalNovaPlan(null)}
                        onSalvar={(dados) => { salvarSessaoPlan(dados); setModalNovaPlan(null); }}
                    />
                )}

                {modalImportar && (
                    <ModalImportarPlano
                        objetivos={objetivos}
                        materias={materias}
                        conteudos={conteudos}
                        planejamento={planejamento}
                        config={configDoc}
                        onFechar={() => setModalImportar(false)}
                        onAplicar={async (ops) => {
                            await executar(async () => {
                                await CB.batchOps(ops, escopoPessoal);
                                mostrarToast('Plano de estudos importado e sincronizado com a agenda!');
                                setModalImportar(false);
                            });
                        }}
                        mostrarToast={mostrarToast}
                    />
                )}
            </div>
        );
    }

    // ==================== MODAL IMPORTAR / ATUALIZAR PLANO EM LOTE ====================
    function ModalImportarPlano({ objetivos, materias, conteudos, planejamento, config, onFechar, onAplicar, mostrarToast }) {
        const [entrada, setEntrada] = useState('');
        const [modo, setModo] = useState('mesclar'); // mesclar | replanejar
        const [erro, setErro] = useState('');
        const [preview, setPreview] = useState(null);
        const [convertendoIA, setConvertendoIA] = useState(false);

        const temGemini = !!(typeof localStorage !== 'undefined' && (localStorage.getItem('gemini_api_key') || '').trim());

        const copiarPrompt = async () => {
            try {
                await navigator.clipboard.writeText(PROMPT_MODELO_IA_PLANO);
                mostrarToast && mostrarToast('Prompt modelo copiado! Cole no ChatGPT/Gemini e traga o JSON de volta.');
            } catch (e) {
                setEntrada(JSON.stringify(TEMPLATE_JSON_PLANO, null, 2));
                mostrarToast && mostrarToast('Template JSON preenchido no campo.');
            }
        };

        const analisarJSON = (texto) => {
            setErro('');
            setPreview(null);
            try {
                const limpo = String(texto || '').trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/g, '').trim();
                const obj = JSON.parse(limpo);
                const res = normalizarPlanoImportado(obj, {
                    objetivosExistentes: objetivos,
                    materiasExistentes: materias,
                    conteudosExistentes: conteudos,
                    planejamentoExistente: planejamento,
                    configAtual: config,
                    modo
                });
                if (!res.ops.length) {
                    setErro('O JSON é válido, mas não contém objetivos, matérias, metas ou planejamento para importar.');
                    return;
                }
                setPreview(res);
            } catch (e) {
                setErro('JSON inválido: ' + e.message);
            }
        };

        const converterTextoComIA = async () => {
            if (!entrada.trim()) return;
            setConvertendoIA(true);
            setErro('');
            try {
                const json = await chamarGeminiJSON('', [{
                    text: `Converta o plano de estudos abaixo em JSON estritamente seguindo este modelo:\n${JSON.stringify(TEMPLATE_JSON_PLANO)}\nDatas a partir de ${hojeISO()}.\n\nTexto do usuário:\n${entrada}`
                }], { temperature: 0.1 });
                const txt = JSON.stringify(json, null, 2);
                setEntrada(txt);
                analisarJSON(txt);
            } catch (e) {
                setErro('Erro ao converter com Gemini: ' + e.message);
            } finally {
                setConvertendoIA(false);
            }
        };

        return (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-base font-bold text-slate-800">Importar / Atualizar Plano de Estudos</h3>
                            <p className="text-[11px] text-slate-500">Atualiza objetivos, matérias, metas semanais, ciclo e agenda de uma só vez (sem apagar histórico realizado)</p>
                        </div>
                        <button type="button" onClick={onFechar} className="neu-icon-btn p-2 rounded-full"><Icon name="x" className="w-4 h-4" /></button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button type="button" onClick={copiarPrompt} className="neu-icon-btn px-3 py-1.5 rounded-full text-xs font-bold text-slate-700 flex items-center gap-1">
                            <Icon name="copy" className="w-3.5 h-3.5" /> Copiar prompt modelo p/ IA
                        </button>
                        <button type="button" onClick={() => setEntrada(JSON.stringify(TEMPLATE_JSON_PLANO, null, 2))} className="neu-icon-btn px-3 py-1.5 rounded-full text-xs font-semibold text-slate-600">
                            Carregar exemplo JSON
                        </button>
                        <label className="neu-icon-btn px-3 py-1.5 rounded-full text-xs font-semibold text-slate-600 cursor-pointer">
                            Carregar arquivo .json
                            <input type="file" accept=".json,application/json" className="hidden" onChange={(e) => {
                                const f = e.target.files && e.target.files[0];
                                if (!f) return;
                                const r = new FileReader();
                                r.onload = () => setEntrada(String(r.result || ''));
                                r.readAsText(f);
                            }} />
                        </label>
                    </div>

                    <div className="flex flex-wrap gap-3 text-xs">
                        <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700">
                            <input type="radio" name="modoImp" checked={modo === 'mesclar'} onChange={() => { setModo('mesclar'); setPreview(null); }} />
                            <span>Mesclar / Adicionar ao plano atual</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700">
                            <input type="radio" name="modoImp" checked={modo === 'replanejar'} onChange={() => { setModo('replanejar'); setPreview(null); }} />
                            <span>Replanejar futuro (substitui sessões futuras pendentes)</span>
                        </label>
                    </div>

                    <textarea
                        rows="8"
                        value={entrada}
                        onChange={e => { setEntrada(e.target.value); setPreview(null); }}
                        placeholder="Cole aqui o JSON do plano de estudos (ou um texto livre se tiver GEMINI_API_KEY configurada)..."
                        className="w-full rounded-2xl p-3 text-xs font-mono"
                    />

                    {erro && <p className="text-xs text-rose-600 font-semibold">{erro}</p>}

                    {preview && (
                        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-1.5 text-xs text-emerald-900">
                            <p className="font-bold">Pré-visualização pronta para aplicar:</p>
                            <div className="flex flex-wrap gap-2 pt-1">
                                {preview.resumo.objetivos > 0 && <span className="px-2.5 py-1 rounded-full bg-white font-semibold">{preview.resumo.objetivos} objetivo(s)</span>}
                                {preview.resumo.materias > 0 && <span className="px-2.5 py-1 rounded-full bg-white font-semibold">{preview.resumo.materias} matéria(s)</span>}
                                {preview.resumo.conteudos > 0 && <span className="px-2.5 py-1 rounded-full bg-white font-semibold">{preview.resumo.conteudos} conteúdo(s)</span>}
                                {preview.resumo.planejamento > 0 && <span className="px-2.5 py-1 rounded-full bg-white font-semibold">{preview.resumo.planejamento} sessão(ões) planejadas</span>}
                                {preview.resumo.compromissos > 0 && <span className="px-2.5 py-1 rounded-full bg-white font-semibold">{preview.resumo.compromissos} prova(s)/prazo(s)</span>}
                                {preview.resumo.agenda > 0 && <span className="px-2.5 py-1 rounded-full bg-white font-semibold">{preview.resumo.agenda} evento(s) na agenda</span>}
                                {preview.resumo.configAtualizada && <span className="px-2.5 py-1 rounded-full bg-white font-semibold">Metas/Ciclo atualizados</span>}
                            </div>
                        </div>
                    )}

                    <div className="flex flex-wrap justify-end gap-2 pt-2">
                        <button type="button" onClick={onFechar} className="neu-icon-btn px-4 py-2 rounded-full text-xs font-semibold text-slate-600">Cancelar</button>
                        {temGemini && (
                            <button type="button" onClick={converterTextoComIA} disabled={convertendoIA || !entrada.trim()} className="neu-icon-btn px-4 py-2 rounded-full text-xs font-bold text-violet-700 disabled:opacity-50">
                                {convertendoIA ? 'Convertendo...' : '✨ Converter texto com IA'}
                            </button>
                        )}
                        {!preview ? (
                            <button type="button" onClick={() => analisarJSON(entrada)} disabled={!entrada.trim()} className="neu-pill-accent px-5 py-2 rounded-full text-xs font-bold disabled:opacity-50">
                                Validar e Pré-visualizar
                            </button>
                        ) : (
                            <button type="button" onClick={() => onAplicar(preview.ops)} className="neu-pill-lime px-5 py-2 rounded-full text-xs font-bold">
                                Confirmar e Aplicar Tudo
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    window.ModuloEstudos = ModuloEstudos;
})();
