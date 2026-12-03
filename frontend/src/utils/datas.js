export function dataLocalIso(data = new Date()) {
  return [data.getFullYear(), String(data.getMonth() + 1).padStart(2, '0'), String(data.getDate()).padStart(2, '0')].join('-');
}

export function formatarData(valor) {
  if (!valor) return 'Sem data';
  const [ano, mes, dia] = valor.slice(0, 10).split('-');
  return dia ? `${dia}/${mes}/${ano}` : valor;
}
