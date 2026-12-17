const { useState, useEffect, useMemo, useRef } = React;
const {
    CB, Icon, NavBtn, DesktopNavBtn, CardInd,
    fmtLocal, hojeISO, normalizar, slug, dinheiro
} = window;

const GRUPOS_MUSCULARES = [
    'Todos', 'Peito', 'Costas', 'Pernas', 'Ombros', 'Bíceps', 'Tríceps', 'Core', 'Cardio', 'Outros'
];

const EX_IMG_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';

const CORES_GRUPO = {
    Peito: { bg: 'bg-rose-100 text-rose-700', bar: 'bg-rose-500' },
    Costas: { bg: 'bg-sky-100 text-sky-700', bar: 'bg-sky-500' },
    Pernas: { bg: 'bg-emerald-100 text-emerald-700', bar: 'bg-emerald-500' },
    Ombros: { bg: 'bg-amber-100 text-amber-800', bar: 'bg-amber-500' },
    'Bíceps': { bg: 'bg-violet-100 text-violet-700', bar: 'bg-violet-500' },
    'Tríceps': { bg: 'bg-indigo-100 text-indigo-700', bar: 'bg-indigo-500' },
    Core: { bg: 'bg-orange-100 text-orange-700', bar: 'bg-orange-500' },
    Cardio: { bg: 'bg-teal-100 text-teal-700', bar: 'bg-teal-500' },
    Outros: { bg: 'bg-slate-100 text-slate-600', bar: 'bg-slate-400' }
};

const SUPERSET_GRUPOS = {
    A: { badge: 'bg-violet-100 text-violet-800 border-violet-300', border: 'border-l-4 border-l-violet-500' },
    B: { badge: 'bg-sky-100 text-sky-800 border-sky-300', border: 'border-l-4 border-l-sky-500' },
    C: { badge: 'bg-amber-100 text-amber-800 border-amber-300', border: 'border-l-4 border-l-amber-500' },
    D: { badge: 'bg-rose-100 text-rose-800 border-rose-300', border: 'border-l-4 border-l-rose-500' }
};
const PROXIMO_SUPERSET = { '': 'A', A: 'B', B: 'C', C: 'D', D: '' };

function ExercicioThumb({ nome, grupo, img, size = 'sm', onClick }) {
    const [erro, setErro] = useState(false);
    const dim = size === 'lg' ? 'w-14 h-14' : size === 'md' ? 'w-12 h-12' : 'w-10 h-10';
    const cor = (CORES_GRUPO[grupo] || CORES_GRUPO.Outros).bg;
    if (!img || erro) {
        return (
            <div className={`${dim} rounded-xl ${cor} flex flex-col items-center justify-center shrink-0 border border-white/70`} title={grupo || 'Exercício'}>
                <Icon name="dumbbell" className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} />
            </div>
        );
    }
    return (
        <img
            src={img}
            alt={nome || 'Exercício'}
            loading="lazy"
            onError={() => setErro(true)}
            onClick={onClick}
            className={`${dim} rounded-xl object-cover shrink-0 bg-slate-100 border border-white/80 ${onClick ? 'cursor-pointer hover:opacity-90' : ''}`}
        />
    );
}

function obterImgExercicio(ex, todosExercicios) {
    if (!ex) return '';
    if (ex.img) return ex.img;
    const alvo = (todosExercicios || []).find(e => e.id === ex.exercicio_id || normalizar(e.nome) === normalizar(ex.nome));
    return (alvo && alvo.img) || '';
}

const CATALOGO_EXERCICIOS_BASE = [
    // Peito
    { id: 'ex_supino_reto_barra', nome: 'Supino Reto (Barra)', grupo: 'Peito', equipamento: 'Barra', img: EX_IMG_BASE + 'Barbell_Bench_Press_-_Medium_Grip/0.jpg' },
    { id: 'ex_supino_reto_halter', nome: 'Supino Reto (Halteres)', grupo: 'Peito', equipamento: 'Halteres', img: EX_IMG_BASE + 'Dumbbell_Bench_Press/0.jpg' },
    { id: 'ex_supino_inclinado_halter', nome: 'Supino Inclinado (Halteres)', grupo: 'Peito', equipamento: 'Halteres', img: EX_IMG_BASE + 'Incline_Dumbbell_Press/0.jpg' },
    { id: 'ex_supino_inclinado_barra', nome: 'Supino Inclinado (Barra)', grupo: 'Peito', equipamento: 'Barra', img: EX_IMG_BASE + 'Barbell_Incline_Bench_Press_-_Medium_Grip/0.jpg' },
    { id: 'ex_supino_maquina', nome: 'Supino Máquina', grupo: 'Peito', equipamento: 'Máquina', img: EX_IMG_BASE + 'Machine_Bench_Press/0.jpg' },
    { id: 'ex_crucifixo_halter', nome: 'Crucifixo (Halteres)', grupo: 'Peito', equipamento: 'Halteres', img: EX_IMG_BASE + 'Dumbbell_Flyes/0.jpg' },
    { id: 'ex_crucifixo_polia', nome: 'Cross Over / Polia', grupo: 'Peito', equipamento: 'Polia', img: EX_IMG_BASE + 'Cable_Crossover/0.jpg' },
    { id: 'ex_peck_deck', nome: 'Peck Deck (Voador)', grupo: 'Peito', equipamento: 'Máquina', img: EX_IMG_BASE + 'Butterfly/0.jpg' },
    { id: 'ex_flexao', nome: 'Flexão de Braço', grupo: 'Peito', equipamento: 'Peso corporal', img: EX_IMG_BASE + 'Pushups/0.jpg' },
    // Costas
    { id: 'ex_puxada_frente', nome: 'Puxada Frontal (Pulley)', grupo: 'Costas', equipamento: 'Polia', img: EX_IMG_BASE + 'Wide-Grip_Lat_Pulldown/0.jpg' },
    { id: 'ex_barra_fixa', nome: 'Barra Fixa (Pull Up)', grupo: 'Costas', equipamento: 'Peso corporal', img: EX_IMG_BASE + 'Pullups/0.jpg' },
    { id: 'ex_remada_curvada', nome: 'Remada Curvada (Barra)', grupo: 'Costas', equipamento: 'Barra', img: EX_IMG_BASE + 'Bent_Over_Barbell_Row/0.jpg' },
    { id: 'ex_remada_baixa', nome: 'Remada Baixa (Triângulo)', grupo: 'Costas', equipamento: 'Polia', img: EX_IMG_BASE + 'Seated_Cable_Rows/0.jpg' },
    { id: 'ex_remada_unilateral', nome: 'Remada Unilateral (Serrote)', grupo: 'Costas', equipamento: 'Halteres', img: EX_IMG_BASE + 'One-Arm_Dumbbell_Row/0.jpg' },
    { id: 'ex_remada_maquina', nome: 'Remada Articulada (Máquina)', grupo: 'Costas', equipamento: 'Máquina', img: EX_IMG_BASE + 'Leverage_Iso_Row/0.jpg' },
    { id: 'ex_pulldown', nome: 'Pulldown na Polia', grupo: 'Costas', equipamento: 'Polia', img: EX_IMG_BASE + 'Straight-Arm_Pulldown/0.jpg' },
    { id: 'ex_levantamento_terra', nome: 'Levantamento Terra', grupo: 'Costas', equipamento: 'Barra', img: EX_IMG_BASE + 'Barbell_Deadlift/0.jpg' },
    // Pernas
    { id: 'ex_agachamento_livre', nome: 'Agachamento Livre (Barra)', grupo: 'Pernas', equipamento: 'Barra', img: EX_IMG_BASE + 'Barbell_Squat/0.jpg' },
    { id: 'ex_agachamento_smith', nome: 'Agachamento no Smith', grupo: 'Pernas', equipamento: 'Máquina', img: EX_IMG_BASE + 'Smith_Machine_Squat/0.jpg' },
    { id: 'ex_leg_press', nome: 'Leg Press 45°', grupo: 'Pernas', equipamento: 'Máquina', img: EX_IMG_BASE + 'Leg_Press/0.jpg' },
    { id: 'ex_cadeira_extensora', nome: 'Cadeira Extensora', grupo: 'Pernas', equipamento: 'Máquina', img: EX_IMG_BASE + 'Leg_Extensions/0.jpg' },
    { id: 'ex_mesa_flexora', nome: 'Mesa Flexora', grupo: 'Pernas', equipamento: 'Máquina', img: EX_IMG_BASE + 'Lying_Leg_Curls/0.jpg' },
    { id: 'ex_cadeira_flexora', nome: 'Cadeira Flexora', grupo: 'Pernas', equipamento: 'Máquina', img: EX_IMG_BASE + 'Seated_Leg_Curl/0.jpg' },
    { id: 'ex_stiff', nome: 'Stiff (Barra / Halteres)', grupo: 'Pernas', equipamento: 'Barra', img: EX_IMG_BASE + 'Romanian_Deadlift/0.jpg' },
    { id: 'ex_afundo', nome: 'Afundo / Passada', grupo: 'Pernas', equipamento: 'Halteres', img: EX_IMG_BASE + 'Dumbbell_Lunges/0.jpg' },
    { id: 'ex_elevacao_pelvica', nome: 'Elevação Pélvica (Hip Thrust)', grupo: 'Pernas', equipamento: 'Barra', img: EX_IMG_BASE + 'Barbell_Hip_Thrust/0.jpg' },
    { id: 'ex_panturrilha_em_pe', nome: 'Panturrilha em Pé', grupo: 'Pernas', equipamento: 'Máquina', img: EX_IMG_BASE + 'Standing_Calf_Raises/0.jpg' },
    { id: 'ex_panturrilha_sentado', nome: 'Panturrilha Sentado', grupo: 'Pernas', equipamento: 'Máquina', img: EX_IMG_BASE + 'Seated_Calf_Raise/0.jpg' },
    // Ombros
    { id: 'ex_desenvolvimento_halter', nome: 'Desenvolvimento (Halteres)', grupo: 'Ombros', equipamento: 'Halteres', img: EX_IMG_BASE + 'Dumbbell_Shoulder_Press/0.jpg' },
    { id: 'ex_desenvolvimento_barra', nome: 'Desenvolvimento Militar (Barra)', grupo: 'Ombros', equipamento: 'Barra', img: EX_IMG_BASE + 'Standing_Military_Press/0.jpg' },
    { id: 'ex_desenvolvimento_maquina', nome: 'Desenvolvimento Máquina', grupo: 'Ombros', equipamento: 'Máquina', img: EX_IMG_BASE + 'Leverage_Shoulder_Press/0.jpg' },
    { id: 'ex_elevacao_lateral', nome: 'Elevação Lateral (Halteres)', grupo: 'Ombros', equipamento: 'Halteres', img: EX_IMG_BASE + 'Side_Lateral_Raise/0.jpg' },
    { id: 'ex_elevacao_lateral_polia', nome: 'Elevação Lateral na Polia', grupo: 'Ombros', equipamento: 'Polia', img: EX_IMG_BASE + 'Cable_Seated_Lateral_Raise/0.jpg' },
    { id: 'ex_elevacao_frontal', nome: 'Elevação Frontal', grupo: 'Ombros', equipamento: 'Halteres', img: EX_IMG_BASE + 'Front_Dumbbell_Raise/0.jpg' },
    { id: 'ex_face_pull', nome: 'Face Pull (Polia)', grupo: 'Ombros', equipamento: 'Polia', img: EX_IMG_BASE + 'Face_Pull/0.jpg' },
    { id: 'ex_crucifixo_inverso', nome: 'Crucifixo Inverso', grupo: 'Ombros', equipamento: 'Máquina', img: EX_IMG_BASE + 'Reverse_Machine_Flyes/0.jpg' },
    // Bíceps
    { id: 'ex_rosca_direta_barra', nome: 'Rosca Direta (Barra / W)', grupo: 'Bíceps', equipamento: 'Barra', img: EX_IMG_BASE + 'Barbell_Curl/0.jpg' },
    { id: 'ex_rosca_alternada', nome: 'Rosca Alternada (Halteres)', grupo: 'Bíceps', equipamento: 'Halteres', img: EX_IMG_BASE + 'Dumbbell_Alternate_Bicep_Curl/0.jpg' },
    { id: 'ex_rosca_martelo', nome: 'Rosca Martelo', grupo: 'Bíceps', equipamento: 'Halteres', img: EX_IMG_BASE + 'Hammer_Curls/0.jpg' },
    { id: 'ex_rosca_scott', nome: 'Rosca Scott', grupo: 'Bíceps', equipamento: 'Máquina', img: EX_IMG_BASE + 'Preacher_Curl/0.jpg' },
    { id: 'ex_rosca_polia', nome: 'Rosca na Polia Baixa', grupo: 'Bíceps', equipamento: 'Polia', img: EX_IMG_BASE + 'Cable_Hammer_Curls_-_Rope_Attachment/0.jpg' },
    // Tríceps
    { id: 'ex_triceps_pulley', nome: 'Tríceps Pulley (Barra/Corda)', grupo: 'Tríceps', equipamento: 'Polia', img: EX_IMG_BASE + 'Triceps_Pushdown/0.jpg' },
    { id: 'ex_triceps_testa', nome: 'Tríceps Testa', grupo: 'Tríceps', equipamento: 'Barra', img: EX_IMG_BASE + 'Lying_Triceps_Press/0.jpg' },
    { id: 'ex_triceps_frances', nome: 'Tríceps Francês', grupo: 'Tríceps', equipamento: 'Halteres', img: EX_IMG_BASE + 'Standing_Dumbbell_Triceps_Extension/0.jpg' },
    { id: 'ex_mergulho_paralelas', nome: 'Mergulho em Paralelas', grupo: 'Tríceps', equipamento: 'Peso corporal', img: EX_IMG_BASE + 'Dips_-_Triceps_Version/0.jpg' },
    // Core
    { id: 'ex_abdominal_supra', nome: 'Abdominal Supra / Crunch', grupo: 'Core', equipamento: 'Peso corporal', img: EX_IMG_BASE + 'Crunches/0.jpg' },
    { id: 'ex_prancha', nome: 'Prancha Isométrica', grupo: 'Core', equipamento: 'Peso corporal', img: EX_IMG_BASE + 'Plank/0.jpg' },
    { id: 'ex_abdominal_infra', nome: 'Elevação de Pernas (Infra)', grupo: 'Core', equipamento: 'Peso corporal', img: EX_IMG_BASE + 'Flat_Bench_Lying_Leg_Raise/0.jpg' },
    { id: 'ex_abdominal_polia', nome: 'Abdominal na Polia', grupo: 'Core', equipamento: 'Polia', img: EX_IMG_BASE + 'Cable_Crunch/0.jpg' },
    // Cardio
    { id: 'ex_esteira', nome: 'Esteira (Corrida / Caminhada)', grupo: 'Cardio', equipamento: 'Cardio', img: EX_IMG_BASE + 'Running_Treadmill/0.jpg' },
    { id: 'ex_bicicleta', nome: 'Bicicleta Ergométrica', grupo: 'Cardio', equipamento: 'Cardio', img: EX_IMG_BASE + 'Bicycling_Stationary/0.jpg' },
    { id: 'ex_eliptico', nome: 'Elíptico / Transport', grupo: 'Cardio', equipamento: 'Cardio', img: EX_IMG_BASE + 'Elliptical_Trainer/0.jpg' }
];

const DIAS_SEMANA_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function formatarDuracaoSeg(seg) {
    const s = Math.max(0, Math.floor(Number(seg) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function parseCSVLinhas(texto) {
    const linhas = [];
    let linha = [];
    let campo = '';
    let emAspas = false;
    for (let i = 0; i < texto.length; i++) {
        const ch = texto[i];
        const prox = texto[i + 1];
        if (emAspas) {
            if (ch === '"' && prox === '"') { campo += '"'; i++; }
            else if (ch === '"') emAspas = false;
            else campo += ch;
        } else {
            if (ch === '"') emAspas = true;
            else if (ch === ',') { linha.push(campo.trim()); campo = ''; }
            else if (ch === '\r' && prox === '\n') { linha.push(campo.trim()); linhas.push(linha); linha = []; campo = ''; i++; }
            else if (ch === '\n' || ch === '\r') { linha.push(campo.trim()); linhas.push(linha); linha = []; campo = ''; }
            else campo += ch;
        }
    }
    if (campo.length > 0 || linha.length > 0) {
        linha.push(campo.trim());
        linhas.push(linha);
    }
    return linhas.filter(l => l.some(c => c !== ''));
}

function parseDataHevy(str) {
    if (!str) return null;
    const d = new Date(str);
    if (!isNaN(d.getTime())) return d;
    // Fallback para "10 Dec 2025, 18:30" ou "10/12/2025 18:30"
    const mBR = String(str).match(/^(\d{2})\/(\d{2})\/(\d{4})(?:[,\s]+(\d{2}):(\d{2}))?/);
    if (mBR) {
        return new Date(Number(mBR[3]), Number(mBR[2]) - 1, Number(mBR[1]), Number(mBR[4] || 0), Number(mBR[5] || 0));
    }
    return null;
}

function parseHevyCSV(texto) {
    const rows = parseCSVLinhas(texto);
    if (rows.length < 2) return [];
    const headers = rows[0].map(h => normalizar(h));
    const col = (nomes) => {
        for (const n of nomes) {
            const idx = headers.indexOf(normalizar(n));
            if (idx >= 0) return idx;
        }
        return -1;
    };

    const iTitle = col(['title', 'titulo', 'workout']);
    const iStart = col(['start_time', 'start', 'inicio']);
    const iEnd = col(['end_time', 'end', 'fim']);
    const iDesc = col(['description', 'descricao', 'notes']);
    const iEx = col(['exercise_title', 'exercise', 'exercicio']);
    const iWeight = col(['weight_kg', 'weight', 'peso_kg', 'peso']);
    const iReps = col(['reps', 'repeticoes']);
    const iSetType = col(['set_type', 'tipo']);
    const iSuperset = col(['superset_id', 'superset']);

    if (iEx < 0 || iStart < 0) {
        throw new Error('CSV inválido: colunas start_time e exercise_title não encontradas.');
    }

    const letrasSuperset = ['A', 'B', 'C', 'D'];
    const mapaSessoes = new Map();
    for (let r = 1; r < rows.length; r++) {
        const row = rows[r];
        const startRaw = row[iStart] || '';
        const title = (iTitle >= 0 && row[iTitle]) || 'Treino Hevy';
        const exNome = row[iEx] || '';
        if (!startRaw || !exNome) continue;

        const key = `${title}__${startRaw}`;
        if (!mapaSessoes.has(key)) {
            const dtIni = parseDataHevy(startRaw) || new Date();
            const dtFim = iEnd >= 0 ? parseDataHevy(row[iEnd]) : null;
            const durMin = dtFim && dtFim > dtIni ? Math.max(1, Math.round((dtFim - dtIni) / 60000)) : 45;
            mapaSessoes.set(key, {
                id: `hevy_${slug(title)}_${dtIni.getTime()}`,
                titulo: title,
                data: fmtLocal(dtIni),
                inicio_iso: dtIni.toISOString(),
                fim_iso: (dtFim || new Date(dtIni.getTime() + durMin * 60000)).toISOString(),
                duracao_min: durMin,
                notas: iDesc >= 0 ? (row[iDesc] || '') : '',
                origem: 'hevy',
                supersetMap: new Map(),
                exMap: new Map()
            });
        }
        const sessao = mapaSessoes.get(key);
        let supersetTag = '';
        if (iSuperset >= 0 && row[iSuperset] !== undefined && String(row[iSuperset]).trim() !== '') {
            const rawSS = String(row[iSuperset]).trim();
            if (!sessao.supersetMap.has(rawSS)) {
                sessao.supersetMap.set(rawSS, letrasSuperset[sessao.supersetMap.size % letrasSuperset.length]);
            }
            supersetTag = sessao.supersetMap.get(rawSS);
        }
        if (!sessao.exMap.has(exNome)) {
            sessao.exMap.set(exNome, {
                exercicio_id: `hevy_ex_${slug(exNome)}`,
                nome: exNome,
                grupo: 'Outros',
                superset: supersetTag,
                series: []
            });
        }
        const kg = parseFloat(String(iWeight >= 0 ? row[iWeight] : '0').replace(',', '.')) || 0;
        const reps = parseInt(iReps >= 0 ? row[iReps] : '0', 10) || 0;
        const tipo = iSetType >= 0 ? (row[iSetType] || 'normal') : 'normal';
        sessao.exMap.get(exNome).series.push({ kg, reps, concluida: true, tipo });
    }

    const resultado = [];
    for (const s of mapaSessoes.values()) {
        const exercicios = Array.from(s.exMap.values());
        let volume_kg = 0;
        let series_totais = 0;
        exercicios.forEach(ex => {
            ex.series.forEach(st => {
                volume_kg += (Number(st.kg) || 0) * (Number(st.reps) || 0);
                series_totais++;
            });
        });
        resultado.push({
            id: s.id,
            titulo: s.titulo,
            rotina_id: '',
            data: s.data,
            inicio_iso: s.inicio_iso,
            fim_iso: s.fim_iso,
            duracao_min: s.duracao_min,
            volume_kg: Math.round(volume_kg),
            series_totais,
            notas: s.notas,
            origem: 'hevy',
            exercicios
        });
    }
    return resultado;
}

function tocarAlertaDescanso() {
    try {
        if (navigator.vibrate) navigator.vibrate([300, 120, 300, 120, 300]);
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        if (ctx.state === 'suspended' && ctx.resume) ctx.resume().catch(() => {});
        const notas = [
            { delay: 0, freq: 880 },
            { delay: 0.28, freq: 1046 },
            { delay: 0.56, freq: 1318 }
        ];
        notas.forEach(({ delay, freq }) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.85, ctx.currentTime + delay);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.22);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(ctx.currentTime + delay);
            osc.stop(ctx.currentTime + delay + 0.24);
        });
    } catch (e) {}
}

function dispararNotificacaoDescanso(info) {
    try {
        if (!('Notification' in window) || Notification.permission !== 'granted') return;
        const title = 'Descanso finalizado!';
        const body = (info && info.exercicio)
            ? `Hora da próxima série de ${info.exercicio}`
            : 'Hora da próxima série!';
        if ('serviceWorker' in navigator && navigator.serviceWorker.ready) {
            navigator.serviceWorker.ready.then(reg => {
                if (reg && reg.showNotification) {
                    reg.showNotification(title, {
                        body,
                        icon: './icon.svg',
                        badge: './icon.svg',
                        tag: 'descanso-treino',
                        renotify: true,
                        vibrate: [300, 120, 300]
                    });
                } else {
                    new Notification(title, { body, icon: './icon.svg' });
                }
            }).catch(() => {
                try { new Notification(title, { body, icon: './icon.svg' }); } catch (e) {}
            });
        } else {
            new Notification(title, { body, icon: './icon.svg' });
        }
    } catch (e) {}
}

window.notificarFimDescanso = (info) => {
    tocarAlertaDescanso();
    dispararNotificacaoDescanso(info);
};

const PROXIMO_TIPO_SERIE = { normal: 'warmup', warmup: 'failure', failure: 'normal' };

function ModuloTreinos({ user, mostrarToast, executar, sair, descansoTreino: descansoProp, setDescansoTreino: setDescansoProp, subAbaInicial }) {
    const [loading, setLoading] = useState(true);
    const [erroNuvem, setErroNuvem] = useState('');
    const [abaAtiva, setAbaAtiva] = useState('painel');
    const [escopo, setEscopo] = useState('pessoal'); // 'pessoal' | 'familia'

    const [rotinas, setRotinas] = useState([]);
    const [sessoes, setSessoes] = useState([]);
    const [exerciciosCustom, setExerciciosCustom] = useState([]);
    const [metaSemanal, setMetaSemanal] = useState(4);

    const [descansoLocal, setDescansoLocal] = useState(null);
    const descansoTreino = setDescansoProp ? descansoProp : descansoLocal;
    const setDescansoTreino = setDescansoProp || setDescansoLocal;

    const [treinoAtivo, setTreinoAtivo] = useState(null);
    const [modalRotina, setModalRotina] = useState(null);
    const [modalCatalogoEx, setModalCatalogoEx] = useState(null); // callback (ex) => void
    const [modalImportarHevy, setModalImportarHevy] = useState(false);
    const [sessaoDetalhe, setSessaoDetalhe] = useState(null);

    useEffect(() => {
        if (!subAbaInicial || !subAbaInicial.aba) return;
        if (subAbaInicial.aba === 'ao_vivo' && !treinoAtivo) setAbaAtiva('fichas');
        else setAbaAtiva(subAbaInicial.aba);
    }, [subAbaInicial]);

    const uid = user ? user.uid : null;
    const treinoStorageKey = uid ? `cc2_treino_ativo_${uid}_${escopo}` : null;
    const metaStorageKey = uid ? `cc2_treino_meta_${uid}_${escopo}` : null;

    useEffect(() => {
        if (!metaStorageKey) return;
        try {
            const salvo = Number(localStorage.getItem(metaStorageKey));
            if (salvo >= 1 && salvo <= 7) setMetaSemanal(salvo);
            else setMetaSemanal(4);
        } catch (e) { setMetaSemanal(4); }
    }, [metaStorageKey]);

    useEffect(() => {
        if (!treinoStorageKey) return;
        try {
            const salvo = localStorage.getItem(treinoStorageKey);
            setTreinoAtivo(salvo ? JSON.parse(salvo) : null);
        } catch (e) {
            setTreinoAtivo(null);
        }
    }, [treinoStorageKey]);

    useEffect(() => {
        if (!treinoStorageKey) return;
        try {
            if (treinoAtivo) localStorage.setItem(treinoStorageKey, JSON.stringify(treinoAtivo));
            else localStorage.removeItem(treinoStorageKey);
        } catch (e) {}
    }, [treinoAtivo, treinoStorageKey]);

    useEffect(() => {
        if (!uid) return;
        setLoading(true);
        setErroNuvem('');
        const carregados = new Set();
        const marcar = (nome) => {
            carregados.add(nome);
            if (carregados.size === 3) setLoading(false);
        };
        const falha = (err) => {
            console.error(err);
            setErroNuvem(err && err.code === 'permission-denied'
                ? 'Sem permissão no Firestore para usuarios/{uid}. Confira a regra no Firebase Console.'
                : 'Erro ao carregar treinos: ' + ((err && err.message) || 'desconhecido'));
            setLoading(false);
        };

        const unsubs = [
            CB.subscribeCollection('treinos_rotinas', (d) => {
                setRotinas(d.sort((a, b) => (a.nome || '').localeCompare(b.nome || '')));
                marcar('treinos_rotinas');
            }, falha, escopo),
            CB.subscribeCollection('treinos_sessoes', (d) => {
                setSessoes(d.sort((a, b) => (b.inicio_iso || b.data || '').localeCompare(a.inicio_iso || a.data || '')));
                marcar('treinos_sessoes');
            }, falha, escopo),
            CB.subscribeCollection('treinos_exercicios', (d) => {
                setExerciciosCustom(d.sort((a, b) => (a.nome || '').localeCompare(b.nome || '')));
                marcar('treinos_exercicios');
            }, falha, escopo),
            CB.subscribeCollection('treinos_config', (docs) => {
                const docMeta = docs.find(x => x.id === 'meta');
                if (docMeta && Number(docMeta.meta_semanal) >= 1 && Number(docMeta.meta_semanal) <= 7) {
                    const m = Number(docMeta.meta_semanal);
                    setMetaSemanal(m);
                    if (metaStorageKey) {
                        try { localStorage.setItem(metaStorageKey, String(m)); } catch (e) {}
                    }
                }
            }, () => {}, escopo)
        ];
        return () => unsubs.forEach(u => u());
    }, [uid, escopo]);

    const atualizarMetaSemanal = async (novaMeta) => {
        const val = Math.max(1, Math.min(7, Number(novaMeta) || 4));
        setMetaSemanal(val);
        if (metaStorageKey) {
            try { localStorage.setItem(metaStorageKey, String(val)); } catch (e) {}
        }
        try {
            await CB.saveDoc('treinos_config', 'meta', { meta_semanal: val }, escopo);
        } catch (e) {}
    };

    const iniciarDescanso = (seg, exercicioNome) => {
        const s = Math.max(5, Number(seg) || 90);
        setDescansoTreino({
            fim_ms: Date.now() + s * 1000,
            duracao_seg: s,
            exercicio: exercicioNome || '',
            titulo: (treinoAtivo && treinoAtivo.titulo) || 'Treino',
            notificado: false
        });
    };

    const zerarDescanso = () => setDescansoTreino(null);

    const alternarEscopo = (novoEscopo) => {
        if (novoEscopo === escopo) return;
        if (treinoAtivo && !confirm('Você tem um treino em andamento. Trocar de visão vai encerrar o treino ativo sem salvar. Continuar?')) return;
        setTreinoAtivo(null);
        setEscopo(novoEscopo);
    };

    const todosExercicios = useMemo(() => {
        const mapa = new Map();
        CATALOGO_EXERCICIOS_BASE.forEach(e => mapa.set(e.id, e));
        exerciciosCustom.forEach(e => mapa.set(e.id, e));
        return Array.from(mapa.values()).sort((a, b) => a.nome.localeCompare(b.nome));
    }, [exerciciosCustom]);

    // Última carga/reps por exercício (para mostrar referência "Anterior" igual ao Hevy)
    const historicoPorExercicio = useMemo(() => {
        const mapa = {};
        // sessoes já está ordenada da mais recente para a mais antiga
        for (const s of sessoes) {
            for (const ex of (s.exercicios || [])) {
                const chave = normalizar(ex.nome);
                if (!mapa[chave]) {
                    mapa[chave] = {
                        ultimaSessao: s.data,
                        series: ex.series || [],
                        melhorKg: 0,
                        melhor1RM: 0
                    };
                }
                for (const st of (ex.series || [])) {
                    if (st.tipo === 'warmup') continue;
                    const kg = Number(st.kg) || 0;
                    const reps = Number(st.reps) || 0;
                    if (kg > mapa[chave].melhorKg) mapa[chave].melhorKg = kg;
                    const est1RM = reps > 0 ? kg * (1 + reps / 30) : kg;
                    if (est1RM > mapa[chave].melhor1RM) mapa[chave].melhor1RM = est1RM;
                }
            }
        }
        return mapa;
    }, [sessoes]);

    const estatisticas = useMemo(() => {
        const totalTreinos = sessoes.length;
        const duracoes = sessoes.map(s => Number(s.duracao_min) || 0).filter(d => d > 0);
        const duracaoMedia = duracoes.length ? Math.round(duracoes.reduce((a, b) => a + b, 0) / duracoes.length) : 0;

        const agora = new Date();
        const seteDiasAtras = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - 6);
        const diffSeg = (agora.getDay() + 6) % 7;
        const inicioSemana = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - diffSeg);
        const treinos7d = sessoes.filter(s => {
            if (!s.data) return false;
            const [y, m, d] = s.data.split('-').map(Number);
            return new Date(y, m - 1, d) >= seteDiasAtras;
        });
        const treinosSemanaAtual = sessoes.filter(s => {
            if (!s.data) return false;
            const [y, m, d] = s.data.split('-').map(Number);
            return new Date(y, m - 1, d) >= inicioSemana;
        }).length;
        const volume7d = treinos7d.reduce((acc, s) => acc + (Number(s.volume_kg) || 0), 0);

        // Média por rotina / título (para Agenda Inteligente)
        const porTitulo = {};
        const diasContagem = [0, 0, 0, 0, 0, 0, 0];
        sessoes.forEach(s => {
            const tit = s.titulo || 'Treino Livre';
            if (!porTitulo[tit]) porTitulo[tit] = { qtd: 0, somaMin: 0 };
            porTitulo[tit].qtd++;
            porTitulo[tit].somaMin += Number(s.duracao_min) || 0;
            if (s.data) {
                const [y, m, d] = s.data.split('-').map(Number);
                const dt = new Date(y, m - 1, d);
                if (!isNaN(dt.getDay())) diasContagem[dt.getDay()]++;
            }
        });

        const mediasPorTreino = Object.entries(porTitulo).map(([titulo, info]) => ({
            titulo,
            qtd: info.qtd,
            mediaMin: Math.round(info.somaMin / info.qtd)
        })).sort((a, b) => b.qtd - a.qtd);

        return {
            totalTreinos,
            duracaoMedia,
            treinos7d: treinos7d.length,
            treinosSemanaAtual,
            volume7d,
            mediasPorTreino,
            diasContagem
        };
    }, [sessoes]);

    const iniciarTreino = (rotina = null) => {
        if (treinoAtivo) {
            if (!confirm('Já existe um treino em andamento. Deseja substituí-lo?')) return;
        }
        const exercicios = rotina ? (rotina.exercicios || []).map((ex, idx) => {
            const hist = historicoPorExercicio[normalizar(ex.nome)];
            const numSeries = Number(ex.series_padrao) || (hist && hist.series.length) || 3;
            const series = Array.from({ length: numSeries }, (_, sIdx) => {
                const ref = hist && hist.series[sIdx];
                return {
                    kg: ref ? ref.kg : (ex.kg_padrao || ''),
                    reps: ref ? ref.reps : (ex.reps_padrao || ''),
                    concluida: false
                };
            });
            return {
                uid: `ex_${Date.now()}_${idx}`,
                exercicio_id: ex.exercicio_id || slug(ex.nome),
                nome: ex.nome,
                grupo: ex.grupo || 'Outros',
                superset: ex.superset || '',
                descanso_seg: Number(ex.descanso_seg) || 90,
                series
            };
        }) : [];

        setTreinoAtivo({
            titulo: rotina ? rotina.nome : 'Treino Livre',
            rotina_id: rotina ? rotina.id : '',
            inicio_ms: Date.now(),
            notas: '',
            exercicios
        });
        setAbaAtiva('ao_vivo');
    };

    const repetirTreino = (sessao) => {
        if (treinoAtivo && !confirm('Já existe um treino em andamento. Deseja substituí-lo?')) return;
        const exercicios = (sessao.exercicios || []).map((ex, idx) => ({
            uid: `ex_${Date.now()}_${idx}`,
            exercicio_id: ex.exercicio_id || slug(ex.nome),
            nome: ex.nome,
            grupo: ex.grupo || 'Outros',
            superset: ex.superset || '',
            descanso_seg: 90,
            series: (ex.series || []).map(s => ({
                kg: s.kg || '',
                reps: s.reps || '',
                tipo: s.tipo || 'normal',
                concluida: false
            }))
        }));
        setTreinoAtivo({
            titulo: sessao.titulo || 'Treino Repetido',
            rotina_id: sessao.rotina_id || '',
            inicio_ms: Date.now(),
            notas: '',
            exercicios
        });
        setSessaoDetalhe(null);
        setAbaAtiva('ao_vivo');
        mostrarToast(`Treino "${sessao.titulo}" carregado!`);
    };

    const excluirSessao = async (sessao) => {
        if (!confirm(`Excluir o treino "${sessao.titulo}" de ${sessao.data}?`)) return;
        await executar(async () => {
            await CB.removeDoc('treinos_sessoes', sessao.id, escopo);
            setSessaoDetalhe(null);
            mostrarToast('Treino excluído.');
        });
    };

    const excluirRotina = async (rotina) => {
        if (!confirm(`Excluir a ficha "${rotina.nome}"?`)) return;
        await executar(async () => {
            await CB.removeDoc('treinos_rotinas', rotina.id, escopo);
            mostrarToast('Ficha excluída.');
        });
    };

    if (erroNuvem) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center p-6">
                <div className="bg-white rounded-3xl shadow-lg p-8 max-w-sm w-full text-center space-y-4 border border-rose-200">
                    <h1 className="text-lg font-bold text-rose-700">Erro no módulo Treinos</h1>
                    <p className="text-xs text-slate-600">{erroNuvem}</p>
                    <button onClick={() => window.location.reload()} className="w-full text-xs text-violet-700 font-bold">Tentar novamente</button>
                </div>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center p-6">
                <div className="w-10 h-10 border-4 border-violet-600 border-t-transparent rounded-full animate-spin mb-3"></div>
                <p className="text-sm font-bold text-slate-700">Carregando seus treinos...</p>
            </div>
        );
    }

    const modoLocal = CB.mode === 'local';
    const TITULOS_ABAS = {
        painel: 'Painel de Treinos',
        ao_vivo: 'Treino ao Vivo',
        fichas: 'Minhas Fichas',
        historico: 'Histórico & PRs',
        exercicios: 'Catálogo de Exercícios'
    };

    return (
        <div className="min-h-screen pb-28 md:pb-10 md:pl-[264px]">
            {/* Sidebar Desktop */}
            <aside className="hidden md:flex fixed top-4 bottom-4 left-4 w-[236px] z-40 rounded-[28px] neu-sidebar text-slate-700 p-4 flex-col justify-between overflow-y-auto no-scrollbar">
                <div>
                    <div className="flex flex-col items-center text-center pt-2 pb-4 border-b border-slate-300/60">
                        <div className="w-16 h-16 rounded-full neu-icon-btn flex items-center justify-center mb-2.5">
                            <div className="w-11 h-11 rounded-full neu-pill-lime flex items-center justify-center">
                                <Icon name="dumbbell" className="w-5 h-5" />
                            </div>
                        </div>
                        <p className="text-sm font-bold text-slate-800 tracking-tight">Treinos & Força</p>
                        <p className="text-[11px] text-slate-500 truncate max-w-full px-2">
                            {modoLocal ? 'Armazenamento Local' : (user.email || 'Escopo Pessoal')}
                        </p>
                        <span className={`mt-2 text-[10px] px-2.5 py-0.5 rounded-full font-semibold ${modoLocal ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                            {modoLocal ? '💾 Modo local' : (escopo === 'pessoal' ? '🔒 Pessoal' : '👥 Casal')}
                        </span>
                        <div className="mt-3 grid grid-cols-2 gap-1 w-full bg-slate-200/70 p-1 rounded-full">
                            <button
                                onClick={() => alternarEscopo('pessoal')}
                                className={`py-1 rounded-full text-[11px] font-bold transition ${escopo === 'pessoal' ? 'neu-pill-lime' : 'text-slate-600'}`}
                            >
                                👤 Meu
                            </button>
                            <button
                                onClick={() => alternarEscopo('familia')}
                                className={`py-1 rounded-full text-[11px] font-bold transition ${escopo === 'familia' ? 'neu-pill-lime' : 'text-slate-600'}`}
                            >
                                👥 Nós dois
                            </button>
                        </div>
                    </div>

                    <nav className="mt-4 space-y-1">
                        <DesktopNavBtn ativo={abaAtiva === 'painel'} onClick={() => setAbaAtiva('painel')} icon="activity" label="Painel" />
                        {treinoAtivo && (
                            <DesktopNavBtn ativo={abaAtiva === 'ao_vivo'} onClick={() => setAbaAtiva('ao_vivo')} icon="play" label="Treino Ativo" badge={treinoAtivo.exercicios.length} />
                        )}
                        <DesktopNavBtn ativo={abaAtiva === 'fichas'} onClick={() => setAbaAtiva('fichas')} icon="list-checks" label="Fichas / Rotinas" badge={rotinas.length} />
                        <DesktopNavBtn ativo={abaAtiva === 'historico'} onClick={() => setAbaAtiva('historico')} icon="clock" label="Histórico & PRs" />
                        <DesktopNavBtn ativo={abaAtiva === 'exercicios'} onClick={() => setAbaAtiva('exercicios')} icon="dumbbell" label="Exercícios" />
                    </nav>
                </div>

                <div className="mt-4 rounded-2xl neu-inset p-3.5 text-center space-y-2">
                    <button onClick={() => iniciarTreino(null)} className="w-full py-2 rounded-full text-xs font-bold neu-pill-lime transition">
                        + Iniciar Treino Livre
                    </button>
                    <button onClick={() => setModalImportarHevy(true)} className="w-full py-2 rounded-full text-xs font-semibold neu-icon-btn text-slate-700 transition">
                        Importar do Hevy
                    </button>
                </div>
            </aside>

            {/* Header Mobile */}
            <header className="md:hidden px-4 pt-3 pb-2 flex justify-between items-center">
                <div className="min-w-0">
                    <h1 className="text-base font-bold text-slate-800 truncate">{TITULOS_ABAS[abaAtiva]}</h1>
                    <div className="flex items-center gap-1.5 mt-0.5">
                        <button onClick={() => alternarEscopo('pessoal')} className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${escopo === 'pessoal' ? 'neu-pill-lime' : 'bg-slate-200 text-slate-600'}`}>👤 Meu</button>
                        <button onClick={() => alternarEscopo('familia')} className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${escopo === 'familia' ? 'neu-pill-lime' : 'bg-slate-200 text-slate-600'}`}>👥 Nós dois</button>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={() => setModalImportarHevy(true)} className="neu-icon-btn p-2.5 rounded-full text-slate-700" title="Importar Hevy CSV">
                        <Icon name="upload" className="w-4 h-4" />
                    </button>
                    <button onClick={() => iniciarTreino(null)} className="neu-pill-lime px-3.5 py-2 rounded-full text-xs font-bold">
                        {treinoAtivo ? '▶ Ativo' : '+ Treinar'}
                    </button>
                </div>
            </header>

            <main className="max-w-6xl mx-auto px-4 md:px-7 py-4 md:py-6">
                {/* Topbar Desktop */}
                <div className="hidden md:flex items-center justify-between gap-4 mb-6">
                    <h1 className="text-2xl font-bold text-slate-800 tracking-tight">{TITULOS_ABAS[abaAtiva]}</h1>
                    <div className="flex items-center gap-2.5">
                        <button onClick={() => setModalImportarHevy(true)} className="neu-icon-btn px-4 py-2 rounded-full text-xs font-bold text-slate-700 flex items-center gap-1.5">
                            <Icon name="upload" className="w-3.5 h-3.5" />
                            Importar CSV do Hevy
                        </button>
                        {!modoLocal && sair && (
                            <button onClick={sair} className="neu-icon-btn w-10 h-10 rounded-full flex items-center justify-center text-slate-700" title="Sair da conta">
                                <Icon name="log-out" className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </div>

                {abaAtiva !== 'ao_vivo' && descansoTreino && (
                    <div className="mb-4 rounded-2xl p-3 bg-violet-700 text-white flex items-center justify-between gap-3 shadow-lg">
                        <button onClick={() => setAbaAtiva('ao_vivo')} className="flex items-center gap-2 text-xs font-bold text-left">
                            <Icon name="clock" className="w-4 h-4" />
                            <span>
                                {descansoTreino.notificado
                                    ? 'Descanso finalizado! Voltar para o treino'
                                    : `Descanso em andamento${descansoTreino.exercicio ? ` (${descansoTreino.exercicio})` : ''}`}
                            </span>
                        </button>
                        <button onClick={zerarDescanso} className="text-xs px-2 py-0.5 rounded-full bg-white/20 hover:bg-white/30">×</button>
                    </div>
                )}

                {abaAtiva === 'painel' && (
                    <PainelTreinos
                        estatisticas={estatisticas}
                        rotinas={rotinas}
                        sessoes={sessoes}
                        todosExercicios={todosExercicios}
                        metaSemanal={metaSemanal}
                        onAlterarMeta={atualizarMetaSemanal}
                        treinoAtivo={treinoAtivo}
                        onIniciarTreino={iniciarTreino}
                        onAbrirAoVivo={() => setAbaAtiva('ao_vivo')}
                        onNovaFicha={() => setModalRotina({})}
                        onVerSessao={setSessaoDetalhe}
                        onImportarHevy={() => setModalImportarHevy(true)}
                    />
                )}

                {abaAtiva === 'ao_vivo' && (
                    <TreinoAoVivoView
                        treinoAtivo={treinoAtivo}
                        setTreinoAtivo={setTreinoAtivo}
                        todosExercicios={todosExercicios}
                        historicoPorExercicio={historicoPorExercicio}
                        descansoTreino={descansoTreino}
                        onIniciarDescanso={iniciarDescanso}
                        onZerarDescanso={zerarDescanso}
                        onAbrirCatalogo={(cb) => setModalCatalogoEx(() => cb)}
                        onFinalizar={async (sessaoFinal) => {
                            await executar(async () => {
                                await CB.saveDoc('treinos_sessoes', sessaoFinal.id, sessaoFinal, escopo);
                                zerarDescanso();
                                setTreinoAtivo(null);
                                setAbaAtiva('historico');
                                mostrarToast(`Treino "${sessaoFinal.titulo}" salvo! (${sessaoFinal.duracao_min} min)`);
                            });
                        }}
                        onDescartar={() => {
                            if (confirm('Descartar o treino atual sem salvar?')) {
                                zerarDescanso();
                                setTreinoAtivo(null);
                                setAbaAtiva('painel');
                            }
                        }}
                        onIniciarLivre={() => iniciarTreino(null)}
                    />
                )}

                {abaAtiva === 'fichas' && (
                    <FichasView
                        rotinas={rotinas}
                        onNova={() => setModalRotina({})}
                        onEditar={(r) => setModalRotina(r)}
                        onExcluir={excluirRotina}
                        onIniciar={iniciarTreino}
                    />
                )}

                {abaAtiva === 'historico' && (
                    <HistoricoTreinosView
                        sessoes={sessoes}
                        historicoPorExercicio={historicoPorExercicio}
                        onVerSessao={setSessaoDetalhe}
                        onRepetir={repetirTreino}
                        onExcluir={excluirSessao}
                    />
                )}

                {abaAtiva === 'exercicios' && (
                    <CatalogoExerciciosView
                        exercicios={todosExercicios}
                        historicoPorExercicio={historicoPorExercicio}
                        onCriarCustom={async (novo) => {
                            await executar(async () => {
                                await CB.saveDoc('treinos_exercicios', novo.id, novo, escopo);
                                mostrarToast(`Exercício "${novo.nome}" adicionado!`);
                            });
                        }}
                    />
                )}
            </main>

            {/* Mobile Bottom Nav */}
            <nav className="fixed bottom-3 left-3 right-3 neu-mobile-nav rounded-[26px] py-2 px-1 z-30 md:hidden overflow-x-auto no-scrollbar">
                <div className="flex justify-around items-center min-w-max px-2 space-x-1">
                    <NavBtn ativo={abaAtiva === 'painel'} onClick={() => setAbaAtiva('painel')} icon="activity" label="Painel" />
                    {treinoAtivo && <NavBtn ativo={abaAtiva === 'ao_vivo'} onClick={() => setAbaAtiva('ao_vivo')} icon="play" label="Ativo" />}
                    <NavBtn ativo={abaAtiva === 'fichas'} onClick={() => setAbaAtiva('fichas')} icon="list-checks" label="Fichas" />
                    <NavBtn ativo={abaAtiva === 'historico'} onClick={() => setAbaAtiva('historico')} icon="clock" label="Histórico" />
                    <NavBtn ativo={abaAtiva === 'exercicios'} onClick={() => setAbaAtiva('exercicios')} icon="dumbbell" label="Exercícios" />
                </div>
            </nav>

            {modalRotina !== null && (
                <ModalRotina
                    rotina={modalRotina && modalRotina.id ? modalRotina : null}
                    onAbrirCatalogo={(cb) => setModalCatalogoEx(() => cb)}
                    onClose={() => setModalRotina(null)}
                    onSalvar={async (dados) => {
                        await executar(async () => {
                            await CB.saveDoc('treinos_rotinas', dados.id, dados, escopo);
                            setModalRotina(null);
                            mostrarToast('Ficha salva!');
                        });
                    }}
                />
            )}

            {modalCatalogoEx && (
                <ModalSelecionarExercicio
                    exercicios={todosExercicios}
                    onClose={() => setModalCatalogoEx(null)}
                    onSelecionar={(ex) => {
                        modalCatalogoEx(ex);
                        setModalCatalogoEx(null);
                    }}
                    onCriarCustom={async (novo) => {
                        await executar(async () => {
                            await CB.saveDoc('treinos_exercicios', novo.id, novo, escopo);
                            modalCatalogoEx(novo);
                            setModalCatalogoEx(null);
                            mostrarToast(`Exercício "${novo.nome}" criado e adicionado!`);
                        });
                    }}
                />
            )}

            {modalImportarHevy && (
                <ModalImportarHevy
                    sessoesExistentes={sessoes}
                    onClose={() => setModalImportarHevy(false)}
                    onImportar={async (novasSessoes) => {
                        await executar(async () => {
                            const ops = novasSessoes.map(s => ({ type: 'set', col: 'treinos_sessoes', id: s.id, data: s }));
                            await CB.batchOps(ops, escopo);
                            setModalImportarHevy(false);
                            mostrarToast(`${novasSessoes.length} treino(s) importado(s) do Hevy!`);
                        });
                    }}
                />
            )}

            {sessaoDetalhe && (
                <ModalDetalheSessao
                    sessao={sessaoDetalhe}
                    onClose={() => setSessaoDetalhe(null)}
                    onRepetir={() => repetirTreino(sessaoDetalhe)}
                    onExcluir={() => excluirSessao(sessaoDetalhe)}
                />
            )}
        </div>
    );
}

function MapaCalorTreinos({ sessoes }) {
    const { semanas, totalDiasTreinados } = useMemo(() => {
        const mapa = {};
        sessoes.forEach(s => {
            if (!s.data) return;
            if (!mapa[s.data]) mapa[s.data] = { qtd: 0, volume: 0 };
            mapa[s.data].qtd += 1;
            mapa[s.data].volume += Number(s.volume_kg) || 0;
        });

        const hoje = new Date();
        const hojeZero = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
        const numSemanas = 16;
        const inicioGrade = new Date(hojeZero);
        inicioGrade.setDate(hojeZero.getDate() - hojeZero.getDay() - (numSemanas - 1) * 7);

        const cols = [];
        let diasComTreino = 0;
        for (let w = 0; w < numSemanas; w++) {
            const semana = [];
            for (let d = 0; d < 7; d++) {
                const dt = new Date(inicioGrade);
                dt.setDate(inicioGrade.getDate() + w * 7 + d);
                const iso = fmtLocal(dt);
                const futuro = dt > hojeZero;
                const info = mapa[iso] || null;
                if (info && !futuro) diasComTreino++;
                let nivel = 0;
                if (info) {
                    if (info.volume >= 10000 || info.qtd >= 2) nivel = 4;
                    else if (info.volume >= 5000) nivel = 3;
                    else if (info.volume >= 2000) nivel = 2;
                    else nivel = 1;
                }
                semana.push({ iso, futuro, info, nivel });
            }
            cols.push(semana);
        }
        return { semanas: cols, totalDiasTreinados: diasComTreino };
    }, [sessoes]);

    const clsNivel = [
        'bg-slate-200/70',
        'bg-emerald-200',
        'bg-emerald-400',
        'bg-emerald-600',
        'bg-violet-700'
    ];

    return (
        <div className="bg-white rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                    <h2 className="text-sm font-bold text-slate-800">Mapa de Consistência (16 semanas)</h2>
                    <p className="text-[11px] text-slate-500">{totalDiasTreinados} dia(s) treinado(s) no período</p>
                </div>
                <div className="flex items-center gap-1 text-[10px] text-slate-400">
                    <span>Menos</span>
                    {clsNivel.map((c, i) => <span key={i} className={`w-3 h-3 rounded-[3px] ${c}`} />)}
                    <span>Mais</span>
                </div>
            </div>
            <div className="overflow-x-auto no-scrollbar pb-1">
                <div className="inline-flex gap-1.5 min-w-max">
                    {semanas.map((sem, wIdx) => (
                        <div key={wIdx} className="grid grid-rows-7 gap-1.5">
                            {sem.map(cell => (
                                <div
                                    key={cell.iso}
                                    title={cell.futuro ? '' : (cell.info ? `${cell.iso}: ${cell.info.qtd} treino(s) • ${Math.round(cell.info.volume).toLocaleString('pt-BR')} kg` : `${cell.iso}: sem treino`)}
                                    className={`w-3.5 h-3.5 rounded-[4px] transition ${cell.futuro ? 'opacity-20 bg-slate-100' : clsNivel[cell.nivel]}`}
                                />
                            ))}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

function GraficoGruposSemanais({ sessoes, todosExercicios }) {
    const [periodo, setPeriodo] = useState(7);

    const dados = useMemo(() => {
        const agora = new Date();
        const limite = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - (periodo - 1));
        const mapaGrupoEx = {};
        (todosExercicios || []).forEach(e => {
            if (e && e.nome) mapaGrupoEx[normalizar(e.nome)] = e.grupo || 'Outros';
        });

        const contagem = {};
        let totalSeries = 0;
        sessoes.forEach(s => {
            if (!s.data) return;
            const [y, m, d] = s.data.split('-').map(Number);
            if (new Date(y, m - 1, d) < limite) return;
            (s.exercicios || []).forEach(ex => {
                let grp = ex.grupo && ex.grupo !== 'Outros' ? ex.grupo : (mapaGrupoEx[normalizar(ex.nome)] || 'Outros');
                const seriesValidas = (ex.series || []).filter(st => st.tipo !== 'warmup').length;
                if (seriesValidas > 0) {
                    contagem[grp] = (contagem[grp] || 0) + seriesValidas;
                    totalSeries += seriesValidas;
                }
            });
        });

        const lista = Object.entries(contagem)
            .map(([grupo, series]) => ({
                grupo,
                series,
                pct: totalSeries > 0 ? Math.round((series / totalSeries) * 100) : 0
            }))
            .sort((a, b) => b.series - a.series);

        return { lista, totalSeries };
    }, [sessoes, todosExercicios, periodo]);

    return (
        <div className="bg-white rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
                <div>
                    <h2 className="text-sm font-bold text-slate-800">Séries por Grupo Muscular</h2>
                    <p className="text-[11px] text-slate-500">{dados.totalSeries} série(s) válidas nos últimos {periodo} dias</p>
                </div>
                <div className="flex gap-1 bg-slate-100 p-1 rounded-full">
                    {[7, 30].map(d => (
                        <button
                            key={d}
                            onClick={() => setPeriodo(d)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition ${periodo === d ? 'neu-pill-lime' : 'text-slate-600'}`}
                        >
                            {d}d
                        </button>
                    ))}
                </div>
            </div>
            {dados.lista.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">Sem séries registradas neste período.</p>
            ) : (
                <div className="space-y-2.5">
                    {dados.lista.map(item => {
                        const cor = (CORES_GRUPO[item.grupo] || CORES_GRUPO.Outros).bar;
                        return (
                            <div key={item.grupo} className="space-y-1">
                                <div className="flex justify-between text-xs">
                                    <span className="font-semibold text-slate-700">{item.grupo}</span>
                                    <span className="font-bold text-slate-800">{item.series} séries ({item.pct}%)</span>
                                </div>
                                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                                    <div className={`h-full rounded-full ${cor} transition-all`} style={{ width: `${Math.max(4, item.pct)}%` }} />
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

function PainelTreinos({ estatisticas, rotinas, sessoes, todosExercicios, metaSemanal, onAlterarMeta, treinoAtivo, onIniciarTreino, onAbrirAoVivo, onNovaFicha, onVerSessao, onImportarHevy }) {
    const maxDia = Math.max(1, ...estatisticas.diasContagem);
    const pctMeta = Math.min(100, Math.round((estatisticas.treinosSemanaAtual / Math.max(1, metaSemanal)) * 100));
    const metaBatida = estatisticas.treinosSemanaAtual >= metaSemanal;
    return (
        <div className="space-y-6">
            {treinoAtivo && (
                <div className="neu-banner rounded-[24px] p-5 text-white flex items-center justify-between gap-4">
                    <div>
                        <span className="text-[10px] uppercase tracking-wider font-bold bg-white/15 px-2.5 py-1 rounded-full">Em andamento</span>
                        <h3 className="text-lg font-bold mt-2">{treinoAtivo.titulo}</h3>
                        <p className="text-xs text-white/75">{treinoAtivo.exercicios.length} exercício(s) adicionados</p>
                    </div>
                    <button onClick={onAbrirAoVivo} className="neu-pill-lime px-4 py-2.5 rounded-full text-xs font-bold shrink-0">
                        Voltar ao Treino →
                    </button>
                </div>
            )}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <CardInd titulo="Treinos (7 dias)" valor={estatisticas.treinos7d} sub="Frequência semanal" icone="activity" tom="#eef4f4" onClick={() => {}} />
                <CardInd titulo="Duração Média" valor={`${estatisticas.duracaoMedia} min`} sub="Base p/ Agenda" icone="clock" tom="#f0f4f8" onClick={() => {}} />
                <CardInd titulo="Volume (7 dias)" valor={`${estatisticas.volume7d.toLocaleString('pt-BR')} kg`} sub="Total levantado" icone="dumbbell" tom="#f5f2ed" onClick={() => {}} />
                <CardInd titulo="Total Registrado" valor={estatisticas.totalTreinos} sub="Sessões no histórico" icone="award" tom="#eef6f1" onClick={() => {}} />
            </div>

            {/* Meta Semanal (Opção 4) */}
            <div className="bg-white rounded-3xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-2xl neu-icon-btn flex items-center justify-center text-violet-700">
                            <Icon name="target" className="w-4 h-4" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-sm font-bold text-slate-800">Meta Semanal</h2>
                                {metaBatida && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">Meta batida!</span>}
                            </div>
                            <p className="text-[11px] text-slate-500">
                                {estatisticas.treinosSemanaAtual} de {metaSemanal} treino(s) concluídos esta semana (Seg–Dom)
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-slate-500 mr-1">Ajustar meta:</span>
                        <button onClick={() => onAlterarMeta(metaSemanal - 1)} className="w-7 h-7 rounded-full neu-icon-btn text-xs font-bold text-slate-700">-</button>
                        <span className="text-xs font-bold text-slate-800 w-6 text-center">{metaSemanal}</span>
                        <button onClick={() => onAlterarMeta(metaSemanal + 1)} className="w-7 h-7 rounded-full neu-icon-btn text-xs font-bold text-slate-700">+</button>
                    </div>
                </div>
                <div className="w-full h-3 bg-slate-200/80 rounded-full overflow-hidden">
                    <div
                        className={`h-full rounded-full transition-all ${metaBatida ? 'bg-emerald-500' : 'bg-violet-600'}`}
                        style={{ width: `${pctMeta}%` }}
                    />
                </div>
            </div>

            <MapaCalorTreinos sessoes={sessoes} />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Fichas rápidas */}
                <div className="bg-white rounded-3xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-sm font-bold text-slate-800">Iniciar Treino Rápido</h2>
                        <button onClick={onNovaFicha} className="text-xs font-bold text-violet-700 hover:underline">+ Nova Ficha</button>
                    </div>
                    {rotinas.length === 0 ? (
                        <div className="text-center py-6 space-y-3">
                            <p className="text-xs text-slate-500">Nenhuma ficha cadastrada ainda. Crie sua primeira ficha ou inicie um treino livre.</p>
                            <div className="flex justify-center gap-2">
                                <button onClick={onNovaFicha} className="neu-pill-lime px-4 py-2 rounded-full text-xs font-bold">Criar Ficha</button>
                                <button onClick={() => onIniciarTreino(null)} className="neu-icon-btn px-4 py-2 rounded-full text-xs font-bold text-slate-700">Treino Livre</button>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-2.5">
                            {rotinas.map(r => (
                                <div key={r.id} className="flex items-center justify-between p-3 rounded-2xl bg-white/60 border border-white/80">
                                    <div className="min-w-0">
                                        <p className="text-sm font-bold text-slate-800 truncate">{r.nome}</p>
                                        <p className="text-[11px] text-slate-500 truncate">
                                            {(r.exercicios || []).length} exercícios
                                            {r.exercicios && r.exercicios.length > 0 ? ` • ${r.exercicios.slice(0, 3).map(e => e.nome).join(', ')}` : ''}
                                        </p>
                                    </div>
                                    <button onClick={() => onIniciarTreino(r)} className="neu-pill-lime px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 ml-2">
                                        Iniciar
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Padrão semanal e médias por treino */}
                <div className="bg-white rounded-3xl p-5 space-y-4">
                    <h2 className="text-sm font-bold text-slate-800">Seu Padrão de Treinos</h2>
                    <div>
                        <p className="text-[11px] text-slate-500 mb-2">Frequência por dia da semana</p>
                        <div className="grid grid-cols-7 gap-2 items-end h-24 pt-2">
                            {DIAS_SEMANA_PT.map((dia, i) => {
                                const qtd = estatisticas.diasContagem[i];
                                const alt = Math.max(10, Math.round((qtd / maxDia) * 100));
                                return (
                                    <div key={dia} className="flex flex-col items-center gap-1 h-full justify-end">
                                        <span className="text-[10px] font-bold text-slate-600">{qtd || ''}</span>
                                        <div className="w-full max-w-[26px] rounded-t-lg bg-violet-600/85 transition-all" style={{ height: `${alt}%` }} />
                                        <span className="text-[10px] font-semibold text-slate-500">{dia}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {estatisticas.mediasPorTreino.length > 0 && (
                        <div className="pt-2 border-t border-slate-200/70">
                            <p className="text-[11px] text-slate-500 mb-2">Duração média por tipo de treino</p>
                            <div className="space-y-1.5 max-h-36 overflow-y-auto">
                                {estatisticas.mediasPorTreino.slice(0, 6).map(m => (
                                    <div key={m.titulo} className="flex items-center justify-between text-xs">
                                        <span className="font-medium text-slate-700 truncate pr-2">{m.titulo} ({m.qtd}x)</span>
                                        <span className="font-bold text-violet-700 shrink-0">{m.mediaMin} min</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <GraficoGruposSemanais sessoes={sessoes} todosExercicios={todosExercicios} />

            {/* Últimas sessões */}
            <div className="bg-white rounded-3xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-800">Últimos Treinos</h2>
                    {sessoes.length === 0 && (
                        <button onClick={onImportarHevy} className="text-xs font-bold text-violet-700 hover:underline">Importar histórico do Hevy</button>
                    )}
                </div>
                {sessoes.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">Nenhum treino registrado ainda.</p>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {sessoes.slice(0, 6).map(s => (
                            <div key={s.id} onClick={() => onVerSessao(s)} className="p-3.5 rounded-2xl bg-white/60 border border-white/80 cursor-pointer hover:bg-white transition flex items-center justify-between">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <p className="text-sm font-bold text-slate-800 truncate">{s.titulo}</p>
                                        {s.origem === 'hevy' && <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-100 text-sky-700 font-bold">Hevy</span>}
                                    </div>
                                    <p className="text-[11px] text-slate-500">{s.data} • {s.duracao_min} min • {(s.exercicios || []).length} exercícios</p>
                                </div>
                                <span className="text-xs font-bold text-slate-700 shrink-0 ml-2">{Number(s.volume_kg || 0).toLocaleString('pt-BR')} kg</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

function TreinoAoVivoView({ treinoAtivo, setTreinoAtivo, todosExercicios, historicoPorExercicio, descansoTreino, onIniciarDescanso, onZerarDescanso, onAbrirCatalogo, onFinalizar, onDescartar, onIniciarLivre }) {
    const [agoraMs, setAgoraMs] = useState(Date.now());
    const [salvando, setSalvando] = useState(false);
    const [imgAmpliada, setImgAmpliada] = useState(null);
    const [permNotif, setPermNotif] = useState(() => ('Notification' in window ? Notification.permission : 'denied'));

    useEffect(() => {
        if (!treinoAtivo) return;
        setAgoraMs(Date.now());
        const id = setInterval(() => setAgoraMs(Date.now()), 500);
        return () => clearInterval(id);
    }, [Boolean(treinoAtivo)]);

    const pedirNotificacao = async () => {
        if (!('Notification' in window)) return;
        try {
            const p = await Notification.requestPermission();
            setPermNotif(p);
        } catch (e) {}
    };

    if (!treinoAtivo) {
        return (
            <div className="bg-white rounded-3xl p-8 text-center space-y-3">
                <p className="text-sm font-bold text-slate-700">Nenhum treino em andamento.</p>
                <button onClick={onIniciarLivre} className="neu-pill-lime px-5 py-2.5 rounded-full text-xs font-bold">Iniciar Treino Livre</button>
            </div>
        );
    }

    const duracaoSeg = Math.max(0, Math.floor((agoraMs - treinoAtivo.inicio_ms) / 1000));
    const descansoRestante = (descansoTreino && descansoTreino.fim_ms && !descansoTreino.notificado)
        ? Math.max(0, Math.ceil((descansoTreino.fim_ms - agoraMs) / 1000))
        : 0;

    const adicionarExercicio = (ex) => {
        const hist = historicoPorExercicio[normalizar(ex.nome)];
        const series = hist && hist.series.length
            ? hist.series.slice(0, 4).map(s => ({ kg: s.kg, reps: s.reps, concluida: false }))
            : [{ kg: '', reps: '', concluida: false }, { kg: '', reps: '', concluida: false }, { kg: '', reps: '', concluida: false }];
        setTreinoAtivo(prev => ({
            ...prev,
            exercicios: [...prev.exercicios, {
                uid: `ex_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                exercicio_id: ex.id,
                nome: ex.nome,
                grupo: ex.grupo || 'Outros',
                img: ex.img || '',
                superset: '',
                descanso_seg: 90,
                series
            }]
        }));
    };

    const atualizarExercicio = (exUid, campo, valor) => {
        setTreinoAtivo(prev => ({
            ...prev,
            exercicios: prev.exercicios.map(ex => ex.uid === exUid ? { ...ex, [campo]: valor } : ex)
        }));
    };

    const atualizarSerie = (exUid, sIdx, campo, valor) => {
        setTreinoAtivo(prev => ({
            ...prev,
            exercicios: prev.exercicios.map(ex => {
                if (ex.uid !== exUid) return ex;
                const novas = ex.series.map((s, i) => i === sIdx ? { ...s, [campo]: valor } : s);
                if (campo === 'concluida' && valor === true) {
                    onIniciarDescanso(ex.descanso_seg || 90, ex.nome);
                }
                return { ...ex, series: novas };
            })
        }));
    };

    const adicionarSerie = (exUid) => {
        setTreinoAtivo(prev => ({
            ...prev,
            exercicios: prev.exercicios.map(ex => {
                if (ex.uid !== exUid) return ex;
                const ult = ex.series[ex.series.length - 1] || { kg: '', reps: '' };
                return { ...ex, series: [...ex.series, { kg: ult.kg, reps: ult.reps, concluida: false }] };
            })
        }));
    };

    const removerSerie = (exUid, sIdx) => {
        setTreinoAtivo(prev => ({
            ...prev,
            exercicios: prev.exercicios.map(ex => ex.uid !== exUid ? ex : { ...ex, series: ex.series.filter((_, i) => i !== sIdx) })
        }));
    };

    const removerExercicio = (exUid) => {
        setTreinoAtivo(prev => ({ ...prev, exercicios: prev.exercicios.filter(ex => ex.uid !== exUid) }));
    };

    const finalizar = async () => {
        if (treinoAtivo.exercicios.length === 0) {
            alert('Adicione pelo menos 1 exercício antes de finalizar.');
            return;
        }
        setSalvando(true);
        let volume_kg = 0;
        let series_totais = 0;
        const exerciciosLimpos = treinoAtivo.exercicios.map(ex => {
            const series = ex.series
                .filter(s => s.concluida || (Number(s.kg) > 0 || Number(s.reps) > 0))
                .map(s => {
                    const kg = Number(String(s.kg).replace(',', '.')) || 0;
                    const reps = Number(s.reps) || 0;
                    volume_kg += kg * reps;
                    series_totais++;
                    return { kg, reps, tipo: s.tipo || 'normal', concluida: Boolean(s.concluida) };
                });
            return { exercicio_id: ex.exercicio_id, nome: ex.nome, grupo: ex.grupo, superset: ex.superset || '', series };
        }).filter(ex => ex.series.length > 0);

        const fim = new Date();
        const ini = new Date(treinoAtivo.inicio_ms);
        const duracao_min = Math.max(1, Math.round((fim - ini) / 60000));

        await onFinalizar({
            id: `treino_${Date.now()}`,
            titulo: treinoAtivo.titulo.trim() || 'Treino Livre',
            rotina_id: treinoAtivo.rotina_id || '',
            data: fmtLocal(ini),
            inicio_iso: ini.toISOString(),
            fim_iso: fim.toISOString(),
            duracao_min,
            volume_kg: Math.round(volume_kg),
            series_totais,
            notas: treinoAtivo.notas || '',
            origem: 'hub',
            exercicios: exerciciosLimpos
        });
        setSalvando(false);
    };

    return (
        <div className="space-y-4">
            {/* Barra fixa de cronômetro + descanso */}
            <div className="bg-white rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex-1 min-w-[180px]">
                    <input
                        type="text"
                        value={treinoAtivo.titulo}
                        onChange={e => setTreinoAtivo(prev => ({ ...prev, titulo: e.target.value }))}
                        className="w-full px-3 py-1.5 rounded-xl text-sm font-bold text-slate-800"
                        placeholder="Nome do treino"
                    />
                </div>
                <div className="flex items-center gap-3">
                    <div className="text-center px-3 py-1 rounded-2xl bg-slate-100">
                        <p className="text-[9px] uppercase font-bold text-slate-500">Duração</p>
                        <p className="text-sm font-bold text-slate-800 font-mono">{formatarDuracaoSeg(duracaoSeg)}</p>
                    </div>
                    <div className={`text-center px-3 py-1 rounded-2xl ${descansoRestante > 0 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'}`}>
                        <p className="text-[9px] uppercase font-bold">Descanso</p>
                        <p className="text-sm font-bold font-mono">{descansoRestante > 0 ? formatarDuracaoSeg(descansoRestante) : 'Pronto'}</p>
                    </div>
                    <button onClick={finalizar} disabled={salvando} className="neu-pill-lime px-4 py-2.5 rounded-full text-xs font-bold disabled:opacity-50">
                        {salvando ? 'Salvando...' : 'Finalizar Treino'}
                    </button>
                </div>
            </div>

            {/* Atalhos rápidos de timer */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">Timer descanso:</span>
                {[60, 90, 120, 180].map(seg => (
                    <button key={seg} onClick={() => onIniciarDescanso(seg, '')} className="neu-icon-btn px-3 py-1 rounded-full text-[11px] font-bold text-slate-700">
                        {seg}s
                    </button>
                ))}
                {descansoRestante > 0 && (
                    <button onClick={onZerarDescanso} className="text-[11px] font-bold text-rose-600 px-2">Zerar</button>
                )}
                {permNotif === 'default' && (
                    <button onClick={pedirNotificacao} className="ml-auto neu-icon-btn px-3 py-1 rounded-full text-[11px] font-bold text-violet-700 flex items-center gap-1 whitespace-nowrap">
                        <Icon name="bell" className="w-3 h-3" />
                        Ativar alertas
                    </button>
                )}
            </div>

            {treinoAtivo.exercicios.map(ex => {
                const hist = historicoPorExercicio[normalizar(ex.nome)];
                const imgUrl = obterImgExercicio(ex, todosExercicios);
                const ssInfo = ex.superset ? SUPERSET_GRUPOS[ex.superset] : null;
                const proxSS = PROXIMO_SUPERSET[ex.superset || ''] || '';
                return (
                    <div key={ex.uid} className={`bg-white rounded-3xl p-4 sm:p-5 space-y-3 ${ssInfo ? ssInfo.border : ''}`}>
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-3 min-w-0">
                                <ExercicioThumb
                                    nome={ex.nome}
                                    grupo={ex.grupo}
                                    img={imgUrl}
                                    size="md"
                                    onClick={imgUrl ? () => setImgAmpliada({ nome: ex.nome, img: imgUrl }) : undefined}
                                />
                                <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        <h3 className="text-sm font-bold text-violet-800 truncate">{ex.nome}</h3>
                                        {ssInfo && (
                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${ssInfo.badge}`}>
                                                Superset {ex.superset}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-[10px] text-slate-500">{ex.grupo} {hist ? `• Recorde: ${hist.melhorKg} kg` : ''}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => atualizarExercicio(ex.uid, 'superset', proxSS)}
                                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 transition ${ssInfo ? ssInfo.badge + ' border' : 'text-slate-500 hover:bg-slate-100'}`}
                                    title="Agrupar em Superset (A/B/C/D)"
                                >
                                    <Icon name="link" className="w-3.5 h-3.5" />
                                    <span className="hidden sm:inline">{ex.superset ? `SS ${ex.superset}` : 'Superset'}</span>
                                </button>
                                <button onClick={() => removerExercicio(ex.uid)} className="text-rose-600 p-1.5 hover:bg-rose-50 rounded-xl" title="Remover exercício">
                                    <Icon name="trash-2" className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-12 gap-2 text-[10px] font-bold text-slate-400 uppercase px-1">
                            <span className="col-span-1 text-center">Série</span>
                            <span className="col-span-4 text-center">Anterior</span>
                            <span className="col-span-3 text-center">kg</span>
                            <span className="col-span-2 text-center">Reps</span>
                            <span className="col-span-2 text-center">OK</span>
                        </div>

                        <div className="space-y-2">
                            {ex.series.map((s, idx) => {
                                const ref = hist && hist.series[idx];
                                const tipo = s.tipo || 'normal';
                                const badgeTipo = tipo === 'warmup'
                                    ? { txt: 'W', cls: 'bg-amber-100 text-amber-800', title: 'Aquecimento (clique p/ alterar)' }
                                    : tipo === 'failure'
                                        ? { txt: 'F', cls: 'bg-rose-100 text-rose-700', title: 'Até a falha (clique p/ alterar)' }
                                        : { txt: String(idx + 1), cls: 'bg-slate-100 text-slate-600', title: 'Série normal (clique p/ W/F)' };
                                return (
                                    <div key={idx} className={`grid grid-cols-12 gap-2 items-center p-1.5 rounded-2xl transition ${s.concluida ? 'bg-emerald-50/90' : ''}`}>
                                        <div className="col-span-1 flex justify-center">
                                            <button
                                                type="button"
                                                title={badgeTipo.title}
                                                onClick={() => atualizarSerie(ex.uid, idx, 'tipo', PROXIMO_TIPO_SERIE[tipo] || 'normal')}
                                                className={`w-6 h-6 rounded-lg text-[11px] font-bold flex items-center justify-center transition ${badgeTipo.cls}`}
                                            >
                                                {badgeTipo.txt}
                                            </button>
                                        </div>
                                        <div className="col-span-4 text-center leading-tight">
                                            <p className="text-[11px] text-slate-500 truncate">
                                                {ref ? `${ref.kg}kg × ${ref.reps}` : '—'}
                                            </p>
                                            {hist && hist.melhorKg > 0 && (
                                                <p className="text-[9px] font-bold text-violet-700 truncate">PR {hist.melhorKg}kg</p>
                                            )}
                                        </div>
                                        <input
                                            type="number"
                                            step="0.5"
                                            value={s.kg}
                                            onChange={e => atualizarSerie(ex.uid, idx, 'kg', e.target.value)}
                                            className="col-span-3 px-2 py-1.5 rounded-xl text-xs text-center font-bold"
                                            placeholder="0"
                                        />
                                        <input
                                            type="number"
                                            value={s.reps}
                                            onChange={e => atualizarSerie(ex.uid, idx, 'reps', e.target.value)}
                                            className="col-span-2 px-2 py-1.5 rounded-xl text-xs text-center font-bold"
                                            placeholder="0"
                                        />
                                        <div className="col-span-2 flex items-center justify-center gap-1">
                                            <button
                                                type="button"
                                                onClick={() => atualizarSerie(ex.uid, idx, 'concluida', !s.concluida)}
                                                className={`w-8 h-8 rounded-xl flex items-center justify-center transition ${s.concluida ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'}`}
                                            >
                                                <Icon name="check" className="w-4 h-4" />
                                            </button>
                                            {ex.series.length > 1 && (
                                                <button type="button" onClick={() => removerSerie(ex.uid, idx)} className="text-slate-400 hover:text-rose-600 text-xs px-1">×</button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <button onClick={() => adicionarSerie(ex.uid)} className="w-full py-2 rounded-xl text-xs font-bold text-violet-700 bg-violet-50 hover:bg-violet-100 transition">
                            + Adicionar Série
                        </button>
                    </div>
                );
            })}

            <div className="flex flex-wrap gap-3 pt-2">
                <button onClick={() => onAbrirCatalogo(adicionarExercicio)} className="flex-1 min-w-[200px] neu-pill-accent py-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2">
                    <Icon name="plus" className="w-4 h-4" />
                    Adicionar Exercício
                </button>
                <button onClick={onDescartar} className="px-5 py-3 rounded-2xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100">
                    Descartar Treino
                </button>
            </div>

            {imgAmpliada && (
                <div onClick={() => setImgAmpliada(null)} className="fixed inset-0 bg-black/75 flex items-center justify-center z-[70] p-4 cursor-pointer">
                    <div className="bg-white rounded-3xl p-3 max-w-sm w-full space-y-2 shadow-2xl">
                        <img src={imgAmpliada.img} alt={imgAmpliada.nome} className="w-full h-auto rounded-2xl object-contain max-h-[65vh]" />
                        <p className="text-center text-xs font-bold text-slate-800">{imgAmpliada.nome}</p>
                    </div>
                </div>
            )}
        </div>
    );
}

function FichasView({ rotinas, onNova, onEditar, onExcluir, onIniciar }) {
    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <p className="text-xs text-slate-500">Monte suas fichas (Treino A, B, C...) para iniciar com 1 clique.</p>
                <button onClick={onNova} className="neu-pill-lime px-4 py-2 rounded-full text-xs font-bold">+ Nova Ficha</button>
            </div>
            {rotinas.length === 0 ? (
                <div className="bg-white rounded-3xl p-8 text-center text-xs text-slate-500">Nenhuma ficha criada ainda.</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {rotinas.map(r => (
                        <div key={r.id} className="bg-white rounded-3xl p-5 flex flex-col justify-between space-y-4">
                            <div>
                                <div className="flex items-start justify-between gap-2">
                                    <h3 className="text-base font-bold text-slate-800">{r.nome}</h3>
                                    <div className="flex gap-2 text-xs">
                                        <button onClick={() => onEditar(r)} className="text-violet-700 font-semibold hover:underline">Editar</button>
                                        <button onClick={() => onExcluir(r)} className="text-rose-600 font-semibold hover:underline">Excluir</button>
                                    </div>
                                </div>
                                <ul className="mt-3 space-y-1">
                                    {(r.exercicios || []).map((ex, i) => (
                                        <li key={i} className="text-xs text-slate-600 flex justify-between">
                                            <span className="truncate">{ex.nome}</span>
                                            <span className="text-slate-400 shrink-0 ml-2">{ex.series_padrao || 3} séries</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <button onClick={() => onIniciar(r)} className="w-full neu-pill-lime py-2.5 rounded-2xl text-xs font-bold">
                                Iniciar Ficha
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

function GraficoEvolucaoExercicio({ sessoes }) {
    const exerciciosDisponiveis = useMemo(() => {
        const cont = {};
        sessoes.forEach(s => {
            (s.exercicios || []).forEach(ex => {
                const k = normalizar(ex.nome);
                if (!k) return;
                if (!cont[k]) cont[k] = { chave: k, nome: ex.nome, qtd: 0 };
                cont[k].qtd++;
            });
        });
        return Object.values(cont).sort((a, b) => b.qtd - a.qtd);
    }, [sessoes]);

    const [selecionado, setSelecionado] = useState('');
    const [metrica, setMetrica] = useState('carga'); // 'carga' | '1rm'

    const chaveAtiva = selecionado && exerciciosDisponiveis.some(e => e.chave === selecionado)
        ? selecionado
        : (exerciciosDisponiveis[0] ? exerciciosDisponiveis[0].chave : '');

    const pontos = useMemo(() => {
        if (!chaveAtiva) return [];
        const lista = [];
        const ordenadas = [...sessoes].sort((a, b) => (a.inicio_iso || a.data || '').localeCompare(b.inicio_iso || b.data || ''));
        ordenadas.forEach(s => {
            const ex = (s.exercicios || []).find(e => normalizar(e.nome) === chaveAtiva);
            if (!ex) return;
            let maxCarga = 0;
            let max1RM = 0;
            (ex.series || []).forEach(st => {
                if (st.tipo === 'warmup') return;
                const kg = Number(st.kg) || 0;
                const reps = Number(st.reps) || 0;
                if (kg > maxCarga) maxCarga = kg;
                const est = reps > 0 ? kg * (1 + reps / 30) : kg;
                if (est > max1RM) max1RM = est;
            });
            const valor = metrica === 'carga' ? maxCarga : Math.round(max1RM);
            if (valor > 0) lista.push({ data: s.data || '', valor });
        });
        return lista;
    }, [sessoes, chaveAtiva, metrica]);

    if (exerciciosDisponiveis.length === 0) return null;

    const minVal = pontos.length ? Math.min(...pontos.map(p => p.valor)) : 0;
    const maxVal = pontos.length ? Math.max(...pontos.map(p => p.valor)) : 0;
    const span = Math.max(1, maxVal - minVal);
    const W = 520, H = 180, PX = 34, PY = 20;
    const coords = pontos.map((p, idx) => {
        const x = pontos.length === 1 ? W / 2 : PX + (idx / (pontos.length - 1)) * (W - PX * 2);
        const y = pontos.length === 1 ? H / 2 : H - PY - ((p.valor - minVal) / span) * (H - PY * 2);
        return { ...p, x, y };
    });
    const pathD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
    const areaD = coords.length > 1 ? `${pathD} L ${coords[coords.length - 1].x.toFixed(1)} ${(H - PY).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(H - PY).toFixed(1)} Z` : '';
    const diff = pontos.length >= 2 ? pontos[pontos.length - 1].valor - pontos[0].valor : 0;

    return (
        <div className="bg-white rounded-3xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h2 className="text-sm font-bold text-slate-800">Evolução por Exercício</h2>
                    <p className="text-[11px] text-slate-500">Acompanhe sua progressão ao longo das sessões</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                    <select
                        value={chaveAtiva}
                        onChange={e => setSelecionado(e.target.value)}
                        className="px-3 py-1.5 rounded-2xl text-xs font-semibold max-w-[210px]"
                    >
                        {exerciciosDisponiveis.map(e => (
                            <option key={e.chave} value={e.chave}>{e.nome} ({e.qtd}x)</option>
                        ))}
                    </select>
                    <div className="flex gap-1 bg-slate-100 p-1 rounded-full">
                        <button onClick={() => setMetrica('carga')} className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${metrica === 'carga' ? 'neu-pill-lime' : 'text-slate-600'}`}>Carga Máx</button>
                        <button onClick={() => setMetrica('1rm')} className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${metrica === '1rm' ? 'neu-pill-lime' : 'text-slate-600'}`}>1RM Est.</button>
                    </div>
                </div>
            </div>

            {pontos.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">Sem séries válidas com carga registrada para este exercício.</p>
            ) : (
                <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs px-1">
                        <span className="text-slate-500">{pontos.length} registro(s) • Mín: <strong>{minVal} kg</strong> • Máx: <strong>{maxVal} kg</strong></span>
                        {pontos.length >= 2 && (
                            <span className={`font-bold px-2 py-0.5 rounded-full text-[11px] ${diff >= 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'}`}>
                                {diff >= 0 ? `+${diff}` : diff} kg no período
                            </span>
                        )}
                    </div>
                    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-44 overflow-visible">
                        <line x1={PX} y1={PY} x2={W - PX} y2={PY} stroke="#e2e8f0" strokeDasharray="4 4" />
                        <line x1={PX} y1={H / 2} x2={W - PX} y2={H / 2} stroke="#e2e8f0" strokeDasharray="4 4" />
                        <line x1={PX} y1={H - PY} x2={W - PX} y2={H - PY} stroke="#cbd5e1" />
                        <text x={4} y={PY + 4} fontSize="10" fill="#64748b">{maxVal}</text>
                        <text x={4} y={H - PY + 4} fontSize="10" fill="#64748b">{minVal}</text>
                        {areaD && <path d={areaD} fill="#467573" fillOpacity="0.12" />}
                        {coords.length > 1 && <path d={pathD} fill="none" stroke="#2b4c4b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
                        {coords.map((c, idx) => (
                            <circle key={idx} cx={c.x} cy={c.y} r="4.5" fill="#c5f01e" stroke="#2b4c4b" strokeWidth="2">
                                <title>{`${c.data}: ${c.valor} kg`}</title>
                            </circle>
                        ))}
                    </svg>
                </div>
            )}
        </div>
    );
}

function HistoricoTreinosView({ sessoes, historicoPorExercicio, onVerSessao, onRepetir, onExcluir }) {
    const [busca, setBusca] = useState('');
    const filtradas = useMemo(() => {
        const b = normalizar(busca);
        if (!b) return sessoes;
        return sessoes.filter(s => normalizar(s.titulo).includes(b) || (s.exercicios || []).some(e => normalizar(e.nome).includes(b)));
    }, [sessoes, busca]);

    const prs = useMemo(() => {
        return Object.entries(historicoPorExercicio)
            .map(([chave, info]) => ({ nome: chave, ...info }))
            .filter(p => p.melhorKg > 0)
            .sort((a, b) => b.melhorKg - a.melhorKg)
            .slice(0, 12);
    }, [historicoPorExercicio]);

    return (
        <div className="space-y-6">
            <GraficoEvolucaoExercicio sessoes={sessoes} />
            {prs.length > 0 && (
                <div className="bg-white rounded-3xl p-5 space-y-3">
                    <h2 className="text-sm font-bold text-slate-800">Recordes Pessoais (Top Cargas)</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                        {prs.map(p => (
                            <div key={p.nome} className="p-3 rounded-2xl bg-white/60 border border-white/80">
                                <p className="text-[11px] font-semibold text-slate-600 capitalize truncate">{p.nome}</p>
                                <p className="text-base font-bold text-violet-800">{p.melhorKg} kg</p>
                                <p className="text-[10px] text-slate-400">1RM est.: {Math.round(p.melhor1RM)} kg</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="bg-white rounded-3xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-sm font-bold text-slate-800">Sessões Concluídas ({filtradas.length})</h2>
                    <input
                        type="text"
                        value={busca}
                        onChange={e => setBusca(e.target.value)}
                        placeholder="Filtrar por treino ou exercício..."
                        className="px-3.5 py-2 rounded-2xl text-xs w-full sm:w-64"
                    />
                </div>
                {filtradas.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-6">Nenhum treino encontrado.</p>
                ) : (
                    <div className="space-y-2.5">
                        {filtradas.map(s => (
                            <div key={s.id} className="p-3.5 rounded-2xl bg-white/60 border border-white/80 flex items-center justify-between gap-3">
                                <div onClick={() => onVerSessao(s)} className="min-w-0 flex-1 cursor-pointer">
                                    <div className="flex items-center gap-2">
                                        <p className="text-sm font-bold text-slate-800 truncate">{s.titulo}</p>
                                        {s.origem === 'hevy' && <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-100 text-sky-700 font-bold">Hevy</span>}
                                    </div>
                                    <p className="text-[11px] text-slate-500">
                                        {s.data} • {s.duracao_min} min • {s.series_totais || 0} séries • {Number(s.volume_kg || 0).toLocaleString('pt-BR')} kg
                                    </p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    <button onClick={() => onRepetir(s)} className="neu-pill-lime px-3 py-1 rounded-full text-[11px] font-bold">Repetir</button>
                                    <button onClick={() => onExcluir(s)} className="text-rose-600 text-xs font-semibold hover:underline">Excluir</button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

function CatalogoExerciciosView({ exercicios, historicoPorExercicio, onCriarCustom }) {
    const [busca, setBusca] = useState('');
    const [grupo, setGrupo] = useState('Todos');
    const [novoNome, setNovoNome] = useState('');
    const [novoGrupo, setNovoGrupo] = useState('Peito');
    const [novoImg, setNovoImg] = useState('');

    const filtrados = useMemo(() => {
        const b = normalizar(busca);
        return exercicios.filter(e => {
            if (grupo !== 'Todos' && e.grupo !== grupo) return false;
            if (b && !normalizar(e.nome).includes(b) && !normalizar(e.grupo).includes(b)) return false;
            return true;
        });
    }, [exercicios, busca, grupo]);

    const criar = async (e) => {
        e.preventDefault();
        if (!novoNome.trim()) return;
        await onCriarCustom({
            id: `custom_${slug(novoNome)}_${Date.now()}`,
            nome: novoNome.trim(),
            grupo: novoGrupo,
            img: novoImg.trim(),
            equipamento: 'Personalizado'
        });
        setNovoNome('');
        setNovoImg('');
    };

    return (
        <div className="space-y-4">
            <form onSubmit={criar} className="bg-white rounded-3xl p-4 flex flex-wrap gap-2 items-center">
                <input
                    type="text"
                    value={novoNome}
                    onChange={e => setNovoNome(e.target.value)}
                    placeholder="Novo exercício personalizado..."
                    className="flex-1 min-w-[180px] px-3.5 py-2 rounded-2xl text-xs"
                />
                <input
                    type="url"
                    value={novoImg}
                    onChange={e => setNovoImg(e.target.value)}
                    placeholder="URL da imagem (opcional)"
                    className="flex-1 min-w-[180px] px-3.5 py-2 rounded-2xl text-xs"
                />
                <select value={novoGrupo} onChange={e => setNovoGrupo(e.target.value)} className="px-3 py-2 rounded-2xl text-xs">
                    {GRUPOS_MUSCULARES.filter(g => g !== 'Todos').map(g => <option key={g} value={g}>{g}</option>)}
                </select>
                <button type="submit" className="neu-pill-lime px-4 py-2 rounded-2xl text-xs font-bold">+ Criar</button>
            </form>

            <div className="flex flex-wrap gap-2 items-center">
                <input
                    type="text"
                    value={busca}
                    onChange={e => setBusca(e.target.value)}
                    placeholder="Buscar exercício..."
                    className="px-3.5 py-2 rounded-2xl text-xs w-full sm:w-64"
                />
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                    {GRUPOS_MUSCULARES.map(g => (
                        <button
                            key={g}
                            onClick={() => setGrupo(g)}
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${grupo === g ? 'neu-pill-lime font-bold' : 'neu-icon-btn text-slate-600'}`}
                        >
                            {g}
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filtrados.map(ex => {
                    const hist = historicoPorExercicio[normalizar(ex.nome)];
                    return (
                        <div key={ex.id} className="bg-white rounded-2xl p-3.5 flex items-center justify-between gap-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <ExercicioThumb nome={ex.nome} grupo={ex.grupo} img={ex.img} size="sm" />
                                <div className="min-w-0">
                                    <p className="text-xs font-bold text-slate-800 truncate">{ex.nome}</p>
                                    <p className="text-[10px] text-slate-500">{ex.grupo} • {ex.equipamento || 'Geral'}</p>
                                </div>
                            </div>
                            {hist && hist.melhorKg > 0 && (
                                <span className="text-[10px] font-bold bg-violet-100 text-violet-800 px-2 py-1 rounded-full shrink-0">
                                    PR {hist.melhorKg}kg
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function ModalRotina({ rotina, onAbrirCatalogo, onClose, onSalvar }) {
    const [nome, setNome] = useState(rotina ? rotina.nome : '');
    const [exercicios, setExercicios] = useState(rotina ? (rotina.exercicios || []) : []);
    const [salvando, setSalvando] = useState(false);

    const adicionar = (ex) => {
        setExercicios(prev => [...prev, {
            exercicio_id: ex.id,
            nome: ex.nome,
            grupo: ex.grupo || 'Outros',
            series_padrao: 3,
            descanso_seg: 90
        }]);
    };

    const salvar = async (e) => {
        e.preventDefault();
        if (!nome.trim()) return;
        setSalvando(true);
        await onSalvar({
            id: (rotina && rotina.id) || `rotina_${slug(nome)}_${Date.now()}`,
            nome: nome.trim(),
            exercicios
        });
        setSalvando(false);
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <form onSubmit={salvar} className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
                <h3 className="text-base font-bold text-slate-800">{rotina ? 'Editar Ficha' : 'Nova Ficha de Treino'}</h3>
                <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Nome da ficha</label>
                    <input type="text" required value={nome} onChange={e => setNome(e.target.value)} placeholder="Ex: Treino A - Push" className="w-full border rounded-xl px-3 py-2 text-xs" />
                </div>
                <div className="space-y-2">
                    <div className="flex justify-between items-center">
                        <label className="text-xs font-bold text-slate-600">Exercícios ({exercicios.length})</label>
                        <button type="button" onClick={() => onAbrirCatalogo(adicionar)} className="text-xs font-bold text-violet-700 hover:underline">+ Adicionar Exercício</button>
                    </div>
                    {exercicios.map((ex, i) => (
                        <div key={i} className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border">
                            <span className="flex-1 text-xs font-semibold text-slate-800 truncate">{ex.nome}</span>
                            <input
                                type="number"
                                min="1"
                                max="12"
                                value={ex.series_padrao}
                                onChange={e => setExercicios(prev => prev.map((it, idx) => idx === i ? { ...it, series_padrao: Number(e.target.value) || 3 } : it))}
                                className="w-14 border rounded-lg px-2 py-1 text-xs text-center"
                                title="Séries"
                            />
                            <span className="text-[10px] text-slate-400">séries</span>
                            <button type="button" onClick={() => setExercicios(prev => prev.filter((_, idx) => idx !== i))} className="text-rose-600 text-xs font-bold px-1">×</button>
                        </div>
                    ))}
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={onClose} className="px-4 py-2 text-xs text-slate-600">Cancelar</button>
                    <button type="submit" disabled={salvando} className="bg-violet-700 text-white px-5 py-2 rounded-xl text-xs font-bold disabled:opacity-50">
                        {salvando ? 'Salvando...' : 'Salvar Ficha'}
                    </button>
                </div>
            </form>
        </div>
    );
}

function ModalSelecionarExercicio({ exercicios, onClose, onSelecionar, onCriarCustom }) {
    const [busca, setBusca] = useState('');
    const [grupo, setGrupo] = useState('Todos');

    const filtrados = useMemo(() => {
        const b = normalizar(busca);
        return exercicios.filter(e => {
            if (grupo !== 'Todos' && e.grupo !== grupo) return false;
            if (b && !normalizar(e.nome).includes(b)) return false;
            return true;
        });
    }, [exercicios, busca, grupo]);

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-5 space-y-3 max-h-[85vh] flex flex-col">
                <div className="flex justify-between items-center">
                    <h3 className="text-sm font-bold text-slate-800">Escolher Exercício</h3>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-700"><Icon name="x" className="w-4 h-4" /></button>
                </div>
                <input
                    type="text"
                    autoFocus
                    value={busca}
                    onChange={e => setBusca(e.target.value)}
                    placeholder="Buscar exercício (ex: supino, agachamento...)"
                    className="w-full border rounded-xl px-3 py-2 text-xs"
                />
                <div className="flex gap-1 overflow-x-auto no-scrollbar pb-1">
                    {GRUPOS_MUSCULARES.map(g => (
                        <button
                            key={g}
                            onClick={() => setGrupo(g)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${grupo === g ? 'bg-violet-700 text-white' : 'bg-slate-100 text-slate-600'}`}
                        >
                            {g}
                        </button>
                    ))}
                </div>
                <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                    {filtrados.map(ex => (
                        <button
                            key={ex.id}
                            onClick={() => onSelecionar(ex)}
                            className="w-full text-left p-2 rounded-xl hover:bg-violet-50 border border-slate-100 flex justify-between items-center gap-2.5"
                        >
                            <div className="flex items-center gap-2.5 min-w-0">
                                <ExercicioThumb nome={ex.nome} grupo={ex.grupo} img={ex.img} size="sm" />
                                <span className="text-xs font-bold text-slate-800 truncate">{ex.nome}</span>
                            </div>
                            <span className="text-[10px] text-slate-400 shrink-0">{ex.grupo}</span>
                        </button>
                    ))}
                    {busca.trim() && !filtrados.some(e => normalizar(e.nome) === normalizar(busca)) && (
                        <button
                            onClick={() => onCriarCustom({
                                id: `custom_${slug(busca)}_${Date.now()}`,
                                nome: busca.trim(),
                                grupo: grupo === 'Todos' ? 'Outros' : grupo,
                                equipamento: 'Personalizado'
                            })}
                            className="w-full p-2.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold text-center"
                        >
                            + Criar e adicionar "{busca.trim()}"
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

function ModalImportarHevy({ sessoesExistentes, onClose, onImportar }) {
    const [preview, setPreview] = useState([]);
    const [erro, setErro] = useState('');
    const [importando, setImportando] = useState(false);

    const lerArquivo = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setErro('');
        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const txt = String(ev.target.result || '');
                let lista = [];
                if (file.name.toLowerCase().endsWith('.json')) {
                    const parsed = JSON.parse(txt);
                    lista = Array.isArray(parsed) ? parsed : (parsed.treinos || []);
                } else {
                    lista = parseHevyCSV(txt);
                }
                if (lista.length === 0) throw new Error('Nenhum treino válido encontrado no arquivo.');
                const idsAtuais = new Set(sessoesExistentes.map(s => s.id));
                const novos = lista.filter(s => !idsAtuais.has(s.id));
                setPreview(novos.length > 0 ? novos : lista);
            } catch (err) {
                console.error(err);
                setErro(err.message || 'Não foi possível ler o arquivo.');
                setPreview([]);
            }
        };
        reader.readAsText(file);
        e.target.value = '';
    };

    const confirmar = async () => {
        if (preview.length === 0) return;
        setImportando(true);
        await onImportar(preview);
        setImportando(false);
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4">
                <h3 className="text-base font-bold text-slate-800">Importar Histórico do Hevy</h3>
                <p className="text-xs text-slate-500">
                    No app do Hevy, vá em <strong>Configurações &gt; Exportar Dados (CSV)</strong> e envie o arquivo <code>workouts.csv</code> aqui. Seus dados no Hevy continuam intactos.
                </p>
                <label className="block w-full text-center border-2 border-dashed border-violet-300 hover:border-violet-500 rounded-2xl p-5 cursor-pointer bg-violet-50/40">
                    <span className="text-xs font-bold text-violet-800">Selecionar arquivo .csv (Hevy) ou .json</span>
                    <input type="file" accept=".csv,.json" onChange={lerArquivo} className="hidden" />
                </label>
                {erro && <p className="text-xs text-rose-600 font-semibold">{erro}</p>}
                {preview.length > 0 && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 text-xs text-emerald-800 space-y-1">
                        <p className="font-bold">{preview.length} treino(s) pronto(s) para importar</p>
                        <p className="text-[11px]">Exemplo: {preview[0].titulo} ({preview[0].data}, {preview[0].duracao_min} min)</p>
                    </div>
                )}
                <div className="flex justify-end gap-2 pt-2">
                    <button onClick={onClose} className="px-4 py-2 text-xs text-slate-600">Cancelar</button>
                    <button onClick={confirmar} disabled={preview.length === 0 || importando} className="bg-violet-700 text-white px-5 py-2 rounded-xl text-xs font-bold disabled:opacity-40">
                        {importando ? 'Importando...' : 'Confirmar Importação'}
                    </button>
                </div>
            </div>
        </div>
    );
}

function ModalDetalheSessao({ sessao, onClose, onRepetir, onExcluir }) {
    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 max-h-[85vh] overflow-y-auto">
                <div className="flex justify-between items-start gap-2">
                    <div>
                        <h3 className="text-base font-bold text-slate-800">{sessao.titulo}</h3>
                        <p className="text-xs text-slate-500">{sessao.data} • {sessao.duracao_min} min • {Number(sessao.volume_kg || 0).toLocaleString('pt-BR')} kg</p>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-700"><Icon name="x" className="w-4 h-4" /></button>
                </div>
                <div className="space-y-3">
                    {(sessao.exercicios || []).map((ex, i) => {
                        const ssInfo = ex.superset ? SUPERSET_GRUPOS[ex.superset] : null;
                        return (
                            <div key={i} className={`p-3 rounded-2xl bg-slate-50 border space-y-1 ${ssInfo ? ssInfo.border : ''}`}>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <p className="text-xs font-bold text-violet-800">{ex.nome}</p>
                                    {ssInfo && (
                                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${ssInfo.badge}`}>
                                            Superset {ex.superset}
                                        </span>
                                    )}
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {(ex.series || []).map((s, idx) => (
                                        <span key={idx} className="text-[11px] bg-white border px-2 py-0.5 rounded-lg text-slate-700">
                                            {s.kg}kg × {s.reps}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
                <div className="flex justify-between items-center pt-2 gap-2">
                    <button onClick={onExcluir} className="text-rose-600 text-xs font-bold hover:underline">Excluir treino</button>
                    <div className="flex gap-2">
                        <button onClick={onRepetir} className="neu-pill-lime px-4 py-2 rounded-xl text-xs font-bold">Repetir Treino</button>
                        <button onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-700">Fechar</button>
                    </div>
                </div>
            </div>
        </div>
    );
}

window.ModuloTreinos = ModuloTreinos;
