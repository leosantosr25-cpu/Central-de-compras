(function () {
    const { fmtLocal, hojeISO, normalizar, slug } = window;

    const ESTUDOS_CORES = [
        { id: 'teal', hex: '#467573', bg: '#eff4f4', nome: 'Verde Petróleo' },
        { id: 'indigo', hex: '#4e6f8f', bg: '#eef2f6', nome: 'Azul Aço' },
        { id: 'amber', hex: '#b45309', bg: '#fef3c7', nome: 'Âmbar' },
        { id: 'rose', hex: '#be123c', bg: '#ffe4e6', nome: 'Vinho' },
        { id: 'emerald', hex: '#047857', bg: '#d1fae5', nome: 'Esmeralda' },
        { id: 'purple', hex: '#6d28d9', bg: '#ede9fe', nome: 'Violeta' },
        { id: 'sky', hex: '#0369a1', bg: '#e0f2fe', nome: 'Céu' },
        { id: 'terra', hex: '#8f654a', bg: '#f6f1ed', nome: 'Terracota' }
    ];

    const STATUS_APRENDIZAGEM = [
        { id: 'nao_iniciado', label: 'Não iniciado', cor: 'bg-slate-200 text-slate-700' },
        { id: 'em_andamento', label: 'Em andamento', cor: 'bg-sky-100 text-sky-800' },
        { id: 'estudado', label: 'Estudado', cor: 'bg-emerald-100 text-emerald-800' },
        { id: 'revisar', label: 'Revisar', cor: 'bg-amber-100 text-amber-800' },
        { id: 'dominado', label: 'Dominado', cor: 'bg-violet-100 text-violet-800' }
    ];

    const TIPOS_ATIVIDADE_ESTUDO = [
        { id: 'teoria', label: 'Estudo teórico' },
        { id: 'leitura', label: 'Leitura' },
        { id: 'questoes', label: 'Resolução de questões' },
        { id: 'revisao', label: 'Revisão' },
        { id: 'simulado', label: 'Simulado' },
        { id: 'aula', label: 'Aula' },
        { id: 'pesquisa', label: 'Pesquisa' },
        { id: 'outros', label: 'Outros' }
    ];

    const CATEGORIAS_OBJETIVO = [
        'Concurso', 'Vestibular / ENEM', 'Graduação / Pós', 'Idioma', 'Curso', 'Prova / Certificação', 'Habilidade / Carreira', 'Outros'
    ];

    const TIPOS_COMPROMISSO = [
        'Prova', 'Trabalho', 'Seminário', 'Entrega', 'Inscrição', 'Concurso', 'Simulado', 'Outro'
    ];

    const TIPOS_MATERIAL = [
        { id: 'link', label: 'Link' },
        { id: 'pdf', label: 'PDF / Doc' },
        { id: 'video', label: 'Vídeo' },
        { id: 'aula', label: 'Aula' },
        { id: 'livro', label: 'Livro' },
        { id: 'site', label: 'Site' },
        { id: 'anotacao', label: 'Anotação' },
        { id: 'outros', label: 'Outro' }
    ];

    const PRIORIDADES = [
        { id: 'alta', label: 'Alta', cor: 'bg-rose-100 text-rose-700' },
        { id: 'media', label: 'Média', cor: 'bg-amber-100 text-amber-700' },
        { id: 'baixa', label: 'Baixa', cor: 'bg-slate-200 text-slate-700' }
    ];

    const DIAS_SEMANA_CURTO = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const DIAS_SEMANA_COMPLETO = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    const MESES_CURTO = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

    const CONFIG_ESTUDOS_PADRAO = {
        id: 'principal',
        meta_semanal_horas: 10,
        pomodoro_foco_min: 25,
        pomodoro_pausa_min: 5,
        intervalos_revisao: [1, 7, 15, 30],
        disponibilidade: {
            0: { ativo: false, inicio: '09:00', fim: '12:00' },
            1: { ativo: true, inicio: '19:00', fim: '22:00' },
            2: { ativo: true, inicio: '19:00', fim: '22:00' },
            3: { ativo: true, inicio: '19:00', fim: '22:00' },
            4: { ativo: true, inicio: '19:00', fim: '22:00' },
            5: { ativo: true, inicio: '19:00', fim: '21:30' },
            6: { ativo: true, inicio: '09:00', fim: '13:00' }
        },
        horarios_fixos: [],
        ciclo_ativo: false,
        ciclo_fila: [],
        ciclo_indice: 0
    };

    // ==================== DATAS E HORAS ====================
    function parseISO(iso) {
        if (!iso) return null;
        const p = String(iso).split('-').map(Number);
        if (p.length !== 3 || !p[0] || !p[1] || !p[2]) return null;
        return new Date(p[0], p[1] - 1, p[2]);
    }

    function somarDiasISO(iso, dias) {
        const d = parseISO(iso) || new Date();
        d.setDate(d.getDate() + Number(dias || 0));
        return fmtLocal(d);
    }

    function diffDiasISO(isoAlvo, isoBase) {
        const a = parseISO(isoAlvo);
        const b = parseISO(isoBase || hojeISO());
        if (!a || !b) return null;
        return Math.round((a - b) / 86400000);
    }

    function inicioSemanaISO(iso) {
        const d = parseISO(iso || hojeISO()) || new Date();
        const dow = d.getDay(); // 0=Dom..6=Sab
        const diff = dow === 0 ? -6 : 1 - dow; // segunda-feira
        d.setDate(d.getDate() + diff);
        return fmtLocal(d);
    }

    function formatarDataBR(iso) {
        const d = parseISO(iso);
        if (!d) return '—';
        return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    }

    function formatarDataCurtaBR(iso) {
        const d = parseISO(iso);
        if (!d) return '—';
        return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    }

    function horaParaMin(hhmm) {
        if (!hhmm || !String(hhmm).includes(':')) return 0;
        const [h, m] = String(hhmm).split(':').map(Number);
        return (Number(h) || 0) * 60 + (Number(m) || 0);
    }

    function minParaHora(min) {
        const m = Math.max(0, Math.min(23 * 60 + 59, Math.round(Number(min) || 0)));
        return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    }

    function formatarHorasMin(minutos) {
        const m = Math.max(0, Math.round(Number(minutos) || 0));
        const h = Math.floor(m / 60);
        const r = m % 60;
        if (h === 0) return `${r}m`;
        if (r === 0) return `${h}h`;
        return `${h}h ${r}m`;
    }

    function formatarCronometro(segundos) {
        const s = Math.max(0, Math.floor(Number(segundos) || 0));
        const h = Math.floor(s / 3600);
        const m = Math.floor((s % 3600) / 60);
        const r = s % 60;
        if (h > 0) return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
        return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    }

    function saudacaoHorario() {
        const h = new Date().getHours();
        if (h < 12) return 'Bom dia';
        if (h < 18) return 'Boa tarde';
        return 'Boa noite';
    }

    function tocarAlertaEstudo() {
        try {
            if (navigator.vibrate) navigator.vibrate([220, 100, 220]);
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            const ctx = new AudioCtx();
            [0, 0.22, 0.44].forEach((delay, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.value = idx === 2 ? 1046 : 784;
                gain.gain.setValueAtTime(0.12, ctx.currentTime + delay);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.16);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(ctx.currentTime + delay);
                osc.stop(ctx.currentTime + delay + 0.18);
            });
            if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                new Notification('Central de Estudos', { body: 'Bloco do Pomodoro concluído!' });
            }
        } catch (e) {}
    }

    function calcularProgressoObjetivo(obj) {
        if (!obj) return 0;
        const etapas = obj.etapas || [];
        if (etapas.length > 0) {
            const concluidas = etapas.filter(e => e.status === 'concluida').length;
            const andamento = etapas.filter(e => e.status === 'em_andamento').length;
            return Math.round(((concluidas + andamento * 0.5) / etapas.length) * 100);
        }
        return Math.max(0, Math.min(100, Number(obj.progresso_manual) || 0));
    }

    // ==================== CONTRATO AGENDA (usuarios/{uid}/agenda_eventos) ====================
    function criarDocAgendaDeSessao(sessaoPlan, materia) {
        const dur = Number(sessaoPlan.duracao_min) || 60;
        const ini = sessaoPlan.hora_inicio || '19:00';
        const fim = sessaoPlan.hora_fim || minParaHora(horaParaMin(ini) + dur);
        return {
            id: `est_plan_${sessaoPlan.id}`,
            titulo: `${materia ? materia.nome : (sessaoPlan.materia_nome || 'Estudo')}${sessaoPlan.conteudo_nome ? ' — ' + sessaoPlan.conteudo_nome : ''}`,
            data: sessaoPlan.data,
            hora_inicio: ini,
            hora_fim: fim,
            duracao_min: dur,
            origem: 'estudos',
            origem_id: sessaoPlan.id,
            categoria: 'estudo',
            cor: (materia && materia.cor) || '#467573',
            status: sessaoPlan.status || 'pendente',
            observacoes: sessaoPlan.observacoes || '',
            atualizado_em: new Date().toISOString()
        };
    }

    function criarDocAgendaDeCompromisso(comp) {
        return {
            id: `est_comp_${comp.id}`,
            titulo: `[${comp.tipo || 'Compromisso'}] ${comp.nome}`,
            data: comp.data,
            hora_inicio: comp.hora || '09:00',
            hora_fim: comp.hora ? minParaHora(horaParaMin(comp.hora) + 60) : '10:00',
            duracao_min: 60,
            origem: 'estudos_compromisso',
            origem_id: comp.id,
            categoria: 'prova',
            cor: '#be123c',
            status: comp.status || 'pendente',
            observacoes: comp.descricao || '',
            atualizado_em: new Date().toISOString()
        };
    }

    // ==================== ESTATÍSTICAS REAIS ====================
    function calcularEstatisticasEstudos({ sessoes, planejamento, objetivos, materias, conteudos, compromissos, config }) {
        const hoje = hojeISO();
        const iniSem = inicioSemanaISO(hoje);
        const mesAtual = hoje.slice(0, 7);

        let minHoje = 0;
        let minSemana = 0;
        let minMes = 0;
        let questoesTotal = 0;
        let acertosTotal = 0;
        const diasComEstudo = new Set();

        (sessoes || []).forEach(s => {
            const dur = Number(s.duracao_min) || 0;
            if (s.data) diasComEstudo.add(s.data);
            if (s.data === hoje) minHoje += dur;
            if (s.data && s.data >= iniSem && s.data <= somarDiasISO(iniSem, 6)) minSemana += dur;
            if (s.data && s.data.slice(0, 7) === mesAtual) minMes += dur;
            questoesTotal += Number(s.questoes_total) || 0;
            acertosTotal += Number(s.questoes_acertos) || 0;
        });

        // Sequência (streak) de dias consecutivos até hoje ou ontem
        let sequencia = 0;
        let cursor = diasComEstudo.has(hoje) ? hoje : somarDiasISO(hoje, -1);
        while (diasComEstudo.has(cursor)) {
            sequencia++;
            cursor = somarDiasISO(cursor, -1);
            if (sequencia > 1000) break;
        }

        const tarefasPendentes = (planejamento || []).filter(p => p.status !== 'concluida').length;
        const tarefasConcluidas = (planejamento || []).filter(p => p.status === 'concluida').length;
        const atrasadas = (planejamento || []).filter(p => p.status !== 'concluida' && p.data && p.data < hoje);

        const objetivosAtivos = (objetivos || []).filter(o => o.status !== 'concluido' && o.status !== 'arquivado');
        const progressoObjetivos = objetivosAtivos.length
            ? Math.round(objetivosAtivos.reduce((acc, o) => acc + calcularProgressoObjetivo(o), 0) / objetivosAtivos.length)
            : (objetivos && objetivos.length ? Math.round(objetivos.reduce((acc, o) => acc + calcularProgressoObjetivo(o), 0) / objetivos.length) : 0);

        const revisoesPendentes = (conteudos || []).filter(c => {
            if (!c.revisao_ativa) return false;
            return !c.proxima_revisao || c.proxima_revisao <= hoje;
        });

        const compromissosProximos = (compromissos || [])
            .filter(c => c.status !== 'concluido' && c.data && c.data >= hoje)
            .sort((a, b) => (a.data || '').localeCompare(b.data || ''));

        const metaSemMin = (Number(config && config.meta_semanal_horas) || 10) * 60;
        const pctMetaSemana = metaSemMin > 0 ? Math.min(100, Math.round((minSemana / metaSemMin) * 100)) : 0;
        const taxaAcertoGeral = questoesTotal > 0 ? Math.round((acertosTotal / questoesTotal) * 100) : null;

        return {
            minHoje,
            minSemana,
            minMes,
            horasSemana: +(minSemana / 60).toFixed(1),
            horasMes: +(minMes / 60).toFixed(1),
            totalSessoes: (sessoes || []).length,
            sequencia,
            tarefasPendentes,
            tarefasConcluidas,
            atrasadas,
            progressoObjetivos,
            revisoesPendentes,
            compromissosProximos,
            pctMetaSemana,
            metaSemMin,
            questoesTotal,
            acertosTotal,
            taxaAcertoGeral
        };
    }

    // ==================== SÉRIES PARA GRÁFICOS (DIÁRIO, SEMANAL, MENSAL) ====================
    function calcularSeriesGraficos({ sessoes, planejamento, materias, conteudos, objetivos }) {
        const hoje = hojeISO();

        // 1. DIÁRIO (últimos 14 dias)
        const diario = [];
        for (let i = 13; i >= 0; i--) {
            const d = somarDiasISO(hoje, -i);
            const dt = parseISO(d);
            const sessDia = (sessoes || []).filter(s => s.data === d);
            const planDia = (planejamento || []).filter(p => p.data === d);
            const minReal = sessDia.reduce((a, s) => a + (Number(s.duracao_min) || 0), 0);
            const minPlan = planDia.reduce((a, p) => a + (Number(p.duracao_min) || 0), 0);
            const qTot = sessDia.reduce((a, s) => a + (Number(s.questoes_total) || 0), 0);
            const qAce = sessDia.reduce((a, s) => a + (Number(s.questoes_acertos) || 0), 0);
            diario.push({
                chave: d,
                label: `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`,
                sub: DIAS_SEMANA_CURTO[dt.getDay()],
                horasReal: +(minReal / 60).toFixed(2),
                horasPlan: +(minPlan / 60).toFixed(2),
                minReal,
                minPlan,
                sessoes: sessDia.length,
                questoes: qTot,
                acertos: qAce,
                taxaAcerto: qTot > 0 ? Math.round((qAce / qTot) * 100) : null
            });
        }

        // 2. SEMANAL (últimas 8 semanas)
        const semanal = [];
        const iniAtual = inicioSemanaISO(hoje);
        for (let w = 7; w >= 0; w--) {
            const ini = somarDiasISO(iniAtual, -w * 7);
            const fim = somarDiasISO(ini, 6);
            const sessSem = (sessoes || []).filter(s => s.data && s.data >= ini && s.data <= fim);
            const planSem = (planejamento || []).filter(p => p.data && p.data >= ini && p.data <= fim);
            const minReal = sessSem.reduce((a, s) => a + (Number(s.duracao_min) || 0), 0);
            const minPlan = planSem.reduce((a, p) => a + (Number(p.duracao_min) || 0), 0);
            const qTot = sessSem.reduce((a, s) => a + (Number(s.questoes_total) || 0), 0);
            const qAce = sessSem.reduce((a, s) => a + (Number(s.questoes_acertos) || 0), 0);
            semanal.push({
                chave: ini,
                label: w === 0 ? 'Atual' : formatarDataCurtaBR(ini),
                sub: `${formatarDataCurtaBR(ini)}-${formatarDataCurtaBR(fim)}`,
                horasReal: +(minReal / 60).toFixed(2),
                horasPlan: +(minPlan / 60).toFixed(2),
                minReal,
                minPlan,
                sessoes: sessSem.length,
                questoes: qTot,
                acertos: qAce,
                taxaAcerto: qTot > 0 ? Math.round((qAce / qTot) * 100) : null
            });
        }

        // 3. MENSAL (últimos 6 meses)
        const mensal = [];
        const agora = new Date();
        for (let m = 5; m >= 0; m--) {
            const dt = new Date(agora.getFullYear(), agora.getMonth() - m, 1);
            const prefixo = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
            const sessMes = (sessoes || []).filter(s => s.data && s.data.slice(0, 7) === prefixo);
            const planMes = (planejamento || []).filter(p => p.data && p.data.slice(0, 7) === prefixo);
            const minReal = sessMes.reduce((a, s) => a + (Number(s.duracao_min) || 0), 0);
            const minPlan = planMes.reduce((a, p) => a + (Number(p.duracao_min) || 0), 0);
            const qTot = sessMes.reduce((a, s) => a + (Number(s.questoes_total) || 0), 0);
            const qAce = sessMes.reduce((a, s) => a + (Number(s.questoes_acertos) || 0), 0);
            mensal.push({
                chave: prefixo,
                label: `${MESES_CURTO[dt.getMonth()]}/${String(dt.getFullYear()).slice(2)}`,
                sub: prefixo,
                horasReal: +(minReal / 60).toFixed(2),
                horasPlan: +(minPlan / 60).toFixed(2),
                minReal,
                minPlan,
                sessoes: sessMes.length,
                questoes: qTot,
                acertos: qAce,
                taxaAcerto: qTot > 0 ? Math.round((qAce / qTot) * 100) : null
            });
        }

        // 4. Distribuição por matéria
        const matMap = new Map();
        (materias || []).forEach(m => matMap.set(m.id, { id: m.id, nome: m.nome, cor: m.cor || '#467573', minReal: 0, minPlan: 0, sessoes: 0, questoes: 0, acertos: 0 }));
        (sessoes || []).forEach(s => {
            const id = s.materia_id || '__sem__';
            if (!matMap.has(id)) matMap.set(id, { id, nome: s.materia_nome || 'Sem matéria', cor: '#64748b', minReal: 0, minPlan: 0, sessoes: 0, questoes: 0, acertos: 0 });
            const item = matMap.get(id);
            item.minReal += Number(s.duracao_min) || 0;
            item.sessoes += 1;
            item.questoes += Number(s.questoes_total) || 0;
            item.acertos += Number(s.questoes_acertos) || 0;
        });
        (planejamento || []).forEach(p => {
            const id = p.materia_id || '__sem__';
            if (matMap.has(id)) matMap.get(id).minPlan += Number(p.duracao_min) || 0;
        });
        const porMateria = Array.from(matMap.values())
            .filter(m => m.minReal > 0 || m.minPlan > 0)
            .map(m => ({ ...m, horasReal: +(m.minReal / 60).toFixed(1), taxaAcerto: m.questoes > 0 ? Math.round((m.acertos / m.questoes) * 100) : null }))
            .sort((a, b) => b.minReal - a.minReal);

        // 5. Frequência por dia da semana
        const porDiaSemana = DIAS_SEMANA_CURTO.map((label, idx) => ({ dia: idx, label, minReal: 0, sessoes: 0 }));
        (sessoes || []).forEach(s => {
            const dt = parseISO(s.data);
            if (!dt) return;
            const d = dt.getDay();
            porDiaSemana[d].minReal += Number(s.duracao_min) || 0;
            porDiaSemana[d].sessoes += 1;
        });

        // 6. Progresso dos objetivos
        const progressoObjetivos = (objetivos || []).map(o => {
            const matsObj = (materias || []).filter(m => m.objetivo_id === o.id).map(m => m.id);
            const minObj = (sessoes || []).filter(s => s.objetivo_id === o.id || matsObj.includes(s.materia_id)).reduce((a, s) => a + (Number(s.duracao_min) || 0), 0);
            return {
                id: o.id,
                nome: o.nome,
                status: o.status || 'ativo',
                prazo: o.prazo || '',
                progresso: calcularProgressoObjetivo(o),
                horasEstudadas: +(minObj / 60).toFixed(1)
            };
        });

        return { diario, semanal, mensal, porMateria, porDiaSemana, progressoObjetivos };
    }

    // ==================== DETECÇÃO DE CONFLITOS & ASSISTENTE DE PLANEJAMENTO ====================
    function obterBlocosOcupadosDia(dataISO, { planejamento, agendaEventos, treinosSessoes, config, ignorarId }) {
        const blocos = [];
        const dt = parseISO(dataISO);
        const dow = dt ? dt.getDay() : -1;

        // 1. Outras sessões de estudo planejadas no mesmo dia
        (planejamento || []).forEach(p => {
            if (p.data !== dataISO || p.id === ignorarId) return;
            const ini = horaParaMin(p.hora_inicio || '19:00');
            const fim = p.hora_fim ? horaParaMin(p.hora_fim) : ini + (Number(p.duracao_min) || 60);
            blocos.push({ inicio: ini, fim, origem: 'estudo', titulo: p.materia_nome || 'Sessão de estudo' });
        });

        // 2. Eventos da agenda pessoal (exceto os já vindos do próprio planejamento de estudos para não duplicar)
        (agendaEventos || []).forEach(ev => {
            if (ev.data !== dataISO) return;
            if (ev.origem === 'estudos' && ev.origem_id === ignorarId) return;
            if (ev.origem === 'estudos') return; // já computado acima
            const ini = horaParaMin(ev.hora_inicio || '09:00');
            const fim = ev.hora_fim ? horaParaMin(ev.hora_fim) : ini + (Number(ev.duracao_min) || 60);
            blocos.push({ inicio: ini, fim, origem: ev.origem || 'agenda', titulo: ev.titulo || 'Compromisso na agenda' });
        });

        // 3. Horários fixos semanais configurados pelo usuário (ex: Trabalho, Faculdade, Treino fixo)
        ((config && config.horarios_fixos) || []).forEach(hf => {
            if (Array.isArray(hf.dias) && hf.dias.includes(dow)) {
                blocos.push({
                    inicio: horaParaMin(hf.inicio),
                    fim: horaParaMin(hf.fim),
                    origem: 'rotina_fixa',
                    titulo: hf.titulo || 'Compromisso fixo'
                });
            }
        });

        // 4. Histórico real de treinos no mesmo dia da semana (últimas 4 semanas -> alerta suave se costuma treinar nesse horário)
        if (treinosSessoes && treinosSessoes.length && dow >= 0) {
            const limite = somarDiasISO(hojeISO(), -28);
            const treinosNoDow = treinosSessoes.filter(t => {
                if (!t.data || t.data < limite) return false;
                const td = parseISO(t.data);
                return td && td.getDay() === dow && t.inicio_iso;
            });
            if (treinosNoDow.length >= 2) {
                const ultimo = treinosNoDow[0];
                const dtIni = new Date(ultimo.inicio_iso);
                if (!isNaN(dtIni.getTime())) {
                    const ini = dtIni.getHours() * 60 + dtIni.getMinutes();
                    const dur = Number(ultimo.duracao_min) || 60;
                    blocos.push({ inicio: ini, fim: ini + dur, origem: 'treino_habitual', titulo: `Treino habitual (${ultimo.titulo || 'Academia'})`, suave: true });
                }
            }
        }

        return blocos.sort((a, b) => a.inicio - b.inicio);
    }

    function detectarConflitosHorario(dataISO, horaInicio, duracaoMin, ctx) {
        const ini = horaParaMin(horaInicio);
        const fim = ini + (Number(duracaoMin) || 60);
        const ocupados = obterBlocosOcupadosDia(dataISO, ctx || {});
        return ocupados.filter(b => ini < b.fim && fim > b.inicio);
    }

    function encontrarSlotLivreDia(dataISO, duracaoMin, ctx) {
        const dt = parseISO(dataISO);
        if (!dt) return null;
        const dow = dt.getDay();
        const disp = (ctx && ctx.config && ctx.config.disponibilidade && ctx.config.disponibilidade[dow]) || CONFIG_ESTUDOS_PADRAO.disponibilidade[dow];
        if (!disp || !disp.ativo) return null;

        const janIni = horaParaMin(disp.inicio || '19:00');
        const janFim = horaParaMin(disp.fim || '22:00');
        if (janFim - janIni < duracaoMin) return null;

        const ocupados = obterBlocosOcupadosDia(dataISO, ctx || {});
        let cursor = janIni;
        while (cursor + duracaoMin <= janFim) {
            const conflito = ocupados.find(b => cursor < b.fim && (cursor + duracaoMin) > b.inicio);
            if (!conflito) {
                return { hora_inicio: minParaHora(cursor), hora_fim: minParaHora(cursor + duracaoMin) };
            }
            cursor = Math.max(cursor + 15, conflito.fim + 10);
        }
        return null;
    }

    function gerarPropostaCronograma({ objetivoId, materiasSelecionadas, horasSemanais, dataInicio, numDias, duracaoSessaoMin, ctx }) {
        const inicio = dataInicio || hojeISO();
        const totalDias = Math.max(1, Math.min(30, Number(numDias) || 7));
        const durMin = Math.max(25, Math.min(180, Number(duracaoSessaoMin) || 60));
        const metaMinTotal = Math.round(((Number(horasSemanais) || 10) * 60) * (totalDias / 7));

        if (!materiasSelecionadas || !materiasSelecionadas.length) return [];

        // Pesos por prioridade
        const pesoPrio = { alta: 3, media: 2, baixa: 1 };
        const filaMaterias = [];
        materiasSelecionadas.forEach(m => {
            const p = pesoPrio[m.prioridade || 'media'] || 2;
            for (let i = 0; i < p; i++) filaMaterias.push(m);
        });

        const propostas = [];
        const planSimulado = [...((ctx && ctx.planejamento) || [])];
        let minAlocados = 0;
        let idxMat = 0;

        for (let offset = 0; offset < totalDias && minAlocados < metaMinTotal; offset++) {
            const dataDia = somarDiasISO(inicio, offset);
            // Evitar excesso no mesmo dia: máximo 2 sessões geradas por dia
            let sessoesNoDia = 0;
            while (sessoesNoDia < 2 && minAlocados < metaMinTotal) {
                const slot = encontrarSlotLivreDia(dataDia, durMin, { ...(ctx || {}), planejamento: planSimulado });
                if (!slot) break;
                const mat = filaMaterias[idxMat % filaMaterias.length];
                idxMat++;
                const conteudosMat = ((ctx && ctx.conteudos) || []).filter(c => c.materia_id === mat.id && c.status !== 'dominado');
                const proxConteudo = conteudosMat.find(c => c.status === 'revisar') || conteudosMat.find(c => c.status === 'em_andamento') || conteudosMat.find(c => c.status === 'nao_iniciado') || null;
                const tipo = proxConteudo && proxConteudo.status === 'revisar' ? 'revisao' : 'teoria';

                const nova = {
                    id: `prop_${Date.now()}_${offset}_${sessoesNoDia}_${idxMat}`,
                    data: dataDia,
                    hora_inicio: slot.hora_inicio,
                    hora_fim: slot.hora_fim,
                    duracao_min: durMin,
                    materia_id: mat.id,
                    materia_nome: mat.nome,
                    conteudo_id: proxConteudo ? proxConteudo.id : '',
                    conteudo_nome: proxConteudo ? proxConteudo.nome : '',
                    objetivo_id: objetivoId || mat.objetivo_id || '',
                    tipo,
                    status: 'pendente',
                    observacoes: 'Sugerido pelo Assistente de Planejamento'
                };
                propostas.push(nova);
                planSimulado.push(nova);
                minAlocados += durMin;
                sessoesNoDia++;
            }
        }
        return propostas;
    }

    function proporRedistribuicaoAtrasos({ atrasadas, ctx }) {
        const hoje = hojeISO();
        const planSimulado = [...((ctx && ctx.planejamento) || [])].filter(p => !atrasadas.some(a => a.id === p.id));
        const propostas = [];

        atrasadas.forEach((sess, idx) => {
            const dur = Number(sess.duracao_min) || 60;
            let alocada = null;
            // Espalha nos próximos 10 dias (preferindo 1 atrasada por dia para não sobrecarregar o dia seguinte)
            for (let offset = idx % 2; offset < 12; offset++) {
                const dia = somarDiasISO(hoje, offset);
                const jaTemRedist = propostas.filter(p => p.nova_data === dia).length;
                if (jaTemRedist >= 1 && offset < 6) continue;
                const slot = encontrarSlotLivreDia(dia, dur, { ...(ctx || {}), planejamento: planSimulado });
                if (slot) {
                    alocada = {
                        ...sess,
                        data_anterior: sess.data,
                        nova_data: dia,
                        nova_hora_inicio: slot.hora_inicio,
                        nova_hora_fim: slot.hora_fim
                    };
                    planSimulado.push({ ...sess, data: dia, hora_inicio: slot.hora_inicio, hora_fim: slot.hora_fim });
                    break;
                }
            }
            if (alocada) propostas.push(alocada);
        });
        return propostas;
    }

    function gerarPlanoPreparacaoProva({ compromisso, materias, conteudos, ctx }) {
        const hoje = hojeISO();
        const diasAte = diffDiasISO(compromisso.data, hoje);
        if (diasAte === null || diasAte <= 0) return [];

        const matIds = compromisso.materias_ids || [];
        const matsAlvo = matIds.length ? materias.filter(m => matIds.includes(m.id)) : materias;
        const contAlvo = (conteudos || []).filter(c => (!matIds.length || matIds.includes(c.materia_id)) && c.status !== 'dominado');

        const planSimulado = [...((ctx && ctx.planejamento) || [])];
        const propostas = [];
        const passo = Math.max(1, Math.floor(diasAte / Math.max(1, Math.min(contAlvo.length + 1, 10))));

        const itens = contAlvo.length ? contAlvo.slice(0, 10) : matsAlvo.slice(0, 6).map(m => ({ id: '', nome: `Revisão geral — ${m.nome}`, materia_id: m.id }));
        let diaOffset = 0;

        itens.forEach((item, idx) => {
            const mat = materias.find(m => m.id === item.materia_id);
            for (let tryDay = diaOffset; tryDay < diasAte; tryDay++) {
                const dia = somarDiasISO(hoje, tryDay);
                const slot = encontrarSlotLivreDia(dia, 60, { ...(ctx || {}), planejamento: planSimulado });
                if (slot) {
                    const nova = {
                        id: `prep_${compromisso.id}_${idx}_${Date.now()}`,
                        data: dia,
                        hora_inicio: slot.hora_inicio,
                        hora_fim: slot.hora_fim,
                        duracao_min: 60,
                        materia_id: item.materia_id || '',
                        materia_nome: mat ? mat.nome : 'Preparação',
                        conteudo_id: item.id || '',
                        conteudo_nome: item.nome || compromisso.nome,
                        objetivo_id: (mat && mat.objetivo_id) || '',
                        compromisso_id: compromisso.id,
                        tipo: tryDay >= diasAte - 2 ? 'revisao' : 'teoria',
                        status: 'pendente',
                        observacoes: `Preparação para ${compromisso.nome}`
                    };
                    propostas.push(nova);
                    planSimulado.push(nova);
                    diaOffset = tryDay + passo;
                    break;
                }
            }
        });
        return propostas;
    }

    // ==================== RECOMENDAÇÕES DO ASSISTENTE (DADOS REAIS) ====================
    function gerarRecomendacoesAssistente({ sessoes, planejamento, objetivos, materias, conteudos, compromissos, config, stats }) {
        const recs = [];
        const hoje = hojeISO();

        // 1. Atividades atrasadas
        if (stats.atrasadas.length > 0) {
            recs.push({
                id: 'atrasadas',
                tipo: 'alerta',
                titulo: `${stats.atrasadas.length} atividade(s) planejada(s) em atraso`,
                texto: 'Você não conseguiu concluir algumas sessões anteriores. Podemos redistribuí-las nos próximos dias livres sem sobrecarregar amanhã.',
                acaoLabel: 'Redistribuir atrasos',
                acao: 'redistribuir'
            });
        }

        // 2. Provas próximas com conteúdos pendentes
        (stats.compromissosProximos || []).slice(0, 2).forEach(comp => {
            const dias = diffDiasISO(comp.data, hoje);
            if (dias !== null && dias <= 21) {
                const matIds = comp.materias_ids || [];
                const pendentes = (conteudos || []).filter(c => (!matIds.length || matIds.includes(c.materia_id)) && c.status !== 'estudado' && c.status !== 'dominado').length;
                recs.push({
                    id: `prova_${comp.id}`,
                    tipo: dias <= 7 ? 'urgente' : 'alerta',
                    titulo: `${comp.tipo || 'Compromisso'}: ${comp.nome} em ${dias === 0 ? 'hoje' : dias + ' dia(s)'}`,
                    texto: pendentes > 0
                        ? `Ainda existem ${pendentes} conteúdo(s) pendente(s) relacionado(s). Que tal gerar sessões de preparação até a data?`
                        : 'Todos os conteúdos relacionados já foram estudados. Foque em revisões e simulados.',
                    acaoLabel: 'Ver provas e prazos',
                    acao: 'provas'
                });
            }
        });

        // 3. Revisões pendentes
        if (stats.revisoesPendentes.length > 0) {
            recs.push({
                id: 'revisoes',
                tipo: 'info',
                titulo: `${stats.revisoesPendentes.length} revisão(ões) espaçada(s) pendente(s)`,
                texto: `Retomar conteúdos nos intervalos ideais ajuda a fixar o aprendizado. Comece por "${stats.revisoesPendentes[0].nome}".`,
                acaoLabel: 'Abrir revisões',
                acao: 'revisoes'
            });
        }

        // 4. Meta semanal
        if (stats.metaSemMin > 0) {
            if (stats.pctMetaSemana >= 100) {
                recs.push({
                    id: 'meta_ok',
                    tipo: 'sucesso',
                    titulo: `Meta semanal atingida (${stats.pctMetaSemana}%)!`,
                    texto: `Você já estudou ${formatarHorasMin(stats.minSemana)} nesta semana. Excelente consistência.`
                });
            } else {
                const faltaMin = Math.max(0, stats.metaSemMin - stats.minSemana);
                recs.push({
                    id: 'meta_prog',
                    tipo: 'info',
                    titulo: `Sua meta semanal está ${stats.pctMetaSemana}% concluída`,
                    texto: `Faltam ${formatarHorasMin(faltaMin)} para bater sua meta de ${config.meta_semanal_horas || 10}h na semana.`
                });
            }
        }

        // 5. Matéria ativa sem estudo há >= 3 dias
        const materiasAtivas = (materias || []).filter(m => m.status !== 'concluida' && m.status !== 'pausada');
        for (const mat of materiasAtivas) {
            const ult = (sessoes || []).find(s => s.materia_id === mat.id);
            if (ult && ult.data) {
                const diasSem = diffDiasISO(hoje, ult.data);
                if (diasSem >= 3) {
                    recs.push({
                        id: `sem_estudo_${mat.id}`,
                        tipo: 'alerta',
                        titulo: `Você está há ${diasSem} dias sem estudar ${mat.nome}`,
                        texto: 'Uma sessão curta de 30–45 min hoje ajuda a manter o ritmo nessa matéria.',
                        acaoLabel: 'Estudar agora',
                        acao: 'iniciar_materia',
                        materiaId: mat.id
                    });
                    break;
                }
            }
        }

        // 6. Dia sobrecarregado na semana (>= 4h planejadas)
        const cargaPorDia = {};
        const fimSem = somarDiasISO(hoje, 6);
        (planejamento || []).filter(p => p.status !== 'concluida' && p.data >= hoje && p.data <= fimSem).forEach(p => {
            cargaPorDia[p.data] = (cargaPorDia[p.data] || 0) + (Number(p.duracao_min) || 0);
        });
        const diaPesado = Object.entries(cargaPorDia).find(([, min]) => min >= 240);
        if (diaPesado) {
            const dt = parseISO(diaPesado[0]);
            recs.push({
                id: 'dia_pesado',
                tipo: 'alerta',
                titulo: `${DIAS_SEMANA_COMPLETO[dt.getDay()]} (${formatarDataCurtaBR(diaPesado[0])}) está muito carregada`,
                texto: `Há ${formatarHorasMin(diaPesado[1])} planejadas nesse dia. Considere mover parte para um dia mais leve da semana.`,
                acaoLabel: 'Ajustar planejamento',
                acao: 'planejamento'
            });
        }

        if (recs.length === 0) {
            recs.push({
                id: 'inicio',
                tipo: 'info',
                titulo: 'Tudo pronto para organizar seus estudos',
                texto: 'Cadastre seus objetivos e matérias ou use o botão "Importar Plano" para montar toda a sua rotina em segundos.',
                acaoLabel: 'Importar plano',
                acao: 'importar'
            });
        }

        return recs.slice(0, 5);
    }

    // ==================== IMPORTADOR / EXPORTADOR DE PLANO EM LOTE ====================
    const TEMPLATE_JSON_PLANO = {
        meta_semanal_horas: 12,
        objetivos: [
            {
                nome: 'Aprovação no Concurso',
                descricao: 'Preparação estruturada para o edital',
                categoria: 'Concurso',
                prazo: somarDiasISO(hojeISO(), 180),
                prioridade: 'alta',
                horas_semanais: 12,
                etapas: ['Organizar edital', 'Fechar teoria base', 'Resolver 1000 questões', 'Simulados mensais']
            }
        ],
        materias: [
            {
                nome: 'Português',
                cor: '#467573',
                prioridade: 'alta',
                carga_horaria: 40,
                objetivo: 'Aprovação no Concurso',
                conteudos: ['Interpretação de Texto', 'Crase e Regência', 'Concordância Verbal']
            },
            {
                nome: 'Direito Constitucional',
                cor: '#4e6f8f',
                prioridade: 'alta',
                carga_horaria: 50,
                objetivo: 'Aprovação no Concurso',
                conteudos: ['Direitos Fundamentais', 'Organização do Estado']
            }
        ],
        compromissos: [
            {
                nome: '1º Simulado Geral',
                tipo: 'Simulado',
                data: somarDiasISO(hojeISO(), 21),
                hora: '09:00',
                prioridade: 'alta'
            }
        ],
        planejamento: [
            {
                data: hojeISO(),
                hora_inicio: '19:00',
                duracao_min: 60,
                materia: 'Português',
                conteudo: 'Interpretação de Texto',
                tipo: 'teoria'
            },
            {
                data: somarDiasISO(hojeISO(), 1),
                hora_inicio: '19:00',
                duracao_min: 60,
                materia: 'Direito Constitucional',
                conteudo: 'Direitos Fundamentais',
                tipo: 'questoes'
            }
        ],
        ciclo: [
            { materia: 'Português', minutos: 60 },
            { materia: 'Direito Constitucional', minutos: 60 }
        ]
    };

    const PROMPT_MODELO_IA_PLANO = `Gere um plano de estudos completo em JSON válido (sem comentários, apenas JSON) exatamente neste formato para eu importar na minha Central de Estudos:
${JSON.stringify(TEMPLATE_JSON_PLANO, null, 2)}

Regras:
- Datas no formato YYYY-MM-DD a partir de ${hojeISO()}.
- Horários no formato HH:MM.
- Tipos de sessão permitidos: teoria, leitura, questoes, revisao, simulado, aula, pesquisa, outros.
- Prioridades permitidas: alta, media, baixa.
Adapte para o meu objetivo: [DESCREVA SEU OBJETIVO, PRAZO, MATÉRIAS E HORÁRIOS DISPONÍVEIS AQUI]`;

    function normalizarPlanoImportado(json, { objetivosExistentes, materiasExistentes, conteudosExistentes, planejamentoExistente, configAtual, modo }) {
        const ops = [];
        const resumo = { objetivos: 0, materias: 0, conteudos: 0, planejamento: 0, compromissos: 0, agenda: 0, configAtualizada: false };

        const objPorNome = new Map((objetivosExistentes || []).map(o => [normalizar(o.nome), o]));
        const matPorNome = new Map((materiasExistentes || []).map(m => [normalizar(m.nome), m]));
        const contPorChave = new Map((conteudosExistentes || []).map(c => [`${c.materia_id}::${normalizar(c.nome)}`, c]));

        // 1. Objetivos
        (json.objetivos || []).forEach((o, idx) => {
            if (!o || !o.nome) return;
            const exist = objPorNome.get(normalizar(o.nome));
            const id = exist ? exist.id : `obj_${slug(o.nome)}_${Date.now()}_${idx}`;
            const etapas = Array.isArray(o.etapas)
                ? o.etapas.map((et, eIdx) => typeof et === 'string'
                    ? { id: `et_${eIdx}_${Date.now()}`, titulo: et, status: 'pendente' }
                    : { id: et.id || `et_${eIdx}_${Date.now()}`, titulo: et.titulo || et.nome || 'Etapa', status: et.status || 'pendente' })
                : (exist ? exist.etapas || [] : []);
            const doc = {
                id,
                nome: o.nome.trim(),
                descricao: o.descricao || (exist && exist.descricao) || '',
                categoria: o.categoria || (exist && exist.categoria) || 'Outros',
                data_inicio: o.data_inicio || (exist && exist.data_inicio) || hojeISO(),
                prazo: o.prazo || (exist && exist.prazo) || '',
                prioridade: o.prioridade || (exist && exist.prioridade) || 'media',
                horas_semanais: Number(o.horas_semanais) || (exist && exist.horas_semanais) || 5,
                status: o.status || (exist && exist.status) || 'ativo',
                etapas,
                atualizado_em: new Date().toISOString()
            };
            objPorNome.set(normalizar(doc.nome), doc);
            ops.push({ col: 'estudos_objetivos', id, data: doc });
            resumo.objetivos++;
        });

        // 2. Matérias e Conteúdos
        (json.materias || []).forEach((m, idx) => {
            if (!m || !m.nome) return;
            const exist = matPorNome.get(normalizar(m.nome));
            const id = exist ? exist.id : `mat_${slug(m.nome)}_${Date.now()}_${idx}`;
            const objVinc = m.objetivo ? objPorNome.get(normalizar(m.objetivo)) : null;
            const cor = m.cor || (exist && exist.cor) || ESTUDOS_CORES[idx % ESTUDOS_CORES.length].hex;
            const doc = {
                id,
                nome: m.nome.trim(),
                descricao: m.descricao || (exist && exist.descricao) || '',
                cor,
                icone: m.icone || (exist && exist.icone) || '📚',
                objetivo_id: objVinc ? objVinc.id : (exist && exist.objetivo_id) || '',
                prioridade: m.prioridade || (exist && exist.prioridade) || 'media',
                carga_horaria: Number(m.carga_horaria) || (exist && exist.carga_horaria) || 20,
                status: m.status || (exist && exist.status) || 'ativa',
                atualizado_em: new Date().toISOString()
            };
            matPorNome.set(normalizar(doc.nome), doc);
            ops.push({ col: 'estudos_materias', id, data: doc });
            resumo.materias++;

            (m.conteudos || []).forEach((c, cIdx) => {
                const nomeC = typeof c === 'string' ? c : (c && c.nome);
                if (!nomeC) return;
                const chave = `${id}::${normalizar(nomeC)}`;
                const cExist = contPorChave.get(chave);
                const cId = cExist ? cExist.id : `cnt_${slug(nomeC)}_${Date.now()}_${idx}_${cIdx}`;
                const cDoc = {
                    id: cId,
                    materia_id: id,
                    nome: nomeC.trim(),
                    descricao: (typeof c === 'object' && c.descricao) || (cExist && cExist.descricao) || '',
                    status: (typeof c === 'object' && c.status) || (cExist && cExist.status) || 'nao_iniciado',
                    prioridade: (typeof c === 'object' && c.prioridade) || (cExist && cExist.prioridade) || 'media',
                    data_prevista: (typeof c === 'object' && c.data_prevista) || (cExist && cExist.data_prevista) || '',
                    subtopicos: (typeof c === 'object' && Array.isArray(c.subtopicos)) ? c.subtopicos : ((cExist && cExist.subtopicos) || []),
                    revisao_ativa: (cExist && cExist.revisao_ativa) || false,
                    atualizado_em: new Date().toISOString()
                };
                contPorChave.set(chave, cDoc);
                ops.push({ col: 'estudos_conteudos', id: cId, data: cDoc });
                resumo.conteudos++;
            });
        });

        // 3. Modo "replanejar": remove sessões futuras pendentes antes de inserir novas
        if (modo === 'replanejar' && Array.isArray(json.planejamento) && json.planejamento.length > 0) {
            const hoje = hojeISO();
            (planejamentoExistente || []).forEach(p => {
                if (p.status !== 'concluida' && p.data >= hoje) {
                    ops.push({ type: 'delete', col: 'estudos_planejamento', id: p.id });
                    ops.push({ type: 'delete', col: 'agenda_eventos', id: `est_plan_${p.id}` });
                }
            });
        }

        // 4. Planejamento + Agenda
        (json.planejamento || []).forEach((p, idx) => {
            if (!p || !p.data) return;
            const mat = p.materia ? matPorNome.get(normalizar(p.materia)) : null;
            const cnt = (mat && p.conteudo) ? contPorChave.get(`${mat.id}::${normalizar(p.conteudo)}`) : null;
            const dur = Number(p.duracao_min) || 60;
            const ini = p.hora_inicio || '19:00';
            const fim = p.hora_fim || minParaHora(horaParaMin(ini) + dur);
            const id = `pln_imp_${Date.now()}_${idx}`;
            const doc = {
                id,
                data: p.data,
                hora_inicio: ini,
                hora_fim: fim,
                duracao_min: dur,
                materia_id: mat ? mat.id : '',
                materia_nome: mat ? mat.nome : (p.materia || 'Estudo'),
                conteudo_id: cnt ? cnt.id : '',
                conteudo_nome: cnt ? cnt.nome : (p.conteudo || ''),
                objetivo_id: (mat && mat.objetivo_id) || '',
                tipo: p.tipo || 'teoria',
                status: 'pendente',
                observacoes: p.observacoes || 'Importado via Plano em lote',
                atualizado_em: new Date().toISOString()
            };
            ops.push({ col: 'estudos_planejamento', id, data: doc });
            ops.push({ col: 'agenda_eventos', id: `est_plan_${id}`, data: criarDocAgendaDeSessao(doc, mat) });
            resumo.planejamento++;
            resumo.agenda++;
        });

        // 5. Compromissos / Provas
        (json.compromissos || []).forEach((c, idx) => {
            if (!c || !c.nome || !c.data) return;
            const id = `cmp_imp_${Date.now()}_${idx}`;
            const doc = {
                id,
                nome: c.nome.trim(),
                tipo: c.tipo || 'Prova',
                descricao: c.descricao || '',
                data: c.data,
                hora: c.hora || '',
                materias_ids: Array.isArray(c.materias) ? c.materias.map(nm => { const m = matPorNome.get(normalizar(nm)); return m ? m.id : null; }).filter(Boolean) : [],
                prioridade: c.prioridade || 'alta',
                status: 'pendente',
                atualizado_em: new Date().toISOString()
            };
            ops.push({ col: 'estudos_compromissos', id, data: doc });
            ops.push({ col: 'agenda_eventos', id: `est_comp_${id}`, data: criarDocAgendaDeCompromisso(doc) });
            resumo.compromissos++;
            resumo.agenda++;
        });

        // 6. Configurações (meta semanal e ciclo)
        const novaConfig = { ...(configAtual || CONFIG_ESTUDOS_PADRAO) };
        let mudouCfg = false;
        if (json.meta_semanal_horas && Number(json.meta_semanal_horas) > 0) {
            novaConfig.meta_semanal_horas = Number(json.meta_semanal_horas);
            mudouCfg = true;
        }
        if (Array.isArray(json.ciclo) && json.ciclo.length > 0) {
            novaConfig.ciclo_fila = json.ciclo.map((it, i) => {
                const mat = matPorNome.get(normalizar(it.materia || it.nome));
                return {
                    id: `cic_${i}_${Date.now()}`,
                    materia_id: mat ? mat.id : '',
                    materia_nome: mat ? mat.nome : (it.materia || 'Estudo'),
                    minutos: Number(it.minutos) || 60
                };
            });
            novaConfig.ciclo_ativo = true;
            novaConfig.ciclo_indice = 0;
            mudouCfg = true;
        }
        if (mudouCfg) {
            ops.push({ col: 'estudos_config', id: 'principal', data: novaConfig });
            resumo.configAtualizada = true;
        }

        return { ops, resumo };
    }

    function baixarArquivoTexto(nomeArquivo, conteudo, mime) {
        const blob = new Blob([conteudo], { type: mime || 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = nomeArquivo;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    function exportarSessoesCSV(sessoes) {
        const cols = ['data', 'hora_inicio', 'hora_fim', 'duracao_min', 'materia_nome', 'conteudo_nome', 'tipo', 'concentracao', 'questoes_total', 'questoes_acertos', 'observacoes'];
        const esc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
        const linhas = [cols.join(','), ...(sessoes || []).map(s => cols.map(c => esc(s[c])).join(','))];
        baixarArquivoTexto(`estudos_sessoes_${hojeISO()}.csv`, linhas.join('\n'), 'text/csv;charset=utf-8');
    }

    window.EstudosCore = {
        ESTUDOS_CORES,
        STATUS_APRENDIZAGEM,
        TIPOS_ATIVIDADE_ESTUDO,
        CATEGORIAS_OBJETIVO,
        TIPOS_COMPROMISSO,
        TIPOS_MATERIAL,
        PRIORIDADES,
        DIAS_SEMANA_CURTO,
        DIAS_SEMANA_COMPLETO,
        MESES_CURTO,
        CONFIG_ESTUDOS_PADRAO,
        parseISO,
        somarDiasISO,
        diffDiasISO,
        inicioSemanaISO,
        formatarDataBR,
        formatarDataCurtaBR,
        horaParaMin,
        minParaHora,
        formatarHorasMin,
        formatarCronometro,
        saudacaoHorario,
        tocarAlertaEstudo,
        calcularProgressoObjetivo,
        criarDocAgendaDeSessao,
        criarDocAgendaDeCompromisso,
        calcularEstatisticasEstudos,
        calcularSeriesGraficos,
        obterBlocosOcupadosDia,
        detectarConflitosHorario,
        encontrarSlotLivreDia,
        gerarPropostaCronograma,
        proporRedistribuicaoAtrasos,
        gerarPlanoPreparacaoProva,
        gerarRecomendacoesAssistente,
        TEMPLATE_JSON_PLANO,
        PROMPT_MODELO_IA_PLANO,
        normalizarPlanoImportado,
        baixarArquivoTexto,
        exportarSessoesCSV
    };
})();
