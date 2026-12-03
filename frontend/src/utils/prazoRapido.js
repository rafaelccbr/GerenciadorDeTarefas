import { dataLocalIso } from './datas.js';

const dias = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
const previsao = /(?<![\p{L}\p{M}\d])(?:(?<depois>depois\s+de\s+amanh[ãa])|(?<amanha>amanh[ãa])|(?<hoje>hoje)|(?<semana>(?:na\s+)?(?:semana\s+que\s+vem|pr[óo]xima\s+semana))|(?:daqui\s+a|em)\s+(?<quantidade>\d{1,3}|uma?|dois|duas|tr[êe]s)\s+(?<unidade>dias?|semanas?)|(?:(?:na|no)\s+)?(?:pr[óo]xim[ao]\s+)?(?<dia>domingo|segunda|ter[çc]a|quarta|quinta|sexta|s[áa]bado)(?:[-\s]feira)?(?:\s+que\s+vem)?|(?<data>\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}(?:\/\d{4})?))(?![\p{L}\p{M}\d])/iu;
const quantidades = { um: 1, uma: 1, dois: 2, duas: 2, três: 3, tres: 3 };

function dataExplicita(texto, hoje) {
  const anoAtual = hoje.getFullYear();
  const partes = texto.includes('/')
    ? texto.split('/').map(Number)
    : texto.split('-').map(Number).reverse();
  const [dia, mes, ano = anoAtual] = partes;
  const data = new Date(hoje);
  data.setFullYear(ano, mes - 1, dia);
  if (data.getFullYear() !== ano || data.getMonth() !== mes - 1 || data.getDate() !== dia) return null;
  if (partes.length === 2 && dataLocalIso(data) < dataLocalIso(hoje)) {
    data.setFullYear(ano + 1);
    if (data.getDate() !== dia) return null;
  }
  return data;
}

export function interpretarPrazo(texto, hoje) {
  texto = texto.normalize('NFC');
  const match = texto.match(previsao);
  if (!match) return { texto, data: dataLocalIso(hoje) };

  const { data, depois, amanha, semana, quantidade, unidade, dia } = match.groups;
  const restante = texto.slice(0, match.index) + ' ' + texto.slice(match.index + match[0].length);
  let prazo = new Date(hoje);
  if (data) {
    prazo = dataExplicita(data, hoje);
    if (!prazo) return { texto: restante, data: dataLocalIso(hoje), erro: 'Confira a data informada.' };
  } else {
    let deslocamento = 0;
    if (depois) deslocamento = 2;
    else if (amanha) deslocamento = 1;
    else if (semana) deslocamento = 7;
    else if (quantidade) {
      const unidades = quantidades[quantidade.toLowerCase()] ?? Number(quantidade);
      deslocamento = unidades * (unidade.toLowerCase().startsWith('semana') ? 7 : 1);
    }
    else if (dia) {
      const nome = dia.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
      deslocamento = (dias.indexOf(nome) - hoje.getDay() + 7) % 7 || 7;
    }
    prazo.setDate(prazo.getDate() + deslocamento);
  }
  return {
    texto: restante,
    data: dataLocalIso(prazo),
    expressao: match[0],
  };
}
