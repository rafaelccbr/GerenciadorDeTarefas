import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useDialogShortcuts } from '../hooks/useDialogShortcuts.js';
import { statusTarefa } from '../utils/agenda.js';
import { dataLocalIso } from '../utils/datas.js';
import { montarTarefaNome, parseTarefaNome, PRIORIDADES, RECORRENCIA_OPCOES, TAGS_SUGERIDAS } from '../utils/tarefaParser.js';
import { Tecla } from './Tecla.jsx';

export function ModalTarefa({ tarefaParaEditar, statusInicial, aoSalvar, aoFechar }) {
  const [campos, setCampos] = useState(() => {
    const dados = parseTarefaNome(tarefaParaEditar?.nome);
    const hoje = dataLocalIso();
    return {
      ...dados, titulo: dados.tituloLimpo,
      status: tarefaParaEditar?.status ?? statusInicial ?? 'pendente',
      data_come: tarefaParaEditar?.data_come ?? hoje,
      data_termi: tarefaParaEditar?.data_termi ?? hoje,
    };
  });
  const [tagNova, setTagNova] = useState('');
  const [etapaNova, setEtapaNova] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const dialogRef = useDialogShortcuts(() => { if (!salvando) aoFechar(); });
  const atualizar = (campo, valor) => setCampos(atual => ({ ...atual, [campo]: valor }));
  const totalFeitas = campos.subtarefas.filter(etapa => etapa.feito).length;

  function alternarTag(tag) {
    setCampos(atual => ({
      ...atual,
      tags: atual.tags.includes(tag) ? atual.tags.filter(item => item !== tag) : [...atual.tags, tag],
    }));
  }

  function incluirTag() {
    const tag = tagNova.trim().replace(/^#/, '');
    if (tag && !campos.tags.includes(tag)) alternarTag(tag);
    setTagNova('');
  }

  function incluirEtapa() {
    const texto = etapaNova.trim();
    if (texto) atualizar('subtarefas', [...campos.subtarefas, { texto, feito: false }]);
    setEtapaNova('');
  }

  function editarEtapa(indice, mudanca) {
    atualizar('subtarefas', campos.subtarefas.map((etapa, index) => index === indice ? { ...etapa, ...mudanca } : etapa));
  }

  function acaoEnter(event, acao) {
    if (event.key === 'Enter' && !event.ctrlKey && !event.metaKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      acao();
    }
  }

  async function salvar(event) {
    event.preventDefault();
    if (salvando) return;
    setErro('');
    if (!campos.titulo.trim()) {
      setErro('Informe um título para a tarefa.');
      return;
    }
    if (campos.data_come > campos.data_termi) {
      setErro('O prazo não pode ser anterior à data de início.');
      return;
    }
    setSalvando(true);
    try {
      const tags = tagNova.trim() ? [...new Set([...campos.tags, tagNova.trim().replace(/^#/, '')])] : campos.tags;
      const subtarefas = etapaNova.trim() ? [...campos.subtarefas, { texto: etapaNova.trim(), feito: false }] : campos.subtarefas;
      await aoSalvar({
        nome: montarTarefaNome({ ...campos, tags, subtarefas }),
        status: campos.status, data_come: campos.data_come, data_termi: campos.data_termi,
      });
      aoFechar();
    } catch (error) {
      setErro(error.status === 409 ? 'Esta tarefa mudou em outra aba. Copie as alterações que deseja manter, feche este formulário e abra a tarefa atualizada.' : error.message);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="dialog-overlay">
      <section className="dialog-surface task-editor" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="titulo-editor">
        <header className="dialog-heading">
          <h2 id="titulo-editor">{tarefaParaEditar ? 'Editar tarefa' : 'Nova tarefa'}</h2>
          <button type="button" className="icon-action" aria-label="Fechar diálogo" aria-keyshortcuts="Escape"
            disabled={salvando} onClick={aoFechar}><X size={19} /></button>
        </header>
        <form onSubmit={salvar} onKeyDownCapture={event => {
          if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
            event.preventDefault();
            event.currentTarget.requestSubmit();
          }
        }}>
          <div className="task-editor-content">
            {erro && <p className="form-error" role="alert">{erro}</p>}
            <div className="field">
              <label htmlFor="tarefa-titulo">Título</label>
              <input id="tarefa-titulo" data-initial-focus value={campos.titulo} required
                onChange={event => atualizar('titulo', event.target.value)} placeholder="O que precisa ser feito?" />
            </div>
            <div className="editor-grid">
              <div className="field"><label htmlFor="tarefa-inicio">Início</label>
                <input id="tarefa-inicio" type="date" required value={campos.data_come} onChange={event => atualizar('data_come', event.target.value)} /></div>
              <div className="field"><label htmlFor="tarefa-prazo">Prazo</label>
                <input id="tarefa-prazo" type="date" required value={campos.data_termi} onChange={event => atualizar('data_termi', event.target.value)} /></div>
              <div className="field"><label htmlFor="tarefa-hora">Horário</label>
                <input id="tarefa-hora" type="time" value={campos.hora} onChange={event => atualizar('hora', event.target.value)} /></div>
              <div className="field"><label htmlFor="tarefa-status">Status</label>
                <select id="tarefa-status" value={campos.status} onChange={event => atualizar('status', event.target.value)}>
                  {Object.entries(statusTarefa).map(([valor, rotulo]) => <option key={valor} value={valor}>{rotulo}</option>)}
                </select></div>
              <div className="field"><label htmlFor="tarefa-prioridade">Prioridade</label>
                <select id="tarefa-prioridade" value={campos.prioridade} onChange={event => atualizar('prioridade', event.target.value)}>
                  {Object.values(PRIORIDADES).map(item => <option key={item.id} value={item.id}>{item.rotulo} · {item.nome}</option>)}
                </select></div>
              <div className="field"><label htmlFor="tarefa-recorrencia">Recorrência</label>
                <select id="tarefa-recorrencia" value={campos.recorrencia} onChange={event => atualizar('recorrencia', event.target.value)}>
                  {RECORRENCIA_OPCOES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select></div>
            </div>

            <div className="field editor-divider">
              <label htmlFor="tarefa-tag">Tags</label>
              <div className="editor-inline">
                <input id="tarefa-tag" placeholder="Adicionar tag" value={tagNova}
                  onChange={event => setTagNova(event.target.value)} onKeyDown={event => acaoEnter(event, incluirTag)} />
                <button type="button" className="ui-button" onClick={incluirTag} aria-label="Adicionar tag"><Plus size={17} /></button>
              </div>
              <div className="editor-tags">
                {[...new Set([...campos.tags, ...TAGS_SUGERIDAS])].map(tag => (
                  <button type="button" key={tag} className="task-tag" aria-pressed={campos.tags.includes(tag)}
                    onClick={() => alternarTag(tag)}>#{tag}{campos.tags.includes(tag) && <X size={12} aria-hidden="true" />}</button>
                ))}
              </div>
            </div>

            <div className="field editor-divider">
              <label htmlFor="tarefa-etapa">Checklist {campos.subtarefas.length > 0 && <span>· {totalFeitas}/{campos.subtarefas.length}</span>}</label>
              {campos.subtarefas.map((etapa, index) => (
                <div className="editor-inline editor-step" key={index}>
                  <input type="checkbox" checked={etapa.feito} aria-label={`Concluir etapa ${index + 1}`}
                    onChange={event => editarEtapa(index, { feito: event.target.checked })} />
                  <input aria-label={`Texto da etapa ${index + 1}`} value={etapa.texto}
                    onChange={event => editarEtapa(index, { texto: event.target.value })} />
                  <button type="button" className="icon-action destructive-action" aria-label={`Remover etapa ${index + 1}`}
                    onClick={() => atualizar('subtarefas', campos.subtarefas.filter((_, posicao) => posicao !== index))}><Trash2 size={16} /></button>
                </div>
              ))}
              <div className="editor-inline">
                <input id="tarefa-etapa" placeholder="Adicionar etapa" value={etapaNova}
                  onChange={event => setEtapaNova(event.target.value)} onKeyDown={event => acaoEnter(event, incluirEtapa)} />
                <button type="button" className="ui-button" onClick={incluirEtapa} aria-label="Adicionar etapa"><Plus size={17} /></button>
              </div>
            </div>

            <div className="field editor-divider">
              <label htmlFor="tarefa-notas">Notas e links</label>
              <textarea id="tarefa-notas" rows={3} value={campos.notas} onChange={event => atualizar('notas', event.target.value)} />
            </div>
          </div>
          <footer className="dialog-actions task-editor-actions">
            <button type="button" className="ui-button" disabled={salvando} onClick={aoFechar}>Cancelar</button>
            <button className="ui-button ui-primary primary-button" disabled={salvando} aria-keyshortcuts="Control+Enter Meta+Enter">
              {salvando ? 'Salvando…' : 'Salvar tarefa'}<Tecla>Ctrl↵</Tecla>
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
