export function parseTarefaNome(nomeCompleto = '') {
  if (!nomeCompleto) {
    return {
      tituloLimpo: '',
      prioridade: 'p4',
      hora: '',
      tags: [],
      subtarefas: [],
      recorrencia: 'never',
      notas: '',
    };
  }

  let texto = nomeCompleto;
  let subtarefas = [];
  let recorrencia = 'never';
  let prioridade = 'p4';
  let hora = '';
  let notas = '';

  // 0. Extrai Notas / Links embutidos: <<NOTA:encoded>>
  const matchNota = texto.match(/<<NOTA:(.*?)>>/);
  if (matchNota) {
    try {
      notas = decodeURIComponent(matchNota[1]);
    } catch {
      notas = matchNota[1];
    }
    texto = texto.replace(/<<NOTA:(.*?)>>/g, ' ').trim();
  }

  // 1. Extrai subtarefas / checklist embutido: ||[{"t":"...","d":true}]
  for (const { index: idxSub } of texto.matchAll(/\|\|(?=\s*\[)/g)) {
    const jsonStr = texto.substring(idxSub + 2).trim();
    try {
      const arr = JSON.parse(jsonStr);
      if (Array.isArray(arr) && arr.every(item => item && typeof item.t === 'string')) {
        subtarefas = arr.map((item) => ({
          texto: item.t,
          feito: Boolean(item.d),
        })).filter(s => s.texto.trim().length > 0);
        texto = texto.substring(0, idxSub).trim();
        break;
      }
    } catch {
      // Ignora erro de JSON malformado
    }
  }

  // 2. Extrai regra de recorrência: ~~(daily|weekly|monthly)~~
  const matchRec = texto.match(/~~([a-zA-Z0-9_-]+)~~/);
  if (matchRec) {
    recorrencia = matchRec[1];
    texto = texto.replace(/~~([a-zA-Z0-9_-]+)~~/g, ' ');
  }

  // 3. Procura padrão de prioridade (!p1, p1, P1, !1, etc.)
  const matchP = texto.match(/(?:^|\s)(?:!|p|P)([1-4])(?:\s|$)/);
  if (matchP) {
    prioridade = 'p' + matchP[1];
    texto = texto.replace(/(?:^|\s)(?:!|p|P)[1-4](?:\s|$)/g, ' ');
  }

  // 4. Procura horário com @ (@14:30 ou @9:00)
  const matchHora = texto.match(/(?:^|\s)@((?:[01]?\d|2[0-3]):[0-5]\d)(?:\s|$)/);
  if (matchHora) {
    let h = matchHora[1];
    if (h.length === 4) h = '0' + h; // ex: 9:30 -> 09:30
    hora = h;
    texto = texto.replace(/(?:^|\s)@(?:[01]?\d|2[0-3]):[0-5]\d(?:\s|$)/g, ' ');
  }

  // 5. Procura tags com formato #Tag ou #nome-da-tag
  const tags = [];
  texto = texto.replace(/<<TAG:([^>]+)>>/g, (original, valor) => {
    try {
      const tag = decodeURIComponent(valor);
      if (!tags.includes(tag)) tags.push(tag);
      return ' ';
    } catch {
      return original;
    }
  });
  const tagMatches = texto.match(/#([\wÀ-ÿ-]+)/g);
  if (tagMatches) {
    tagMatches.forEach((tag) => {
      const tagLimpa = tag.replace('#', '').trim();
      if (tagLimpa && !tags.includes(tagLimpa)) {
        tags.push(tagLimpa);
      }
    });
    texto = texto.replace(/#([\wÀ-ÿ-]+)/g, ' ');
  }

  // Remove espaços duplicados e bordas
  const tituloLimpo = texto.replace(/\s+/g, ' ').trim();

  return {
    tituloLimpo: tituloLimpo || nomeCompleto,
    prioridade,
    hora,
    tags,
    subtarefas,
    recorrencia,
    notas,
  };
}

/**
 * Monta o nome completo para salvar no banco agregando hora, tags, prioridade, recorrência, notas e subtarefas.
 */
export function montarTarefaNome({
  titulo,
  prioridade = 'p4',
  hora = '',
  tags = [],
  subtarefas = [],
  recorrencia = 'never',
  notas = '',
}) {
  let resultado = (titulo || '').trim();

  if (hora && hora.trim()) {
    const horaLimpa = hora.trim().replace(/^@/, '');
    resultado += ` @${horaLimpa}`;
  }

  if (tags && tags.length > 0) {
    const tagsUnicas = [...new Set(tags.map((t) => t.trim().replace(/^#/, '')))].filter(Boolean);
    if (tagsUnicas.length > 0) {
      resultado += ' ' + tagsUnicas.map(t => /^[\wÀ-ÿ-]+$/.test(t) ? `#${t}` : `<<TAG:${encodeURIComponent(t)}>>`).join(' ');
    }
  }

  if (prioridade && prioridade !== 'p4') {
    resultado += ` ${prioridade.toLowerCase()}`;
  }

  if (recorrencia && recorrencia !== 'never') {
    resultado += ` ~~${recorrencia}~~`;
  }

  if (notas && notas.trim()) {
    resultado += ` <<NOTA:${encodeURIComponent(notas.trim())}>>`;
  }

  if (subtarefas && subtarefas.length > 0) {
    const compactas = subtarefas
      .filter((s) => s.texto && s.texto.trim())
      .map((s) => ({ t: s.texto.trim(), d: Boolean(s.feito) }));
    if (compactas.length > 0) {
      resultado += ` ||${JSON.stringify(compactas)}`;
    }
  }

  return resultado.trim();
}
