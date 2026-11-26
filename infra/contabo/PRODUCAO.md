# Kooki na infraestrutura existente

Frontend Cloudflare Static Assets; Supabase Cloud original arvelsemmzqzjkjdcgvq preservado. O frontend usa import-recipe, Auth, Storage e Realtime existentes. Não é necessário login Instagram/Meta para extrair receitas. O proxy social antigo da Netlify foi retirado; links públicos continuam sujeitos a bloqueios das plataformas e mantêm o fallback manual.

Worker de mídia Contabo usa fila e leases existentes, concorrência um, polling ocioso de 15 segundos, ffmpeg por streaming e credencial de serviço somente em Docker Secret. A chave OpenRouter permanece no Supabase. O adaptador dbe-worker-ai mantém verify_jwt=true; aceita somente JWT service_role do projeto Kooki, com expiração válida, e encaminha apenas chat/completions ou audio/transcriptions para destino fixo. Modelos vêm das configurações existentes; payloads são limitados. Não desativar JWT para resolver autenticação.

O serviço deve iniciar pausado (KOOKI_WORKER_ENABLED=false), ser testado com vídeo/áudio sintético e ativado somente após validar saúde e leases. Nenhum WhatsApp, e-mail ou cobrança de teste é enviado. Não ler pacientes ou receitas reais para validar. Tokens administrativos Supabase/Netlify/Cloudflare não pertencem ao runtime. O arquivo de configuração integral fica apenas no Docker Secret e backup DPAPI protegido.

O frontend é atualizado pelo repositório/pasta cloudflare-static; o worker usa controlador Contabo revisado e deploy key somente leitura por repositório. Configuração de CI Cloudflare deve ser conferida: o token antigo foi rejeitado pelo provedor. Não afirmar automação saudável por deploy manual.

Rollback: retornar imagem conhecida do worker ou manter serviço pausado; reverter código do Git; recuperar frontend pelo deploy imutável Netlify original 6a55072c35bb270008cece22. Não reativar proxy social/login Meta por inferência. Preservar banco, Storage e backups. Os endereços Railway antigos retornavam 404 antes desta migração; não reinstalar suas referências no novo runtime.
