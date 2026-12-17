(function () {
    const { useState, useEffect, useMemo, useRef } = React;
    const { CB, Icon, NavBtn, DesktopNavBtn, hojeISO } = window;
    const RC = window.RotinaCore;

    function ModuloRotina({ user, temaAtivo = 'padrao', mostrarToast, executar, sair, onAbrirModulo, subAbaInicial }) {
        const uid = user && user.uid;
        const emailLower = ((user && user.email) || '').toLowerCase();
        const membroLogado = RC.MEMBROS_CASA_ROTINA[emailLower] || { id: 'leo', nome: (user && user.displayName) ? user.displayName.split(' ')[0] : 'Você' };
        const escopoPessoal = useMemo(() => (uid ? { escopo: 'pessoal', uid } : 'pessoal'), [uid]);
        const palette = RC.ROTINA_THEMES[temaAtivo] || RC.ROTINA_THEMES.padrao;

        // ==================== ESTADOS DE DADOS ====================
        const [subAba, setSubAba] = useState('hoje'); // hoje | semana | todo | ajustes
        useEffect(() => {
            if (subAbaInicial && subAbaInicial.aba) setSubAba(subAbaInicial.aba);
        }, [subAbaInicial]);
        const [semanaISO, setSemanaISO] = useState(() => RC.inicioSemanaISO(hojeISO()));
        const [diaMobile, setDiaMobile] = useState(() => hojeISO());
        const [filtroCat, setFiltroCat] = useState('todas');
        const [mostrarTodoLateral, setMostrarTodoLateral] = useState(true);
        const [incluirOutroMembroCasa, setIncluirOutroMembroCasa] = useState(false);

        const [agendaEventos, setAgendaEventos] = useState([]);
        const [rotinaConfigDoc, setRotinaConfigDoc] = useState(null);
        const [rotinaTodo, setRotinaTodo] = useState([]);

        // Coleções dos módulos conectados
        const [estudosConfig, setEstudosConfig] = useState(null);
        const [estudosSessoes, setEstudosSessoes] = useState([]);
        const [estudosPlanejamento, setEstudosPlanejamento] = useState([]);
        const [treinosConfig, setTreinosConfig] = useState(null);
        const [treinosRotinas, setTreinosRotinas] = useState([]);
        const [treinosSessoes, setTreinosSessoes] = useState([]);
        const [shoppingList, setShoppingList] = useState([]);
        const [productExpiration, setProductExpiration] = useState([]);
        const [casaTarefas, setCasaTarefas] = useState([]);
        const [financasFixos, setFinancasFixos] = useState([]);
        const [lazerConfig, setLazerConfig] = useState(null);
        const [lazerRoles, setLazerRoles] = useState([]);
        const [lazerMensagensLog, setLazerMensagensLog] = useState([]);

        // Estados de UI / Modais
        const [modalBloco, setModalBloco] = useState(null);
        const [modalDistribuir, setModalDistribuir] = useState(null);
        const [modalRealocar, setModalRealocar] = useState(null);
        const [modalDiaApertado, setModalDiaApertado] = useState(null);
        const [modalMoverDia, setModalMoverDia] = useState(null);
        const [modalVoz, setModalVoz] = useState(false);
        const [dragInfo, setDragInfo] = useState(null);
        const [dropDiaHover, setDropDiaHover] = useState('');

        // To-Do rápido
        const [novoTodoTitulo, setNovoTodoTitulo] = useState('');
        const [novoTodoDuracao, setNovoTodoDuracao] = useState(30);
        const [novoTodoCat, setNovoTodoCat] = useState('tarefa');
        const [novoTodoPrio, setNovoTodoPrio] = useState('media');

        // Áudio / Voz
        const [vozTexto, setVozTexto] = useState('');
        const [vozGravando, setVozGravando] = useState(false);
        const [vozGravandoAudio, setVozGravandoAudio] = useState(false);
        const [vozAudioBlob, setVozAudioBlob] = useState(null);
        const [vozAnalisando, setVozAnalisando] = useState(false);
        const [vozPreview, setVozPreview] = useState(null);
        const [geminiKeyInput, setGeminiKeyInput] = useState(() => localStorage.getItem('gemini_api_key') || '');
        const recognitionRef = useRef(null);
        const mediaRecorderRef = useRef(null);
        const audioChunksRef = useRef([]);

        // ==================== ASSINATURAS FIRESTORE ====================
        useEffect(() => {
            if (!uid) return;
            const falhaSilenciosa = () => {};
            const unsubs = [
                CB.subscribeCollection('agenda_eventos', (d) => setAgendaEventos(d), falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('rotina_config', (docs) => {
                    const doc = docs.find((x) => x.id === 'principal');
                    if (doc) setRotinaConfigDoc(doc);
                }, falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('rotina_todo', (d) => setRotinaTodo(d.sort((a, b) => Number(b.criado_em || 0) - Number(a.criado_em || 0))), falhaSilenciosa, escopoPessoal),

                // Estudos
                CB.subscribeCollection('estudos_config', (docs) => {
                    const d = docs.find((x) => x.id === 'principal');
                    if (d) setEstudosConfig(d);
                }, falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('estudos_sessoes', (d) => setEstudosSessoes(d), falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('estudos_planejamento', (d) => setEstudosPlanejamento(d), falhaSilenciosa, escopoPessoal),

                // Treinos
                CB.subscribeCollection('treinos_config', (docs) => {
                    const d = docs.find((x) => x.id === 'meta');
                    if (d) setTreinosConfig(d);
                }, falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('treinos_rotinas', (d) => setTreinosRotinas(d.sort((a, b) => (a.nome || '').localeCompare(b.nome || ''))), falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('treinos_sessoes', (d) => setTreinosSessoes(d.sort((a, b) => (b.inicio_iso || b.data || '').localeCompare(a.inicio_iso || a.data || ''))), falhaSilenciosa, escopoPessoal),

                // Finanças
                CB.subscribeCollection('financas_fixos', (d) => setFinancasFixos(d), falhaSilenciosa, escopoPessoal),

                // Lazer
                CB.subscribeCollection('lazer_config', (docs) => {
                    const d = docs.find((x) => x.id === 'principal');
                    if (d) setLazerConfig(d);
                }, falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('lazer_roles', (d) => setLazerRoles(d), falhaSilenciosa, escopoPessoal),
                CB.subscribeCollection('lazer_mensagens_log', (d) => setLazerMensagensLog(d), falhaSilenciosa, escopoPessoal),

                // Escopo Casa (Compartilhado)
                CB.subscribeCollection('shopping_list', (d) => setShoppingList(d), falhaSilenciosa),
                CB.subscribeCollection('product_expiration', (d) => setProductExpiration(d), falhaSilenciosa),
                CB.subscribeCollection('casa_tarefas', (d) => setCasaTarefas(d), falhaSilenciosa),
                CB.subscribeCollection('settings', (docs) => {
                    const ia = docs.find((d) => d.id === 'ia');
                    if (ia && ia.gemini_key) {
                        if (!localStorage.getItem('gemini_api_key')) {
                            localStorage.setItem('gemini_api_key', ia.gemini_key);
                        }
                        setGeminiKeyInput((prev) => prev || ia.gemini_key);
                    }
                }, falhaSilenciosa)
            ];
            return () => unsubs.forEach((u) => u && u());
        }, [uid, escopoPessoal]);

        // ==================== MEMOS DERIVADOS ====================
        const hoje = hojeISO();
        const config = useMemo(() => RC.mesclarConfigRotina(rotinaConfigDoc), [rotinaConfigDoc]);
        const diasSemana = useMemo(() => RC.diasDaSemanaISO(semanaISO), [semanaISO]);

        const itensSemana = useMemo(() => RC.montarItensSemana({
            semanaISO,
            agendaEventos,
            treinosSessoes,
            casaTarefas,
            financasFixos,
            lazerRoles,
            membroLogado,
            incluirOutroMembroCasa
        }), [semanaISO, agendaEventos, treinosSessoes, casaTarefas, financasFixos, lazerRoles, membroLogado, incluirOutroMembroCasa]);

        const itensFiltrados = useMemo(() => {
            if (filtroCat === 'todas') return itensSemana;
            return itensSemana.filter((it) => it.categoria === filtroCat);
        }, [itensSemana, filtroCat]);

        const itensHoje = useMemo(() => itensFiltrados.filter((it) => it.data === hoje), [itensFiltrados, hoje]);
        const atrasados = useMemo(() => itensSemana.filter((it) => it.data < hoje && it.status !== 'concluida' && it.status !== 'pulada'), [itensSemana, hoje]);

        const metasAuto = useMemo(() => RC.montarMetasEToDoSemana({
            semanaISO,
            itensSemana,
            estudosConfig,
            estudosSessoes,
            treinosConfig,
            treinosRotinas,
            treinosSessoes,
            shoppingList,
            productExpiration,
            lazerConfig,
            lazerRoles,
            lazerMensagensLog,
            config
        }), [semanaISO, itensSemana, estudosConfig, estudosSessoes, treinosConfig, treinosRotinas, treinosSessoes, shoppingList, productExpiration, lazerConfig, lazerRoles, lazerMensagensLog, config]);

        const capacidade = useMemo(() => RC.calcularCapacidadeSemana(semanaISO, itensSemana, config), [semanaISO, itensSemana, config]);

        const todosDaSemana = useMemo(() => rotinaTodo.filter((t) => !t.semana_iso || t.semana_iso === semanaISO), [rotinaTodo, semanaISO]);
        const todosPendentesQtd = useMemo(() => {
            const manuais = todosDaSemana.filter((t) => t.status === 'pendente').length;
            const auto = metasAuto.reduce((acc, m) => acc + (m.faltamAlocar || 0), 0);
            return manuais + auto;
        }, [todosDaSemana, metasAuto]);

        // ==================== AÇÕES BIDIRECIONAIS ====================
        const concluirItem = async (item) => {
            const ops = [];
            const novoStatus = item.status === 'concluida' ? 'pendente' : 'concluida';

            // 1. Casa (casa_tarefas)
            if (item.origem === 'casa' && item.origem_id) {
                const t = casaTarefas.find((x) => x.id === item.origem_id) || item.casa_ref;
                if (t && novoStatus === 'concluida') {
                    const freq = Math.max(1, Number(t.frequencia_dias) || 7);
                    const proxima = RC.somarDiasISO(hoje, freq);
                    const novoResp = t.responsavel_modo === 'rodizio'
                        ? (membroLogado.id === 'leo' ? 'ana' : 'leo')
                        : t.responsavel_atual;
                    const hist = [{ data: hoje, por: membroLogado.nome }, ...(Array.isArray(t.historico) ? t.historico : [])].slice(0, 5);
                    await executar(async () => {
                        await CB.saveDoc('casa_tarefas', t.id, {
                            ...t,
                            ultima_vez_data: hoje,
                            ultima_vez_por: membroLogado.nome,
                            proxima_data: proxima,
                            adiamentos_ciclo: 0,
                            responsavel_atual: novoResp,
                            historico: hist,
                            atualizado_em: Date.now()
                        });
                        mostrarToast(`"${t.nome}" concluída na Casa! Próxima em ${freq}d.`);
                    }, 'Erro ao concluir tarefa da Casa.');
                }
                return;
            }

            // 2. Finanças (financas_fixos)
            if (item.origem === 'financas' && item.origem_id) {
                const f = financasFixos.find((x) => x.id === item.origem_id) || item.financas_ref;
                const mes = item.mes_ref || hoje.slice(0, 7);
                if (f) {
                    if (!confirm(`Marcar "${f.nome}" como paga em ${mes}?`)) return;
                    const mapa = { ...(f.pagos_meses || {}), [mes]: true };
                    await executar(async () => {
                        await CB.saveDoc('financas_fixos', f.id, { pagos_meses: mapa }, escopoPessoal);
                        mostrarToast(`Conta "${f.nome}" marcada como paga!`);
                    }, 'Erro ao atualizar conta em Finanças.');
                }
                return;
            }

            // 3. Lazer (lazer_roles)
            if (item.origem === 'lazer' && item.origem_id) {
                const r = lazerRoles.find((x) => x.id === item.origem_id) || item.lazer_ref;
                if (r) {
                    await executar(async () => {
                        await CB.saveDoc('lazer_roles', r.id, {
                            ...r,
                            status: novoStatus === 'concluida' ? 'feito' : 'wishlist',
                            data: r.data || hoje,
                            atualizado_em: Date.now()
                        }, escopoPessoal);
                        mostrarToast(novoStatus === 'concluida' ? 'Rolê marcado como feito!' : 'Rolê reaberto.');
                    }, 'Erro ao atualizar rolê.');
                }
                return;
            }

            // 4. Evento virtual de treino real não precisa alterar
            if (item.virtual) {
                mostrarToast('Sessão registrada no módulo Treinos.');
                return;
            }

            // 5. agenda_eventos (+ estudos_planejamento se origem === 'estudos')
            ops.push({
                col: 'agenda_eventos',
                id: item.id,
                escopo: escopoPessoal,
                data: { status: novoStatus, atualizado_em: new Date().toISOString() }
            });
            if (item.origem === 'estudos' && item.origem_id) {
                const sessPlan = estudosPlanejamento.find((p) => p.id === item.origem_id);
                if (sessPlan) {
                    ops.push({
                        col: 'estudos_planejamento',
                        id: sessPlan.id,
                        escopo: escopoPessoal,
                        data: { status: novoStatus, atualizado_em: new Date().toISOString() }
                    });
                }
            }
            await executar(async () => {
                await CB.batchOps(ops, escopoPessoal);
                mostrarToast(novoStatus === 'concluida' ? 'Bloco concluído!' : 'Bloco reaberto.');
            }, 'Erro ao atualizar bloco.');
        };

        const moverItemParaData = async (item, novaData, novoTurno, novaHora, travar = true) => {
            if (!novaData) return;
            if (item.origem === 'casa' && item.origem_id) {
                const t = casaTarefas.find((x) => x.id === item.origem_id) || item.casa_ref;
                if (t) {
                    await executar(async () => {
                        await CB.saveDoc('casa_tarefas', t.id, {
                            ...t,
                            proxima_data: novaData,
                            adiamentos_ciclo: Number(t.adiamentos_ciclo || 0) + 1,
                            atualizado_em: Date.now()
                        });
                        mostrarToast(`"${t.nome}" movida para ${RC.formatarDataCurtaBR(novaData)}.`);
                    }, 'Erro ao mover tarefa da Casa.');
                }
                return;
            }
            if (item.origem === 'lazer' && item.origem_id) {
                const r = lazerRoles.find((x) => x.id === item.origem_id) || item.lazer_ref;
                if (r) {
                    await executar(async () => {
                        await CB.saveDoc('lazer_roles', r.id, { ...r, data: novaData, atualizado_em: Date.now() }, escopoPessoal);
                        mostrarToast(`Rolê movido para ${RC.formatarDataCurtaBR(novaData)}.`);
                    }, 'Erro ao mover rolê.');
                }
                return;
            }
            if (item.virtual) {
                mostrarToast('Este item é sincronizado direto do módulo de origem.');
                return;
            }

            const turnoFinal = novoTurno || item.turno || 'tarde';
            const horaIni = novaHora !== undefined ? novaHora : item.hora_inicio;
            const horaFim = horaIni ? RC.minParaHora(RC.horaParaMin(horaIni) + (Number(item.duracao_min) || 60)) : '';
            const ops = [{
                col: 'agenda_eventos',
                id: item.id,
                escopo: escopoPessoal,
                data: {
                    data: novaData,
                    turno: turnoFinal,
                    hora_inicio: horaIni || '',
                    hora_fim: horaFim,
                    travado: travar,
                    adiamentos: novaData > (item.data || '') ? Number(item.adiamentos || 0) + 1 : Number(item.adiamentos || 0),
                    atualizado_em: new Date().toISOString()
                }
            }];
            if (item.origem === 'estudos' && item.origem_id) {
                const sessPlan = estudosPlanejamento.find((p) => p.id === item.origem_id);
                if (sessPlan) {
                    ops.push({
                        col: 'estudos_planejamento',
                        id: sessPlan.id,
                        escopo: escopoPessoal,
                        data: {
                            data: novaData,
                            hora_inicio: horaIni || sessPlan.hora_inicio || '19:00',
                            hora_fim: horaFim || sessPlan.hora_fim || '20:00',
                            atualizado_em: new Date().toISOString()
                        }
                    });
                }
            }
            await executar(async () => {
                await CB.batchOps(ops, escopoPessoal);
                mostrarToast(`Movido para ${RC.diaSemanaCurto(novaData)} (${RC.formatarDataCurtaBR(novaData)}).`);
            }, 'Erro ao mover bloco.');
        };

        const alternarTravaItem = async (item) => {
            if (item.virtual) return;
            await executar(async () => {
                await CB.saveDoc('agenda_eventos', item.id, {
                    travado: !item.travado,
                    atualizado_em: new Date().toISOString()
                }, escopoPessoal);
                mostrarToast(!item.travado ? 'Horário travado 🔒' : 'Horário destravado 🔓');
            }, 'Erro ao alterar trava.');
        };

        const ajustarDuracaoItem = async (item, deltaMin) => {
            if (item.virtual) return;
            const novaDur = Math.max(15, Math.min(360, (Number(item.duracao_min) || 60) + deltaMin));
            const novaHoraFim = item.hora_inicio ? RC.minParaHora(RC.horaParaMin(item.hora_inicio) + novaDur) : '';
            const ops = [{
                col: 'agenda_eventos',
                id: item.id,
                escopo: escopoPessoal,
                data: { duracao_min: novaDur, hora_fim: novaHoraFim, atualizado_em: new Date().toISOString() }
            }];
            if (item.origem === 'estudos' && item.origem_id) {
                const sessPlan = estudosPlanejamento.find((p) => p.id === item.origem_id);
                if (sessPlan) {
                    ops.push({
                        col: 'estudos_planejamento',
                        id: sessPlan.id,
                        escopo: escopoPessoal,
                        data: { duracao_min: novaDur, hora_fim: novaHoraFim || sessPlan.hora_fim, atualizado_em: new Date().toISOString() }
                    });
                }
            }
            await executar(async () => {
                await CB.batchOps(ops, escopoPessoal);
            }, 'Erro ao ajustar duração.');
        };

        const excluirItem = async (item) => {
            if (item.virtual) {
                mostrarToast('Exclua ou gerencie este item diretamente no módulo de origem.', 'erro');
                return;
            }
            if (!confirm(`Remover "${item.titulo}" da agenda?`)) return;
            const ops = [{ type: 'delete', col: 'agenda_eventos', id: item.id, escopo: escopoPessoal }];
            if (item.origem === 'estudos' && item.origem_id) {
                ops.push({ type: 'delete', col: 'estudos_planejamento', id: item.origem_id, escopo: escopoPessoal });
            }
            await executar(async () => {
                await CB.batchOps(ops, escopoPessoal);
                mostrarToast('Bloco removido.');
            }, 'Erro ao remover bloco.');
        };

        // ==================== CRUD MODAL BLOCO ====================
        const abrirNovoBloco = (dataPadrao) => {
            setModalBloco({
                modo: 'criar',
                id: '',
                titulo: '',
                data: dataPadrao || hoje,
                hora_inicio: '',
                turno: 'tarde',
                duracao_min: 60,
                categoria: 'compromisso',
                fixo: true,
                travado: true,
                prioridade: 'media',
                observacoes: ''
            });
        };

        const abrirEditarBloco = (item) => {
            if (item.virtual) {
                const mod = (RC.CATEGORIAS_ROTINA[item.categoria] || {}).modulo;
                if (mod && onAbrirModulo) onAbrirModulo(mod);
                return;
            }
            setModalBloco({
                modo: 'editar',
                ...item,
                hora_inicio: item.hora_inicio || '',
                observacoes: item.observacoes || ''
            });
        };

        const salvarModalBloco = async (e) => {
            e.preventDefault();
            if (!modalBloco || !modalBloco.titulo.trim()) {
                mostrarToast('Informe o título do bloco.', 'erro');
                return;
            }
            const catMeta = RC.CATEGORIAS_ROTINA[modalBloco.categoria] || RC.CATEGORIAS_ROTINA.tarefa;
            const dur = Math.max(15, Number(modalBloco.duracao_min) || 60);
            const horaIni = (modalBloco.hora_inicio || '').trim();
            const horaFim = horaIni ? RC.minParaHora(RC.horaParaMin(horaIni) + dur) : '';
            const turno = horaIni ? RC.turnoPorHora(horaIni) : (modalBloco.turno || 'tarde');
            const id = modalBloco.modo === 'editar' ? modalBloco.id : `rot_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

            const payload = {
                id,
                titulo: modalBloco.titulo.trim(),
                data: modalBloco.data || hoje,
                hora_inicio: horaIni,
                hora_fim: horaFim,
                duracao_min: dur,
                origem: modalBloco.origem || 'rotina',
                origem_id: modalBloco.origem_id || '',
                categoria: modalBloco.categoria,
                cor: catMeta.cor,
                status: modalBloco.status || 'pendente',
                turno,
                tipo_bloco: modalBloco.fixo ? 'ancora' : 'tarefa',
                fixo: Boolean(modalBloco.fixo),
                travado: Boolean(modalBloco.travado || modalBloco.fixo),
                energia: catMeta.energia,
                contexto: catMeta.contexto,
                prioridade: modalBloco.prioridade || 'media',
                observacoes: modalBloco.observacoes || '',
                atualizado_em: new Date().toISOString()
            };

            const ops = [{ col: 'agenda_eventos', id, data: payload, escopo: escopoPessoal }];
            if (payload.origem === 'estudos' && payload.origem_id) {
                ops.push({
                    col: 'estudos_planejamento',
                    id: payload.origem_id,
                    escopo: escopoPessoal,
                    data: {
                        data: payload.data,
                        hora_inicio: payload.hora_inicio || '19:00',
                        hora_fim: payload.hora_fim || '20:00',
                        duracao_min: payload.duracao_min,
                        atualizado_em: payload.atualizado_em
                    }
                });
            }

            await executar(async () => {
                await CB.batchOps(ops, escopoPessoal);
                setModalBloco(null);
                mostrarToast(modalBloco.modo === 'editar' ? 'Bloco atualizado!' : 'Bloco adicionado à Rotina!');
            }, 'Erro ao salvar bloco.');
        };

        // ==================== TO-DO DA SEMANA ====================
        const adicionarTodoManual = async (e) => {
            e.preventDefault();
            if (!novoTodoTitulo.trim()) return;
            const id = `todo_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
            const catMeta = RC.CATEGORIAS_ROTINA[novoTodoCat] || RC.CATEGORIAS_ROTINA.tarefa;
            await executar(async () => {
                await CB.saveDoc('rotina_todo', id, {
                    id,
                    titulo: novoTodoTitulo.trim(),
                    semana_iso: semanaISO,
                    duracao_min: Number(novoTodoDuracao) || 30,
                    prioridade: novoTodoPrio,
                    energia: catMeta.energia,
                    contexto: catMeta.contexto,
                    categoria: novoTodoCat,
                    status: 'pendente',
                    evento_id: '',
                    criado_em: Date.now()
                }, escopoPessoal);
                setNovoTodoTitulo('');
                mostrarToast('Adicionado à To-Do da semana!');
            }, 'Erro ao adicionar tarefa.');
        };

        const alternarTodoStatus = async (todo) => {
            const novo = todo.status === 'concluida' ? 'pendente' : 'concluida';
            await executar(() => CB.saveDoc('rotina_todo', todo.id, { status: novo }, escopoPessoal), 'Erro ao atualizar To-Do.');
        };

        const excluirTodo = async (todo) => {
            await executar(() => CB.removeDoc('rotina_todo', todo.id, escopoPessoal), 'Erro ao remover To-Do.');
        };

        const agendarTodoNoDia = async (todo, dataAlvo) => {
            const slot = RC.encontrarHorarioTurnoDia ? null : null;
            const catMeta = RC.CATEGORIAS_ROTINA[todo.categoria] || RC.CATEGORIAS_ROTINA.tarefa;
            const evId = `rot_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
            const dur = Number(todo.duracao_min) || 30;
            const prefTurno = config.preferencias_modulo?.[todo.categoria]?.turno || 'tarde';
            const horaIni = (RC.TURNOS_ROTINA.find((t) => t.id === prefTurno) || RC.TURNOS_ROTINA[1]).horaPadrao;
            const ops = [
                {
                    col: 'agenda_eventos',
                    id: evId,
                    escopo: escopoPessoal,
                    data: {
                        id: evId,
                        titulo: todo.titulo,
                        data: dataAlvo,
                        hora_inicio: horaIni,
                        hora_fim: RC.minParaHora(RC.horaParaMin(horaIni) + dur),
                        duracao_min: dur,
                        origem: 'rotina',
                        origem_id: todo.id,
                        categoria: todo.categoria || 'tarefa',
                        cor: catMeta.cor,
                        status: 'pendente',
                        turno: prefTurno,
                        tipo_bloco: 'tarefa',
                        fixo: false,
                        travado: true,
                        energia: todo.energia || catMeta.energia,
                        contexto: todo.contexto || catMeta.contexto,
                        prioridade: todo.prioridade || 'media',
                        atualizado_em: new Date().toISOString()
                    }
                },
                {
                    col: 'rotina_todo',
                    id: todo.id,
                    escopo: escopoPessoal,
                    data: { status: 'alocada', evento_id: evId }
                }
            ];
            await executar(async () => {
                await CB.batchOps(ops, escopoPessoal);
                mostrarToast(`"${todo.titulo}" encaixada em ${RC.diaSemanaCurto(dataAlvo)}!`);
            }, 'Erro ao agendar To-Do.');
        };

        // ==================== MOTOR DE DISTRIBUIÇÃO & REALOCAÇÃO ====================
        const abrirDistribuicaoSemana = () => {
            const res = RC.distribuirSemanaInteligente({
                semanaISO,
                itensExistentes: itensSemana,
                metasAuto,
                todosManuais: todosDaSemana,
                config
            });
            setModalDistribuir({
                ...res,
                selecionados: res.propostas.reduce((acc, p) => ({ ...acc, [p.id]: true }), {})
            });
        };

        const confirmarDistribuicaoSemana = async () => {
            if (!modalDistribuir) return;
            const ops = [];
            modalDistribuir.propostas.forEach((p) => {
                if (!modalDistribuir.selecionados[p.id]) return;
                const { todoId, ...eventoLimpo } = p;
                ops.push({ col: 'agenda_eventos', id: p.id, data: eventoLimpo, escopo: escopoPessoal });
                if (todoId) {
                    ops.push({ col: 'rotina_todo', id: todoId, data: { status: 'alocada', evento_id: p.id }, escopo: escopoPessoal });
                }
            });
            if (ops.length === 0) {
                setModalDistribuir(null);
                return;
            }
            await executar(async () => {
                await CB.batchOps(ops, escopoPessoal);
                setModalDistribuir(null);
                mostrarToast('Semana distribuída com sucesso!');
            }, 'Erro ao gravar distribuição.');
        };

        const abrirRealocacaoPendencias = () => {
            const lista = RC.proporRealocacaoPendencias({
                atrasados,
                semanaISO,
                itensSemana,
                config
            });
            setModalRealocar(lista.map((p) => ({ ...p, ativo: true })));
        };

        const confirmarRealocacao = async () => {
            if (!modalRealocar) return;
            const ops = [];
            for (const p of modalRealocar) {
                if (!p.ativo) continue;
                const it = p.item;
                if (it.origem === 'casa' && it.origem_id) {
                    const t = casaTarefas.find((x) => x.id === it.origem_id) || it.casa_ref;
                    if (t) {
                        ops.push({
                            col: 'casa_tarefas',
                            id: t.id,
                            data: {
                                ...t,
                                proxima_data: p.acao === 'pular' ? RC.somarDiasISO(hoje, Number(t.frequencia_dias || 7)) : p.novaData,
                                adiamentos_ciclo: Number(t.adiamentos_ciclo || 0) + 1,
                                atualizado_em: Date.now()
                            }
                        });
                    }
                    continue;
                }
                if (it.virtual) continue;

                if (p.acao === 'pular') {
                    ops.push({ col: 'agenda_eventos', id: it.id, escopo: escopoPessoal, data: { status: 'pulada', atualizado_em: new Date().toISOString() } });
                } else if (p.acao === 'fatiar' && p.segundaData) {
                    const dur = p.duracaoFatia || 45;
                    ops.push({
                        col: 'agenda_eventos',
                        id: it.id,
                        escopo: escopoPessoal,
                        data: {
                            data: p.novaData,
                            turno: p.novoTurno || 'noite',
                            hora_inicio: p.novaHora || '',
                            hora_fim: p.novaHora ? RC.minParaHora(RC.horaParaMin(p.novaHora) + dur) : '',
                            duracao_min: dur,
                            titulo: `${it.titulo} (1/2)`,
                            adiamentos: Number(it.adiamentos || 0) + 1,
                            atualizado_em: new Date().toISOString()
                        }
                    });
                    const id2 = `rot_fatia_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
                    ops.push({
                        col: 'agenda_eventos',
                        id: id2,
                        escopo: escopoPessoal,
                        data: {
                            ...it,
                            id: id2,
                            titulo: `${it.titulo} (2/2)`,
                            data: p.segundaData,
                            hora_inicio: p.segundaHora || '',
                            hora_fim: p.segundaHora ? RC.minParaHora(RC.horaParaMin(p.segundaHora) + dur) : '',
                            duracao_min: dur,
                            origem_id: '',
                            atualizado_em: new Date().toISOString()
                        }
                    });
                } else {
                    const hIni = p.novaHora || it.hora_inicio || '';
                    const hFim = hIni ? RC.minParaHora(RC.horaParaMin(hIni) + (Number(it.duracao_min) || 60)) : '';
                    ops.push({
                        col: 'agenda_eventos',
                        id: it.id,
                        escopo: escopoPessoal,
                        data: {
                            data: p.novaData,
                            turno: p.novoTurno || it.turno || 'tarde',
                            hora_inicio: hIni,
                            hora_fim: hFim,
                            adiamentos: Number(it.adiamentos || 0) + 1,
                            atualizado_em: new Date().toISOString()
                        }
                    });
                    if (it.origem === 'estudos' && it.origem_id) {
                        const sessPlan = estudosPlanejamento.find((x) => x.id === it.origem_id);
                        if (sessPlan) {
                            ops.push({
                                col: 'estudos_planejamento',
                                id: sessPlan.id,
                                escopo: escopoPessoal,
                                data: { data: p.novaData, hora_inicio: hIni || sessPlan.hora_inicio, hora_fim: hFim || sessPlan.hora_fim, atualizado_em: new Date().toISOString() }
                            });
                        }
                    }
                }
            }

            if (ops.length === 0) {
                setModalRealocar(null);
                return;
            }
            await executar(async () => {
                await CB.batchOps(ops);
                setModalRealocar(null);
                mostrarToast('Pendências realocadas!');
            }, 'Erro ao realocar pendências.');
        };

        const abrirModoDiaApertado = () => {
            const plano = RC.gerarPlanoDiaApertado({ dataISO: hoje, semanaISO, itensSemana, config });
            setModalDiaApertado(plano);
        };

        const confirmarDiaApertado = async () => {
            if (!modalDiaApertado) return;
            const ops = [];
            modalDiaApertado.realocados.forEach((r) => {
                if (r.item.origem === 'casa' && r.item.origem_id) {
                    const t = casaTarefas.find((x) => x.id === r.item.origem_id) || r.item.casa_ref;
                    if (t) {
                        ops.push({ col: 'casa_tarefas', id: t.id, data: { ...t, proxima_data: r.novaData, adiamentos_ciclo: Number(t.adiamentos_ciclo || 0) + 1, atualizado_em: Date.now() } });
                    }
                } else if (!r.item.virtual) {
                    const hFim = r.novaHora ? RC.minParaHora(RC.horaParaMin(r.novaHora) + (Number(r.item.duracao_min) || 60)) : '';
                    ops.push({
                        col: 'agenda_eventos',
                        id: r.item.id,
                        escopo: escopoPessoal,
                        data: { data: r.novaData, turno: r.novoTurno, hora_inicio: r.novaHora || '', hora_fim: hFim, adiamentos: Number(r.item.adiamentos || 0) + 1, atualizado_em: new Date().toISOString() }
                    });
                }
            });
            if (ops.length === 0) {
                setModalDiaApertado(null);
                return;
            }
            await executar(async () => {
                await CB.batchOps(ops);
                setModalDiaApertado(null);
                mostrarToast(`${ops.length} item(ns) movidos para aliviar hoje!`);
            }, 'Erro ao aplicar Modo Dia Apertado.');
        };

        // ==================== AJUSTES & SEMANA MODELO ====================
        const salvarConfigRotina = async (novoCfg, msg = 'Configurações salvas!') => {
            setRotinaConfigDoc(novoCfg);
            await executar(async () => {
                await CB.saveDoc('rotina_config', 'principal', novoCfg, escopoPessoal);
                if (msg) mostrarToast(msg);
            }, 'Erro ao salvar ajustes da Rotina.');
        };

        const salvarSemanaComoModelo = async () => {
            const modelo = itensSemana
                .filter((it) => !it.virtual && it.status !== 'pulada')
                .map((it) => {
                    const dow = (RC.parseISO(it.data)?.getDay()) ?? 1;
                    return {
                        dow,
                        titulo: it.titulo,
                        hora_inicio: it.hora_inicio || '',
                        duracao_min: Number(it.duracao_min) || 60,
                        categoria: it.categoria || 'tarefa',
                        turno: it.turno || 'tarde',
                        fixo: Boolean(it.fixo),
                        energia: it.energia || 'media',
                        contexto: it.contexto || 'casa',
                        prioridade: it.prioridade || 'media'
                    };
                });
            await salvarConfigRotina({ ...config, semana_modelo: modelo }, `Semana modelo salva (${modelo.length} blocos)!`);
        };

        const aplicarSemanaModelo = async () => {
            if (!config.semana_modelo || config.semana_modelo.length === 0) {
                mostrarToast('Salve uma semana como modelo primeiro.', 'erro');
                return;
            }
            const ops = config.semana_modelo.map((m, idx) => {
                const offset = m.dow === 0 ? 6 : m.dow - 1;
                const dataAlvo = diasSemana[offset] || diasSemana[0];
                const id = `rot_mod_${Date.now()}_${idx}`;
                const catMeta = RC.CATEGORIAS_ROTINA[m.categoria] || RC.CATEGORIAS_ROTINA.tarefa;
                const hFim = m.hora_inicio ? RC.minParaHora(RC.horaParaMin(m.hora_inicio) + (Number(m.duracao_min) || 60)) : '';
                return {
                    col: 'agenda_eventos',
                    id,
                    escopo: escopoPessoal,
                    data: {
                        id,
                        titulo: m.titulo,
                        data: dataAlvo,
                        hora_inicio: m.hora_inicio || '',
                        hora_fim: hFim,
                        duracao_min: Number(m.duracao_min) || 60,
                        origem: 'rotina',
                        origem_id: '',
                        categoria: m.categoria || 'tarefa',
                        cor: catMeta.cor,
                        status: 'pendente',
                        turno: m.turno || 'tarde',
                        tipo_bloco: m.fixo ? 'ancora' : 'tarefa',
                        fixo: Boolean(m.fixo),
                        travado: Boolean(m.fixo),
                        energia: m.energia || catMeta.energia,
                        contexto: m.contexto || catMeta.contexto,
                        prioridade: m.prioridade || 'media',
                        atualizado_em: new Date().toISOString()
                    }
                };
            });
            await executar(async () => {
                await CB.batchOps(ops, escopoPessoal);
                mostrarToast(`${ops.length} blocos do modelo aplicados nesta semana!`);
            }, 'Erro ao aplicar semana modelo.');
        };

        // ==================== ÁUDIO / VOZ ====================
        const alternarDitadoVoz = () => {
            if (vozGravando) {
                if (recognitionRef.current) {
                    try { recognitionRef.current.stop(); } catch (e) {}
                    recognitionRef.current = null;
                }
                setVozGravando(false);
                return;
            }
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SpeechRecognition) {
                mostrarToast('Ditado ao vivo indisponível neste navegador — use Gravar Áudio ou digite.', 'erro');
                return;
            }
            const rec = new SpeechRecognition();
            rec.lang = 'pt-BR';
            rec.interimResults = false;
            rec.continuous = true;
            rec.onresult = (event) => {
                let txt = '';
                for (let i = event.resultIndex; i < event.results.length; i++) {
                    if (event.results[i].isFinal) txt += event.results[i][0].transcript;
                }
                if (txt) setVozTexto((prev) => (prev ? `${prev} ${txt.trim()}` : txt.trim()));
            };
            rec.onerror = (event) => {
                if (event.error !== 'aborted') mostrarToast('Erro no microfone: ' + event.error, 'erro');
                setVozGravando(false);
                recognitionRef.current = null;
            };
            rec.onend = () => {
                setVozGravando(false);
                recognitionRef.current = null;
            };
            recognitionRef.current = rec;
            rec.start();
            setVozGravando(true);
        };

        const alternarGravacaoAudio = async () => {
            if (vozGravandoAudio) {
                if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
                    mediaRecorderRef.current.stop();
                }
                setVozGravandoAudio(false);
                return;
            }
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                mostrarToast('Gravação de áudio não suportada neste navegador.', 'erro');
                return;
            }
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                const recorder = new MediaRecorder(stream);
                audioChunksRef.current = [];
                recorder.ondataavailable = (e) => {
                    if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data);
                };
                recorder.onstop = () => {
                    stream.getTracks().forEach((t) => t.stop());
                    const mime = recorder.mimeType || 'audio/webm';
                    const blob = new Blob(audioChunksRef.current, { type: mime });
                    setVozAudioBlob(blob);
                };
                mediaRecorderRef.current = recorder;
                recorder.start();
                setVozGravandoAudio(true);
            } catch (err) {
                mostrarToast('Permissão de microfone negada ou indisponível.', 'erro');
            }
        };

        const blobParaBase64 = (blob) => new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                const res = String(reader.result || '');
                const b64 = res.includes(',') ? res.split(',')[1] : res;
                resolve(b64);
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });

        const salvarChaveGeminiRapida = async (chave) => {
            const limpa = (chave || '').trim();
            setGeminiKeyInput(limpa);
            localStorage.setItem('gemini_api_key', limpa);
            try { await CB.saveDoc('settings', 'ia', { gemini_key: limpa }); } catch (e) {}
            mostrarToast('Chave Gemini salva!');
        };

        const analisarComandoVoz = async () => {
            const apiKey = (geminiKeyInput || localStorage.getItem('gemini_api_key') || '').trim();
            if (!vozTexto.trim() && !vozAudioBlob) {
                mostrarToast('Fale, grave um áudio ou digite o comando primeiro.', 'erro');
                return;
            }
            if (vozAudioBlob && !apiKey) {
                mostrarToast('Para interpretar áudio gravado diretamente, informe a chave Gemini ou use o ditado por texto.', 'erro');
                return;
            }
            setVozAnalisando(true);
            try {
                let resultado = null;
                if (apiKey) {
                    const audioBase64 = vozAudioBlob ? await blobParaBase64(vozAudioBlob) : null;
                    resultado = await RC.interpretarComandoVozIA({
                        texto: vozTexto,
                        audioBase64,
                        audioMime: vozAudioBlob ? (vozAudioBlob.type || 'audio/webm') : null,
                        apiKey,
                        ctx: { hoje, semanaISO, itensSemana, todosManuais: todosDaSemana }
                    });
                } else {
                    resultado = RC.interpretarComandoVozLocal(vozTexto, { hoje, semanaISO, itensSemana, todosManuais: todosDaSemana });
                }
                const acoes = Array.isArray(resultado?.acoes) ? resultado.acoes : [];
                if (acoes.length === 0) {
                    mostrarToast('Não consegui identificar ações nesse comando. Tente reformular.', 'erro');
                } else {
                    setVozPreview({
                        resumo: resultado.resumo || `${acoes.length} ação(ões) identificada(s)`,
                        acoes: acoes.map((a, idx) => ({ ...a, _idx: idx, ativo: true }))
                    });
                }
            } catch (err) {
                console.error(err);
                mostrarToast(err.message || 'Erro ao interpretar comando.', 'erro');
            } finally {
                setVozAnalisando(false);
            }
        };

        const aplicarAcoesVoz = async () => {
            if (!vozPreview) return;
            const ativas = vozPreview.acoes.filter((a) => a.ativo);
            if (ativas.length === 0) { setVozPreview(null); return; }

            let abriuFluxoEspecial = false;
            for (const ac of ativas) {
                if (ac.tipo === 'realocar_atrasos') {
                    setModalVoz(false); setVozPreview(null);
                    abrirRealocacaoPendencias();
                    abriuFluxoEspecial = true;
                } else if (ac.tipo === 'modo_dia_apertado') {
                    setModalVoz(false); setVozPreview(null);
                    abrirModoDiaApertado();
                    abriuFluxoEspecial = true;
                } else if (ac.tipo === 'distribuir_semana') {
                    setModalVoz(false); setVozPreview(null);
                    abrirDistribuicaoSemana();
                    abriuFluxoEspecial = true;
                }
            }
            if (abriuFluxoEspecial && ativas.every((a) => ['realocar_atrasos', 'modo_dia_apertado', 'distribuir_semana'].includes(a.tipo))) {
                return;
            }

            const ops = [];
            for (const ac of ativas) {
                if (ac.tipo === 'criar_evento') {
                    const cat = RC.CATEGORIAS_ROTINA[ac.categoria] ? ac.categoria : 'tarefa';
                    const catMeta = RC.CATEGORIAS_ROTINA[cat];
                    const dur = Math.max(15, Number(ac.duracao_min) || catMeta.duracao || 60);
                    const hIni = ac.hora_inicio || '';
                    const hFim = hIni ? RC.minParaHora(RC.horaParaMin(hIni) + dur) : '';
                    const id = `rot_voz_${Date.now()}_${ac._idx}`;
                    ops.push({
                        col: 'agenda_eventos',
                        id,
                        escopo: escopoPessoal,
                        data: {
                            id,
                            titulo: ac.titulo || 'Novo bloco',
                            data: ac.data || hoje,
                            hora_inicio: hIni,
                            hora_fim: hFim,
                            duracao_min: dur,
                            origem: 'rotina',
                            origem_id: '',
                            categoria: cat,
                            cor: catMeta.cor,
                            status: 'pendente',
                            turno: ac.turno || (hIni ? RC.turnoPorHora(hIni) : 'tarde'),
                            tipo_bloco: ac.fixo ? 'ancora' : 'tarefa',
                            fixo: Boolean(ac.fixo),
                            travado: Boolean(ac.fixo || hIni),
                            energia: catMeta.energia,
                            contexto: catMeta.contexto,
                            prioridade: ac.prioridade || 'media',
                            atualizado_em: new Date().toISOString()
                        }
                    });
                } else if (ac.tipo === 'mover_evento' && ac.evento_id) {
                    const alvo = itensSemana.find((it) => it.id === ac.evento_id);
                    if (alvo) await moverItemParaData(alvo, ac.nova_data || hoje, ac.novo_turno, ac.nova_hora, true);
                } else if (ac.tipo === 'concluir_evento' && ac.evento_id) {
                    const alvo = itensSemana.find((it) => it.id === ac.evento_id);
                    if (alvo && alvo.status !== 'concluida') await concluirItem(alvo);
                } else if (ac.tipo === 'excluir_evento' && ac.evento_id) {
                    const alvo = itensSemana.find((it) => it.id === ac.evento_id);
                    if (alvo && !alvo.virtual) {
                        ops.push({ type: 'delete', col: 'agenda_eventos', id: alvo.id, escopo: escopoPessoal });
                    }
                } else if (ac.tipo === 'adicionar_todo') {
                    const cat = RC.CATEGORIAS_ROTINA[ac.categoria] ? ac.categoria : 'tarefa';
                    const catMeta = RC.CATEGORIAS_ROTINA[cat];
                    const id = `todo_voz_${Date.now()}_${ac._idx}`;
                    ops.push({
                        col: 'rotina_todo',
                        id,
                        escopo: escopoPessoal,
                        data: {
                            id,
                            titulo: ac.titulo || 'Tarefa da semana',
                            semana_iso: semanaISO,
                            duracao_min: Number(ac.duracao_min) || 30,
                            prioridade: ac.prioridade || 'media',
                            energia: catMeta.energia,
                            contexto: catMeta.contexto,
                            categoria: cat,
                            status: 'pendente',
                            criado_em: Date.now()
                        }
                    });
                } else if (ac.tipo === 'concluir_todo' && ac.todo_id) {
                    ops.push({ col: 'rotina_todo', id: ac.todo_id, escopo: escopoPessoal, data: { status: 'concluida' } });
                }
            }

            if (ops.length > 0) {
                await executar(() => CB.batchOps(ops, escopoPessoal), 'Erro ao aplicar alterações por voz.');
            }
            setVozTexto('');
            setVozAudioBlob(null);
            setVozPreview(null);
            setModalVoz(false);
            mostrarToast('Alterações aplicadas na Rotina!');
        };

        // ==================== SUB-COMPONENTES DE UI ====================
        const renderCardBloco = (item, compacto = false) => {
            const catMeta = RC.CATEGORIAS_ROTINA[item.categoria] || RC.CATEGORIAS_ROTINA.tarefa;
            const cor = RC.corCategoria(item.categoria, temaAtivo);
            const feito = item.status === 'concluida';
            const atrasado = !feito && item.data < hoje;

            return (
                <div
                    key={item.id}
                    draggable={!item.virtual}
                    onDragStart={(e) => {
                        if (item.virtual) return;
                        setDragInfo({ tipo: 'evento', item });
                        try { e.dataTransfer.setData('text/plain', item.id); } catch (err) {}
                    }}
                    onDragEnd={() => { setDragInfo(null); setDropDiaHover(''); }}
                    className={`rotina-card-alt p-2.5 sm:p-3 transition ${feito ? 'opacity-60' : ''} ${!item.virtual ? 'cursor-grab active:cursor-grabbing' : ''}`}
                    style={{ borderLeft: `5px solid ${cor}` }}
                >
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                <span className="rotina-badge inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold" style={{ background: palette.chipBg, color: palette.chipInk }}>
                                    <Icon name={catMeta.icone} className="w-3 h-3" />
                                    <span>{catMeta.label}</span>
                                </span>
                                {item.hora_inicio ? (
                                    <span className="text-[11px] font-mono font-bold" style={{ color: palette.ink }}>
                                        {item.hora_inicio}
                                    </span>
                                ) : (
                                    <span className="text-[10px] font-semibold" style={{ color: palette.muted }}>
                                        ~{RC.formatarDuracao(item.duracao_min)}
                                    </span>
                                )}
                                {item.fixo && <span className="text-[10px]" title="Compromisso fixo">📌</span>}
                                {item.travado && !item.fixo && <Icon name="lock" className="w-3 h-3 opacity-70" />}
                                {item.compartilhado && (
                                    <span className="rotina-badge px-1.5 py-0.5 text-[9px] font-bold" style={{ background: palette.secondary, color: palette.secondaryInk }}>
                                        Casa • {item.responsavel_nome}
                                    </span>
                                )}
                                {atrasado && (
                                    <span className="rotina-badge px-1.5 py-0.5 text-[9px] font-bold" style={{ background: palette.danger, color: palette.dangerInk }}>
                                        Atrasado
                                    </span>
                                )}
                            </div>
                            <p className={`text-xs sm:text-sm font-bold leading-snug ${feito ? 'line-through' : ''}`}>
                                {item.titulo}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => concluirItem(item)}
                            className="rotina-btn w-7 h-7 flex items-center justify-center shrink-0"
                            style={{ background: feito ? palette.ok : palette.chipBg, color: feito ? palette.okInk : palette.chipInk }}
                            title={feito ? 'Reabrir' : 'Concluir'}
                        >
                            <Icon name="check" className="w-3.5 h-3.5" />
                        </button>
                    </div>

                    {!compacto && (
                        <div className="flex flex-wrap items-center justify-between gap-1.5 mt-2 pt-2 border-t border-black/10">
                            <div className="flex items-center gap-1">
                                {!item.virtual && (
                                    <>
                                        <button type="button" onClick={() => ajustarDuracaoItem(item, -15)} className="rotina-chip px-1.5 py-0.5 text-[10px] font-bold" style={{ background: palette.chipBg, color: palette.chipInk }}>-15m</button>
                                        <button type="button" onClick={() => ajustarDuracaoItem(item, 15)} className="rotina-chip px-1.5 py-0.5 text-[10px] font-bold" style={{ background: palette.chipBg, color: palette.chipInk }}>+15m</button>
                                        <button type="button" onClick={() => alternarTravaItem(item)} className="rotina-chip px-1.5 py-0.5 text-[10px] font-bold" style={{ background: palette.chipBg, color: palette.chipInk }} title="Travar/Destravar">
                                            <Icon name={item.travado ? 'lock' : 'unlock'} className="w-3 h-3" />
                                        </button>
                                    </>
                                )}
                                <button type="button" onClick={() => setModalMoverDia(item)} className="rotina-chip px-1.5 py-0.5 text-[10px] font-bold flex items-center gap-1" style={{ background: palette.chipBg, color: palette.chipInk }}>
                                    <Icon name="arrow-right" className="w-3 h-3" />
                                    <span>Mover</span>
                                </button>
                            </div>
                            <div className="flex items-center gap-1">
                                {catMeta.modulo && onAbrirModulo && (
                                    <button type="button" onClick={() => onAbrirModulo(catMeta.modulo)} className="rotina-chip px-2 py-0.5 text-[10px] font-bold" style={{ background: palette.accent, color: palette.accentInk }}>
                                        Abrir {catMeta.label}
                                    </button>
                                )}
                                {!item.virtual && (
                                    <>
                                        <button type="button" onClick={() => abrirEditarBloco(item)} className="rotina-chip px-1.5 py-0.5 text-[10px]" style={{ background: palette.chipBg, color: palette.chipInk }}>
                                            <Icon name="edit" className="w-3 h-3" />
                                        </button>
                                        <button type="button" onClick={() => excluirItem(item)} className="rotina-chip px-1.5 py-0.5 text-[10px]" style={{ background: palette.danger, color: palette.dangerInk }}>
                                            <Icon name="trash-2" className="w-3 h-3" />
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    )}

                    {compacto && (
                        <div className="flex items-center justify-between gap-1 mt-1.5">
                            <button type="button" onClick={() => setModalMoverDia(item)} className="text-[10px] font-bold underline opacity-75 hover:opacity-100">Mover</button>
                            {!item.virtual ? (
                                <button type="button" onClick={() => abrirEditarBloco(item)} className="text-[10px] font-bold underline opacity-75 hover:opacity-100">Editar</button>
                            ) : (catMeta.modulo && onAbrirModulo && (
                                <button type="button" onClick={() => onAbrirModulo(catMeta.modulo)} className="text-[10px] font-bold underline opacity-75 hover:opacity-100">Abrir</button>
                            ))}
                        </div>
                    )}
                </div>
            );
        };

        const renderPainelTodo = () => (
            <div className="space-y-4">
                <form onSubmit={adicionarTodoManual} className="rotina-card p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                        <h3 className="rotina-title text-sm font-bold flex items-center gap-1.5">
                            <Icon name="list-checks" className="w-4 h-4" />
                            <span>To-Do da Semana</span>
                        </h3>
                        <button
                            type="button"
                            onClick={abrirDistribuicaoSemana}
                            className="rotina-btn px-2.5 py-1 text-[11px] font-bold flex items-center gap-1"
                            style={{ background: palette.accent, color: palette.accentInk }}
                        >
                            <Icon name="wand-2" className="w-3.5 h-3.5" />
                            <span>Encaixar Tudo</span>
                        </button>
                    </div>
                    <input
                        type="text"
                        value={novoTodoTitulo}
                        onChange={(e) => setNovoTodoTitulo(e.target.value)}
                        placeholder="Adicionar tarefa da semana..."
                        className="w-full px-3 py-2 text-xs rounded-xl"
                    />
                    <div className="flex flex-wrap items-center gap-1.5">
                        {[15, 30, 60, 90].map((d) => (
                            <button
                                key={d}
                                type="button"
                                onClick={() => setNovoTodoDuracao(d)}
                                className="rotina-chip px-2 py-0.5 text-[10px] font-bold"
                                style={novoTodoDuracao === d ? { background: palette.accent, color: palette.accentInk } : { background: palette.chipBg, color: palette.chipInk }}
                            >
                                {RC.formatarDuracao(d)}
                            </button>
                        ))}
                        <select value={novoTodoCat} onChange={(e) => setNovoTodoCat(e.target.value)} className="px-2 py-1 text-[10px] rounded-lg">
                            {Object.values(RC.CATEGORIAS_ROTINA).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                        </select>
                        <select value={novoTodoPrio} onChange={(e) => setNovoTodoPrio(e.target.value)} className="px-2 py-1 text-[10px] rounded-lg">
                            <option value="alta">Alta</option>
                            <option value="media">Média</option>
                            <option value="baixa">Baixa</option>
                        </select>
                        <button type="submit" className="rotina-btn ml-auto px-3 py-1 text-[11px] font-bold" style={{ background: palette.ok, color: palette.okInk }}>
                            + Add
                        </button>
                    </div>
                </form>

                {/* Metas & Gatilhos Automáticos dos Módulos */}
                <div className="rotina-card p-3.5 space-y-2.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider opacity-75">Metas & Gatilhos dos Módulos</h4>
                    {metasAuto.map((m) => {
                        const catMeta = RC.CATEGORIAS_ROTINA[m.categoria] || RC.CATEGORIAS_ROTINA.tarefa;
                        const pct = m.progressoMeta > 0 ? Math.min(100, Math.round((m.progressoAlocado / m.progressoMeta) * 100)) : 0;
                        return (
                            <div key={m.id} className="rotina-card-alt p-2.5 space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="flex items-center gap-1.5 text-xs font-bold min-w-0">
                                        <Icon name={catMeta.icone} className="w-3.5 h-3.5 shrink-0" />
                                        <span className="truncate">{m.titulo}</span>
                                    </span>
                                    {onAbrirModulo && (
                                        <button type="button" onClick={() => onAbrirModulo(m.modulo)} className="text-[10px] font-bold underline shrink-0">
                                            Abrir
                                        </button>
                                    )}
                                </div>
                                <div className="rotina-bar-track w-full overflow-hidden">
                                    <div className="rotina-bar-fill h-full" style={{ width: `${pct}%`, background: RC.corCategoria(m.categoria, temaAtivo) }} />
                                </div>
                                {m.faltamAlocar > 0 && (
                                    <p className="text-[10px] font-semibold" style={{ color: palette.muted }}>
                                        Falta encaixar: {m.faltamAlocar}x ({RC.formatarDuracao(m.duracao_min)})
                                    </p>
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* Tarefas Manuais da Semana */}
                <div className="rotina-card p-3.5 space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider opacity-75">Tarefas Manuais ({todosDaSemana.length})</h4>
                    {todosDaSemana.length === 0 ? (
                        <p className="text-xs opacity-60">Nenhuma tarefa solta na To-Do desta semana.</p>
                    ) : (
                        <div className="space-y-2">
                            {todosDaSemana.map((t) => {
                                const feito = t.status === 'concluida';
                                const alocada = t.status === 'alocada';
                                return (
                                    <div
                                        key={t.id}
                                        draggable={t.status === 'pendente'}
                                        onDragStart={() => setDragInfo({ tipo: 'todo', todo: t })}
                                        onDragEnd={() => { setDragInfo(null); setDropDiaHover(''); }}
                                        className={`rotina-card-alt p-2.5 flex items-center justify-between gap-2 ${t.status === 'pendente' ? 'cursor-grab' : 'opacity-70'}`}
                                    >
                                        <div className="min-w-0 flex-1">
                                            <p className={`text-xs font-bold truncate ${feito ? 'line-through' : ''}`}>{t.titulo}</p>
                                            <p className="text-[10px]" style={{ color: palette.muted }}>
                                                {RC.formatarDuracao(t.duracao_min)} • {(RC.CATEGORIAS_ROTINA[t.categoria] || {}).label || 'Tarefa'} {alocada ? '• Na grade' : ''}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-1 shrink-0">
                                            {t.status === 'pendente' && (
                                                <button type="button" onClick={() => agendarTodoNoDia(t, hoje)} className="rotina-chip px-2 py-0.5 text-[10px] font-bold" style={{ background: palette.secondary, color: palette.secondaryInk }} title="Colocar Hoje">
                                                    Hoje
                                                </button>
                                            )}
                                            <button type="button" onClick={() => alternarTodoStatus(t)} className="rotina-chip p-1" style={{ background: feito ? palette.ok : palette.chipBg, color: feito ? palette.okInk : palette.chipInk }}>
                                                <Icon name="check" className="w-3 h-3" />
                                            </button>
                                            <button type="button" onClick={() => excluirTodo(t)} className="rotina-chip p-1" style={{ background: palette.danger, color: palette.dangerInk }}>
                                                <Icon name="trash-2" className="w-3 h-3" />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        );

        // ==================== RENDER PRINCIPAL ====================
        const concluidosHoje = itensHoje.filter((i) => i.status === 'concluida').length;
        const minOcupadosHoje = itensHoje.filter((i) => i.status !== 'pulada').reduce((a, i) => a + (Number(i.duracao_min) || 30), 0);
        const capHoje = capacidade.porDia[hoje] || { capacidadeMin: 240, livreMin: 240 };

        return (
            <div className="rotina-scope min-h-screen md:pl-[264px]">
                {/* Sidebar Desktop */}
                <aside className="hidden md:flex fixed left-3 top-3 bottom-3 w-[240px] neu-sidebar rounded-[28px] p-4 flex-col justify-between z-30">
                    <div className="space-y-5">
                        <div className="px-2 pt-1 flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl neu-pill-lime flex items-center justify-center">
                                <Icon name="calendar" className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                                <h2 className="text-base font-bold leading-tight truncate">Rotina</h2>
                                <p className="text-[10px] opacity-70 truncate">Agenda Inteligente</p>
                            </div>
                        </div>

                        <div className="space-y-1">
                            <DesktopNavBtn ativo={subAba === 'hoje'} onClick={() => setSubAba('hoje')} icon="sun" label="Hoje" badge={itensHoje.filter((i) => i.status !== 'concluida').length} />
                            <DesktopNavBtn ativo={subAba === 'semana'} onClick={() => setSubAba('semana')} icon="calendar" label="Semana" badge={atrasados.length} />
                            <DesktopNavBtn ativo={subAba === 'todo'} onClick={() => setSubAba('todo')} icon="list-checks" label="To-Do Semana" badge={todosPendentesQtd} />
                            <DesktopNavBtn ativo={subAba === 'ajustes'} onClick={() => setSubAba('ajustes')} icon="sliders" label="Ajustes & Modelo" />
                        </div>

                        <button
                            type="button"
                            onClick={() => { setVozPreview(null); setModalVoz(true); }}
                            className="rotina-btn w-full py-2.5 px-3 text-xs font-bold flex items-center justify-center gap-2"
                            style={{ background: palette.accent, color: palette.accentInk }}
                        >
                            <Icon name="mic" className="w-4 h-4" />
                            <span>Alterar por Áudio</span>
                        </button>
                    </div>

                    <div className="space-y-2 pt-3 border-t border-black/10">
                        <button type="button" onClick={() => abrirNovoBloco(hoje)} className="rotina-btn w-full py-2 px-3 text-xs font-bold flex items-center justify-center gap-1.5" style={{ background: palette.secondary, color: palette.secondaryInk }}>
                            <Icon name="plus" className="w-4 h-4" />
                            <span>Novo Bloco</span>
                        </button>
                        <button type="button" onClick={sair} className="w-full text-[11px] font-semibold opacity-65 hover:opacity-100 py-1">
                            Sair da conta
                        </button>
                    </div>
                </aside>

                {/* Conteúdo Principal */}
                <main className="max-w-7xl mx-auto px-4 md:px-7 py-4 pb-28 md:pb-10 space-y-5">
                    {/* Banner Superior */}
                    <div className="rotina-banner p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                            <span className="rotina-kicker inline-block px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                                Rotina • {membroLogado.nome}
                            </span>
                            <h1 className="rotina-title text-2xl sm:text-3xl font-extrabold">
                                {subAba === 'hoje' && `Hoje • ${RC.diaSemanaCompleto(hoje)} (${RC.formatarDataCurtaBR(hoje)})`}
                                {subAba === 'semana' && `Semana de ${RC.formatarDataCurtaBR(diasSemana[0])} a ${RC.formatarDataCurtaBR(diasSemana[6])}`}
                                {subAba === 'todo' && 'To-Do & Metas da Semana'}
                                {subAba === 'ajustes' && 'Disponibilidade & Semana Modelo'}
                            </h1>
                            <p className="text-xs opacity-85">
                                {capacidade.excedenteMin > 0
                                    ? `⚠️ Semana acima da capacidade em ${RC.formatarDuracao(capacidade.excedenteMin)}`
                                    : `${RC.formatarDuracao(capacidade.ocupadoMin)} planejadas • ${RC.formatarDuracao(capacidade.folgaMin)} de folga na semana`}
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => { setVozPreview(null); setModalVoz(true); }}
                                className="rotina-btn px-3.5 py-2 text-xs font-bold flex items-center gap-1.5"
                                style={{ background: palette.accent, color: palette.accentInk }}
                            >
                                <Icon name="mic" className="w-4 h-4" />
                                <span>Falar / Áudio</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => abrirNovoBloco(hoje)}
                                className="rotina-btn px-3.5 py-2 text-xs font-bold flex items-center gap-1.5"
                                style={{ background: palette.secondary, color: palette.secondaryInk }}
                            >
                                <Icon name="plus" className="w-4 h-4" />
                                <span>Novo</span>
                            </button>
                        </div>
                    </div>

                    {/* Alerta de Pendências Atrasadas */}
                    {atrasados.length > 0 && (
                        <div className="rotina-card p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3" style={{ borderLeft: `6px solid ${palette.danger}` }}>
                            <div className="flex items-center gap-2.5">
                                <Icon name="alert-triangle" className="w-5 h-5 shrink-0" />
                                <div>
                                    <p className="text-xs sm:text-sm font-bold">{atrasados.length} item(ns) pendente(s) de dias anteriores</p>
                                    <p className="text-[11px] opacity-75">Realoca automaticamente respeitando regras de treino, estudo fatiado e casa.</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={abrirRealocacaoPendencias}
                                className="rotina-btn px-3.5 py-2 text-xs font-bold shrink-0"
                                style={{ background: palette.danger, color: palette.dangerInk }}
                            >
                                Resolver Pendências
                            </button>
                        </div>
                    )}

                    {/* Filtros de Módulo (Hoje e Semana) */}
                    {(subAba === 'hoje' || subAba === 'semana') && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
                                <button
                                    type="button"
                                    onClick={() => setFiltroCat('todas')}
                                    className="rotina-chip px-3 py-1 text-xs font-bold whitespace-nowrap"
                                    style={filtroCat === 'todas' ? { background: palette.accent, color: palette.accentInk } : { background: palette.chipBg, color: palette.chipInk }}
                                >
                                    Todos
                                </button>
                                {Object.values(RC.CATEGORIAS_ROTINA).map((c) => (
                                    <button
                                        key={c.id}
                                        type="button"
                                        onClick={() => setFiltroCat(c.id)}
                                        className="rotina-chip px-2.5 py-1 text-xs font-bold whitespace-nowrap flex items-center gap-1"
                                        style={filtroCat === c.id ? { background: palette.accent, color: palette.accentInk } : { background: palette.chipBg, color: palette.chipInk }}
                                    >
                                        <Icon name={c.icone} className="w-3 h-3" />
                                        <span>{c.label}</span>
                                    </button>
                                ))}
                            </div>
                            <label className="flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                                <input type="checkbox" checked={incluirOutroMembroCasa} onChange={(e) => setIncluirOutroMembroCasa(e.target.checked)} />
                                <span>Mostrar tarefas da Casa de outro membro</span>
                            </label>
                        </div>
                    )}

                    {/* ==================== VISÃO 1: HOJE ==================== */}
                    {subAba === 'hoje' && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                <div className="rotina-card p-3.5">
                                    <p className="text-[11px] font-bold opacity-70">Progresso Hoje</p>
                                    <p className="text-xl font-extrabold mt-0.5">{concluidosHoje}/{itensHoje.length}</p>
                                </div>
                                <div className="rotina-card p-3.5">
                                    <p className="text-[11px] font-bold opacity-70">Carga Hoje</p>
                                    <p className="text-xl font-extrabold mt-0.5">{RC.formatarDuracao(minOcupadosHoje)}</p>
                                </div>
                                <div className="rotina-card p-3.5">
                                    <p className="text-[11px] font-bold opacity-70">Folga Restante</p>
                                    <p className="text-xl font-extrabold mt-0.5">{RC.formatarDuracao(capHoje.livreMin)}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={abrirModoDiaApertado}
                                    className="rotina-card p-3.5 text-left transition hover:-translate-y-0.5"
                                    style={{ borderLeft: `5px solid ${palette.warn}` }}
                                >
                                    <p className="text-[11px] font-bold flex items-center gap-1"><Icon name="shield" className="w-3.5 h-3.5" /> Modo Dia Apertado</p>
                                    <p className="text-xs font-semibold opacity-80 mt-1">Imprevisto? Enxugar hoje</p>
                                </button>
                            </div>

                            {itensHoje.length === 0 ? (
                                <div className="rotina-card p-8 text-center space-y-3">
                                    <p className="text-sm font-bold">Nenhum bloco agendado para hoje.</p>
                                    <div className="flex flex-wrap justify-center gap-2">
                                        <button type="button" onClick={abrirDistribuicaoSemana} className="rotina-btn px-4 py-2 text-xs font-bold" style={{ background: palette.accent, color: palette.accentInk }}>
                                            Distribuir Semana Auto
                                        </button>
                                        <button type="button" onClick={() => abrirNovoBloco(hoje)} className="rotina-btn px-4 py-2 text-xs font-bold" style={{ background: palette.chipBg, color: palette.chipInk }}>
                                            + Criar Bloco Hoje
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    {RC.TURNOS_ROTINA.map((turno) => {
                                        const lista = itensHoje.filter((i) => (i.turno || 'tarde') === turno.id);
                                        return (
                                            <div key={turno.id} className="rotina-card p-4 space-y-3">
                                                <div className="flex items-center justify-between border-b border-black/10 pb-2">
                                                    <h3 className="rotina-title text-base font-bold flex items-center gap-2">
                                                        <Icon name={turno.icone} className="w-4 h-4" />
                                                        <span>{turno.label}</span>
                                                    </h3>
                                                    <span className="text-xs font-bold opacity-70">{lista.length}</span>
                                                </div>
                                                {lista.length === 0 ? (
                                                    <p className="text-xs opacity-55 py-4 text-center">Turno livre</p>
                                                ) : (
                                                    <div className="space-y-2.5">
                                                        {lista.map((it) => renderCardBloco(it, false))}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                    {/* ==================== VISÃO 2: SEMANA ==================== */}
                    {subAba === 'semana' && (
                        <div className="space-y-4">
                            <div className="rotina-card p-3.5 flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-2">
                                    <button type="button" onClick={() => setSemanaISO(RC.somarDiasISO(semanaISO, -7))} className="rotina-btn p-2" style={{ background: palette.chipBg, color: palette.chipInk }}>
                                        <Icon name="chevron-left" className="w-4 h-4" />
                                    </button>
                                    <button type="button" onClick={() => setSemanaISO(RC.inicioSemanaISO(hoje))} className="rotina-btn px-3 py-1.5 text-xs font-bold" style={{ background: palette.chipBg, color: palette.chipInk }}>
                                        Semana Atual
                                    </button>
                                    <button type="button" onClick={() => setSemanaISO(RC.somarDiasISO(semanaISO, 7))} className="rotina-btn p-2" style={{ background: palette.chipBg, color: palette.chipInk }}>
                                        <Icon name="chevron-right" className="w-4 h-4" />
                                    </button>
                                </div>

                                <div className="flex-1 min-w-[200px] max-w-sm space-y-1">
                                    <div className="flex justify-between text-[11px] font-bold">
                                        <span>Capacidade Semanal</span>
                                        <span>{RC.formatarDuracao(capacidade.ocupadoMin)} / {RC.formatarDuracao(capacidade.disponivelMin)}</span>
                                    </div>
                                    <div className="rotina-bar-track w-full overflow-hidden">
                                        <div
                                            className="rotina-bar-fill h-full"
                                            style={{
                                                width: `${Math.min(100, capacidade.disponivelMin > 0 ? Math.round((capacidade.ocupadoMin / capacidade.disponivelMin) * 100) : 0)}%`,
                                                background: capacidade.excedenteMin > 0 ? palette.danger : palette.ok
                                            }}
                                        />
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    <button type="button" onClick={abrirDistribuicaoSemana} className="rotina-btn px-3 py-1.5 text-xs font-bold flex items-center gap-1.5" style={{ background: palette.accent, color: palette.accentInk }}>
                                        <Icon name="wand-2" className="w-3.5 h-3.5" />
                                        <span>Distribuir Semana</span>
                                    </button>
                                    <button type="button" onClick={() => setMostrarTodoLateral((v) => !v)} className="hidden lg:inline-flex rotina-btn px-3 py-1.5 text-xs font-bold" style={{ background: palette.chipBg, color: palette.chipInk }}>
                                        {mostrarTodoLateral ? 'Ocultar To-Do' : 'Mostrar To-Do'}
                                    </button>
                                </div>
                            </div>

                            <div className="flex flex-col lg:flex-row gap-4 items-start">
                                {/* Mobile Day Selector */}
                                <div className="w-full lg:hidden space-y-3">
                                    <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                                        {diasSemana.map((d) => {
                                            const ativo = diaMobile === d;
                                            const capDia = capacidade.porDia[d] || { nivel: 'leve' };
                                            const qtd = itensFiltrados.filter((i) => i.data === d).length;
                                            return (
                                                <button
                                                    key={d}
                                                    type="button"
                                                    onClick={() => setDiaMobile(d)}
                                                    className="rotina-chip px-3 py-2 text-xs font-bold shrink-0 flex flex-col items-center"
                                                    style={ativo ? { background: palette.accent, color: palette.accentInk } : { background: palette.chipBg, color: palette.chipInk }}
                                                >
                                                    <span>{RC.diaSemanaCurto(d)} {RC.formatarDataCurtaBR(d)}</span>
                                                    <span className="text-[10px] opacity-80">{qtd} {capDia.nivel === 'cheio' ? '🔴' : ''}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                    <div className="rotina-card p-3.5 space-y-2.5">
                                        <div className="flex items-center justify-between">
                                            <h3 className="rotina-title text-base font-bold">{RC.diaSemanaCompleto(diaMobile)} • {RC.formatarDataCurtaBR(diaMobile)}</h3>
                                            <button type="button" onClick={() => abrirNovoBloco(diaMobile)} className="rotina-btn px-2.5 py-1 text-xs font-bold" style={{ background: palette.secondary, color: palette.secondaryInk }}>+ Add</button>
                                        </div>
                                        {itensFiltrados.filter((i) => i.data === diaMobile).length === 0 ? (
                                            <p className="text-xs opacity-60 py-4 text-center">Dia livre.</p>
                                        ) : (
                                            itensFiltrados.filter((i) => i.data === diaMobile).map((it) => renderCardBloco(it, false))
                                        )}
                                    </div>
                                </div>

                                {/* Desktop 7-Column Grid */}
                                <div className="hidden lg:grid grid-cols-7 gap-2.5 flex-1 w-full">
                                    {diasSemana.map((d) => {
                                        const lista = itensFiltrados.filter((i) => i.data === d);
                                        const capDia = capacidade.porDia[d] || { ocupadoMin: 0, pct: 0, nivel: 'leve' };
                                        const ehHoje = d === hoje;
                                        const corBarra = capDia.nivel === 'cheio' ? palette.danger : (capDia.nivel === 'medio' ? palette.warn : palette.ok);
                                        return (
                                            <div
                                                key={d}
                                                onDragOver={(e) => { e.preventDefault(); setDropDiaHover(d); }}
                                                onDragLeave={() => setDropDiaHover('')}
                                                onDrop={(e) => {
                                                    e.preventDefault();
                                                    setDropDiaHover('');
                                                    if (!dragInfo) return;
                                                    if (dragInfo.tipo === 'evento' && dragInfo.item) moverItemParaData(dragInfo.item, d);
                                                    if (dragInfo.tipo === 'todo' && dragInfo.todo) agendarTodoNoDia(dragInfo.todo, d);
                                                    setDragInfo(null);
                                                }}
                                                className={`rotina-card p-2.5 min-h-[360px] flex flex-col gap-2 transition ${dropDiaHover === d ? 'rotina-drop-active' : ''}`}
                                                style={ehHoje ? { outline: `2px solid ${palette.accent}` } : undefined}
                                            >
                                                <div className="space-y-1 border-b border-black/10 pb-2">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-xs font-extrabold">{RC.diaSemanaCurto(d)} {RC.formatarDataCurtaBR(d)}</span>
                                                        <button type="button" onClick={() => abrirNovoBloco(d)} className="text-xs font-bold opacity-60 hover:opacity-100" title="Adicionar neste dia">+</button>
                                                    </div>
                                                    <div className="rotina-bar-track w-full overflow-hidden">
                                                        <div className="rotina-bar-fill h-full" style={{ width: `${Math.min(100, capDia.pct)}%`, background: corBarra }} />
                                                    </div>
                                                    <p className="text-[10px] font-semibold opacity-70">{RC.formatarDuracao(capDia.ocupadoMin)}</p>
                                                </div>

                                                <div className="space-y-2 flex-1">
                                                    {lista.map((it) => renderCardBloco(it, true))}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* To-Do Lateral no Desktop */}
                                {mostrarTodoLateral && (
                                    <div className="hidden lg:block w-[310px] shrink-0">
                                        {renderPainelTodo()}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* ==================== VISÃO 3: TO-DO ==================== */}
                    {subAba === 'todo' && (
                        <div className="max-w-3xl mx-auto">
                            {renderPainelTodo()}
                        </div>
                    )}

                    {/* ==================== VISÃO 4: AJUSTES & MODELO ==================== */}
                    {subAba === 'ajustes' && (
                        <div className="space-y-5 max-w-4xl mx-auto">
                            <div className="rotina-card p-5 space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <h3 className="rotina-title text-lg font-bold">Semana Modelo (Template)</h3>
                                        <p className="text-xs opacity-75">Salve sua estrutura favorita e aplique em novas semanas com 1 clique.</p>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <button type="button" onClick={salvarSemanaComoModelo} className="rotina-btn px-3.5 py-2 text-xs font-bold" style={{ background: palette.secondary, color: palette.secondaryInk }}>
                                            Salvar Semana Atual ({itensSemana.filter((i) => !i.virtual).length})
                                        </button>
                                        <button type="button" onClick={aplicarSemanaModelo} className="rotina-btn px-3.5 py-2 text-xs font-bold" style={{ background: palette.accent, color: palette.accentInk }}>
                                            Aplicar Modelo ({(config.semana_modelo || []).length} blocos)
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="rotina-card p-5 space-y-4">
                                <h3 className="rotina-title text-lg font-bold">Disponibilidade por Dia da Semana</h3>
                                <div className="space-y-2.5">
                                    {[1, 2, 3, 4, 5, 6, 0].map((dow) => {
                                        const d = config.disponibilidade[dow] || { ativo: true, limite_horas: 4, turnos: {} };
                                        return (
                                            <div key={dow} className="rotina-card-alt p-3 flex flex-wrap items-center justify-between gap-3">
                                                <label className="flex items-center gap-2 font-bold text-xs w-28">
                                                    <input
                                                        type="checkbox"
                                                        checked={Boolean(d.ativo)}
                                                        onChange={(e) => {
                                                            const next = { ...config, disponibilidade: { ...config.disponibilidade, [dow]: { ...d, ativo: e.target.checked } } };
                                                            salvarConfigRotina(next, '');
                                                        }}
                                                    />
                                                    <span>{RC.DIAS_SEMANA_COMPLETO[dow]}</span>
                                                </label>
                                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                                    {RC.TURNOS_ROTINA.map((t) => {
                                                        const tCfg = (d.turnos && d.turnos[t.id]) || { ativo: false };
                                                        return (
                                                            <label key={t.id} className="rotina-chip px-2.5 py-1 flex items-center gap-1 cursor-pointer" style={{ background: tCfg.ativo ? palette.ok : palette.chipBg, color: tCfg.ativo ? palette.okInk : palette.chipInk }}>
                                                                <input
                                                                    type="checkbox"
                                                                    checked={Boolean(tCfg.ativo)}
                                                                    onChange={(e) => {
                                                                        const next = {
                                                                            ...config,
                                                                            disponibilidade: {
                                                                                ...config.disponibilidade,
                                                                                [dow]: { ...d, turnos: { ...(d.turnos || {}), [t.id]: { ...tCfg, ativo: e.target.checked } } }
                                                                            }
                                                                        };
                                                                        salvarConfigRotina(next, '');
                                                                    }}
                                                                />
                                                                <span className="font-bold">{t.label}</span>
                                                            </label>
                                                        );
                                                    })}
                                                </div>
                                                <div className="flex items-center gap-1.5 text-xs">
                                                    <span className="opacity-70">Máx/dia:</span>
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        max="16"
                                                        value={d.limite_horas || 4}
                                                        onChange={(e) => {
                                                            const next = { ...config, disponibilidade: { ...config.disponibilidade, [dow]: { ...d, limite_horas: Number(e.target.value) || 4 } } };
                                                            salvarConfigRotina(next, '');
                                                        }}
                                                        className="w-16 px-2 py-1 rounded-lg text-xs font-bold"
                                                    />
                                                    <span>h</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="rotina-card p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-bold mb-1">Margem de Folga (%)</label>
                                    <input type="number" min="0" max="40" value={config.margem_folga_pct ?? 15} onChange={(e) => salvarConfigRotina({ ...config, margem_folga_pct: Number(e.target.value) || 0 }, '')} className="w-full px-3 py-2 rounded-xl text-xs" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold mb-1">Buffer Deslocamento (min)</label>
                                    <input type="number" min="0" max="60" value={config.buffer_deslocamento_min ?? 15} onChange={(e) => salvarConfigRotina({ ...config, buffer_deslocamento_min: Number(e.target.value) || 0 }, '')} className="w-full px-3 py-2 rounded-xl text-xs" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold mb-1">Gatilho Mercado (itens na lista)</label>
                                    <input type="number" min="1" max="50" value={config.gatilho_mercado_itens ?? 5} onChange={(e) => salvarConfigRotina({ ...config, gatilho_mercado_itens: Number(e.target.value) || 5 }, '')} className="w-full px-3 py-2 rounded-xl text-xs" />
                                </div>
                            </div>
                        </div>
                    )}
                </main>

                {/* Navegação Mobile Inferior */}
                <nav className="md:hidden fixed bottom-0 left-0 right-0 neu-mobile-nav px-3 py-2 flex items-center justify-around z-40">
                    <NavBtn ativo={subAba === 'hoje'} onClick={() => setSubAba('hoje')} icon="sun" label="Hoje" badge={itensHoje.filter((i) => i.status !== 'concluida').length} />
                    <NavBtn ativo={subAba === 'semana'} onClick={() => setSubAba('semana')} icon="calendar" label="Semana" badge={atrasados.length} />
                    <NavBtn ativo={subAba === 'todo'} onClick={() => setSubAba('todo')} icon="list-checks" label="To-Do" badge={todosPendentesQtd} />
                    <NavBtn ativo={false} onClick={() => { setVozPreview(null); setModalVoz(true); }} icon="mic" label="Áudio" />
                    <NavBtn ativo={subAba === 'ajustes'} onClick={() => setSubAba('ajustes')} icon="sliders" label="Ajustes" />
                </nav>

                {/* ==================== MODAL: CRIAR / EDITAR BLOCO ==================== */}
                {modalBloco && (
                    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                        <form onSubmit={salvarModalBloco} className="rotina-modal w-full max-w-md p-5 space-y-3.5 max-h-[90vh] overflow-y-auto">
                            <div className="flex items-center justify-between">
                                <h3 className="rotina-title text-lg font-bold">{modalBloco.modo === 'editar' ? 'Editar Bloco' : 'Novo Bloco na Rotina'}</h3>
                                <button type="button" onClick={() => setModalBloco(null)} className="text-sm font-bold px-2">✕</button>
                            </div>
                            <input type="text" value={modalBloco.titulo} onChange={(e) => setModalBloco({ ...modalBloco, titulo: e.target.value })} placeholder="Ex: Dentista, Treino A, Mercado..." className="w-full px-3 py-2 rounded-xl text-sm" required />
                            <div className="grid grid-cols-2 gap-2.5">
                                <div>
                                    <label className="block text-[11px] font-bold mb-1">Data</label>
                                    <input type="date" value={modalBloco.data} onChange={(e) => setModalBloco({ ...modalBloco, data: e.target.value })} className="w-full px-3 py-2 rounded-xl text-xs" />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold mb-1">Hora início (opcional)</label>
                                    <input type="time" value={modalBloco.hora_inicio || ''} onChange={(e) => setModalBloco({ ...modalBloco, hora_inicio: e.target.value })} className="w-full px-3 py-2 rounded-xl text-xs" />
                                </div>
                            </div>
                            <div className="grid grid-cols-3 gap-2.5">
                                <div>
                                    <label className="block text-[11px] font-bold mb-1">Categoria</label>
                                    <select value={modalBloco.categoria} onChange={(e) => setModalBloco({ ...modalBloco, categoria: e.target.value })} className="w-full px-2 py-2 rounded-xl text-xs">
                                        {Object.values(RC.CATEGORIAS_ROTINA).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold mb-1">Turno</label>
                                    <select value={modalBloco.turno} onChange={(e) => setModalBloco({ ...modalBloco, turno: e.target.value })} className="w-full px-2 py-2 rounded-xl text-xs">
                                        {RC.TURNOS_ROTINA.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold mb-1">Duração (min)</label>
                                    <input type="number" min="15" step="15" value={modalBloco.duracao_min} onChange={(e) => setModalBloco({ ...modalBloco, duracao_min: Number(e.target.value) || 60 })} className="w-full px-2 py-2 rounded-xl text-xs" />
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-4 text-xs font-semibold">
                                <label className="flex items-center gap-1.5 cursor-pointer">
                                    <input type="checkbox" checked={Boolean(modalBloco.fixo)} onChange={(e) => setModalBloco({ ...modalBloco, fixo: e.target.checked, travado: e.target.checked || modalBloco.travado })} />
                                    <span>Compromisso fixo (âncora)</span>
                                </label>
                                <label className="flex items-center gap-1.5 cursor-pointer">
                                    <input type="checkbox" checked={Boolean(modalBloco.travado)} onChange={(e) => setModalBloco({ ...modalBloco, travado: e.target.checked })} />
                                    <span>Travar horário 🔒</span>
                                </label>
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setModalBloco(null)} className="rotina-btn px-4 py-2 text-xs font-bold" style={{ background: palette.chipBg, color: palette.chipInk }}>Cancelar</button>
                                <button type="submit" className="rotina-btn px-4 py-2 text-xs font-bold" style={{ background: palette.ok, color: palette.okInk }}>Salvar</button>
                            </div>
                        </form>
                    </div>
                )}

                {/* ==================== MODAL: MOVER PARA OUTRO DIA ==================== */}
                {modalMoverDia && (
                    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                        <div className="rotina-modal w-full max-w-sm p-5 space-y-3">
                            <div className="flex items-center justify-between">
                                <h3 className="rotina-title text-base font-bold">Mover "{modalMoverDia.titulo}"</h3>
                                <button type="button" onClick={() => setModalMoverDia(null)} className="text-sm font-bold">✕</button>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                {diasSemana.map((d) => (
                                    <button
                                        key={d}
                                        type="button"
                                        onClick={() => { moverItemParaData(modalMoverDia, d); setModalMoverDia(null); }}
                                        className="rotina-btn py-2 px-3 text-xs font-bold text-left"
                                        style={d === modalMoverDia.data ? { background: palette.accent, color: palette.accentInk } : { background: palette.chipBg, color: palette.chipInk }}
                                    >
                                        {RC.diaSemanaCurto(d)} • {RC.formatarDataCurtaBR(d)}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* ==================== MODAL: PREVIEW DISTRIBUIÇÃO SEMANA ==================== */}
                {modalDistribuir && (
                    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                        <div className="rotina-modal w-full max-w-lg p-5 space-y-3.5 max-h-[88vh] overflow-y-auto">
                            <div className="flex items-center justify-between">
                                <h3 className="rotina-title text-lg font-bold">Proposta de Distribuição</h3>
                                <button type="button" onClick={() => setModalDistribuir(null)} className="text-sm font-bold">✕</button>
                            </div>
                            <p className="text-xs opacity-80">{modalDistribuir.resumo}</p>
                            {modalDistribuir.propostas.length === 0 ? (
                                <p className="text-xs py-4 text-center opacity-70">Nada pendente para encaixar ou sem espaço livre na capacidade.</p>
                            ) : (
                                <div className="space-y-2">
                                    {modalDistribuir.propostas.map((p) => (
                                        <label key={p.id} className="rotina-card-alt p-2.5 flex items-center gap-2.5 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={Boolean(modalDistribuir.selecionados[p.id])}
                                                onChange={(e) => setModalDistribuir({
                                                    ...modalDistribuir,
                                                    selecionados: { ...modalDistribuir.selecionados, [p.id]: e.target.checked }
                                                })}
                                            />
                                            <div className="flex-1 min-w-0">
                                                <p className="text-xs font-bold truncate">{p.titulo}</p>
                                                <p className="text-[11px] opacity-75">
                                                    {RC.diaSemanaCurto(p.data)} ({RC.formatarDataCurtaBR(p.data)}) • {p.hora_inicio || p.turno} • {RC.formatarDuracao(p.duracao_min)}
                                                </p>
                                            </div>
                                        </label>
                                    ))}
                                </div>
                            )}
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setModalDistribuir(null)} className="rotina-btn px-4 py-2 text-xs font-bold" style={{ background: palette.chipBg, color: palette.chipInk }}>Cancelar</button>
                                <button type="button" onClick={confirmarDistribuicaoSemana} className="rotina-btn px-4 py-2 text-xs font-bold" style={{ background: palette.ok, color: palette.okInk }}>Confirmar e Aplicar</button>
                            </div>
                        </div>
                    </div>
                )}

                {/* ==================== MODAL: REALOCAÇÃO DE PENDÊNCIAS ==================== */}
                {modalRealocar && (
                    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                        <div className="rotina-modal w-full max-w-lg p-5 space-y-3.5 max-h-[88vh] overflow-y-auto">
                            <div className="flex items-center justify-between">
                                <h3 className="rotina-title text-lg font-bold">Resolver Pendências Atrasadas</h3>
                                <button type="button" onClick={() => setModalRealocar(null)} className="text-sm font-bold">✕</button>
                            </div>
                            <div className="space-y-2.5">
                                {modalRealocar.map((p, idx) => (
                                    <div key={p.item.id} className="rotina-card-alt p-3 space-y-1.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={p.ativo}
                                                    onChange={(e) => setModalRealocar((prev) => prev.map((x, i) => i === idx ? { ...x, ativo: e.target.checked } : x))}
                                                />
                                                <span>{p.item.titulo}</span>
                                            </label>
                                            <span className="rotina-badge px-2 py-0.5 text-[10px] font-bold uppercase" style={{ background: palette.accent, color: palette.accentInk }}>
                                                {p.acao}
                                            </span>
                                        </div>
                                        <p className="text-[11px] opacity-80">{p.motivo}</p>
                                        <div className="flex flex-wrap gap-1.5 pt-1">
                                            <button type="button" onClick={() => setModalRealocar((prev) => prev.map((x, i) => i === idx ? { ...x, acao: 'mover', novaData: hoje, ativo: true, motivo: 'Movido para Hoje.' } : x))} className="rotina-chip px-2 py-0.5 text-[10px] font-bold" style={{ background: palette.chipBg, color: palette.chipInk }}>Hoje</button>
                                            <button type="button" onClick={() => setModalRealocar((prev) => prev.map((x, i) => i === idx ? { ...x, acao: 'mover', novaData: diasSemana[5] || hoje, ativo: true, motivo: 'Movido para o Fim de Semana.' } : x))} className="rotina-chip px-2 py-0.5 text-[10px] font-bold" style={{ background: palette.chipBg, color: palette.chipInk }}>FDS</button>
                                            <button type="button" onClick={() => setModalRealocar((prev) => prev.map((x, i) => i === idx ? { ...x, acao: 'pular', ativo: true, motivo: 'Pulado nesta semana.' } : x))} className="rotina-chip px-2 py-0.5 text-[10px] font-bold" style={{ background: palette.danger, color: palette.dangerInk }}>Pular</button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setModalRealocar(null)} className="rotina-btn px-4 py-2 text-xs font-bold" style={{ background: palette.chipBg, color: palette.chipInk }}>Cancelar</button>
                                <button type="button" onClick={confirmarRealocacao} className="rotina-btn px-4 py-2 text-xs font-bold" style={{ background: palette.ok, color: palette.okInk }}>Aplicar Realocação</button>
                            </div>
                        </div>
                    </div>
                )}

                {/* ==================== MODAL: MODO DIA APERTADO ==================== */}
                {modalDiaApertado && (
                    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                        <div className="rotina-modal w-full max-w-md p-5 space-y-3.5 max-h-[85vh] overflow-y-auto">
                            <div className="flex items-center justify-between">
                                <h3 className="rotina-title text-lg font-bold">Modo Dia Apertado</h3>
                                <button type="button" onClick={() => setModalDiaApertado(null)} className="text-sm font-bold">✕</button>
                            </div>
                            <p className="text-xs opacity-80">
                                Mantém <strong>{modalDiaApertado.mantidos.length}</strong> item(ns) fixos/prioridade alta hoje e move <strong>{modalDiaApertado.realocados.length}</strong> item(ns) para os próximos dias:
                            </p>
                            <div className="space-y-1.5">
                                {modalDiaApertado.realocados.map((r) => (
                                    <div key={r.item.id} className="rotina-card-alt p-2 text-xs flex justify-between">
                                        <span className="font-bold truncate">{r.item.titulo}</span>
                                        <span className="opacity-75 shrink-0">➔ {RC.diaSemanaCurto(r.novaData)} ({RC.formatarDataCurtaBR(r.novaData)})</span>
                                    </div>
                                ))}
                                {modalDiaApertado.realocados.length === 0 && <p className="text-xs opacity-70">Todos os itens de hoje são fixos ou de alta prioridade.</p>}
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setModalDiaApertado(null)} className="rotina-btn px-4 py-2 text-xs font-bold" style={{ background: palette.chipBg, color: palette.chipInk }}>Cancelar</button>
                                <button type="button" onClick={confirmarDiaApertado} className="rotina-btn px-4 py-2 text-xs font-bold" style={{ background: palette.warn, color: palette.warnInk }}>Enxugar Hoje</button>
                            </div>
                        </div>
                    </div>
                )}

                {/* ==================== MODAL: ALTERAR AGENDA POR ÁUDIO / VOZ ==================== */}
                {modalVoz && (
                    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                        <div className="rotina-modal w-full max-w-lg p-5 space-y-3.5 max-h-[90vh] overflow-y-auto">
                            <div className="flex items-center justify-between">
                                <h3 className="rotina-title text-lg font-bold flex items-center gap-2">
                                    <Icon name="mic" className="w-5 h-5" />
                                    <span>Alterar Agenda por Áudio</span>
                                </h3>
                                <button type="button" onClick={() => { setModalVoz(false); setVozGravando(false); setVozGravandoAudio(false); }} className="text-sm font-bold">✕</button>
                            </div>

                            <p className="text-xs opacity-80">
                                Exemplos: <em>"Marca dentista quinta às 15h"</em>, <em>"Move meu treino de hoje para amanhã de manhã"</em>, <em>"Concluir pagar internet"</em>, <em>"Dia apertado hoje"</em>.
                            </p>

                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={alternarDitadoVoz}
                                    className="rotina-btn px-3.5 py-2 text-xs font-bold flex items-center gap-1.5"
                                    style={{ background: vozGravando ? palette.danger : palette.accent, color: vozGravando ? palette.dangerInk : palette.accentInk }}
                                >
                                    <Icon name="mic" className="w-4 h-4" />
                                    <span>{vozGravando ? 'Parar Ditado (pt-BR)' : 'Ditar por Voz'}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={alternarGravacaoAudio}
                                    className="rotina-btn px-3.5 py-2 text-xs font-bold flex items-center gap-1.5"
                                    style={{ background: vozGravandoAudio ? palette.danger : palette.secondary, color: vozGravandoAudio ? palette.dangerInk : palette.secondaryInk }}
                                >
                                    <Icon name="volume-2" className="w-4 h-4" />
                                    <span>{vozGravandoAudio ? 'Parar Gravação' : 'Gravar Áudio (IA)'}</span>
                                </button>
                            </div>

                            {vozAudioBlob && (
                                <div className="rotina-card-alt p-2.5 flex items-center justify-between text-xs">
                                    <span className="font-bold">🎙️ Áudio gravado ({Math.round(vozAudioBlob.size / 1024)} KB)</span>
                                    <button type="button" onClick={() => setVozAudioBlob(null)} className="underline text-[11px]">Remover</button>
                                </div>
                            )}

                            <textarea
                                rows="3"
                                value={vozTexto}
                                onChange={(e) => setVozTexto(e.target.value)}
                                placeholder="Ou digite/edite aqui o que você quer alterar na agenda..."
                                className="w-full px-3 py-2 rounded-xl text-xs"
                            />

                            <div className="rotina-card-alt p-2.5 space-y-1.5">
                                <div className="flex items-center justify-between text-[11px]">
                                    <span className="font-bold">
                                        Modo: {geminiKeyInput ? '✨ Gemini IA + Áudio Nativo' : '⚡ Interpretador Local pt-BR (sem chave)'}
                                    </span>
                                </div>
                                <div className="flex gap-1.5">
                                    <input
                                        type="password"
                                        value={geminiKeyInput}
                                        onChange={(e) => setGeminiKeyInput(e.target.value)}
                                        placeholder="Opcional: GEMINI_API_KEY para áudio natural"
                                        className="flex-1 px-2.5 py-1 rounded-lg text-[11px]"
                                    />
                                    <button type="button" onClick={() => salvarChaveGeminiRapida(geminiKeyInput)} className="rotina-chip px-2.5 py-1 text-[10px] font-bold" style={{ background: palette.chipBg, color: palette.chipInk }}>
                                        Salvar
                                    </button>
                                </div>
                            </div>

                            <div className="flex justify-end">
                                <button
                                    type="button"
                                    disabled={vozAnalisando}
                                    onClick={analisarComandoVoz}
                                    className="rotina-btn px-4 py-2 text-xs font-bold"
                                    style={{ background: palette.accent, color: palette.accentInk }}
                                >
                                    {vozAnalisando ? 'Interpretando...' : 'Interpretar Comando'}
                                </button>
                            </div>

                            {vozPreview && (
                                <div className="rotina-card-alt p-3 space-y-2.5">
                                    <p className="text-xs font-extrabold">{vozPreview.resumo}</p>
                                    <div className="space-y-1.5">
                                        {vozPreview.acoes.map((ac) => (
                                            <label key={ac._idx} className="flex items-start gap-2 text-xs cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={ac.ativo}
                                                    onChange={(e) => setVozPreview({
                                                        ...vozPreview,
                                                        acoes: vozPreview.acoes.map((x) => x._idx === ac._idx ? { ...x, ativo: e.target.checked } : x)
                                                    })}
                                                />
                                                <span>{ac.descricao || ac.titulo || ac.tipo}</span>
                                            </label>
                                        ))}
                                    </div>
                                    <div className="flex justify-end gap-2 pt-1">
                                        <button type="button" onClick={() => setVozPreview(null)} className="rotina-btn px-3 py-1.5 text-xs font-bold" style={{ background: palette.chipBg, color: palette.chipInk }}>Descartar</button>
                                        <button type="button" onClick={aplicarAcoesVoz} className="rotina-btn px-3 py-1.5 text-xs font-bold" style={{ background: palette.ok, color: palette.okInk }}>Aplicar na Agenda</button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        );
    }

    window.ModuloRotina = ModuloRotina;
})();
