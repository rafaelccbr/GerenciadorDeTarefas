import { dataLocalIso, formatarData } from '../utils/datas.js';
import { calcularProgressoSubtarefas, parseTarefaNome } from '../utils/tarefaParser.js';
import { statusTarefa as rotuloStatus } from '../utils/agenda.js';

export async function exportarExcel(listaParaExportar, usuario, porcentagem) {

  const { default: XLSX } = await import('xlsx-js-style');
  const rotuloRecorrencia = {
    daily: 'Diariamente',
    weekly: 'Semanalmente',
    monthly: 'Mensalmente',
    never: 'Não',
  };

  const rotuloPrio = {
    p1: 'P1 — Urgente',
    p2: 'P2 — Alta',
    p3: 'P3 — Média',
    p4: 'P4 — Normal',
  };

  const cabecalhos = [
    'Título da Tarefa',
    'Início',
    'Término',
    'Horário',
    'Status',
    'Prioridade',
    'Tags / Categorias',
    'Recorrência',
    'Progresso Etapas',
    'Notas / Links',
  ];

  const linhasDados = listaParaExportar.map((t) => {
    const { tituloLimpo, prioridade, hora, tags, recorrencia, subtarefas, notas } = parseTarefaNome(t.nome);
    const prog = calcularProgressoSubtarefas(subtarefas);
    const etapasStr = subtarefas.length > 0 ? `${prog.feitas}/${prog.total} (${prog.porcentagem}%)` : 'Sem etapas';
    const tagsStr = (tags && tags.length > 0) ? tags.map((tg) => `#${tg}`).join(' ') : '-';
    const recStr = rotuloRecorrencia[recorrencia] || 'Não';
    const prioKey = (prioridade || 'p4').toLowerCase();

    return [
      tituloLimpo || 'Sem título',
      formatarData(t.data_come),
      formatarData(t.data_termi),
      hora || '-',
      rotuloStatus[t.status] || t.status,
      rotuloPrio[prioKey] || prioKey.toUpperCase(),
      tagsStr,
      recStr,
      etapasStr,
      notas ? notas.replace(/\s+/g, ' ').trim() : '-',
    ];
  });

  const dataHoje = new Date().toLocaleDateString('pt-BR');
  const linhaTitulo = ['RELATÓRIO EXECUTIVO DE TAREFAS — ORGANIZADOR DE TAREFAS PRO'];
  const linhaSubtitulo = [
    `Usuário: ${usuario?.nome || 'Usuário'}   |   Gerado em: ${dataHoje}   |   Tarefas Exportadas: ${listaParaExportar.length}   |   Produtividade Geral: ${porcentagem}%`,
  ];
  const linhaVazia = [''];
  const matrizPlanilha = [
    linhaTitulo,
    linhaSubtitulo,
    linhaVazia,
    cabecalhos,
    ...linhasDados,
  ];

  const ws = XLSX.utils.aoa_to_sheet(matrizPlanilha);
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: cabecalhos.length - 1 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: cabecalhos.length - 1 } },
  ];
  const bordaSuave = {
    top: { style: 'thin', color: { rgb: 'E5E7EB' } },
    bottom: { style: 'thin', color: { rgb: 'E5E7EB' } },
    left: { style: 'thin', color: { rgb: 'E5E7EB' } },
    right: { style: 'thin', color: { rgb: 'E5E7EB' } },
  };
  for (let c = 0; c < cabecalhos.length; c++) {
    const ref = XLSX.utils.encode_cell({ r: 0, c });
    if (!ws[ref]) ws[ref] = { t: 's', v: '' };
    ws[ref].s = {
      fill: { fgColor: { rgb: '4C1D95' } },
      font: { name: 'Calibri', sz: 14, bold: true, color: { rgb: 'FFFFFF' } },
      alignment: { horizontal: 'center', vertical: 'center' },
    };
  }
  for (let c = 0; c < cabecalhos.length; c++) {
    const ref = XLSX.utils.encode_cell({ r: 1, c });
    if (!ws[ref]) ws[ref] = { t: 's', v: '' };
    ws[ref].s = {
      fill: { fgColor: { rgb: 'EDE9FE' } },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '5B21B6' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: bordaSuave,
    };
  }
  for (let c = 0; c < cabecalhos.length; c++) {
    const ref = XLSX.utils.encode_cell({ r: 3, c });
    if (ws[ref]) {
      ws[ref].s = {
        fill: { fgColor: { rgb: '6D28D9' } },
        font: { name: 'Calibri', sz: 11, bold: true, color: { rgb: 'FFFFFF' } },
        alignment: { horizontal: c === 0 || c === 9 ? 'left' : 'center', vertical: 'center' },
        border: {
          top: { style: 'medium', color: { rgb: '4C1D95' } },
          bottom: { style: 'medium', color: { rgb: '4C1D95' } },
          left: { style: 'thin', color: { rgb: '7C3AED' } },
          right: { style: 'thin', color: { rgb: '7C3AED' } },
        },
      };
    }
  }
  linhasDados.forEach((linha, idxLinha) => {
    const r = idxLinha + 4;
    const ehPar = idxLinha % 2 === 0;
    const corFundoZebra = ehPar ? 'FFFFFF' : 'F8F5FF';
    const statusValor = linha[4];
    const prioValor = linha[5];

    for (let c = 0; c < cabecalhos.length; c++) {
      const ref = XLSX.utils.encode_cell({ r, c });
      if (!ws[ref]) continue;

      let fillRgb = corFundoZebra;
      let fontRgb = '1F2937';
      let isBold = c === 0;
      let alignH = c === 0 || c === 6 || c === 9 ? 'left' : 'center';
      if (c === 4) {
        isBold = true;
        if (statusValor === 'Concluído') {
          fillRgb = 'D1FAE5';
          fontRgb = '065F46';
        } else if (statusValor === 'Em andamento') {
          fillRgb = 'EDE9FE';
          fontRgb = '5B21B6';
        } else {
          fillRgb = 'FEF3C7';
          fontRgb = '92400E';
        }
      }
      if (c === 5) {
        isBold = true;
        if (prioValor.startsWith('P1')) {
          fillRgb = 'FEE2E2';
          fontRgb = '991B1B';
        } else if (prioValor.startsWith('P2')) {
          fillRgb = 'FFEDD5';
          fontRgb = '9A3412';
        } else if (prioValor.startsWith('P3')) {
          fillRgb = 'DBEAFE';
          fontRgb = '1E40AF';
        } else {
          fontRgb = '6B7280';
          isBold = false;
        }
      }
      if (c === 6 && linha[6] !== '-') {
        fontRgb = '6D28D9';
        isBold = true;
      }

      ws[ref].s = {
        fill: { fgColor: { rgb: fillRgb } },
        font: { name: 'Calibri', sz: 10, bold: isBold, color: { rgb: fontRgb } },
        alignment: { horizontal: alignH, vertical: 'center' },
        border: bordaSuave,
      };
    }
  });
  ws['!rows'] = [
    { hpt: 32 }, // Linha 1: Banner Principal
    { hpt: 22 }, // Linha 2: Subtítulo de resumo
    { hpt: 10 }, // Linha 3: Espaço
    { hpt: 26 }, // Linha 4: Cabeçalhos da Tabela
    ...linhasDados.map(() => ({ hpt: 22 })),
  ];
  ws['!cols'] = cabecalhos.map((cab, colIdx) => {
    const maiorTexto = linhasDados.reduce((max, linha) => {
      const valorStr = String(linha[colIdx] || '');
      return Math.max(max, valorStr.length);
    }, cab.length);
    return { wch: Math.min(Math.max(maiorTexto + 6, 16), 55) };
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Relatório de Tarefas');
  XLSX.writeFile(wb, `relatorio_tarefas_${dataLocalIso()}.xlsx`);
}
export async function exportarPdf(listaParaExportar, usuario) {

  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFillColor(76, 29, 149);
  doc.rect(0, 0, pageWidth, 24, 'F');
  doc.setFillColor(168, 85, 247);
  doc.rect(0, 24, pageWidth, 1.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text('RELATÓRIO EXECUTIVO DE TAREFAS — ORGANIZADOR PRO', 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(233, 213, 255);
  const dataHoraAgora = new Date().toLocaleString('pt-BR');
  doc.text(`Usuário: ${usuario?.nome || 'Usuário'}   |   Emitido em: ${dataHoraAgora}`, 14, 18.5);
  const qtdTotal = listaParaExportar.length;
  const qtdConcluidas = listaParaExportar.filter((t) => t.status === 'concluido').length;
  const qtdAndamento = listaParaExportar.filter((t) => t.status === 'em_andamento').length;
  const qtdPendentes = listaParaExportar.filter((t) => t.status === 'pendente').length;
  const taxaLista = qtdTotal > 0 ? Math.round((qtdConcluidas / qtdTotal) * 100) : 0;

  const kpis = [
    { titulo: 'TOTAL LISTADO', valor: `${qtdTotal} tarefas`, bg: [243, 232, 255], borda: [192, 132, 252], txt: [88, 28, 135] },
    { titulo: 'CONCLUÍDAS', valor: `${qtdConcluidas} (${taxaLista}%)`, bg: [209, 250, 229], borda: [52, 211, 153], txt: [6, 95, 70] },
    { titulo: 'EM ANDAMENTO', valor: `${qtdAndamento} tarefas`, bg: [237, 233, 254], borda: [167, 139, 250], txt: [91, 33, 182] },
    { titulo: 'PENDENTES', valor: `${qtdPendentes} tarefas`, bg: [254, 243, 199], borda: [251, 191, 36], txt: [146, 64, 14] },
  ];

  const margemX = 14;
  const gapCard = 5;
  const larguraCard = (pageWidth - margemX * 2 - gapCard * 3) / 4;
  const yCards = 30;

  kpis.forEach((kpi, i) => {
    const x = margemX + i * (larguraCard + gapCard);
    doc.setFillColor(...kpi.bg);
    doc.setDrawColor(...kpi.borda);
    doc.setLineWidth(0.4);
    doc.roundedRect(x, yCards, larguraCard, 15, 2.5, 2.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...kpi.txt);
    doc.text(kpi.titulo, x + 4, yCards + 5.5);

    doc.setFontSize(11);
    doc.text(kpi.valor, x + 4, yCards + 12);
  });
  const yBarra = 49;
  const larguraTotalBarra = pageWidth - margemX * 2;
  doc.setFillColor(229, 231, 235);
  doc.roundedRect(margemX, yBarra, larguraTotalBarra, 3, 1.5, 1.5, 'F');
  if (taxaLista > 0) {
    doc.setFillColor(16, 185, 129);
    doc.roundedRect(margemX, yBarra, (larguraTotalBarra * taxaLista) / 100, 3, 1.5, 1.5, 'F');
  }
  const rotuloPrioPdf = {
    p1: 'P1 - Urgente',
    p2: 'P2 - Alta',
    p3: 'P3 - Média',
    p4: 'P4 - Normal',
  };

  const head = [['#', 'Título da Tarefa', 'Início', 'Prazo / Hora', 'Status', 'Prioridade', 'Tags', 'Etapas', 'Notas / Links']];
  const body = listaParaExportar.map((t, idx) => {
    const { tituloLimpo, prioridade, hora, tags, subtarefas, notas } = parseTarefaNome(t.nome);
    const prog = calcularProgressoSubtarefas(subtarefas);
    const etapasTxt = subtarefas.length > 0 ? `${prog.feitas}/${prog.total} (${prog.porcentagem}%)` : '-';
    const prioKey = (prioridade || 'p4').toLowerCase();

    return [
      String(idx + 1),
      tituloLimpo || 'Sem título',
      formatarData(t.data_come),
      formatarData(t.data_termi) + (hora ? ` às ${hora}` : ''),
      rotuloStatus[t.status] || t.status,
      rotuloPrioPdf[prioKey] || prioKey.toUpperCase(),
      (tags && tags.length > 0) ? tags.map((tg) => `#${tg}`).join(' ') : '-',
      etapasTxt,
      notas ? notas.replace(/\s+/g, ' ').trim() : '-',
    ];
  });

  const autoTableFunc = typeof autoTable === 'function' ? autoTable : (autoTable?.default || doc.autoTable);
  if (typeof autoTableFunc === 'function') {
    autoTableFunc(doc, {
      startY: 55,
      head,
      body,
      theme: 'grid',
      headStyles: {
        fillColor: [109, 40, 217],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8.5,
        halign: 'center',
        cellPadding: 3,
      },
      alternateRowStyles: {
        fillColor: [248, 245, 255],
      },
      styles: {
        fontSize: 8,
        cellPadding: 2.5,
        textColor: [31, 41, 55],
        lineColor: [229, 231, 235],
        lineWidth: 0.2,
        valign: 'middle',
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 10 },
        1: { fontStyle: 'bold', cellWidth: 62 },
        2: { halign: 'center', cellWidth: 22 },
        3: { halign: 'center', cellWidth: 32 },
        4: { halign: 'center', fontStyle: 'bold', cellWidth: 28 },
        5: { halign: 'center', fontStyle: 'bold', cellWidth: 26 },
        6: { textColor: [109, 40, 217], fontStyle: 'bold', cellWidth: 32 },
        7: { halign: 'center', cellWidth: 22 },
        8: { cellWidth: 'auto' },
      },
      didParseCell: (data) => {
        if (data.section === 'body') {
          if (data.column.index === 4) {
            const val = data.cell.raw;
            if (val === 'Concluído') {
              data.cell.styles.fillColor = [209, 250, 229];
              data.cell.styles.textColor = [6, 95, 70];
            } else if (val === 'Em andamento') {
              data.cell.styles.fillColor = [237, 233, 254];
              data.cell.styles.textColor = [91, 33, 182];
            } else {
              data.cell.styles.fillColor = [254, 243, 199];
              data.cell.styles.textColor = [146, 64, 14];
            }
          }
          if (data.column.index === 5) {
            const val = String(data.cell.raw || '');
            if (val.startsWith('P1')) {
              data.cell.styles.fillColor = [254, 226, 226];
              data.cell.styles.textColor = [153, 27, 27];
            } else if (val.startsWith('P2')) {
              data.cell.styles.fillColor = [255, 237, 213];
              data.cell.styles.textColor = [154, 52, 18];
            } else if (val.startsWith('P3')) {
              data.cell.styles.fillColor = [219, 234, 254];
              data.cell.styles.textColor = [30, 64, 175];
            } else {
              data.cell.styles.textColor = [107, 114, 128];
              data.cell.styles.fontStyle = 'normal';
            }
          }
        }
      },
      didDrawPage: (data) => {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text(
          'Organizador de Tarefas Pro — Relatório Automático de Produtividade',
          margemX,
          pageHeight - 6
        );
        doc.text(
          `Página ${data.pageNumber}`,
          pageWidth - margemX - 18,
          pageHeight - 6
        );
      },
    });
  }

  doc.save(`relatorio_tarefas_${dataLocalIso()}.pdf`);
}
