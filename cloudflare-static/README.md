# Kooki — Cloudflare

Frontend preservado no mesmo repositório; Supabase Cloud arvelsemmzqzjkjdcgvq, Auth, Storage e dados mantidos. Importação já chama import-recipe por Supabase; proxy Netlify antigo retirado (410). Login Instagram/Meta não é necessário. Worker/Cobalt antigos Railway retornam 404: processamento de mídia só pode ser declarado restaurado após provisionar/validar o backend com credenciais e lease existentes.

Workers Builds em main, raiz /cloudflare-static, verifica artefatos e publica por push. Fonte do app fica na raiz: construir com configuração pública correta e sincronizar assets antes do commit. Nunca incluir .env ou credenciais administrativas. Workers.dev é alternativa HTTPS durante cache DNS antigo; middleware compartilha limite Worker Free de requisições dinâmicas. Rollback por revert do commit; Netlify original preservada.
