# Odisse — API do vendas (Cloudflare Worker)

Confere a senha do vendas e repassa as chamadas `/u/v1/…` à API de dados do
Universo (`/api/v1/…` do Worker `universo-hub`), pelo service binding
`UNIVERSO` com ponto de entrada `Vendas` (ver `wrangler.toml`). O navegador
nunca recebe a senha do hub; o Universo enxerga estas chamadas como a
ferramenta "vendas", com as permissões dela.

O KV `ODISSE_KV` guardava a numeração e o histórico antes do Universo. As
propostas foram trazidas para o Universo e o Worker não o lê mais (dez/2026).
O namespace continua na conta da Cloudflare, sem uso; apagar é decisão à parte.

## Deploy

Automático pelo GitHub Actions (`.github/workflows/worker.yml`) a cada mudança
em `worker/`, ou à mão em Actions → "Publicar API do vendas" → Run workflow.

Secrets necessários no repositório (Settings → Secrets and variables → Actions):

- `CLOUDFLARE_API_TOKEN`: token próprio deste repositório (modelo "Edit
  Cloudflare Workers"), separado dos tokens das outras ferramentas.
- `CLOUDFLARE_ACCOUNT_ID`: id da conta da Cloudflare.
- `VENDAS_SENHA`: a senha da equipe (a mesma do Universo).

O endereço do Worker fica em `universo-odisse/vendas/config.js`.
