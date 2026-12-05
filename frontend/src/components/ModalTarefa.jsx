import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { statusTarefa } from '../utils/agenda.js';
import { dataLocalIso } from '../utils/datas.js';
import { montarTarefaNome, parseTarefaNome, PRIORIDADES, RECORRENCIA_OPCOES, TAGS_SUGERIDAS } from '../utils/tarefaParser.js';
import { Tecla } from './Tecla.jsx';
import { Dialogo } from './ui/Dialogo.jsx';

function Segmentos({ legenda, nome, valor, opcoes, aoMudar }) {
  return (
    <fieldset className="field">
      <legend>{legenda}</legend>
      <div className="choice-group">
        {opcoes.map(([id, rotulo, dica]) => (
          <label key={id} className="choice" data-valor={id}>
            <input type="radio" name={nome} value={id} checked={valor === id} onChange={() => aoMudar(id)} />
            <span>{rotulo}{dica && <small>{dica}</small>}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function ModalTarefa({ tarefaParaEditar, statusInicial, aoSalvar, aoFechar, aoExcluir }) {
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
      setErro('Escreva um título para a tarefa.');
      document.getElementById('tarefa-titulo')?.focus();
      return;
    }
    if (!campos.data_come || !campos.data_termi) {
      setErro(!campos.data_termi ? 'Escolha a data do prazo.' : 'Escolha a data de início.');
      document.getElementById(!campos.data_termi ? 'tarefa-prazo' : 'tarefa-inicio')?.focus();
      return;
    }
    if (campos.data_come > campos.data_termi) {
      setErro('O prazo não pode ser anterior à data de início. Ajuste uma das duas datas.');
      document.getElementById('tarefa-prazo')?.focus();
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

  const prioridades = Object.values(PRIORIDADES).map(item => [item.id, item.rotulo, item.nome]);
  return (
    <Dialogo id="editor" titulo={tarefaParaEditar ? 'Editar tarefa' : 'Nova tarefa'} variante="folha" className="task-editor"
      aoFechar={aoFechar} bloqueado={salvando}>
      <form className="dialog-form" onSubmit={salvar} noValidate onKeyDownCapture={event => {
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
          event.preventDefault();
          event.currentTarget.requestSubmit();
        }
      }}>
        <div className="dialog-scroll editor-content">
          {erro && <p className="form-message" data-tipo="erro" role="alert">{erro}</p>}
          <div className="field">
            <label htmlFor="tarefa-titulo">Título</label>
            <input id="tarefa-titulo" className="editor-title" data-initial-focus value={campos.titulo} required
              aria-invalid={erro.startsWith('Escreva') || undefined}
              onChange={event => atualizar('titulo', event.target.value)} placeholder="O que precisa ser feito?" />
          </div>

          <Segmentos legenda="Status" nome="tarefa-status" valor={campos.status} aoMudar={valor => atualizar('status', valor)}
            opcoes={Object.entries(statusTarefa).map(([id, rotulo]) => [id, rotulo])} />

          <div className="editor-grid">
            <div className="field"><label htmlFor="tarefa-inicio">Início</label>
              <input id="tarefa-inicio" type="date" required value={campos.data_come}
                aria-invalid={erro === 'Escolha a data de início.' || undefined} onChange={event => atualizar('data_come', event.target.value)} /></div>
            <div className="field"><label htmlFor="tarefa-prazo">Prazo</label>
              <input id="tarefa-prazo" type="date" required value={campos.data_termi}
                aria-invalid={erro.startsWith('O prazo') || erro === 'Escolha a data do prazo.' || undefined} onChange={event => atualizar('data_termi', event.target.value)} /></div>
            <div className="field"><label htmlFor="tarefa-hora">Horário <span className="field-hint">opcional</span></label>
              <input id="tarefa-hora" type="time" value={campos.hora} onChange={event => atualizar('hora', event.target.value)} /></div>
            <div className="field"><label htmlFor="tarefa-recorrencia">Repetir</label>
              <select id="tarefa-recorrencia" value={campos.recorrencia} onChange={event => atualizar('recorrencia', event.target.value)}>
                {RECORRENCIA_OPCOES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select></div>
          </div>

          <Segmentos legenda="Prioridade" nome="tarefa-prioridade" valor={campos.prioridade} aoMudar={valor => atualizar('prioridade', valor)}
            opcoes={prioridades} />

          <fieldset className="field editor-section">
            <legend>Etapas {campos.subtarefas.length > 0 && <span className="field-hint num">{totalFeitas} de {campos.subtarefas.length}</span>}</legend>
            {campos.subtarefas.length > 0 && <ul className="editor-steps">
              {campos.subtarefas.map((etapa, index) => (
                <li key={index}>
                  <input type="checkbox" checked={etapa.feito} aria-label={`Etapa ${index + 1} concluída`}
                    onChange={event => editarEtapa(index, { feito: event.target.checked })} />
                  <input aria-label={`Texto da etapa ${index + 1}`} value={etapa.texto}
                    onChange={event => editarEtapa(index, { texto: event.target.value })} />
                  <button type="button" className="icon-button" aria-label={`Remover etapa ${index + 1}`} title="Remover etapa"
                    onClick={() => atualizar('subtarefas', campos.subtarefas.filter((_, posicao) => posicao !== index))}><X size={15} aria-hidden="true" /></button>
                </li>
              ))}
            </ul>}
            <div className="inline-add">
              <label className="sr-only" htmlFor="tarefa-etapa">Nova etapa</label>
              <input id="tarefa-etapa" placeholder="Nova etapa" value={etapaNova}
                onChange={event => setEtapaNova(event.target.value)} onKeyDown={event => acaoEnter(event, incluirEtapa)} />
              <button type="button" className="button" onClick={incluirEtapa} disabled={!etapaNova.trim()}><Plus size={15} aria-hidden="true" />Adicionar</button>
            </div>
          </fieldset>

          <fieldset className="field editor-section">
            <legend>Tags</legend>
            <div className="tag-picker">
              {[...new Set([...campos.tags, ...TAGS_SUGERIDAS])].map(tag => (
                <button type="button" key={tag} className="tag-toggle" aria-pressed={campos.tags.includes(tag)}
                  onClick={() => alternarTag(tag)}>#{tag}</button>
              ))}
            </div>
            <div className="inline-add">
              <label className="sr-only" htmlFor="tarefa-tag">Nova tag</label>
              <input id="tarefa-tag" placeholder="Criar tag" value={tagNova}
                onChange={event => setTagNova(event.target.value)} onKeyDown={event => acaoEnter(event, incluirTag)} />
              <button type="button" className="button" onClick={incluirTag} disabled={!tagNova.trim()}><Plus size={15} aria-hidden="true" />Criar</button>
            </div>
          </fieldset>

          <div className="field editor-section">
            <label htmlFor="tarefa-notas">Notas e links</label>
            <textarea id="tarefa-notas" rows={4} value={campos.notas} placeholder="Links aparecem como atalhos na lista."
              onChange={event => atualizar('notas', event.target.value)} />
          </div>
        </div>
        <footer className="dialog-footer">
          {aoExcluir && <button type="button" className="button button-danger-quiet footer-start" disabled={salvando} onClick={aoExcluir}>
            <Trash2 size={15} aria-hidden="true" />Excluir
          </button>}
          <button type="button" className="button" disabled={salvando} onClick={aoFechar}>Cancelar</button>
          <button className="button button-primary" disabled={salvando} aria-keyshortcuts="Control+Enter Meta+Enter">
            {salvando ? 'Salvando…' : 'Salvar tarefa'}<Tecla>Ctrl ↵</Tecla>
          </button>
        </footer>
      </form>
    </Dialogo>
  );
}
