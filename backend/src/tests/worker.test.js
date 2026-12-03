import test from 'node:test';
import assert from 'node:assert/strict';
import { validateTask } from '../worker.js';
import { executarD1Local, headersLocais } from './localhost.js';
import { proximaOcorrencia } from '../../../shared/recorrencia.js';
import { parseQuickAdd } from '../../../frontend/src/utils/tarefaParser.js';

const task = { nome: 'Estudar limites', data_come: '2026-10-29', data_termi: '2026-10-30', status: 'pendente' };
test('valida datas reais, inclusive meses e anos bissextos', () => {
  assert.throws(() => validateTask({ ...task, data_come: '2026-02-30' }));
  assert.throws(() => validateTask({ ...task, data_come: '2026-13-01' }));
  assert.doesNotThrow(() => validateTask({ ...task, data_come: '2024-02-29' }));
});
test('recusa status desconhecido, título vazio e prazo anterior ao início', () => {
  assert.throws(() => validateTask(null));
  assert.throws(() => validateTask([]));
  assert.throws(() => validateTask({ ...task, status: 'outro' }));
  assert.throws(() => validateTask({ ...task, nome: '   ' }));
  assert.throws(() => validateTask({ ...task, data_termi: '2026-01-01' }));
});
test('aceita atualização parcial sem permitir alterar proprietário ou identificador', () => {
  assert.deepEqual(validateTask({ status: 'concluido', user_id: 'outro', id: 99 }, true), { status: 'concluido' });
  assert.throws(() => validateTask({ user_id: 'outro' }, true));
});

test('interpreta português com e sem acento e preserva o título', () => {
  const hoje = new Date(2026, 11, 3, 12);
  for (const [entrada, esperado] of [
    ['amanhã', '2026-12-04'], ['amanha', '2026-12-04'],
    ['depois de amanhã', '2026-12-05'], ['depois de amanha', '2026-12-05'],
    ['sexta-feira', '2026-12-04'], ['terça-feira', '2026-12-08'],
    ['daqui a 4 dias', '2026-12-07'], ['na próxima semana', '2026-12-10'],
    ['12/12/2026', '2026-12-12'],
  ]) {
    const tarefa = parseQuickAdd(`Entregar ${entrada} @15:00 #Estudos p1`, hoje);
    assert.equal(tarefa.titulo, 'Entregar');
    assert.equal(tarefa.dataTermi, esperado);
    assert.equal(tarefa.hora, '15:00');
    assert.equal(tarefa.prioridade, 'p1');
    assert.deepEqual(tarefa.tags, ['Estudos']);
  }
  assert.ok(parseQuickAdd('Entregar 30/02/2026', hoje).erroData);
});

test('recorrência mensal usa o último dia válido e retorna ao dia original', () => {
  const tarefa = { nome: 'Fechamento ~~monthly~~', data_termi: '2026-01-31' };
  const fevereiro = proximaOcorrencia(tarefa, tarefa);
  assert.equal(fevereiro.data, '2026-02-28');
  assert.equal(fevereiro.referencia, 31);
  const atual = { ...tarefa, data_termi: fevereiro.data, recurrence_day: fevereiro.referencia };
  assert.equal(proximaOcorrencia(atual, atual).data, '2026-03-31');
  assert.equal(proximaOcorrencia({ ...atual, data_termi: '2026-02-27' }, atual).referencia, 27);
});

test('integração: sessões, isolamento entre contas e importação sem duplicação', { skip: !process.env.TEST_BASE_URL }, async () => {
  const base = process.env.TEST_BASE_URL;
  assert.match(base, /^http:\/\/(127\.0\.0\.1|localhost):\d+$/); // Never create test accounts in production.
  const password = 'TesteSeguro!934';
  const cookies = ['', ''];
  const clients = [headersLocais(base), headersLocais(base)];
  const call = async (owner, path, method = 'GET', body) => {
    const res = await fetch(base + '/api' + path, {
      method, headers: { ...clients[owner], Cookie: cookies[owner] },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const setCookies = res.headers.getSetCookie();
    if (setCookies.length) cookies[owner] = setCookies.map(c => c.split(';')[0]).join('; ');
    return { status: res.status, body: await res.json() };
  };
  for (let i = 0; i < 2; i++) {
    const email = `qa-${Date.now()}-${i}@example.test`;
    const signup = await call(i, '/auth/sign-up/email', 'POST', { name: 'Conta de teste', email, password });
    assert.equal(signup.status, 200, JSON.stringify(signup.body));
    const login = await call(i, '/auth/sign-in/email', 'POST', { email, password });
    assert.equal(login.status, 200, JSON.stringify(login.body));
    assert.ok(cookies[i].includes('session_token'));
  }
  try {
    const create = await call(0, '/tarefas', 'POST', task);
    assert.equal(create.status, 201);
    const id = create.body.tarefa.id;
    assert.deepEqual((await call(1, '/tarefas')).body, []);
    assert.equal((await call(1, `/tarefas/${id}`, 'PUT', { nome: 'Tentativa' })).status, 404);
    assert.equal((await call(1, `/tarefas/${id}`, 'DELETE')).status, 404);
    assert.equal((await call(0, `/tarefas/${id}/status`, 'PATCH', { status: 'concluido' })).body.tarefa.status, 'concluido');
    assert.equal((await call(0, '/tarefas', 'POST', { ...task, user_id: 'fraude' })).body.tarefa.user_id, create.body.tarefa.user_id);
    const backup = { tarefas: [{ ...task, id: 47, user_id: 'original-supabase', nome: 'Preservar #Faculdade [notas]' }] };
    assert.equal((await call(0, '/tarefas/importar', 'POST', backup)).body.importadas, 1);
    assert.equal((await call(0, '/tarefas/importar', 'POST', backup)).body.importadas, 0);
    const invalid = await call(0, '/tarefas/importar', 'POST', { tarefas: [backup.tarefas[0], { ...task, nome: '', id: 48, user_id: 'original' }] });
    assert.equal(invalid.status, 400);
    assert.equal((await call(0, '/tarefas')).body.length, 3);
    assert.equal((await call(0, `/tarefas/${id}/status`, 'PATCH', {})).status, 400);
    const daConta = (await call(0, '/tarefas')).body;
    assert.equal((await call(0, '/tarefas/importar', 'POST', { tarefas: daConta })).body.importadas, 0);
    const cloneValido = { ...backup.tarefas[0], id: 48 };
    assert.equal((await call(0, '/tarefas/importar', 'POST', { tarefas: [cloneValido] })).body.importadas, 1);
    assert.equal((await call(1, '/tarefas/importar', 'POST', { tarefas: [create.body.tarefa] })).body.importadas, 1);
    const reexportada = (await call(1, '/tarefas')).body[0];
    assert.equal((await call(0, '/tarefas/importar', 'POST', { tarefas: [reexportada] })).body.importadas, 0);

    const mensal = { ...task, nome: 'Fechamento ~~monthly~~ ||[{"t":"Revisar","d":true}]', data_come: '2026-01-31', data_termi: '2026-01-31' };
    const original = (await call(0, '/tarefas', 'POST', mensal)).body.tarefa;
    const concluir = `/tarefas/${original.id}/status`;
    const conclusoes = await Promise.all(
      Array.from({ length: 2 }, () => call(0, concluir, 'PATCH', { status: 'concluido', version: original.version })),
    );
    assert.ok(conclusoes.every(resultado => resultado.status === 200));
    const proxima = conclusoes[0].body.proxima;
    assert.equal(conclusoes[1].body.proxima.id, proxima.id);
    assert.equal(proxima.data_termi, '2026-02-28');
    assert.match(proxima.nome, /"d":false/);
    const obsoleta = await call(0, `/tarefas/${original.id}`, 'PUT', { nome: 'Campo desatualizado', version: original.version });
    assert.equal(obsoleta.status, 409);
    assert.equal(obsoleta.body.tarefa.status, 'concluido');
    assert.equal((await call(0, `/tarefas/${original.id}?version=0`, 'DELETE')).status, 409);
    const marco = await call(0, `/tarefas/${proxima.id}`, 'PUT', { status: 'concluido', version: proxima.version });
    assert.equal(marco.body.proxima.data_termi, '2026-03-31');

    const requestKey = 'replay-recorrente';
    const pronta = await call(0, '/tarefas', 'POST', { ...mensal, status: 'concluido', requestKey });
    assert.equal(pronta.status, 201, JSON.stringify(pronta.body));
    assert.ok(pronta.body.proxima);
    const novamente = await call(0, '/tarefas', 'POST', { ...mensal, status: 'concluido', requestKey });
    assert.equal(novamente.status, 200);
    assert.equal(novamente.body.tarefa.id, pronta.body.tarefa.id);
    assert.equal(novamente.body.proxima.id, pronta.body.proxima.id);

    const interrompida = (await call(0, '/tarefas', 'POST', { ...mensal, nome: 'Teste de rollback ~~monthly~~' })).body.tarefa;
    assert.ok(Number.isSafeInteger(interrompida.id));
    const gatilho = `qa_rollback_tarefa_${interrompida.id}`;
    executarD1Local(`CREATE TRIGGER ${gatilho} BEFORE UPDATE OF status ON tarefas
      WHEN OLD.id = ${interrompida.id} BEGIN SELECT RAISE(ABORT, 'falha controlada'); END`);
    try {
      const falha = await call(0, `/tarefas/${interrompida.id}/status`, 'PATCH', { status: 'concluido', version: interrompida.version });
      assert.equal(falha.status, 500);
      const aposFalha = (await call(0, '/tarefas')).body.filter(t => t.nome === interrompida.nome);
      assert.equal(aposFalha.length, 1);
      assert.equal(aposFalha[0].status, 'pendente');
    } finally {
      executarD1Local(`DROP TRIGGER ${gatilho}`);
    }
  } finally {
    for (let i = 0; i < 2; i++) {
      const deleted = await call(i, '/auth/delete-user', 'POST', { password });
      assert.equal(deleted.status, 200, JSON.stringify(deleted.body));
      assert.equal((await call(i, '/tarefas')).status, 401);
    }
  }
});

test('o limite de autenticação continua ativo com as fixtures isoladas', { skip: !process.env.TEST_BASE_URL }, async () => {
  const base = process.env.TEST_BASE_URL;
  assert.match(base, /^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
  const headers = headersLocais(base);
  const statuses = [];
  for (let tentativa = 0; tentativa < 4; tentativa++) {
    const resposta = await fetch(base + '/api/auth/sign-in/email', {
      method: 'POST', headers,
      body: JSON.stringify({ email: 'sem-conta-teste@example.test', password: 'Invalida!342' }),
    });
    statuses.push(resposta.status);
    await resposta.arrayBuffer();
  }
  assert.deepEqual(statuses, [401, 401, 401, 429]);
});
