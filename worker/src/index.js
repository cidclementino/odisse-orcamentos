// ==========================================================================
// Odisse — API do vendas: confere a senha e repassa ao Universo
//
// Rotas:
//   GET  /estado                → confere a senha (usado pela entrada)
//   *    /u/v1/…                → repassado à API de dados do Universo (/api/v1/…), como ferramenta "vendas"
//
// Desde a migração ao Universo (nov/2026), propostas, oportunidades e contatos moram no banco D1 do
// Universo. O histórico antigo (KV ODISSE_KV) foi trazido para lá e o Worker não o lê mais (dez/2026).
//
// Todas as rotas exigem o cabeçalho `Authorization: Bearer <VENDAS_SENHA>`.
// VENDAS_SENHA é um secret do Worker, enviado pelo GitHub Actions a partir do
// secret do repositório (ver .github/workflows/worker.yml). Sem o secret
// configurado, o Worker recusa tudo (falha fechada).
// ==========================================================================

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization'
};

// Comparação em tempo constante (não revela, pelo tempo de resposta, quantos
// caracteres da senha estão certos).
function iguais(a, b) {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  let dif = ea.length ^ eb.length;
  for (let i = 0; i < Math.max(ea.length, eb.length); i++) dif |= (ea[i] || 0) ^ (eb[i] || 0);
  return dif === 0;
}

function autorizado(request, env) {
  if (!env.VENDAS_SENHA) return false;
  const cab = request.headers.get('Authorization') || '';
  return iguais(cab, `Bearer ${env.VENDAS_SENHA}`);
}

// Repassa /u/v1/… para o hub (service binding), sem a senha do vendas.
async function universo(request, env, url) {
  if (!env.UNIVERSO) return json({ erro: 'ligação com o Universo não configurada' }, 503);
  const destino = 'https://universo/api/v1/' + url.pathname.replace(/^\/u\/v1\/?/, '') + url.search;
  const cab = new Headers();
  for (const k of ['Content-Type', 'Content-Length']) if (request.headers.get(k)) cab.set(k, request.headers.get(k));
  const temCorpo = !['GET', 'HEAD'].includes(request.method);
  const res = await env.UNIVERSO.fetch(destino, { method: request.method, headers: cab, body: temCorpo ? request.body : undefined });
  const saida = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS)) saida.set(k, v);
  saida.set('Access-Control-Expose-Headers', 'Content-Type, Content-Length, X-Rubrica');
  return new Response(res.body, { status: res.status, headers: saida });
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS });
    }

    if (!env.VENDAS_SENHA) return json({ erro: 'senha do servidor não configurada' }, 503);
    if (!autorizado(request, env)) return json({ erro: 'senha incorreta' }, 401);

    try {
      if (url.pathname === '/estado' && request.method === 'GET') {
        return json({ ok: true });
      }

      if (url.pathname.startsWith('/u/v1')) return await universo(request, env, url);

      return json({ erro: 'rota não encontrada' }, 404);
    } catch (e) {
      return json({ erro: String(e) }, 500);
    }
  }
};
