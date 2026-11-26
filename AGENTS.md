# AGENTS.md — Kooki

Projeto: SaaS/PWA de receitas com React, Vite, TypeScript, Supabase e OpenRouter. Leia `PRD_Kooki_MVP.md`, `IMPLEMENTATION_PLAN.md` e `docs/context/` antes de alterar.

- Nunca crie, copie ou exponha secrets; service role e OpenRouter ficam exclusivamente nas Edge Functions.
- Mantenha RLS em todas as tabelas expostas e o cache no schema privado.
- Preserve TypeScript estrito, mobile-first, estados de erro/loading/vazio e textos em português.
- Não prometa captura garantida de Instagram/TikTok nem converta unidades sem fator comprovado.
- Valide com `npm run lint`, `npm run typecheck`, `npm run test` e `npm run build`.


## Publicacao Cloudflare ? 26/11/2026

Frontend em cloudflare-static com Workers Builds/main; Netlify apenas rollback e compatibilidade. Supabase Cloud preservado. O proxy social antigo da Netlify foi retirado; importacao usa import-recipe existente. Nao ha login Instagram/Meta necessario. Os endpoints Railway antigos retornam 404: nao declarar extracao de video restaurada sem recuperar credenciais e validar o worker de midia. Nao duplicar consumidores sem conferir leases/idempotencia.

## Encerramento - decisao do usuario em 26/11/2026

Frontend Cloudflare publicado; Netlify apenas redirect estatico e rollback, sem Functions/jobs. Workers Builds renovado e validado por push. Backend Contabo dbe-kooki-media_runtime saudavel, mas KOOKI_WORKER_ENABLED=false por decisao explicita do usuario: chave OpenRouter preexistente rejeitada com 401. Nao ativar sem nova chave valida e teste sintetico aprovado. Gateway dbe-worker-ai mantem verify_jwt=true e chave IA no Supabase; credencial de servico somente no Docker Secret privado do worker autorizado, nunca em cliente/Git/arquivo plaintext. Railway antigo 404 e proxy social retirado; nenhum login Instagram necessario.
