import { readFileSync } from 'node:fs';
const config = JSON.parse(readFileSync('/run/secrets/kooki-env', 'utf8'));
if (config.SUPABASE_URL !== 'https://arvelsemmzqzjkjdcgvq.supabase.co') throw Error('Wrong Kooki project');
const allowed = new Set(['SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','KOOKI_AI_GATEWAY_URL','COBALT_API_KEY']);
for (const [name,value] of Object.entries(config)) {
 if (!allowed.has(name) || typeof value !== 'string' || value.startsWith('sbp_')) throw Error('Unexpected runtime credential');
 process.env[name] = value;
}
await import('/app/dist/index.js');
