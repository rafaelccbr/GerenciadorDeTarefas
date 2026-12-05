import { CircleAlert } from 'lucide-react';
import { deslocarDia, diaSemanaCurto } from '../../utils/agenda.js';

const MAX_MARCAS = 5;

function Marcas({ quantidade }) {
  const visiveis = Math.min(quantidade, MAX_MARCAS);
  return (
    <span className="week-ticks" aria-hidden="true">
      {/* Cada marca nova cai no dia ao ser criada; na primeira carga, caem em sequência. */}
      {Array.from({ length: visiveis }, (_, i) => <i key={i} style={{ '--i': i }} />)}
      {quantidade > MAX_MARCAS && <small>+{quantidade - MAX_MARCAS}</small>}
    </span>
  );
}

const plural = n => `${n} ${n === 1 ? 'tarefa aberta' : 'tarefas abertas'}`;

/** Atrasadas + os próximos sete dias. Cada marca é uma tarefa aberta com prazo naquele dia. */
export function FaixaSemana({ hoje, porDia, atrasadas, visao, aoEscolher }) {
  const dias = Array.from({ length: 7 }, (_, i) => deslocarDia(hoje, i));
  return (
    <nav className="week-strip" aria-label="Semana">
      {atrasadas > 0 && (
        <button type="button" className="week-day" data-tipo="atrasadas" aria-pressed={visao === 'atrasadas'}
          aria-label={`Atrasadas: ${plural(atrasadas)}`}
          onClick={() => aoEscolher(visao === 'atrasadas' ? 'hoje' : 'atrasadas')}>
          <span className="week-name">Atrasadas</span>
          <span className="week-number"><CircleAlert size={18} aria-hidden="true" /></span>
          <Marcas quantidade={atrasadas} />
        </button>
      )}
      {dias.map((dia, i) => {
        const quantidade = porDia.get(dia) ?? 0;
        const chave = `dia:${dia}`;
        const nome = i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : diaSemanaCurto(dia);
        return (
          <button type="button" key={dia} className="week-day" data-hoje={i === 0} data-vazio={!quantidade}
            aria-pressed={visao === chave} aria-label={`${nome}, dia ${Number(dia.slice(8))}: ${plural(quantidade)}`}
            onClick={() => aoEscolher(visao === chave ? 'hoje' : chave)}>
            <span className="week-name">{nome}</span>
            <span className="week-number num">{Number(dia.slice(8))}</span>
            <Marcas quantidade={quantidade} />
          </button>
        );
      })}
    </nav>
  );
}
