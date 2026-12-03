import { createAuth, isLocalDevelopment } from './auth.js';
import { proximaOcorrencia } from '../../shared/recorrencia.js';
import { parseTarefaNome } from '../../shared/tarefaNome.js';

const statuses = new Set(['pendente', 'em_andamento', 'concluido']);
const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const taskFields = `id, created_at, nome, data_come, data_termi, status, user_id, version, recurrence_day, recurrence_generated,
  COALESCE(import_key, 'backup:' || user_id || ':' || id) AS backup_id`;
const readTask = (db, userId, id) => db.prepare('SELECT * FROM tarefas WHERE user_id = ? AND id = ?').bind(userId, id).first();
const publicTask = tarefa => ({
  id: tarefa.id, created_at: tarefa.created_at, nome: tarefa.nome, data_come: tarefa.data_come,
  data_termi: tarefa.data_termi, status: tarefa.status, user_id: tarefa.user_id, version: tarefa.version,
  recurrence_day: tarefa.recurrence_day, recurrence_generated: tarefa.recurrence_generated,
  backup_id: tarefa.import_key ?? `backup:${tarefa.user_id}:${tarefa.id}`,
});
const conflict = tarefa => json({ erro: 'Esta tarefa foi atualizada em outro lugar. Confira a versão mais recente.', tarefa: publicTask(tarefa) }, 409);
function validDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}
export function validateTask(body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('Informe uma tarefa em formato JSON.');
  const values = {};
  if (!partial || 'nome' in body) {
    if (typeof body.nome !== 'string' || !body.nome.trim() || body.nome.length > 20000) throw new Error('Informe um título válido, de até 20.000 caracteres.');
    values.nome = body.nome.trim();
  }
  for (const field of ['data_come', 'data_termi']) {
    if (!partial || field in body) {
      if (!validDate(body[field])) throw new Error('Informe datas válidas no formato AAAA-MM-DD.');
      values[field] = body[field];
    }
  }
  if (!partial || 'status' in body) {
    values.status = body.status ?? 'pendente';
    if (!statuses.has(values.status)) throw new Error('Status de tarefa inválido.');
  }
  if (values.data_come && values.data_termi && values.data_termi < values.data_come) throw new Error('O prazo não pode ser anterior ao início.');
  if (!Object.keys(values).length) throw new Error('Nenhum campo de tarefa informado.');
  return values;
}

function backupIdentifier(value) {
  return (typeof value === 'string' || Number.isSafeInteger(value))
    && /^[\w-]{1,128}$/.test(String(value));
}

function validateBackupTask(task) {
  const fields = validateTask(task);
  if (!backupIdentifier(task.id) || !backupIdentifier(task.user_id)) {
    throw new Error('Informe os IDs originais das tarefas e do usuário no backup.');
  }
  const legacyKey = `backup:${task.user_id}:${task.id}`;
  const importKey = typeof task.backup_id === 'string' && /^backup:[\w-]{1,128}:[\w-]{1,128}$/.test(task.backup_id)
    ? task.backup_id : legacyKey;
  return {
    ...fields, legacyKey, importKey,
    sourceOwner: task.user_id, sourceId: task.id,
    canonicalOwner: importKey.split(':')[1], canonicalId: importKey.split(':')[2],
    createdAt: task.created_at && Number.isFinite(Date.parse(task.created_at))
      ? new Date(task.created_at).toISOString() : new Date().toISOString(),
    recurrenceDay: Number.isInteger(task.recurrence_day) && task.recurrence_day >= 1 && task.recurrence_day <= 31
      ? task.recurrence_day : null,
    recurrenceGenerated: task.recurrence_generated === 1 || fields.status === 'concluido' ? 1 : 0,
  };
}

function importStatement(db, userId, task) {
  return db.prepare(`INSERT INTO tarefas (nome, data_come, data_termi, status, user_id, import_key, created_at, recurrence_day, recurrence_generated)
    SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?
    WHERE NOT EXISTS (
      SELECT 1 FROM tarefas WHERE user_id = ? AND import_key IN (?, ?)
      UNION ALL SELECT 1 FROM tarefas WHERE user_id = ? AND id = ? AND user_id = ?
      UNION ALL SELECT 1 FROM tarefas WHERE user_id = ? AND id = ? AND user_id = ?
    )
    ON CONFLICT(user_id, import_key) DO NOTHING`).bind(
    task.nome, task.data_come, task.data_termi, task.status, userId, task.importKey, task.createdAt, task.recurrenceDay, task.recurrenceGenerated,
    userId, task.importKey, task.legacyKey, userId, task.sourceId, task.sourceOwner, userId, task.canonicalId, task.canonicalOwner,
  );
}

function prepararOcorrencia(tarefa, original) {
  const proxima = proximaOcorrencia(tarefa, original);
  if (proxima && !validDate(proxima.data)) throw new Error('Informe um prazo que comporte a próxima ocorrência.');
  return proxima;
}

async function respostaTarefa(db, tarefa, mensagem, codigo, proxima) {
  if (!proxima && tarefa.recurrence_generated) {
    proxima = await db.prepare('SELECT * FROM tarefas WHERE user_id = ? AND recurrence_source = ?')
      .bind(tarefa.user_id, tarefa.id).first();
  }
  return json({ mensagem, tarefa: publicTask(tarefa), ...(proxima && { proxima: publicTask(proxima) }) }, codigo);
}

async function createTask(db, userId, body) {
  const tarefa = validateTask(body);
  if (body.requestKey !== undefined && !backupIdentifier(body.requestKey)) return json({ erro: 'Identificador de criação inválido.' }, 400);
  const requestKey = body.requestKey ?? crypto.randomUUID();
  const proxima = tarefa.status === 'concluido' ? prepararOcorrencia(tarefa, tarefa) : null;
  const create = db.prepare(`INSERT INTO tarefas (nome, data_come, data_termi, status, user_id, create_key, recurrence_day, recurrence_generated)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(user_id, create_key) DO NOTHING RETURNING *`).bind(
    tarefa.nome, tarefa.data_come, tarefa.data_termi, tarefa.status, userId, requestKey, proxima?.referencia ?? null, proxima ? 1 : 0,
  );
  let created;
  let next;
  if (proxima) {
    // changes() is scoped to the preceding INSERT on this D1 batch's SQLite connection.
    const insert = db.prepare(`INSERT INTO tarefas (nome, data_come, data_termi, status, user_id, recurrence_day, recurrence_source)
      SELECT ?, ?, ?, 'pendente', user_id, ?, id FROM tarefas
      WHERE user_id = ? AND create_key = ? AND changes() = 1 RETURNING *`).bind(
      proxima.nome, proxima.data, proxima.data, proxima.referencia, userId, requestKey,
    );
    const [creation, occurrence] = await db.batch([create, insert]);
    created = creation.results[0];
    next = occurrence.results[0];
  } else {
    created = await create.first();
  }
  if (created) return respostaTarefa(db, created, 'Tarefa criada.', 201, next);
  const replay = await db.prepare('SELECT * FROM tarefas WHERE user_id = ? AND create_key = ?').bind(userId, requestKey).first();
  return respostaTarefa(db, replay, 'Tarefa já recebida.', 200);
}

async function updateTask(db, userId, original, update, version, statusOnly) {
  const { id } = original;
  if (version !== undefined && (!Number.isSafeInteger(version) || version < 0)) {
    return json({ erro: 'Informe uma versão válida da tarefa.' }, 400);
  }
  if (statusOnly && original.status === update.status) return respostaTarefa(db, original, 'Status confirmado.', 200);
  if (version !== undefined && original.version !== version) return conflict(original);

  const tarefa = validateTask({ ...original, ...update });
  const mudouRecorrencia = tarefa.data_termi !== original.data_termi
    || ('nome' in update && parseTarefaNome(tarefa.nome).recorrencia !== parseTarefaNome(original.nome).recorrencia);
  const gerar = tarefa.status === 'concluido' && original.status !== 'concluido' && !original.recurrence_generated;
  const proxima = gerar ? prepararOcorrencia(tarefa, original) : null;
  const updateQuery = db.prepare(`UPDATE tarefas SET nome = ?, data_come = ?, data_termi = ?, status = ?,
    version = version + 1, recurrence_day = ?, recurrence_generated = ?
    WHERE id = ? AND user_id = ? AND version = ? RETURNING *`).bind(
    tarefa.nome, tarefa.data_come, tarefa.data_termi, tarefa.status,
    proxima?.referencia ?? (mudouRecorrencia ? null : original.recurrence_day),
    proxima ? 1 : original.recurrence_generated, id, userId, original.version,
  );
  let updated;
  let next;
  if (proxima) {
    const insert = db.prepare(`INSERT INTO tarefas (nome, data_come, data_termi, status, user_id, recurrence_day, recurrence_source)
      SELECT ?, ?, ?, 'pendente', user_id, ?, id FROM tarefas
      WHERE id = ? AND user_id = ? AND version = ? AND recurrence_generated = 0 RETURNING *`).bind(
      proxima.nome, proxima.data, proxima.data, proxima.referencia, id, userId, original.version,
    );
    const [insertResult, updateResult] = await db.batch([insert, updateQuery]);
    next = insertResult.results[0];
    updated = updateResult.results[0];
  } else {
    updated = await updateQuery.first();
  }
  if (!updated) {
    const latest = await readTask(db, userId, id);
    if (!latest) return json({ erro: 'Tarefa não encontrada.' }, 404);
    if (statusOnly && latest.status === update.status) return respostaTarefa(db, latest, 'Status confirmado.', 200);
    return conflict(latest);
  }
  return respostaTarefa(db, updated, 'Tarefa atualizada.', 200, next);
}

async function api(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, '');
  if (path === '/api' && request.method === 'GET') return json({ status: 'ok' });
  if (path === '/api/config' && request.method === 'GET') return json({
    google: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
    cadastroEmail: isLocalDevelopment(request, env) || !!(env.BREVO_API_KEY && env.MAIL_FROM),
    recuperacaoEmail: !!(env.BREVO_API_KEY && env.MAIL_FROM),
    verificacaoEmail: !isLocalDevelopment(request, env),
  });
  if (!env.DB || !env.BETTER_AUTH_SECRET || env.BETTER_AUTH_SECRET.length < 32) return json({ erro: 'Configure o banco D1 e BETTER_AUTH_SECRET antes de usar a API.' }, 503);
  const auth = createAuth(request, env);
  if (path.startsWith('/api/auth/')) {
    if (path === '/api/auth/sign-up/email' && !isLocalDevelopment(request, env) && (!env.BREVO_API_KEY || !env.MAIL_FROM)) return json({ erro: 'O envio de e-mails ainda não foi configurado.' }, 503);
    return auth.handler(request);
  }
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return json({ erro: 'Sua sessão expirou. Entre novamente.' }, 401);
  const userId = session.user.id;
  if (!session.user.emailVerified && !isLocalDevelopment(request, env)) return json({ erro: 'Confirme seu e-mail para acessar suas tarefas.' }, 403);
  if (path === '/api/conta/seguranca' && request.method === 'GET') {
    const credential = await env.DB.prepare("SELECT id FROM account WHERE userId = ? AND providerId = 'credential' AND password IS NOT NULL").bind(userId).first();
    return json({ senhaConfigurada: !!credential, emailAlteravel: !!(env.BREVO_API_KEY && env.MAIL_FROM) });
  }
  if (path === '/api/conta/senha' && request.method === 'POST') {
    const credential = await env.DB.prepare("SELECT id FROM account WHERE userId = ? AND providerId = 'credential' AND password IS NOT NULL").bind(userId).first();
    if (credential) return json({ erro: 'Você já possui uma senha. Informe a senha atual para alterá-la.' }, 409);
    const body = await request.json();
    if (!body || typeof body.senha !== 'string') return json({ erro: 'Informe uma senha válida.' }, 400);
    await auth.api.setPassword({ body: { newPassword: body.senha }, headers: request.headers });
    return json({ mensagem: 'Senha criada. Você pode entrar com Google ou com seu e-mail e senha.' });
  }
  if (path === '/api/tarefas' && request.method === 'GET') {
    const { results } = await env.DB.prepare(`SELECT ${taskFields} FROM tarefas WHERE user_id = ? ORDER BY created_at DESC, id DESC`).bind(userId).all();
    return json(results);
  }
  if (path === '/api/tarefas/importar' && request.method === 'POST') {
    const body = await request.json();
    if (!body || !Array.isArray(body.tarefas) || body.tarefas.length > 500) return json({ erro: 'Importe um backup JSON com até 500 tarefas por vez.' }, 400);
    // Validate the complete batch before writing. Ownership is always the current session.
    const tasks = body.tarefas.map(validateBackupTask);
    let imported = 0;
    for (let i = 0; i < tasks.length; i += 50) {
      const batch = tasks.slice(i, i + 50).map(t => importStatement(env.DB, userId, t));
      for (const result of await env.DB.batch(batch)) imported += result.meta.changes;
    }
    return json({ mensagem: 'Backup importado.', importadas: imported, ignoradas: tasks.length - imported });
  }
  if (path === '/api/tarefas' && request.method === 'POST') {
    return createTask(env.DB, userId, await request.json());
  }
  const match = path.match(/^\/api\/tarefas\/(\d+)(\/status)?$/);
  if (match) {
    const id = Number(match[1]);
    const original = await readTask(env.DB, userId, id);
    if (!original) return json({ erro: 'Tarefa não encontrada.' }, 404);
    if (!match[2] && request.method === 'DELETE') {
      const requested = url.searchParams.get('version');
      if (requested !== null && !/^\d+$/.test(requested)) return json({ erro: 'Informe uma versão válida da tarefa.' }, 400);
      const removed = await env.DB.prepare('DELETE FROM tarefas WHERE id = ? AND user_id = ? AND version = ?')
        .bind(id, userId, requested === null ? original.version : Number(requested)).run();
      if (!removed.meta.changes) {
        const latest = await readTask(env.DB, userId, id);
        if (latest) return conflict(latest);
      }
      return json({ mensagem: 'Tarefa excluída.' });
    }
    if ((!match[2] && request.method === 'PUT') || (match[2] && request.method === 'PATCH')) {
      const body = await request.json();
      if (match[2] && !statuses.has(body?.status)) return json({ erro: 'Status de tarefa inválido.' }, 400);
      const update = validateTask(match[2] ? { status: body.status } : body, true);
      return updateTask(env.DB, userId, original, update, body.version, !!match[2]);
    }
  }
  return json({ erro: 'Rota não encontrada.' }, 404);
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path !== '/api' && !path.startsWith('/api/')) return env.ASSETS.fetch(request);
    try {
      if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
        const allowed = [env.APP_URL || new URL(request.url).origin];
        if (isLocalDevelopment(request, env)) allowed.push('http://localhost:8787', 'http://127.0.0.1:8787', 'http://localhost:5173', 'http://127.0.0.1:5173');
        const origin = request.headers.get('origin');
        if ((origin && !allowed.includes(origin)) || !request.headers.get('content-type')?.includes('application/json')) return json({ erro: 'Origem ou formato de requisição inválido.' }, 403);
      }
      const contentLength = Number(request.headers.get('content-length') || 0);
      if (contentLength > 2_000_000) return json({ erro: 'O arquivo excede o limite de 2 MB.' }, 413);
      return await api(request, env);
    } catch (error) {
      if (Number.isInteger(error.statusCode) && error.statusCode >= 400 && error.statusCode < 500) return json({ erro: error.body?.message || 'Não foi possível validar a operação. Entre novamente e tente outra vez.' }, error.statusCode);
      if (error instanceof SyntaxError || error.message?.startsWith('Informe ') || error.message?.startsWith('O prazo') || error.message?.startsWith('Status ') || error.message?.startsWith('Nenhum ')) return json({ erro: error.message }, 400);
      console.error('Falha na API:', error.message);
      return json({ erro: 'Não foi possível concluir a operação. Tente novamente.' }, 500);
    }
  },
};
