import { BarChart3, Bell, BellOff, CalendarRange, CircleCheck, CircleDashed, CircleDot, Download, FileDown, FileUp, Hash, Inbox, LogOut, Plus, Save, Sun } from 'lucide-react';
import { Marca } from '../Marca.jsx';
import { SeletorTema } from '../SeletorTema.jsx';
import { Tecla } from '../Tecla.jsx';
import { Menu } from '../ui/Menu.jsx';

const visoes = [
  ['hoje', 'Hoje', Sun], ['7dias', 'Próximos 7 dias', CalendarRange], ['todos', 'Todas', Inbox],
];
const status = [
  ['status:pendente', 'Pendentes', CircleDashed, 'pendente'],
  ['status:em_andamento', 'Em andamento', CircleDot, 'em_andamento'],
  ['status:concluido', 'Concluídas', CircleCheck, 'concluido'],
];

function Item({ id, rotulo, Icone, contagem, visao, escolher, descricaoContagem }) {
  return (
    <li>
      <button type="button" className="nav-item" aria-pressed={visao === id} onClick={() => escolher(id)}>
        <Icone size={16} aria-hidden="true" />
        <span className="nav-label">{rotulo}</span>
        {contagem > 0 && <span className="nav-count num"><span aria-hidden="true">{contagem}</span>
          <span className="sr-only">{descricaoContagem ? descricaoContagem(contagem) : contagem}</span></span>}
      </button>
    </li>
  );
}

const abertas = n => `${n} ${n === 1 ? 'aberta' : 'abertas'}`;

export function BarraLateral({
  usuario, visao, escolher, contagens, tags, alertas, aoNova, aoEstatisticas, aoAbrirConta, aoDeslogar,
  aoExportar, aoBackup, aoImportar, exportacaoIndisponivel, ocupado,
}) {
  const nome = usuario.nome?.trim() || 'Minha conta';
  return (
    <div className="sidebar-content">
      <div className="sidebar-brand"><Marca /></div>
      <button type="button" className="button button-primary sidebar-new" aria-keyshortcuts="N" title="Nova tarefa (N)" onClick={aoNova}>
        <Plus size={17} aria-hidden="true" /><span>Nova tarefa</span><Tecla>N</Tecla>
      </button>

      <nav className="sidebar-nav" aria-label="Visões da agenda">
        <ul>
          {visoes.map(([id, rotulo, Icone]) => <Item key={id} id={id} rotulo={rotulo} Icone={Icone} contagem={contagens[id]}
            visao={visao} escolher={escolher} descricaoContagem={abertas} />)}
        </ul>
        <h2 className="sidebar-heading">Status</h2>
        <ul>
          {status.map(([id, rotulo, Icone, chave]) => <Item key={id} id={id} rotulo={rotulo} Icone={Icone} contagem={contagens[chave]}
            visao={visao} escolher={escolher} />)}
        </ul>
        {tags.length > 0 && <>
          <h2 className="sidebar-heading">Tags</h2>
          <ul className="sidebar-tags">
            {tags.map(([tag, dados]) => <Item key={tag} id={`tag:${tag}`} rotulo={tag} Icone={Hash} contagem={dados.abertas}
              visao={visao} escolher={escolher} descricaoContagem={abertas} />)}
          </ul>
        </>}
      </nav>

      <div className="sidebar-tools">
        <button type="button" className="nav-item" onClick={aoEstatisticas}>
          <BarChart3 size={16} aria-hidden="true" /><span className="nav-label">Estatísticas</span>
        </button>
        <button type="button" className="nav-item" aria-pressed={alertas.ativos} onClick={alertas.alternar}
          title={alertas.ativos ? 'Desativar avisos de horário' : 'Avisar 5 minutos antes do horário de uma tarefa'}>
          {alertas.ativos ? <Bell size={16} aria-hidden="true" /> : <BellOff size={16} aria-hidden="true" />}
          <span className="nav-label">Avisos de horário</span>
          <span className="nav-state">{alertas.ativos ? 'Ligados' : 'Desligados'}</span>
        </button>
        <Menu rotulo="Backup e relatórios" className="nav-item" alinhar="inicio"
          conteudo={<><Download size={16} aria-hidden="true" /><span className="nav-label">Backup e relatórios</span></>}
          itens={[
            { id: 'excel', rotulo: 'Exportar Excel', detalhe: 'da visão atual', icone: FileDown, desabilitado: exportacaoIndisponivel, aoSelecionar: () => aoExportar('excel') },
            { id: 'pdf', rotulo: 'Exportar PDF', detalhe: 'da visão atual', icone: FileDown, desabilitado: exportacaoIndisponivel, aoSelecionar: () => aoExportar('pdf') },
            { separador: true },
            { id: 'backup', rotulo: 'Salvar backup JSON', detalhe: 'todas as tarefas', icone: Save, desabilitado: ocupado, aoSelecionar: aoBackup },
            { id: 'importar', rotulo: 'Importar backup JSON', icone: FileUp, desabilitado: ocupado, aoSelecionar: aoImportar, semDevolverFoco: true },
          ]} />
      </div>

      <div className="sidebar-account">
        <button type="button" className="account-button" title="Minha conta" onClick={aoAbrirConta}>
          <span className="avatar" aria-hidden="true">{nome.charAt(0).toUpperCase()}</span>
          <span className="account-text"><span className="sr-only">Minha conta: </span><strong>{nome}</strong><small>{usuario.email}</small></span>
        </button>
        <SeletorTema />
        <button type="button" className="icon-button" aria-label="Sair" title="Sair" onClick={aoDeslogar}><LogOut size={16} aria-hidden="true" /></button>
      </div>
    </div>
  );
}
