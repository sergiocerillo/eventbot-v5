// ════════════════════════════════════════════════════════════════
// SUPABASE CONFIGURATION
// EventBot v5.0
// 
// ⚠️ IMPORTANTE: Configure através de .env
// Nunca commite chaves reais no repositório!
// Copie .env.example para .env e preencha com seus valores
// ════════════════════════════════════════════════════════════════

// O frontend é executado no navegador, portanto `process.env` não existe
// em produção. Um build pode injetar `window.EVENTBOT_ENV`; sem build,
// os valores podem ser informados pelo localStorage/configuração da interface.
const runtimeEnv = globalThis.EVENTBOT_ENV || {};

function readConfigValue(envName, storageName) {
  if (typeof runtimeEnv[envName] === 'string' && runtimeEnv[envName].trim()) {
    return runtimeEnv[envName].trim();
  }

  try {
    return globalThis.localStorage?.getItem(storageName) || '';
  } catch (error) {
    return '';
  }
}

const SUPABASE_CONFIG = {
  url: readConfigValue('SUPABASE_URL', 'supabase_url'),
  anonKey: readConfigValue('SUPABASE_ANON_KEY', 'supabase_anon_key'),
  devMode: runtimeEnv.DEV_MODE === 'true' || !readConfigValue('SUPABASE_URL', 'supabase_url')
};

// Configuração pública do frontend. Chaves do Google devem ser restringidas
// por origem no Google Cloud; nunca coloque service-account/private keys aqui.
const EVENTBOT_CONFIG = {
  google: {
    clientId: readConfigValue('GOOGLE_CLIENT_ID', 'google_client_id'),
    apiKey: readConfigValue('GOOGLE_API_KEY', 'google_api_key'),
    calendarId: readConfigValue('GOOGLE_CALENDAR_ID', 'google_calendar_id')
  },
  openRouterKey: readConfigValue('OPENROUTER_KEY', 'openrouter_key')
};

globalThis.EVENTBOT_CONFIG = EVENTBOT_CONFIG;

// Validação básica
if (!SUPABASE_CONFIG.devMode && (!SUPABASE_CONFIG.url || !SUPABASE_CONFIG.anonKey)) {
  console.warn('⚠️ config.js: Configure SUPABASE_URL e SUPABASE_ANON_KEY via .env');
}
