(function () {
    const { normalizar, fmtLocal, hojeISO } = window;

    // ==================== IDENTIDADE & TEMAS ====================
    const MEMBROS_CASA_ROTINA = {
        'leosantos.r25@gmail.com': { id: 'leo', nome: 'Leo' },
        'anatherezafnbf@gmail.com': { id: 'ana', nome: 'Ana' },
        'anatehrezafnbf@gmail.com': { id: 'ana', nome: 'Ana' }
    };

    const ROTINA_THEMES = {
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
            surface: '#1E2229',
            surfaceAlt: '#141619',
            ink: '#F4F1E8',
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
            surface: '#FFFDF5',
            surfaceAlt: '#EBF7FF',
            ink: '#1F3A5F',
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
            surface: '#EFF3F7',
            surfaceAlt: '#DCE4EC',
            ink: '#1F2A35',
            chipBg: '#E2E8F0',
            chipInk: '#1F2A35'
        }
    };

    const CATEGORIAS_ROTINA = {
        compromisso: { id: 'compromisso', label: 'Compromisso', icone: 'calendar', cor: '#be123c', corComic: '#FF4D2E', corAventura: '#FF7B72', duracao: 60, energia: 'mental', contexto: 'rua', modulo: null },
        treino:      { id: 'treino',      label: 'Treino',      icone: 'dumbbell', iconeAlt: 'activity', cor: '#0f766e', corComic: '#4ADE80', corAventura: '#6BCB77', duracao: 60, energia: 'fisico', contexto: 'rua', modulo: 'treinos' },
        estudo:      { id: 'estudo',      label: 'Estudo',      icone: 'graduation-cap', cor: '#467573', corComic: '#00D8FF', corAventura: '#29A8DF', duracao: 90, energia: 'mental', contexto: 'casa', modulo: 'estudos' },
        casa:        { id: 'casa',        label: 'Casa',        icone: 'home',     cor: '#b45309', corComic: '#F5B800', corAventura: '#F7C631', duracao: 30, energia: 'fisico', contexto: 'casa', modulo: 'casa' },
        mercado:     { id: 'mercado',     label: 'Mercado',     icone: 'shopping-cart', cor: '#6d28d9', corComic: '#C084FC', corAventura: '#FF7EB6', duracao: 60, energia: 'fisico', contexto: 'rua', modulo: 'compras' },
        financas:    { id: 'financas',    label: 'Finanças',    icone: 'wallet',   cor: '#0369a1', corComic: '#38BDF8', corAventura: '#29A8DF', duracao: 15, energia: 'leve',   contexto: 'digital', modulo: 'financas' },
        lazer:       { id: 'lazer',       label: 'Lazer',       icone: 'sparkles', cor: '#db2777', corComic: '#FF7EB6', corAventura: '#FF7EB6', duracao: 90, energia: 'leve',   contexto: 'rua', modulo: 'lazer' },
        tarefa:      { id: 'tarefa',      label: 'Tarefa',      icone: 'check-square', cor: '#475569', corComic: '#94A3B8', corAventura: '#64748B', duracao: 30, energia: 'leve', contexto: 'casa', modulo: null }
    };

    const TURNOS_ROTINA = [
        { id: 'manha', label: 'Manhã', icone: 'sunrise', inicioMin: 360, fimMin: 720, horaPadrao: '07:30' },
        { id: 'tarde', label: 'Tarde', icone: 'sun',     inicioMin: 720, fimMin: 1080, horaPadrao: '14:00' },
        { id: 'noite', label: 'Noite', icone: 'moon',    inicioMin: 1080, fimMin: 1380, horaPadrao: '19:30' }
    ];

    const DIAS_SEMANA_CURTO = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const DIAS_SEMANA_COMPLETO = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

    const CONFIG_ROTINA_PADRAO = {
        id: 'principal',
        disponibilidade: {
            0: { ativo: true, limite_horas: 6,  turnos: { manha: { ativo: true, inicio: '09:00', fim: '12:00' }, tarde: { ativo: true, inicio: '14:00', fim: '17:30' }, noite: { ativo: true, inicio: '19:00', fim: '21:00' } } },
            1: { ativo: true, limite_horas: 4,  turnos: { manha: { ativo: true, inicio: '07:00', fim: '08:30' }, tarde: { ativo: false, inicio: '14:00', fim: '16:00' }, noite: { ativo: true, inicio: '18:30', fim: '22:00' } } },
            2: { ativo: true, limite_horas: 4,  turnos: { manha: { ativo: true, inicio: '07:00', fim: '08:30' }, tarde: { ativo: false, inicio: '14:00', fim: '16:00' }, noite: { ativo: true, inicio: '18:30', fim: '22:00' } } },
            3: { ativo: true, limite_horas: 4,  turnos: { manha: { ativo: true, inicio: '07:00', fim: '08:30' }, tarde: { ativo: false, inicio: '14:00', fim: '16:00' }, noite: { ativo: true, inicio: '18:30', fim: '22:00' } } },
            4: { ativo: true, limite_horas: 4,  turnos: { manha: { ativo: true, inicio: '07:00', fim: '08:30' }, tarde: { ativo: false, inicio: '14:00', fim: '16:00' }, noite: { ativo: true, inicio: '18:30', fim: '22:00' } } },
            5: { ativo: true, limite_horas: 4,  turnos: { manha: { ativo: true, inicio: '07:00', fim: '08:30' }, tarde: { ativo: false, inicio: '14:00', fim: '16:00' }, noite: { ativo: true, inicio: '18:30', fim: '22:00' } } },
            6: { ativo: true, limite_horas: 7,  turnos: { manha: { ativo: true, inicio: '08:30', fim: '12:00' }, tarde: { ativo: true, inicio: '14:00', fim: '17:30' }, noite: { ativo: true, inicio: '19:00', fim: '21:30' } } }
        },
        preferencias_modulo: {
            treino:   { turno: 'manha', duracao_min: 60 },
            estudo:   { turno: 'noite', duracao_min: 90 },
            casa:     { turno: 'tarde', duracao_min: 30 },
            mercado:  { turno: 'tarde', duracao_min: 60 },
            financas: { turno: 'manha', duracao_min: 15 },
            lazer:    { turno: 'noite', duracao_min: 90 },
            tarefa:   { turno: 'tarde', duracao_min: 30 }
        },
        margem_folga_pct: 15,
        buffer_deslocamento_min: 15,
        gatilho_mercado_itens: 5,
        semana_modelo: []
    };

    // ==================== HELPERS DE DATA & TEMPO ====================
    function parseISO(iso) {
        if (!iso || typeof iso !== 'string') return null;
        const p = iso.slice(0, 10).split('-').map(Number);
        if (p.length !== 3 || !p[0] || !p[1] || !p[2]) return null;
        return new Date(p[0], p[1] - 1, p[2]);
    }

    function somarDiasISO(iso, dias) {
        const dt = parseISO(iso) || new Date();
        const r = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + Number(dias || 0));
        return fmtLocal(r);
    }

    function diffDiasISO(isoA, isoB) {
        const a = parseISO(isoA);
        const b = parseISO(isoB);
        if (!a || !b) return 0;
        return Math.round((b - a) / (1000 * 60 * 60 * 24));
    }

    function inicioSemanaISO(iso) {
        const dt = parseISO(iso) || new Date();
        const dow = dt.getDay(); // 0=Dom, 1=Seg
        const offset = dow === 0 ? -6 : 1 - dow;
        return fmtLocal(new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + offset));
    }

    function diasDaSemanaISO(semanaISO) {
        const ini = inicioSemanaISO(semanaISO);
        return [0, 1, 2, 3, 4, 5, 6].map((i) => somarDiasISO(ini, i));
    }

    function formatarDataBR(iso) {
        const dt = parseISO(iso);
        if (!dt) return iso || '';
        return `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`;
    }

    function formatarDataCurtaBR(iso) {
        const dt = parseISO(iso);
        if (!dt) return iso || '';
        return `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`;
    }

    function diaSemanaCurto(iso) {
        const dt = parseISO(iso);
        return dt ? DIAS_SEMANA_CURTO[dt.getDay()] : '';
    }

    function diaSemanaCompleto(iso) {
        const dt = parseISO(iso);
        return dt ? DIAS_SEMANA_COMPLETO[dt.getDay()] : '';
    }

    function horaParaMin(hhmm) {
        if (!hhmm || typeof hhmm !== 'string' || !hhmm.includes(':')) return 540;
        const [h, m] = hhmm.split(':').map(Number);
        return (Number.isFinite(h) ? h : 9) * 60 + (Number.isFinite(m) ? m : 0);
    }

    function minParaHora(min) {
        const total = Math.max(0, Math.min(23 * 60 + 59, Math.round(Number(min) || 0)));
        const h = Math.floor(total / 60);
        const m = total % 60;
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }

    function turnoPorHora(hhmm) {
        if (!hhmm) return 'tarde';
        const m = horaParaMin(hhmm);
        if (m < 720) return 'manha';
        if (m < 1080) return 'tarde';
        return 'noite';
    }

    function formatarDuracao(min) {
        const m = Math.max(0, Math.round(Number(min) || 0));
        if (m < 60) return `${m}m`;
        const h = Math.floor(m / 60);
        const r = m % 60;
        return r > 0 ? `${h}h${String(r).padStart(2, '0')}` : `${h}h`;
    }

    function corCategoria(catId, temaAtivo) {
        const cat = CATEGORIAS_ROTINA[catId] || CATEGORIAS_ROTINA.tarefa;
        if (temaAtivo === 'comic') return cat.corComic || cat.cor;
        if (temaAtivo === 'aventura') return cat.corAventura || cat.cor;
        return cat.cor;
    }

    function inferirCategoriaDeEvento(ev) {
        if (ev.categoria && CATEGORIAS_ROTINA[ev.categoria]) return ev.categoria;
        if (ev.origem === 'estudos' || ev.categoria === 'estudo') return 'estudo';
        if (ev.origem === 'estudos_compromisso' || ev.categoria === 'prova') return 'compromisso';
        if (ev.origem === 'treinos' || ev.categoria === 'treino') return 'treino';
        if (ev.origem === 'casa') return 'casa';
        if (ev.origem === 'compras' || ev.categoria === 'mercado') return 'mercado';
        if (ev.origem === 'financas') return 'financas';
        if (ev.origem === 'lazer') return 'lazer';
        return ev.fixo ? 'compromisso' : 'tarefa';
    }

    function mesclarConfigRotina(doc) {
        if (!doc) return CONFIG_ROTINA_PADRAO;
        const disp = { ...CONFIG_ROTINA_PADRAO.disponibilidade };
        if (doc.disponibilidade) {
            Object.keys(doc.disponibilidade).forEach((k) => {
                disp[k] = {
                    ...(CONFIG_ROTINA_PADRAO.disponibilidade[k] || {}),
                    ...doc.disponibilidade[k],
                    turnos: {
                        ...(CONFIG_ROTINA_PADRAO.disponibilidade[k]?.turnos || {}),
                        ...(doc.disponibilidade[k]?.turnos || {})
                    }
                };
            });
        }
        return {
            ...CONFIG_ROTINA_PADRAO,
            ...doc,
            disponibilidade: disp,
            preferencias_modulo: { ...CONFIG_ROTINA_PADRAO.preferencias_modulo, ...(doc.preferencias_modulo || {}) },
            semana_modelo: Array.isArray(doc.semana_modelo) ? doc.semana_modelo : []
        };
    }

    // ==================== AGREGADOR DE MÓDULOS ====================
    function montarItensSemana({
        semanaISO,
        agendaEventos = [],
        treinosSessoes = [],
        casaTarefas = [],
        financasFixos = [],
        lazerRoles = [],
        membroLogado = { id: 'leo', nome: 'Leo' },
        incluirOutroMembroCasa = false
    }) {
        const dias = diasDaSemanaISO(semanaISO);
        const iniSem = dias[0];
        const fimSem = dias[6];
        const hoje = hojeISO();
        const mesAtual = (iniSem || hoje).slice(0, 7);

        // 1. Eventos já persistidos em agenda_eventos (inclui Estudos, Compromissos, Treinos, Mercado, Manuais)
        const itens = (agendaEventos || []).map((ev) => {
            const cat = inferirCategoriaDeEvento(ev);
            const metaCat = CATEGORIAS_ROTINA[cat] || CATEGORIAS_ROTINA.tarefa;
            const dur = Number(ev.duracao_min) || metaCat.duracao || 60;
            const horaIni = ev.hora_inicio || '';
            const turno = ev.turno || (horaIni ? turnoPorHora(horaIni) : 'tarde');
            const fixo = typeof ev.fixo === 'boolean' ? ev.fixo : (cat === 'compromisso' || ev.origem === 'estudos_compromisso');
            return {
                ...ev,
                id: ev.id,
                titulo: ev.titulo || 'Bloco sem título',
                data: ev.data || hoje,
                hora_inicio: horaIni,
                hora_fim: ev.hora_fim || (horaIni ? minParaHora(horaParaMin(horaIni) + dur) : ''),
                duracao_min: dur,
                origem: ev.origem || 'rotina',
                origem_id: ev.origem_id || '',
                categoria: cat,
                turno,
                tipo_bloco: ev.tipo_bloco || (fixo ? 'ancora' : 'tarefa'),
                fixo,
                travado: Boolean(ev.travado || fixo),
                energia: ev.energia || metaCat.energia,
                contexto: ev.contexto || metaCat.contexto,
                prioridade: ev.prioridade || (fixo ? 'alta' : 'media'),
                status: ev.status || 'pendente',
                adiamentos: Number(ev.adiamentos || 0),
                virtual: false
            };
        });

        // 2. Sincronizar sessões reais de treinos_sessoes
        const datasComTreinoReal = new Set();
        (treinosSessoes || []).forEach((s) => {
            const d = (s.data || s.inicio_iso || '').slice(0, 10);
            if (d) datasComTreinoReal.add(d);
        });

        // Marca blocos de treino agendados cujo dia já tem treino concluído
        itens.forEach((it) => {
            if (it.categoria === 'treino' && it.status !== 'concluida' && datasComTreinoReal.has(it.data)) {
                it.status = 'concluida';
                it.treino_real_confirmado = true;
            }
        });

        // Se houve treino real na semana em dia que não tinha bloco agendado, injeta bloco virtual concluído
        (treinosSessoes || []).forEach((s) => {
            const d = (s.data || s.inicio_iso || '').slice(0, 10);
            if (!d || d < iniSem || d > fimSem) return;
            const jaTem = itens.some((it) => it.categoria === 'treino' && it.data === d);
            if (!jaTem) {
                const dur = Math.max(20, Math.round((Number(s.duracao_seg || 3600)) / 60));
                const horaIni = (s.inicio_iso && s.inicio_iso.length >= 16) ? s.inicio_iso.slice(11, 16) : '08:00';
                itens.push({
                    id: `virtual_treino_${s.id}`,
                    titulo: `Treino: ${s.rotina_nome || s.titulo || 'Sessão concluída'}`,
                    data: d,
                    hora_inicio: horaIni,
                    hora_fim: minParaHora(horaParaMin(horaIni) + dur),
                    duracao_min: dur,
                    origem: 'treinos_real',
                    origem_id: s.id,
                    categoria: 'treino',
                    turno: turnoPorHora(horaIni),
                    tipo_bloco: 'meta',
                    fixo: false,
                    travado: true,
                    energia: 'fisico',
                    contexto: 'rua',
                    prioridade: 'alta',
                    status: 'concluida',
                    virtual: true
                });
            }
        });

        // 3. Tarefas da Casa (casa_tarefas) vencidas ou na semana exibida
        (casaTarefas || []).forEach((t) => {
            const resp = t.responsavel_atual || null;
            const ehMinha = !t.responsavel_modo || t.responsavel_modo === 'qualquer' || resp === membroLogado.id;
            if (!ehMinha && !incluirOutroMembroCasa) return;
            const prox = (t.proxima_data || '').slice(0, 10);
            if (!prox || prox > fimSem) return;
            // Se já existe um bloco manual ligado a esta tarefa nesta semana, não duplicar
            const jaExiste = itens.some((it) => it.origem === 'casa' && it.origem_id === t.id && it.data >= iniSem && it.data <= fimSem);
            if (jaExiste) return;

            itens.push({
                id: `casa_${t.id}`,
                titulo: t.nome || 'Tarefa da Casa',
                data: prox,
                hora_inicio: '',
                hora_fim: '',
                duracao_min: t.grupo === 'semanal' ? 40 : 20,
                origem: 'casa',
                origem_id: t.id,
                categoria: 'casa',
                turno: 'tarde',
                tipo_bloco: 'tarefa',
                fixo: false,
                travado: false,
                energia: 'fisico',
                contexto: 'casa',
                prioridade: prox < hoje ? 'alta' : 'media',
                status: 'pendente',
                adiamentos: Number(t.adiamentos_ciclo || 0),
                compartilhado: true,
                responsavel_nome: t.responsavel_modo === 'qualquer' ? 'Qualquer' : (resp === 'ana' ? 'Ana' : 'Leo'),
                casa_ref: t,
                virtual: true
            });
        });

        // 4. Contas Fixas a vencer (financas_fixos)
        (financasFixos || []).forEach((f) => {
            const diaVenc = Math.max(1, Math.min(31, Number(f.dia_vencimento) || 10));
            const [ano, mes] = mesAtual.split('-').map(Number);
            const ultimoDiaMes = new Date(ano, mes, 0).getDate();
            const diaReal = Math.min(diaVenc, ultimoDiaMes);
            const dataVenc = `${mesAtual}-${String(diaReal).padStart(2, '0')}`;
            const pago = Boolean(f.pagos_meses && f.pagos_meses[mesAtual]);
            if (pago) return;
            // Mostrar se vence na semana ou venceu nos últimos 5 dias
            const diasAtras = diffDiasISO(dataVenc, hoje);
            const dentroJanela = (dataVenc >= iniSem && dataVenc <= fimSem) || (diasAtras >= 0 && diasAtras <= 5 && iniSem <= hoje && fimSem >= hoje);
            if (!dentroJanela) return;

            itens.push({
                id: `fin_${f.id}_${mesAtual}`,
                titulo: `Pagar ${f.nome || 'Conta'} (R$ ${Number(f.valor || 0).toFixed(2)})`,
                data: dataVenc,
                hora_inicio: '09:00',
                hora_fim: '09:15',
                duracao_min: 15,
                origem: 'financas',
                origem_id: f.id,
                categoria: 'financas',
                turno: 'manha',
                tipo_bloco: 'micro',
                fixo: false,
                travado: true,
                energia: 'leve',
                contexto: 'digital',
                prioridade: dataVenc <= hoje ? 'alta' : 'media',
                status: 'pendente',
                financas_ref: f,
                mes_ref: mesAtual,
                virtual: true
            });
        });

        // 5. Rolês com data marcada (lazer_roles)
        (lazerRoles || []).forEach((r) => {
            const d = (r.data || '').slice(0, 10);
            if (!d || d < iniSem || d > fimSem) return;
            const jaExiste = itens.some((it) => it.origem === 'lazer' && it.origem_id === r.id);
            if (jaExiste) return;
            itens.push({
                id: `lazer_${r.id}`,
                titulo: `${r.titulo || 'Rolê'}${r.local ? ' • ' + r.local : ''}`,
                data: d,
                hora_inicio: r.hora || '20:00',
                hora_fim: minParaHora(horaParaMin(r.hora || '20:00') + 120),
                duracao_min: 120,
                origem: 'lazer',
                origem_id: r.id,
                categoria: 'lazer',
                turno: turnoPorHora(r.hora || '20:00'),
                tipo_bloco: 'lazer',
                fixo: true,
                travado: true,
                energia: 'leve',
                contexto: 'rua',
                prioridade: 'media',
                status: r.status === 'feito' ? 'concluida' : 'pendente',
                lazer_ref: r,
                virtual: true
            });
        });

        return itens.sort((a, b) => {
            if (a.data !== b.data) return (a.data || '').localeCompare(b.data || '');
            const ordTurno = { manha: 0, tarde: 1, noite: 2 };
            if (a.hora_inicio && b.hora_inicio) return horaParaMin(a.hora_inicio) - horaParaMin(b.hora_inicio);
            return (ordTurno[a.turno] ?? 1) - (ordTurno[b.turno] ?? 1);
        });
    }

    function montarMetasEToDoSemana({
        semanaISO,
        itensSemana = [],
        estudosConfig = null,
        estudosSessoes = [],
        treinosConfig = null,
        treinosRotinas = [],
        treinosSessoes = [],
        shoppingList = [],
        productExpiration = [],
        lazerConfig = null,
        lazerRoles = [],
        lazerMensagensLog = [],
        config = CONFIG_ROTINA_PADRAO
    }) {
        const dias = diasDaSemanaISO(semanaISO);
        const iniSem = dias[0];
        const fimSem = dias[6];
        const hoje = hojeISO();
        const metas = [];

        // 1. Treinos
        const metaTreinos = Math.max(1, Math.min(7, Number(treinosConfig?.meta_semanal || 4)));
        const treinosNaSemana = itensSemana.filter((it) => it.categoria === 'treino' && it.data >= iniSem && it.data <= fimSem && it.status !== 'pulada');
        const treinosConcluidos = treinosNaSemana.filter((it) => it.status === 'concluida').length;
        const treinosFaltamAlocar = Math.max(0, metaTreinos - treinosNaSemana.length);
        const ultimaSessao = (treinosSessoes || [])[0];
        const rotinasOrd = (treinosRotinas || []).slice();
        let proxIdx = 0;
        if (ultimaSessao && rotinasOrd.length > 0) {
            const i = rotinasOrd.findIndex((r) => r.id === ultimaSessao.rotina_id || r.nome === ultimaSessao.rotina_nome);
            if (i >= 0) proxIdx = (i + 1) % rotinasOrd.length;
        }
        metas.push({
            id: `meta_treino_${semanaISO}`,
            modulo: 'treinos',
            categoria: 'treino',
            titulo: `Treinos da semana (${treinosNaSemana.length}/${metaTreinos} na grade • ${treinosConcluidos} feitos)`,
            progressoAtual: treinosConcluidos,
            progressoAlocado: treinosNaSemana.length,
            progressoMeta: metaTreinos,
            faltamAlocar: treinosFaltamAlocar,
            duracao_min: config.preferencias_modulo?.treino?.duracao_min || 60,
            energia: 'fisico',
            contexto: 'rua',
            prioridade: 'alta',
            sugestoes: Array.from({ length: treinosFaltamAlocar }, (_, idx) => {
                const r = rotinasOrd.length ? rotinasOrd[(proxIdx + idx) % rotinasOrd.length] : null;
                return {
                    titulo: r ? `Treino: ${r.nome}` : `Treino #${treinosNaSemana.length + idx + 1}`,
                    duracao_min: config.preferencias_modulo?.treino?.duracao_min || 60,
                    categoria: 'treino',
                    energia: 'fisico',
                    contexto: 'rua',
                    prioridade: 'alta',
                    meta_ref: { modulo: 'treinos', rotina_id: r ? r.id : '', semana_iso: semanaISO }
                };
            })
        });

        // 2. Estudos
        const metaEstudosHoras = Math.max(1, Number(estudosConfig?.meta_semanal_horas || 10));
        const metaEstudosMin = metaEstudosHoras * 60;
        const minEstudadosReais = (estudosSessoes || [])
            .filter((s) => s.data >= iniSem && s.data <= fimSem)
            .reduce((acc, s) => acc + Math.round((Number(s.duracao_seg || 0)) / 60), 0);
        const minEstudosAgendados = itensSemana
            .filter((it) => it.categoria === 'estudo' && it.data >= iniSem && it.data <= fimSem && it.status !== 'pulada')
            .reduce((acc, it) => acc + (Number(it.duracao_min) || 60), 0);
        const minEstudosFaltam = Math.max(0, metaEstudosMin - Math.max(minEstudadosReais, minEstudosAgendados));
        const blocoPadraoEstudo = config.preferencias_modulo?.estudo?.duracao_min || 90;
        const qtdBlocosEstudo = minEstudosFaltam >= 30 ? Math.ceil(minEstudosFaltam / blocoPadraoEstudo) : 0;
        metas.push({
            id: `meta_estudo_${semanaISO}`,
            modulo: 'estudos',
            categoria: 'estudo',
            titulo: `Meta de Estudos (${formatarDuracao(minEstudadosReais)} feitos • ${formatarDuracao(minEstudosAgendados)}/${metaEstudosHoras}h na grade)`,
            progressoAtual: Math.round(minEstudadosReais / 60 * 10) / 10,
            progressoAlocado: Math.round(minEstudosAgendados / 60 * 10) / 10,
            progressoMeta: metaEstudosHoras,
            faltamAlocar: qtdBlocosEstudo,
            duracao_min: blocoPadraoEstudo,
            energia: 'mental',
            contexto: 'casa',
            prioridade: 'alta',
            sugestoes: Array.from({ length: qtdBlocosEstudo }, (_, idx) => {
                const restante = minEstudosFaltam - idx * blocoPadraoEstudo;
                const dur = Math.max(30, Math.min(blocoPadraoEstudo, restante));
                return {
                    titulo: `Bloco de Estudo (${formatarDuracao(dur)})`,
                    duracao_min: dur,
                    categoria: 'estudo',
                    energia: 'mental',
                    contexto: 'casa',
                    prioridade: 'alta',
                    meta_ref: { modulo: 'estudos', semana_iso: semanaISO }
                };
            })
        });

        // 3. Supermercado (Compras)
        const pendentesMercado = (shoppingList || []).filter((i) => !i.purchased);
        const urgentesMercado = pendentesMercado.filter((i) => i.urgente || i.prioridade === 'alta');
        const gatilho = Number(config.gatilho_mercado_itens || 5);
        const temMercadoNaSemana = itensSemana.some((it) => it.categoria === 'mercado' && it.data >= iniSem && it.data <= fimSem && it.status !== 'pulada');
        const vencendoEmBreve = (productExpiration || []).filter((l) => {
            if (!l.expiration_date || Number(l.quantity || 0) <= 0) return false;
            const d = diffDiasISO(hoje, l.expiration_date);
            return d >= 0 && d <= 3;
        }).length;

        if (pendentesMercado.length > 0) {
            const precisaIr = !temMercadoNaSemana && (pendentesMercado.length >= gatilho || urgentesMercado.length > 0);
            metas.push({
                id: `meta_mercado_${semanaISO}`,
                modulo: 'compras',
                categoria: 'mercado',
                titulo: `Supermercado: ${pendentesMercado.length} ${pendentesMercado.length === 1 ? 'item' : 'itens'} na lista${vencendoEmBreve > 0 ? ` • ${vencendoEmBreve} vencendo` : ''}`,
                progressoAtual: temMercadoNaSemana ? 1 : 0,
                progressoAlocado: temMercadoNaSemana ? 1 : 0,
                progressoMeta: 1,
                faltamAlocar: precisaIr ? 1 : 0,
                duracao_min: config.preferencias_modulo?.mercado?.duracao_min || 60,
                energia: 'fisico',
                contexto: 'rua',
                prioridade: urgentesMercado.length > 0 ? 'alta' : 'media',
                sugestoes: precisaIr ? [{
                    titulo: `Ir ao Supermercado (${pendentesMercado.length} itens)`,
                    duracao_min: config.preferencias_modulo?.mercado?.duracao_min || 60,
                    categoria: 'mercado',
                    energia: 'fisico',
                    contexto: 'rua',
                    prioridade: urgentesMercado.length > 0 ? 'alta' : 'media',
                    meta_ref: { modulo: 'compras', semana_iso: semanaISO }
                }] : []
            });
        }

        // 4. Lazer & Social
        const metaMsgs = Number(lazerConfig?.metas?.mensagens_semana || 3);
        const msgsSemana = (lazerMensagensLog || []).filter((m) => (m.data || '').slice(0, 10) >= iniSem && (m.data || '').slice(0, 10) <= fimSem).length;
        const temLazerNaSemana = itensSemana.some((it) => it.categoria === 'lazer' && it.data >= iniSem && it.data <= fimSem);
        const wishlistRole = (lazerRoles || []).find((r) => r.status === 'wishlist');

        if (msgsSemana < metaMsgs) {
            metas.push({
                id: `meta_lazer_social_${semanaISO}`,
                modulo: 'lazer',
                categoria: 'lazer',
                titulo: `Social: mandar mensagens (${msgsSemana}/${metaMsgs} esta semana)`,
                progressoAtual: msgsSemana,
                progressoAlocado: msgsSemana,
                progressoMeta: metaMsgs,
                faltamAlocar: itensSemana.some((it) => it.meta_ref?.tipo === 'lazer_social') ? 0 : 1,
                duracao_min: 15,
                energia: 'leve',
                contexto: 'digital',
                prioridade: 'baixa',
                sugestoes: itensSemana.some((it) => it.meta_ref?.tipo === 'lazer_social') ? [] : [{
                    titulo: `Mandar mensagem p/ amigos (${metaMsgs - msgsSemana}x)`,
                    duracao_min: 15,
                    categoria: 'lazer',
                    energia: 'leve',
                    contexto: 'digital',
                    prioridade: 'baixa',
                    meta_ref: { modulo: 'lazer', tipo: 'lazer_social', semana_iso: semanaISO }
                }]
            });
        }

        if (!temLazerNaSemana) {
            metas.push({
                id: `meta_lazer_descanso_${semanaISO}`,
                modulo: 'lazer',
                categoria: 'lazer',
                titulo: wishlistRole ? `Lazer sugerido: ${wishlistRole.titulo}` : 'Reservar bloco de Lazer / Descanso',
                progressoAtual: 0,
                progressoAlocado: 0,
                progressoMeta: 1,
                faltamAlocar: 1,
                duracao_min: config.preferencias_modulo?.lazer?.duracao_min || 90,
                energia: 'leve',
                contexto: 'rua',
                prioridade: 'baixa',
                sugestoes: [{
                    titulo: wishlistRole ? `Rolê: ${wishlistRole.titulo}` : 'Tempo livre / Lazer protegido',
                    duracao_min: config.preferencias_modulo?.lazer?.duracao_min || 90,
                    categoria: 'lazer',
                    energia: 'leve',
                    contexto: wishlistRole ? 'rua' : 'casa',
                    prioridade: 'baixa',
                    meta_ref: { modulo: 'lazer', role_id: wishlistRole?.id || '', semana_iso: semanaISO }
                }]
            });
        }

        return metas;
    }

    // ==================== CAPACIDADE & DISTRIBUIÇÃO INTELIGENTE ====================
    function obterCapacidadeDiaMin(iso, config) {
        const dt = parseISO(iso);
        if (!dt) return 240;
        const dow = dt.getDay();
        const disp = config?.disponibilidade?.[dow];
        if (!disp || !disp.ativo) return 0;
        const bruto = Math.round((Number(disp.limite_horas) || 4) * 60);
        const margem = Math.max(0, Math.min(40, Number(config?.margem_folga_pct ?? 15)));
        return Math.round(bruto * (1 - margem / 100));
    }

    function calcularCapacidadeSemana(semanaISO, itensSemana, config) {
        const dias = diasDaSemanaISO(semanaISO);
        const porDia = {};
        let ocupadoTotal = 0;
        let disponivelTotal = 0;

        dias.forEach((d) => {
            const cap = obterCapacidadeDiaMin(d, config);
            const ocup = (itensSemana || [])
                .filter((it) => it.data === d && it.status !== 'pulada')
                .reduce((acc, it) => acc + (Number(it.duracao_min) || 30), 0);
            const pct = cap > 0 ? Math.round((ocup / cap) * 100) : (ocup > 0 ? 120 : 0);
            porDia[d] = {
                ocupadoMin: ocup,
                capacidadeMin: cap,
                livreMin: Math.max(0, cap - ocup),
                pct,
                nivel: pct >= 95 ? 'cheio' : (pct >= 70 ? 'medio' : 'leve')
            };
            ocupadoTotal += ocup;
            disponivelTotal += cap;
        });

        return {
            porDia,
            ocupadoMin: ocupadoTotal,
            disponivelMin: disponivelTotal,
            folgaMin: Math.max(0, disponivelTotal - ocupadoTotal),
            excedenteMin: Math.max(0, ocupadoTotal - disponivelTotal)
        };
    }

    function encontrarHorarioTurnoDia(iso, turnoPreferido, duracaoMin, ocupadosNoDia, config) {
        const dt = parseISO(iso);
        const dow = dt ? dt.getDay() : 1;
        const disp = config?.disponibilidade?.[dow];
        const ordemTurnos = [turnoPreferido, 'manha', 'tarde', 'noite'].filter((v, i, a) => v && a.indexOf(v) === i);

        for (const tId of ordemTurnos) {
            const cfgTurno = disp?.turnos?.[tId];
            if (disp && cfgTurno && !cfgTurno.ativo) continue;
            const metaTurno = TURNOS_ROTINA.find((t) => t.id === tId) || TURNOS_ROTINA[1];
            const janIni = cfgTurno?.inicio ? horaParaMin(cfgTurno.inicio) : metaTurno.inicioMin;
            const janFim = cfgTurno?.fim ? horaParaMin(cfgTurno.fim) : metaTurno.fimMin;

            const blocos = (ocupadosNoDia || [])
                .filter((b) => b.hora_inicio)
                .map((b) => ({
                    ini: horaParaMin(b.hora_inicio),
                    fim: horaParaMin(b.hora_inicio) + (Number(b.duracao_min) || 30)
                }))
                .sort((a, b) => a.ini - b.ini);

            let cursor = janIni;
            for (const b of blocos) {
                if (cursor + duracaoMin <= b.ini && cursor + duracaoMin <= janFim) {
                    return { turno: tId, hora_inicio: minParaHora(cursor), hora_fim: minParaHora(cursor + duracaoMin) };
                }
                if (b.fim > cursor) cursor = b.fim + 5;
            }
            if (cursor + duracaoMin <= janFim) {
                return { turno: tId, hora_inicio: minParaHora(cursor), hora_fim: minParaHora(cursor + duracaoMin) };
            }
        }
        const fallback = TURNOS_ROTINA.find((t) => t.id === turnoPreferido) || TURNOS_ROTINA[1];
        return { turno: fallback.id, hora_inicio: '', hora_fim: '' };
    }

    function distribuirSemanaInteligente({
        semanaISO,
        itensExistentes = [],
        metasAuto = [],
        todosManuais = [],
        config = CONFIG_ROTINA_PADRAO
    }) {
        const dias = diasDaSemanaISO(semanaISO);
        const hoje = hojeISO();
        const diasValidos = dias.filter((d) => d >= hoje);
        const diasAlvo = diasValidos.length > 0 ? diasValidos : dias;

        // Estado mutável por dia durante simulação
        const ocupacao = {};
        dias.forEach((d) => {
            ocupacao[d] = itensExistentes.filter((it) => it.data === d && it.status !== 'pulada').map((it) => ({ ...it }));
        });

        const filaAlocacao = [];
        // 1. Sugestões vindas das metas dos módulos
        (metasAuto || []).forEach((m) => {
            (m.sugestoes || []).forEach((s, idx) => {
                filaAlocacao.push({
                    tempId: `auto_${m.id}_${idx}`,
                    origem: m.modulo === 'treinos' ? 'treinos' : (m.modulo === 'compras' ? 'compras' : m.modulo),
                    titulo: s.titulo,
                    duracao_min: s.duracao_min || 60,
                    categoria: s.categoria || m.categoria,
                    energia: s.energia || m.energia || 'media',
                    contexto: s.contexto || m.contexto || 'casa',
                    prioridade: s.prioridade || m.prioridade || 'media',
                    meta_ref: s.meta_ref || null,
                    todoId: null
                });
            });
        });

        // 2. Tarefas manuais da To-Do ainda pendentes
        (todosManuais || [])
            .filter((t) => t.status === 'pendente' && (!t.semana_iso || t.semana_iso === semanaISO))
            .forEach((t) => {
                filaAlocacao.push({
                    tempId: `todo_${t.id}`,
                    origem: 'rotina',
                    titulo: t.titulo,
                    duracao_min: Number(t.duracao_min) || 30,
                    categoria: t.categoria || 'tarefa',
                    energia: t.energia || 'leve',
                    contexto: t.contexto || 'casa',
                    prioridade: t.prioridade || 'media',
                    meta_ref: { todo_id: t.id, semana_iso: semanaISO },
                    todoId: t.id
                });
            });

        const pesoCat = { financas: 1, casa: 2, treino: 3, estudo: 4, mercado: 5, tarefa: 6, lazer: 7 };
        const pesoPrio = { alta: 0, media: 1, baixa: 2 };
        filaAlocacao.sort((a, b) => (pesoPrio[a.prioridade] - pesoPrio[b.prioridade]) || ((pesoCat[a.categoria] || 9) - (pesoCat[b.categoria] || 9)));

        const propostas = [];
        const naoAlocados = [];

        filaAlocacao.forEach((item) => {
            let melhorDia = null;
            let melhorScore = -Infinity;

            diasAlvo.forEach((d, idx) => {
                const cap = obterCapacidadeDiaMin(d, config);
                if (cap <= 0) return;
                const listaDia = ocupacao[d] || [];
                const ocupadoMin = listaDia.reduce((acc, x) => acc + (Number(x.duracao_min) || 30), 0);

                // Regra: nunca colocar 2 treinos no mesmo dia
                if (item.categoria === 'treino' && listaDia.some((x) => x.categoria === 'treino')) return;

                const livreMin = cap - ocupadoMin;
                if (livreMin < Math.min(15, item.duracao_min)) return;

                let score = livreMin;

                // Espaçamento de treinos: penaliza dia vizinho que já tem treino
                if (item.categoria === 'treino') {
                    const ant = idx > 0 ? diasAlvo[idx - 1] : somarDiasISO(d, -1);
                    const prox = idx < diasAlvo.length - 1 ? diasAlvo[idx + 1] : somarDiasISO(d, 1);
                    if ((ocupacao[ant] || []).some((x) => x.categoria === 'treino')) score -= 120;
                    if ((ocupacao[prox] || []).some((x) => x.categoria === 'treino')) score -= 120;
                }

                // Agrupamento de contexto ("aproveitar saída"): mercado prefere dia que já tem algo na rua
                if (item.categoria === 'mercado' && listaDia.some((x) => x.contexto === 'rua')) {
                    score += 80;
                }

                // Equilíbrio de energia: evita 2 físicos pesados no mesmo dia (exceto treino+mercado)
                if (item.energia === 'fisico' && item.categoria !== 'mercado') {
                    const qtdFisico = listaDia.filter((x) => x.energia === 'fisico').length;
                    score -= qtdFisico * 45;
                }

                // Lazer prefere sexta, sábado ou domingo
                if (item.categoria === 'lazer') {
                    const dow = parseISO(d)?.getDay();
                    if (dow === 5 || dow === 6 || dow === 0) score += 110;
                }

                if (score > melhorScore) {
                    melhorScore = score;
                    melhorDia = d;
                }
            });

            if (!melhorDia) {
                naoAlocados.push(item);
                return;
            }

            const prefTurno = config?.preferencias_modulo?.[item.categoria]?.turno || 'tarde';
            const slot = encontrarHorarioTurnoDia(melhorDia, prefTurno, item.duracao_min, ocupacao[melhorDia], config);
            const novoEvento = {
                id: `rot_${Date.now()}_${Math.floor(Math.random() * 10000)}_${propostas.length}`,
                titulo: item.titulo,
                data: melhorDia,
                hora_inicio: slot.hora_inicio,
                hora_fim: slot.hora_fim,
                duracao_min: item.duracao_min,
                origem: item.origem,
                origem_id: '',
                categoria: item.categoria,
                cor: (CATEGORIAS_ROTINA[item.categoria] || CATEGORIAS_ROTINA.tarefa).cor,
                status: 'pendente',
                turno: slot.turno,
                tipo_bloco: item.categoria === 'lazer' ? 'lazer' : 'meta',
                fixo: false,
                travado: false,
                energia: item.energia,
                contexto: item.contexto,
                prioridade: item.prioridade,
                adiamentos: 0,
                meta_ref: item.meta_ref,
                todoId: item.todoId,
                atualizado_em: new Date().toISOString()
            };
            ocupacao[melhorDia].push(novoEvento);
            propostas.push(novoEvento);
        });

        return {
            propostas,
            naoAlocados,
            resumo: `${propostas.length} bloco(s) encaixado(s)${naoAlocados.length ? ` • ${naoAlocados.length} sem espaço na capacidade` : ''}`
        };
    }

    // ==================== REALOCAÇÃO & MODO DIA APERTADO ====================
    function proporRealocacaoPendencias({ atrasados = [], semanaISO, itensSemana = [], config = CONFIG_ROTINA_PADRAO }) {
        const hoje = hojeISO();
        const dias = diasDaSemanaISO(semanaISO).filter((d) => d >= hoje);
        const diasAlvo = dias.length > 0 ? dias : [hoje, somarDiasISO(hoje, 1), somarDiasISO(hoje, 2)];

        const ocupacao = {};
        diasAlvo.forEach((d) => {
            ocupacao[d] = itensSemana.filter((it) => it.data === d && it.status !== 'pulada').map((it) => ({ ...it }));
        });

        return (atrasados || []).map((item) => {
            // 1. Treino atrasado -> próximo dia sem treino ou pular
            if (item.categoria === 'treino') {
                const diaLivre = diasAlvo.find((d) => !(ocupacao[d] || []).some((x) => x.categoria === 'treino') && obterCapacidadeDiaMin(d, config) > 0);
                if (diaLivre) {
                    const slot = encontrarHorarioTurnoDia(diaLivre, item.turno || 'manha', item.duracao_min, ocupacao[diaLivre], config);
                    ocupacao[diaLivre].push({ ...item, data: diaLivre });
                    return {
                        item,
                        acao: 'mover',
                        novaData: diaLivre,
                        novoTurno: slot.turno,
                        novaHora: slot.hora_inicio,
                        motivo: 'Treino empurrado para o próximo dia sem treino (evita dobrar no mesmo dia).'
                    };
                }
                return {
                    item,
                    acao: 'pular',
                    novaData: item.data,
                    motivo: 'Todos os dias restantes da semana já têm treino — melhor pular para não sobrecarregar.'
                };
            }

            // 2. Estudo >= 90m -> pode fatiar em 2 blocos nos próximos 2 dias
            if (item.categoria === 'estudo' && Number(item.duracao_min) >= 90 && diasAlvo.length >= 2) {
                const d1 = diasAlvo[0];
                const d2 = diasAlvo[1];
                const metade = Math.max(30, Math.round(Number(item.duracao_min) / 2 / 5) * 5);
                const s1 = encontrarHorarioTurnoDia(d1, item.turno || 'noite', metade, ocupacao[d1], config);
                const s2 = encontrarHorarioTurnoDia(d2, item.turno || 'noite', metade, ocupacao[d2], config);
                ocupacao[d1].push({ ...item, data: d1, duracao_min: metade });
                ocupacao[d2].push({ ...item, data: d2, duracao_min: metade });
                return {
                    item,
                    acao: 'fatiar',
                    novaData: d1,
                    segundaData: d2,
                    duracaoFatia: metade,
                    novoTurno: s1.turno,
                    novaHora: s1.hora_inicio,
                    segundaHora: s2.hora_inicio,
                    motivo: `Bloco longo fatiado em 2x ${formatarDuracao(metade)} (${formatarDataCurtaBR(d1)} e ${formatarDataCurtaBR(d2)}).`
                };
            }

            // 3. Casa / Mercado / Outros -> dia com mais folga ou hoje se urgente
            const urgenteCasa = item.categoria === 'casa' && item.casa_ref && Number(item.casa_ref.frequencia_dias || 7) <= 3;
            let destino = diasAlvo[0];
            if (!urgenteCasa) {
                let melhorLivre = -Infinity;
                diasAlvo.forEach((d) => {
                    const cap = obterCapacidadeDiaMin(d, config);
                    const ocup = (ocupacao[d] || []).reduce((a, x) => a + (Number(x.duracao_min) || 30), 0);
                    if (cap - ocup > melhorLivre) {
                        melhorLivre = cap - ocup;
                        destino = d;
                    }
                });
            }
            const slot = encontrarHorarioTurnoDia(destino, item.turno || 'tarde', item.duracao_min, ocupacao[destino], config);
            ocupacao[destino].push({ ...item, data: destino });
            return {
                item,
                acao: 'mover',
                novaData: destino,
                novoTurno: slot.turno,
                novaHora: slot.hora_inicio,
                motivo: urgenteCasa ? 'Tarefa diária/urgente trazida para hoje.' : `Encaixado no dia mais leve (${formatarDataCurtaBR(destino)}).`
            };
        });
    }

    function gerarPlanoDiaApertado({ dataISO, semanaISO, itensSemana = [], config = CONFIG_ROTINA_PADRAO }) {
        const dias = diasDaSemanaISO(semanaISO).filter((d) => d > dataISO);
        const futuros = dias.length > 0 ? dias : [somarDiasISO(dataISO, 1), somarDiasISO(dataISO, 2)];
        const pendentesHoje = itensSemana.filter((it) => it.data === dataISO && it.status !== 'concluida' && it.status !== 'pulada');

        const mantidos = [];
        const realocados = [];

        const ocupacao = {};
        futuros.forEach((d) => {
            ocupacao[d] = itensSemana.filter((it) => it.data === d && it.status !== 'pulada').map((it) => ({ ...it }));
        });

        pendentesHoje.forEach((it) => {
            if (it.fixo || it.travado || it.prioridade === 'alta') {
                mantidos.push(it);
                return;
            }
            let destino = futuros[0];
            let maiorFolga = -Infinity;
            futuros.forEach((d) => {
                if (it.categoria === 'treino' && (ocupacao[d] || []).some((x) => x.categoria === 'treino')) return;
                const cap = obterCapacidadeDiaMin(d, config);
                const ocup = (ocupacao[d] || []).reduce((a, x) => a + (Number(x.duracao_min) || 30), 0);
                if (cap - ocup > maiorFolga) {
                    maiorFolga = cap - ocup;
                    destino = d;
                }
            });
            const slot = encontrarHorarioTurnoDia(destino, it.turno || 'tarde', it.duracao_min, ocupacao[destino], config);
            ocupacao[destino].push({ ...it, data: destino });
            realocados.push({
                item: it,
                novaData: destino,
                novoTurno: slot.turno,
                novaHora: slot.hora_inicio
            });
        });

        return { mantidos, realocados };
    }

    // ==================== INTÉRPRETE DE ÁUDIO / VOZ ====================
    function extrairDataDeTexto(textoNorm, hoje) {
        if (/\bhoje\b/.test(textoNorm)) return hoje;
        if (/\bamanha\b/.test(textoNorm)) return somarDiasISO(hoje, 1);
        if (/\bdepois de amanha\b/.test(textoNorm)) return somarDiasISO(hoje, 2);
        const mapaDias = [
            { re: /\bsegunda\b/, dow: 1 },
            { re: /\bterca\b/, dow: 2 },
            { re: /\bquarta\b/, dow: 3 },
            { re: /\bquinta\b/, dow: 4 },
            { re: /\bsexta\b/, dow: 5 },
            { re: /\bsabado\b/, dow: 6 },
            { re: /\bdomingo\b/, dow: 0 }
        ];
        const dtHoje = parseISO(hoje) || new Date();
        const dowHoje = dtHoje.getDay();
        for (const d of mapaDias) {
            if (d.re.test(textoNorm)) {
                let diff = (d.dow - dowHoje + 7) % 7;
                if (diff === 0) diff = 7;
                return somarDiasISO(hoje, diff);
            }
        }
        return null;
    }

    function extrairHoraDeTexto(textoNorm) {
        const m1 = textoNorm.match(/\b(\d{1,2})\s*(?:h|:)\s*(\d{2})?\b/);
        if (m1) {
            const h = Math.min(23, Number(m1[1]));
            const min = m1[2] ? Math.min(59, Number(m1[2])) : 0;
            return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
        }
        const m2 = textoNorm.match(/\bas\s+(\d{1,2})\b/);
        if (m2) {
            const h = Math.min(23, Number(m2[1]));
            return `${String(h).padStart(2, '0')}:00`;
        }
        return '';
    }

    function extrairDuracaoDeTexto(textoNorm) {
        const mH = textoNorm.match(/(\d+(?:[.,]\d+)?)\s*horas?/);
        if (mH) return Math.round(Number(mH[1].replace(',', '.')) * 60);
        const mM = textoNorm.match(/(\d+)\s*(?:min|minutos?)/);
        if (mM) return Math.max(10, Number(mM[1]));
        return 60;
    }

    function extrairTurnoDeTexto(textoNorm, hora) {
        if (hora) return turnoPorHora(hora);
        if (/\bmanha\b/.test(textoNorm)) return 'manha';
        if (/\btarde\b/.test(textoNorm)) return 'tarde';
        if (/\bnoite\b/.test(textoNorm)) return 'noite';
        return 'tarde';
    }

    function inferirCategoriaDeTexto(textoNorm) {
        if (/\btreino|academia|musculacao|cardio|corrida\b/.test(textoNorm)) return 'treino';
        if (/\bestud|prova|revisao|materia|ler artigo|faculdade\b/.test(textoNorm)) return 'estudo';
        if (/\bmercado|supermercado|compras|feira\b/.test(textoNorm)) return 'mercado';
        if (/\blavar|limpar|faxina|lixo|louca|roupa|casa\b/.test(textoNorm)) return 'casa';
        if (/\bpagar|conta|boleto|banco|financa\b/.test(textoNorm)) return 'financas';
        if (/\bcinema|bar|restaurante|filme|role|descanso|jogo|jogar|lazer\b/.test(textoNorm)) return 'lazer';
        if (/\bdentista|medico|consulta|reuniao|aula|compromisso\b/.test(textoNorm)) return 'compromisso';
        return 'tarefa';
    }

    function encontrarMelhorEventoPorTexto(textoNorm, eventos) {
        let melhor = null;
        let melhorPontos = 0;
        const palavras = textoNorm.split(/\s+/).filter((w) => w.length >= 3 && !['mover', 'mudar', 'adiar', 'passar', 'para', 'hoje', 'amanha', 'concluir', 'marcar', 'feito', 'apagar', 'remover', 'excluir', 'cancelar', 'evento', 'tarefa', 'bloco'].includes(w));
        (eventos || []).forEach((ev) => {
            const tit = normalizar(ev.titulo || '');
            let pts = 0;
            palavras.forEach((p) => {
                if (tit.includes(p)) pts += p.length;
            });
            if (pts > melhorPontos) {
                melhorPontos = pts;
                melhor = ev;
            }
        });
        return melhorPontos >= 3 ? melhor : null;
    }

    function interpretarComandoVozLocal(texto, ctx = {}) {
        const hoje = ctx.hoje || hojeISO();
        const tNorm = normalizar(texto || '');
        if (!tNorm) return { resumo: 'Nenhum comando identificado.', acoes: [] };

        if (/\bdia apertado|imprevisto|modo sobrevivencia\b/.test(tNorm)) {
            return {
                resumo: 'Ativar Modo Dia Apertado para hoje',
                acoes: [{ tipo: 'modo_dia_apertado', data: hoje, descricao: 'Manter prioridades altas/fixas hoje e realocar o restante.' }]
            };
        }
        if (/\brealocar|replanejar|atrasad|pendente\b/.test(tNorm)) {
            return {
                resumo: 'Realocar pendências atrasadas automaticamente',
                acoes: [{ tipo: 'realocar_atrasos', descricao: 'Abrir triagem de realocação inteligente das pendências.' }]
            };
        }
        if (/\bdistribuir semana|organizar semana|montar semana\b/.test(tNorm)) {
            return {
                resumo: 'Distribuir metas e To-Do na semana',
                acoes: [{ tipo: 'distribuir_semana', descricao: 'Executar distribuidor inteligente da semana.' }]
            };
        }

        const dataAlvo = extrairDataDeTexto(tNorm, hoje);
        const horaAlvo = extrairHoraDeTexto(tNorm);
        const duracao = extrairDuracaoDeTexto(tNorm);
        const turnoAlvo = extrairTurnoDeTexto(tNorm, horaAlvo);
        const alvoEv = encontrarMelhorEventoPorTexto(tNorm, ctx.itensSemana || []);

        if (/\b(concluir|conclui|terminei|fiz|feito|finalizar|marcar como feito)\b/.test(tNorm) && alvoEv) {
            return {
                resumo: `Concluir "${alvoEv.titulo}"`,
                acoes: [{ tipo: 'concluir_evento', evento_id: alvoEv.id, titulo: alvoEv.titulo, descricao: `Marcar "${alvoEv.titulo}" como concluído.` }]
            };
        }

        if (/\b(excluir|apagar|remover|cancelar|deletar|tira)\b/.test(tNorm) && alvoEv) {
            return {
                resumo: `Remover "${alvoEv.titulo}"`,
                acoes: [{ tipo: 'excluir_evento', evento_id: alvoEv.id, titulo: alvoEv.titulo, descricao: `Remover "${alvoEv.titulo}" da agenda.` }]
            };
        }

        if (/\b(mover|mudar|adiar|passar|trocar|jogar)\b/.test(tNorm) && alvoEv) {
            const novaData = dataAlvo || somarDiasISO(alvoEv.data || hoje, 1);
            return {
                resumo: `Mover "${alvoEv.titulo}" para ${formatarDataCurtaBR(novaData)}`,
                acoes: [{
                    tipo: 'mover_evento',
                    evento_id: alvoEv.id,
                    titulo: alvoEv.titulo,
                    nova_data: novaData,
                    nova_hora: horaAlvo || alvoEv.hora_inicio || '',
                    novo_turno: turnoAlvo,
                    descricao: `Mover "${alvoEv.titulo}" para ${diaSemanaCurto(novaData)} (${formatarDataCurtaBR(novaData)})${horaAlvo ? ' às ' + horaAlvo : ''}.`
                }]
            };
        }

        if (/\b(to-do|todo|lista da semana|lembrar de|tarefa da semana)\b/.test(tNorm) && !dataAlvo) {
            const cat = inferirCategoriaDeTexto(tNorm);
            return {
                resumo: `Adicionar à To-Do da semana`,
                acoes: [{
                    tipo: 'adicionar_todo',
                    titulo: texto.trim(),
                    duracao_min: duracao,
                    categoria: cat,
                    prioridade: 'media',
                    descricao: `Adicionar "${texto.trim()}" (${formatarDuracao(duracao)}) à To-Do da semana.`
                }]
            };
        }

        // Default: criar evento
        const cat = inferirCategoriaDeTexto(tNorm);
        const dataFinal = dataAlvo || hoje;
        return {
            resumo: `Agendar "${texto.trim()}" em ${formatarDataCurtaBR(dataFinal)}`,
            acoes: [{
                tipo: 'criar_evento',
                titulo: texto.trim().replace(/^(agendar|colocar|marcar|adicionar|criar)\s+/i, ''),
                data: dataFinal,
                hora_inicio: horaAlvo,
                turno: turnoAlvo,
                duracao_min: duracao,
                categoria: cat,
                fixo: cat === 'compromisso' || Boolean(horaAlvo),
                descricao: `Criar ${CATEGORIAS_ROTINA[cat]?.label || 'bloco'} em ${diaSemanaCurto(dataFinal)} (${formatarDataCurtaBR(dataFinal)})${horaAlvo ? ' às ' + horaAlvo : ''} (${formatarDuracao(duracao)}).`
            }]
        };
    }

    async function interpretarComandoVozIA({ texto, audioBase64, audioMime, apiKey, ctx = {} }) {
        const hoje = ctx.hoje || hojeISO();
        const diasSemana = diasDaSemanaISO(ctx.semanaISO || hoje).map((d) => `${diaSemanaCompleto(d)}: ${d}`);
        const resumoEventos = (ctx.itensSemana || []).slice(0, 45).map((e) => ({
            id: e.id, titulo: e.titulo, data: e.data, hora: e.hora_inicio || '', turno: e.turno, categoria: e.categoria, status: e.status
        }));
        const resumoTodos = (ctx.todosManuais || []).slice(0, 25).map((t) => ({
            id: t.id, titulo: t.titulo, status: t.status, duracao_min: t.duracao_min
        }));

        const prompt = `Você é o assistente de agenda inteligente da aba "Rotina". Interprete o comando do usuário (texto ou áudio) e retorne APENAS um JSON válido no formato:
{
  "resumo": "frase curta do que será feito",
  "acoes": [
    {
      "tipo": "criar_evento" | "mover_evento" | "concluir_evento" | "excluir_evento" | "adicionar_todo" | "concluir_todo" | "realocar_atrasos" | "modo_dia_apertado" | "distribuir_semana",
      "evento_id": "id exato de EVENTOS_ATUAIS quando aplicável",
      "todo_id": "id exato de TODO_SEMANA quando aplicável",
      "titulo": "título curto e limpo",
      "data": "YYYY-MM-DD",
      "nova_data": "YYYY-MM-DD",
      "hora_inicio": "HH:MM ou vazio",
      "nova_hora": "HH:MM ou vazio",
      "turno": "manha | tarde | noite",
      "novo_turno": "manha | tarde | noite",
      "duracao_min": 60,
      "categoria": "compromisso | treino | estudo | casa | mercado | financas | lazer | tarefa",
      "prioridade": "alta | media | baixa",
      "fixo": true,
      "descricao": "descrição amigável em português da alteração"
    }
  ]
}

CONTEXTO TEMPORAL:
- Hoje: ${hoje} (${diaSemanaCompleto(hoje)})
- Dias da semana exibida: ${diasSemana.join(', ')}

EVENTOS_ATUAIS:
${JSON.stringify(resumoEventos)}

TODO_SEMANA:
${JSON.stringify(resumoTodos)}

${texto ? `COMANDO DO USUÁRIO: "${texto.trim()}"` : 'COMANDO ENVIADO EM ÁUDIO ANEXO.'}

Regras:
- Converta referências relativas ("hoje", "amanhã", "sexta") usando a data exata YYYY-MM-DD.
- Se for mover, concluir ou excluir um item existente, localize o evento_id ou todo_id correspondente.
- Retorne um array "acoes" (pode ter 1 ou mais ações se o usuário pedir várias coisas no mesmo áudio).`;

        const parts = [{ text: prompt }];
        if (audioBase64 && audioMime) {
            parts.push({ inline_data: { mime_type: audioMime, data: audioBase64 } });
        }
        return window.chamarGeminiJSON(apiKey, parts, { temperature: 0.1 });
    }

    window.RotinaCore = {
        MEMBROS_CASA_ROTINA,
        ROTINA_THEMES,
        CATEGORIAS_ROTINA,
        TURNOS_ROTINA,
        DIAS_SEMANA_CURTO,
        DIAS_SEMANA_COMPLETO,
        CONFIG_ROTINA_PADRAO,
        parseISO,
        somarDiasISO,
        diffDiasISO,
        inicioSemanaISO,
        diasDaSemanaISO,
        formatarDataBR,
        formatarDataCurtaBR,
        diaSemanaCurto,
        diaSemanaCompleto,
        horaParaMin,
        minParaHora,
        turnoPorHora,
        formatarDuracao,
        corCategoria,
        inferirCategoriaDeEvento,
        mesclarConfigRotina,
        montarItensSemana,
        montarMetasEToDoSemana,
        obterCapacidadeDiaMin,
        calcularCapacidadeSemana,
        distribuirSemanaInteligente,
        proporRealocacaoPendencias,
        gerarPlanoDiaApertado,
        interpretarComandoVozLocal,
        interpretarComandoVozIA
    };
})();
