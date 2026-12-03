// ════════════════════════════════════════════════════════════════
// EventBot Dashboard v5.1
// Sistema de Gerenciamento de Eventos com Google Calendar Sync
// ════════════════════════════════════════════════════════════════

// ── GLOBAL STATE ──
let events = [];
let venues = [];
let artists = {};
let darkMode = true;
let currentTab = 'home';
let currentFilter = 'all';
let currentVenueFilter = null;
let currentArtistFilter = null;
let currentSearchQuery = '';
let currentSyncFilter = 'all';
let lastFocusedElement = null;

// Google API State
let gisInited = false;
let tokenClient = null;
let accessToken = null;
let loginInProgress = false;
let editingEventId = null;
const scriptPromises = new Map();
const GOOGLE_SESSION_KEY = 'eventbot_google_session';

// Chatbot drag/resize state
let isDragging = false;
let isResizing = false;
let dragStartX = 0;
let dragStartY = 0;
let resizeStartWidth = 0;
let resizeStartHeight = 0;

// ── CONFIG ──
const cfg = {
  ...(globalThis.EVENTBOT_CONFIG?.google || {})
};

const POSTER_LOOKUP_VERSION = 2;
const INGRESSO_MOVIES_URL = 'https://www.ingresso.com/filmes/em-breve';
const SESC_SHOWS_API_URL = 'https://www.sescsp.org.br/wp-json/wp/v1/atividades/filter?publico=&atividade=shows-espetaculos-e-performances&linguagem=&tipo=atividade&dinamico=true&ppp=40&page=1';
let eventSearchResults = [];

// Catálogo inicial de casas de shows e espaços culturais da capital.
// O usuário pode complementar a lista pelo localStorage sem perder os padrões.
const SHOW_VENUES = [
  {name:'Allianz Parque',addr:'Av. Francisco Matarazzo, 1705 - Água Branca, São Paulo - SP'},
  {name:'Audio',addr:'Av. Francisco Matarazzo, 694 - Barra Funda, São Paulo - SP'},
  {name:'Autódromo de Interlagos',addr:'Av. Sen. Teotonio Vilela, 261 - Interlagos, São Paulo - SP'},
  {name:'Blue Note São Paulo',addr:'Av. Paulista, 2073 - 2º andar - Consolação, São Paulo - SP'},
  {name:'Bourbon Street Music Club',addr:'Rua dos Chanés, 127 - Moema, São Paulo - SP'},
  {name:'Burning House',addr:'Av. Santa Marina, 247 - Água Branca, São Paulo - SP'},
  {name:'Carioca Club Pinheiros',addr:'Rua Cardeal Arcoverde, 2899 - Pinheiros, São Paulo - SP'},
  {name:'Casa Natura Musical',addr:'Rua Artur de Azevedo, 2134 - Pinheiros, São Paulo - SP'},
  {name:'Casa Rockambole',addr:'Rua Belmiro Braga, 119 - Pinheiros, São Paulo - SP'},
  {name:'Centro Cultural São Paulo',addr:'Rua Vergueiro, 1000 - Paraíso, São Paulo - SP'},
  {name:'Cine Joia',addr:'Praça Carlos Gomes, 82 - Liberdade, São Paulo - SP'},
  {name:'City Lights Music Hall',addr:'Rua Padre Garcia Velho, 61 - Pinheiros, São Paulo - SP'},
  {name:'Espaço Unimed',addr:'Rua Tagipuru, 795 - Barra Funda, São Paulo - SP'},
  {name:'Fabrique Club',addr:'Rua Barra Funda, 1071 - Barra Funda, São Paulo - SP'},
  {name:'Fenda 315',addr:'Rua Doutor Cândido Espinheira, 315 - Perdizes, São Paulo - SP'},
  {name:'Hangar 110',addr:'Rua Rodolfo Miranda, 110 - Bom Retiro, São Paulo - SP'},
  {name:'JazzB',addr:'Rua General Jardim, 43 - Vila Buarque, São Paulo - SP'},
  {name:'La Iglesia',addr:'Rua João Moura, 515 - Pinheiros, São Paulo - SP'},
  {name:'Manifesto Bar',addr:'Rua Ramos Batista, 207 - Vila Olímpia, São Paulo - SP'},
  {name:'Memorial da América Latina',addr:'Av. Mário de Andrade, 664 - Barra Funda, São Paulo - SP'},
  {name:'Morrison Rock Bar',addr:'Rua Inácio Pereira da Rocha, 520 - Pinheiros, São Paulo - SP'},
  {name:'Praça das Artes',addr:'Av. São João, 281 - Centro, São Paulo - SP'},
  {name:'Red Star Studios',addr:'Rua Teodoro Sampaio, 462 - Pinheiros, São Paulo - SP'},
  {name:'Sesc 24 de Maio',addr:'Rua 24 de Maio, 109 - República, São Paulo - SP'},
  {name:'Sesc Belenzinho',addr:'Rua Padre Adelino, 1000 - Belenzinho, São Paulo - SP'},
  {name:'Sesc Bom Retiro',addr:'Alameda Nothmann, 185 - Campos Elíseos, São Paulo - SP'},
  {name:'Sesc Consolação',addr:'Rua Doutor Vila Nova, 245 - Vila Buarque, São Paulo - SP'},
  {name:'Sesc Ipiranga',addr:'Rua Bom Pastor, 822 - Ipiranga, São Paulo - SP'},
  {name:'Sesc Pinheiros',addr:'Rua Paes Leme, 195 - Pinheiros, São Paulo - SP'},
  {name:'Sesc Pompeia',addr:'Rua Clélia, 93 - Pompeia, São Paulo - SP'},
  {name:'Sesc Vila Mariana',addr:'Rua Pelotas, 141 - Vila Mariana, São Paulo - SP'},
  {name:'Suhai Music Hall',addr:'Av. das Nações Unidas, 22540 - Jurubatuba, São Paulo - SP'},
  {name:'Teatro Bradesco',addr:'Rua Palestra Itália, 500 - Perdizes, São Paulo - SP'},
  {name:'Teatro Gazeta',addr:'Av. Paulista, 900 - Bela Vista, São Paulo - SP'},
  {name:'Teatro Oficina',addr:'Rua Jaceguai, 520 - Bela Vista, São Paulo - SP'},
  {name:'Teatro Renault',addr:'Av. Brigadeiro Luís Antônio, 411 - Bela Vista, São Paulo - SP'},
  {name:'Terra SP',addr:'Av. Salim Antonio Curiati, 160 - Campo Grande, São Paulo - SP'},
  {name:'Tokio Marine Hall',addr:'Rua Bragança Paulista, 1281 - Várzea de Baixo, São Paulo - SP'},
  {name:'Vibra São Paulo',addr:'Av. das Nações Unidas, 17955 - Vila Almeida, São Paulo - SP'},
  {name:'Villa Country',addr:'Av. Francisco Matarazzo, 774 - Água Branca, São Paulo - SP'},
  {name:'Vip Station',addr:'Rua Gibraltar, 346 - Santo Amaro, São Paulo - SP'}
];

// ── INITIALIZATION ──
window.addEventListener('DOMContentLoaded', async () => {
  console.log('🚀 Iniciando EventBot Dashboard...');
  
  loadData();
  initTheme();
  setupNavigation();
  setupChatbot();
  setupFilterButtons();
  renderDashboard();
  void hydratePosters();
  
  // Initialize Google API
  await initGoogleAPI();
  
});

// ── DATA MANAGEMENT ──
function loadData() {
  const currentEvents = readEventArray('eventbot_events');
  const legacyEvents = readEventArray('eb_hist');
  const merged = [...currentEvents, ...legacyEvents].map(normalizeEvent);
  const seen = new Set();
  events = merged.filter(event => {
    const key = event.id || `${event.title}|${event.date}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  events.sort(compareEventsByDate);

  // Migra o histórico antigo para a coleção usada pelo dashboard.
  if (events.length && events.length !== currentEvents.length) saveEvents();
  
  // Load venues
  try {
    const saved = localStorage.getItem('eventbot_venues');
    const storedVenues = saved ? JSON.parse(saved) : [];
    venues = mergeVenues(Array.isArray(storedVenues) ? storedVenues : []);
    if (venues.length !== storedVenues.length) {
      localStorage.setItem('eventbot_venues', JSON.stringify(venues));
    }
  } catch (e) {
    venues = getDefaultVenues();
  }

  populateVenueSelect();
  
  // Extract artists
  extractArtists();
  
  console.log(`📊 Dados carregados: ${events.length} eventos, ${venues.length} locais`);
}

function readEventArray(storageKey) {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return Array.isArray(value) ? value : [];
  } catch (error) {
    console.warn(`Não foi possível ler ${storageKey}:`, error.message);
    return [];
  }
}

function isSafeImageUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return false;
  return /^https?:\/\//i.test(value) || /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(value);
}

function sanitizeImageUrl(value) {
  return isSafeImageUrl(value) ? value.trim() : '';
}

function findImageUrl(text) {
  if (typeof text !== 'string') return '';
  const match = text.match(/https?:\/\/[^\s<>"')]+\.(?:png|jpe?g|webp|gif)(?:\?[^\s<>"')]*)?/i);
  return sanitizeImageUrl(match?.[0] || '');
}

function extractPosterFromDocument(document) {
  const selectors = [
    'meta[property="og:image"]',
    'meta[property="og:image:url"]',
    'meta[name="twitter:image"]',
    'link[rel="image_src"]'
  ];

  for (const selector of selectors) {
    const element = document.querySelector(selector);
    const value = element?.content || element?.href || '';
    if (isSafeImageUrl(value)) return value.trim();
  }

  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const data = JSON.parse(script.textContent || 'null');
      const candidates = Array.isArray(data) ? data : [data, ...(data?.['@graph'] || [])];
      for (const item of candidates) {
        const image = typeof item?.image === 'string' ? item.image : item?.image?.url;
        if (isSafeImageUrl(image)) return image.trim();
      }
    } catch (error) {
      // Algumas páginas publicam JSON-LD incompleto; os metadados continuam válidos.
    }
  }

  return '';
}

async function fetchText(url) {
  try {
    const response = await fetch(url, {mode: 'cors', signal: AbortSignal.timeout(8000)});
    if (response.ok) return response.text();
  } catch (error) {
    // Sites sem CORS mantêm o placeholder sem enviar a URL a um proxy externo.
  }

  return '';
}

function extractPosterFromSearchHtml(html) {
  const document = new DOMParser().parseFromString(html, 'text/html');

  // Bing publica a URL da imagem original no atributo `m` dos resultados.
  for (const result of document.querySelectorAll('a.iusc')) {
    try {
      const metadata = JSON.parse(result.getAttribute('m') || '{}');
      const image = sanitizeImageUrl(metadata.turl || metadata.murl || '');
      if (image) return image;
    } catch (error) {
      // Ignora resultados malformados e tenta o próximo.
    }
  }

  // Fallback para imagens públicas expostas diretamente pelo HTML.
  for (const image of document.querySelectorAll('img')) {
    const source = sanitizeImageUrl(image.getAttribute('src') || image.getAttribute('data-src') || '');
    if (source && !/googlelogo|binglogo|microsoft\.com.*logo/i.test(source)) return source;
  }
  return '';
}

async function searchPosterByTitle(title) {
  const query = `${title} show flyer poster São Paulo`;
  const searchUrls = [
    `https://www.bing.com/images/search?q=${encodeURIComponent(query)}`,
    `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(query)}`
  ];

  for (const url of searchUrls) {
    const html = await fetchText(url);
    const poster = extractPosterFromSearchHtml(html);
    if (poster) return poster;
  }
  return '';
}

async function discoverPoster(event) {
  if (event.posterUrl || !event.title || event.posterLookupAttempted || event.type === 'movie') return '';
  event.posterLookupAttempted = true;
  event.posterLookupVersion = POSTER_LOOKUP_VERSION;

  if (event.ticketLink) {
    const ticketUrl = event.ticketLink.trim();
    if (/^https?:\/\//i.test(ticketUrl)) {
      if (/\.(?:png|jpe?g|webp|gif)(?:\?|$)/i.test(ticketUrl)) return sanitizeImageUrl(ticketUrl);
      const html = await fetchText(ticketUrl);
      if (html) {
        const document = new DOMParser().parseFromString(html, 'text/html');
        const poster = extractPosterFromDocument(document);
        if (poster) return poster;
      }
    }
  }

  return searchPosterByTitle(event.title);
}

async function hydratePosters() {
  const pending = events
    .filter(event => !event.posterUrl && event.title && !event.posterLookupAttempted)
    .slice(0, 8);
  if (!pending.length) return;

  const results = await Promise.all(pending.map(async event => ({
    event,
    posterUrl: await discoverPoster(event)
  })));
  const found = results.filter(result => result.posterUrl);

  if (found.length || results.length) {
    found.forEach(({event, posterUrl}) => { event.posterUrl = posterUrl; });
    saveEvents();
    renderDashboard();
    if (found.length) chatMessage('bot', `🖼️ ${found.length} poster${found.length === 1 ? '' : 's'} encontrado${found.length === 1 ? '' : 's'} automaticamente.`);
  }
}

function normalizeEvent(event = {}) {
  const posterUrl = sanitizeImageUrl(
    event.posterUrl || event.poster || event.imageUrl || event.image || event.cover ||
    findImageUrl(event.desc || event.description || '')
  );
  const rawType = String(event.type || event.category || '').trim().toLowerCase();
  const type = ['movie', 'filme', 'film', 'cinema'].includes(rawType)
    ? 'movie'
    : ['show', 'concert', 'concerto'].includes(rawType)
      ? 'show'
      : detectEventType(event.title || '');

  return {
    ...event,
    id: event.id || `event-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    calendarEventId: event.calendarEventId || event.googleEventId ||
      (event.platform === 'google-calendar' ? event.id : ''),
    title: String(event.title || 'Sem título').trim(),
    date: event.date || new Date().toISOString().slice(0, 10),
    times: Array.isArray(event.times) && event.times.length ? event.times : ['19:00'],
    venue: String(event.venue || event.venue_name || '').trim(),
    ticketLink: String(event.ticketLink || event.ticket_link || event.url || event.link || '').trim(),
    genre: String(event.genre || event.genero || '').trim(),
    posterUrl,
    posterLookupVersion: event.posterLookupVersion || 0,
    posterLookupAttempted: event.posterLookupVersion === POSTER_LOOKUP_VERSION
      ? Boolean(event.posterLookupAttempted)
      : false,
    type
  };
}

function saveEvents() {
  try {
    events.sort(compareEventsByDate);
    localStorage.setItem('eventbot_events', JSON.stringify(events));
    return true;
  } catch (e) {
    console.error('Erro ao salvar eventos:', e);
    chatMessage('bot', '❌ Não foi possível salvar os eventos neste navegador.');
    return false;
  }
}

function extractArtists() {
  artists = {};
  events.forEach(ev => {
    const title = (ev.title || 'Sem nome').trim();
    if (title) {
      artists[title] = (artists[title] || 0) + 1;
    }
  });
}

function getDefaultVenues() {
  return SHOW_VENUES.map(venue => ({...venue}));
}

function mergeVenues(storedVenues) {
  const merged = [...storedVenues];
  const names = new Set(merged.map(venue => String(venue.name || '').toLowerCase()));
  getDefaultVenues().forEach(venue => {
    if (!names.has(venue.name.toLowerCase())) {
      merged.push(venue);
      names.add(venue.name.toLowerCase());
    }
  });
  return merged;
}

function populateVenueSelect(selectedValue = '') {
  const select = document.getElementById('event-venue');
  if (!select || select.tagName !== 'SELECT') return;

  const uniqueVenues = [];
  const names = new Set();
  venues.forEach(venue => {
    const name = String(venue?.name || '').trim();
    if (!name || names.has(name.toLowerCase())) return;
    names.add(name.toLowerCase());
    uniqueVenues.push(name);
  });

  const currentValue = selectedValue || select.value;
  select.innerHTML = [
    '<option value="">Selecione uma casa de show</option>',
    ...uniqueVenues.sort((a, b) => a.localeCompare(b, 'pt-BR')).map(name =>
      `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`
    )
  ].join('');

  if (currentValue && !names.has(currentValue.toLowerCase())) {
    select.insertAdjacentHTML('beforeend',
      `<option value="${escapeHtml(currentValue)}">${escapeHtml(currentValue)}</option>`
    );
  }
  select.value = currentValue;
}

// ── GOOGLE CALENDAR API ──
async function initGoogleAPI() {
  console.log('🔄 Carregando Google APIs...');

  if (!cfg.clientId) {
    updateLoginButton('configure');
    chatMessage('bot', 'ℹ️ Informe o Google Client ID em “Configurar Google” para entrar com sua conta.');
    return;
  }

  updateLoginButton('loading');
  
  try {
    // O Google Identity Services é suficiente para obter o token OAuth.
    // A sincronização usa a API REST do Calendar e não exige API Key.
    await loadScript('https://accounts.google.com/gsi/client');
    
    // Wait for google.accounts to be available
    let attempts = 0;
    while (!window.google?.accounts && attempts < 50) {
      await new Promise(resolve => setTimeout(resolve, 100));
      attempts++;
    }
    
    if (!window.google?.accounts) {
      throw new Error('google.accounts não carregou');
    }
    
    tokenClient = google.accounts.oauth2.initTokenClient({
      client_id: cfg.clientId,
      scope: 'https://www.googleapis.com/auth/calendar',
      callback: handleAuthResponse,
    });
    gisInited = true;
    console.log('✅ GIS inicializado');
    
    void restoreGoogleSession();
  } catch (error) {
    console.error('❌ Erro ao inicializar Google API:', error);
    updateLoginButton('error', error.message);
    chatMessage('bot', `❌ Não foi possível preparar o login Google: ${error.message}`);
  }
}

function restoreGoogleSession() {
  if (!tokenClient || accessToken || loginInProgress) return;

  const storedSession = readGoogleSession();
  if (storedSession) {
    accessToken = storedSession.accessToken;
    updateLoginButton('connected');
    chatMessage('bot', '✅ Login Google mantido! Sincronizando eventos...');
    void syncCalendarEvents();
    return;
  }

  updateLoginButton('ready');
  chatMessage('bot', '✅ Google API pronto! Clique em "Login Google" para conectar.');
}

function readGoogleSession() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(GOOGLE_SESSION_KEY) || 'null');
    const expiresAt = Number(stored?.expiresAt || 0);
    if (stored?.accessToken && expiresAt > Date.now() + 30_000) return stored;
    sessionStorage.removeItem(GOOGLE_SESSION_KEY);
  } catch (error) {
    console.warn('Não foi possível restaurar a sessão Google:', error.message);
  }
  return null;
}

function saveGoogleSession(response) {
  try {
    const expiresIn = Math.max(Number(response.expires_in) || 3600, 60);
    sessionStorage.setItem(GOOGLE_SESSION_KEY, JSON.stringify({
      accessToken: response.access_token,
      expiresAt: Date.now() + (expiresIn * 1000)
    }));
  } catch (error) {
    console.warn('Não foi possível salvar a sessão Google:', error.message);
  }
}

function clearGoogleSession() {
  try {
    sessionStorage.removeItem(GOOGLE_SESSION_KEY);
  } catch (error) {
    console.warn('Não foi possível limpar a sessão Google:', error.message);
  }
}

function loadScript(src) {
  if (scriptPromises.has(src)) return scriptPromises.get(src);

  const promise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (window.google?.accounts) resolve();
      else {
        existing.addEventListener('load', resolve, {once: true});
        existing.addEventListener('error', () => reject(new Error(`Falha ao carregar ${src}`)), {once: true});
      }
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = () => {
      scriptPromises.delete(src);
      reject(new Error(`Falha ao carregar ${src}`));
    };
    document.head.appendChild(script);
  });

  scriptPromises.set(src, promise);
  return promise;
}

function updateLoginButton(state, detail = '') {
  const btn = document.getElementById('btn-google-login');
  if (!btn) return;
  const statusText = document.getElementById('status-text');
  const statusDot = document.querySelector('.status-pill .sdot');

  const setStatus = (label, connected = false) => {
    if (statusText) statusText.textContent = label;
    statusDot?.classList.toggle('on', connected);
  };
  
  switch (state) {
    case 'loading':
      setStatus('Conectando…');
      btn.textContent = '⏳ Carregando...';
      btn.disabled = true;
      btn.style.opacity = '0.6';
      break;
    case 'ready':
      setStatus('Pronto');
      btn.textContent = '🔐 Login Google';
      btn.disabled = false;
      btn.style.opacity = '1';
      btn.style.background = '';
      break;
    case 'connected':
      setStatus('Google conectado', true);
      btn.textContent = '✓ Conectado';
      btn.disabled = false;
      btn.style.background = 'linear-gradient(135deg, #4CAF50, #45a049)';
      break;
    case 'error':
      setStatus('Verificar configuração');
      btn.textContent = '🔄 Tentar login novamente';
      btn.disabled = false;
      btn.title = detail || 'Não foi possível preparar o login';
      btn.style.opacity = '1';
      btn.style.background = '';
      break;
    case 'configure':
      setStatus('Configuração necessária');
      btn.textContent = '⚙️ Configurar Google';
      btn.disabled = false;
      btn.style.opacity = '1';
      btn.style.background = '';
      break;
  }
}

function handleLoginClick() {
  if (!cfg.clientId) {
    openSettings();
    return;
  }

  if (!gisInited || !tokenClient) {
    chatMessage('bot', '⚠️ Google API ainda não está pronto. Aguarde alguns segundos.');
    return;
  }
  
  if (accessToken) {
    handleSignOut();
  } else if (!loginInProgress) {
    loginInProgress = true;
    updateLoginButton('loading');
    tokenClient.requestAccessToken();
  }
}

function handleAuthResponse(response) {
  loginInProgress = false;

  if (response.error) {
    console.error('Erro de autenticação:', response.error);
    updateLoginButton('ready');
    chatMessage('bot', `❌ Login Google não autorizado: ${response.error_description || response.error}`);
    return;
  }

  if (!response.access_token) {
    updateLoginButton('ready');
    chatMessage('bot', '❌ O Google não retornou um token de acesso. Tente novamente.');
    return;
  }
  
  accessToken = response.access_token;
  saveGoogleSession(response);
  updateLoginButton('connected');
  chatMessage('bot', '✅ Login realizado! Sincronizando eventos...');
  
  void syncCalendarEvents();
}

function handleSignOut() {
  if (accessToken && window.google?.accounts?.oauth2?.revoke) {
    google.accounts.oauth2.revoke(accessToken, () => {});
  }
  accessToken = null;
  clearGoogleSession();
  updateLoginButton('ready');
  chatMessage('bot', '👋 Desconectado do Google Calendar');
}

async function syncCalendarEvents() {
  if (!accessToken) {
    chatMessage('bot', '⚠️ Faça login primeiro');
    return;
  }
  
  try {
    const params = new URLSearchParams({
      timeMin: new Date().toISOString(),
      maxResults: '100',
      singleEvents: 'true',
      orderBy: 'startTime'
    });

    const response = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(cfg.calendarId || 'primary')}/events?${params}`,
      {headers: {Authorization: `Bearer ${accessToken}`}}
    );

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.error?.message || `Google Calendar respondeu HTTP ${response.status}`);
    }
    
    const calendarEvents = payload.items || [];
    
    if (calendarEvents.length === 0) {
      chatMessage('bot', '📅 Nenhum evento encontrado no calendário');
      await reconcileLocalEvents();
      return;
    }
    
    chatMessage('bot', `📅 ${calendarEvents.length} eventos encontrados. Importando...`);
    
    // Convert and merge events
    const newEvents = calendarEvents.map(convertCalendarEvent);
    
    // Atualiza eventos já vinculados e adiciona os novos sem duplicar.
    let addedCount = 0;
    newEvents.forEach(newEv => {
      const existing = events.find(ev =>
        ev.calendarEventId === newEv.calendarEventId ||
        ev.id === newEv.id ||
        (ev.title === newEv.title && ev.date === newEv.date)
      );
      if (existing) {
        Object.assign(existing, newEv, {
          id: existing.id,
          posterUrl: existing.posterUrl || newEv.posterUrl
        });
      } else {
        events.push(newEv);
        addedCount++;
      }
    });
    
    saveEvents();
    extractArtists();
    renderDashboard();
    void hydratePosters();
    await reconcileLocalEvents();
    
    chatMessage('bot', `✅ ${addedCount} novos eventos adicionados!`);
  } catch (error) {
    console.error('Erro ao sincronizar:', error);
    chatMessage('bot', `❌ Erro: ${error.message}`);
  }
}

function calendarUrl(eventId = '') {
  const base = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(cfg.calendarId || 'primary')}/events`;
  return eventId ? `${base}/${encodeURIComponent(eventId)}` : base;
}

async function calendarRequest(method, eventId = '', body = null) {
  if (!accessToken) throw new Error('Faça login no Google antes de alterar eventos.');
  const response = await fetch(calendarUrl(eventId), {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const payload = response.status === 204 ? null : await response.json();
  if (!response.ok) {
    throw new Error(payload?.error?.message || `Google Calendar respondeu HTTP ${response.status}`);
  }
  return payload;
}

function eventCalendarPayload(event) {
  const time = event.times?.[0] || '19:00';
  const [hours, minutes] = time.split(':').map(Number);
  const startMinutes = (Number.isFinite(hours) ? hours : 19) * 60 + (Number.isFinite(minutes) ? minutes : 0);
  const endMinutes = Math.min(startMinutes + 180, 23 * 60 + 59);
  const endHours = String(Math.floor(endMinutes / 60)).padStart(2, '0');
  const endMins = String(endMinutes % 60).padStart(2, '0');
  const description = [
    event.desc || event.description || '',
    event.genre ? `Gênero: ${event.genre}` : '',
    event.ticketLink ? `Ingressos: ${event.ticketLink}` : '',
    /^https?:\/\//i.test(event.posterUrl || '') ? `Poster: ${event.posterUrl}` : ''
  ].filter(Boolean).join('\n\n');

  return {
    summary: event.title,
    description,
    location: event.venue || '',
    start: {dateTime: `${event.date}T${time}:00`, timeZone: 'America/Sao_Paulo'},
    end: {dateTime: `${event.date}T${endHours}:${endMins}:00`, timeZone: 'America/Sao_Paulo'}
  };
}

async function createCalendarEvent(event) {
  return calendarRequest('POST', '', eventCalendarPayload(event));
}

async function updateCalendarEvent(event) {
  if (!event.calendarEventId) return createCalendarEvent(event);
  return calendarRequest('PATCH', event.calendarEventId, eventCalendarPayload(event));
}

async function deleteCalendarEvent(event) {
  if (!event.calendarEventId) return;
  await calendarRequest('DELETE', event.calendarEventId);
}

async function findCalendarEvent(event) {
  const params = new URLSearchParams({
    q: event.title,
    timeMin: `${event.date}T00:00:00-03:00`,
    timeMax: `${event.date}T23:59:59-03:00`,
    singleEvents: 'true',
    maxResults: '10'
  });
  const response = await fetch(`${calendarUrl()}?${params}`, {
    headers: {Authorization: `Bearer ${accessToken}`}
  });
  const payload = await response.json();
  if (!response.ok) return null;
  return (payload.items || []).find(item => item.summary === event.title) || null;
}

async function reconcileLocalEvents() {
  const pending = events.filter(event =>
    !event.calendarEventId && event.platform !== 'google-calendar'
  ).slice(0, 50);
  let changed = false;

  for (const event of pending) {
    try {
      const existing = await findCalendarEvent(event);
      const remote = existing || await createCalendarEvent(event);
      event.calendarEventId = remote.id;
      changed = true;
    } catch (error) {
      console.warn('Não foi possível vincular evento local:', error.message);
    }
  }

  if (changed) {
    saveEvents();
    renderDashboard();
  }
}

async function syncPendingEvents() {
  const button = document.getElementById('btn-sync-pending');
  if (!accessToken) {
    chatMessage('bot', '🔐 Faça login no Google antes de sincronizar os pendentes.');
    return;
  }
  const pendingCount = events.filter(event => !event.calendarEventId).length;
  if (!pendingCount) {
    chatMessage('bot', '✅ Não há eventos pendentes para sincronizar.');
    return;
  }

  if (button) {
    button.disabled = true;
    button.textContent = '⏳ Sincronizando...';
  }
  try {
    await reconcileLocalEvents();
    const remaining = events.filter(event => !event.calendarEventId).length;
    chatMessage('bot', remaining
      ? `⚠️ ${remaining} evento${remaining === 1 ? '' : 's'} ainda aguardando sincronização.`
      : `✅ ${pendingCount} evento${pendingCount === 1 ? '' : 's'} sincronizado${pendingCount === 1 ? '' : 's'}.`);
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = '☁️ Sincronizar pendentes';
    }
  }
}

function convertCalendarEvent(calEvent) {
  const startDate = calEvent.start?.dateTime || calEvent.start?.date;
  const date = startDate ? new Date(startDate) : new Date();
  const description = calEvent.description || '';
  const attachment = (calEvent.attachments || []).find(item =>
    isSafeImageUrl(item.fileUrl) || isSafeImageUrl(item.iconLink)
  );
  
  return normalizeEvent({
    id: calEvent.id,
    calendarEventId: calEvent.id,
    title: calEvent.summary || 'Sem título',
    date: date.toISOString().split('T')[0],
    times: [date.toTimeString().slice(0, 5)],
    venue: extractVenue(calEvent.location || calEvent.description || ''),
    venue_addr: calEvent.location || '',
    ticketLink: extractLink(description),
    desc: description,
    posterUrl: attachment?.fileUrl || attachment?.iconLink || findImageUrl(description),
    type: detectEventType(calEvent.summary || ''),
    platform: 'google-calendar',
  });
}

function extractVenue(text) {
  const lowerText = text.toLowerCase();
  for (const venue of venues) {
    if (lowerText.includes(venue.name.toLowerCase())) {
      return venue.name;
    }
  }
  return 'Local não especificado';
}

function extractLink(text) {
  const match = text.match(/https?:\/\/[^\s<>"]+/);
  return match ? match[0] : '';
}

function detectEventType(title) {
  const movieKeywords = ['filme', 'cinema', 'sessão', 'exibição'];
  const lowerTitle = title.toLowerCase();
  return movieKeywords.some(kw => lowerTitle.includes(kw)) ? 'movie' : 'show';
}

// ── THEME ──
function initTheme() {
  const saved = localStorage.getItem('theme');
  darkMode = saved !== 'light';
  applyTheme();
}

function applyTheme() {
  document.body.classList.toggle('light-mode', !darkMode);
  const btn = document.getElementById('btn-theme');
  if (btn) btn.textContent = darkMode ? '☀' : '🌙';
}

function toggleTheme() {
  darkMode = !darkMode;
  localStorage.setItem('theme', darkMode ? 'dark' : 'light');
  applyTheme();
}

// ── FILTERS ──
function setupFilterButtons() {
  const filterBtns = document.querySelectorAll('#event-filters [data-filter]');
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const filterType = btn.dataset.filter;

      if (filterType === 'reset') {
        resetFilters();
      } else {
        applyFilter('type', filterType);
      }
    });
  });
}

function updateFilterUI() {
  document.querySelectorAll('#event-filters [data-filter]').forEach(button => {
    button.classList.toggle('active', button.dataset.filter === currentFilter);
  });
  const search = document.getElementById('event-search');
  const sync = document.getElementById('event-sync-filter');
  if (search && search.value !== currentSearchQuery) search.value = currentSearchQuery;
  if (sync && sync.value !== currentSyncFilter) sync.value = currentSyncFilter;
}

function applyFilter(filterType, value) {
  if (filterType === 'type') {
    currentFilter = value;
  } else if (filterType === 'venue') {
    currentVenueFilter = value;
  } else if (filterType === 'artist') {
    currentArtistFilter = value;
  }
  updateFilterUI();
  renderEvents();
}

function resetFilters() {
  currentFilter = 'all';
  currentVenueFilter = null;
  currentArtistFilter = null;
  currentSearchQuery = '';
  currentSyncFilter = 'all';
  updateFilterUI();
  renderEvents();
  chatMessage('bot', '🔄 Filtros resetados');
}

function getFilteredEvents() {
  let filtered = [...events];
  
  if (currentFilter === 'shows') {
    filtered = filtered.filter(ev => ev.type !== 'movie');
  } else if (currentFilter === 'movies') {
    filtered = filtered.filter(ev => ev.type === 'movie');
  }
  
  if (currentVenueFilter) {
    filtered = filtered.filter(ev => ev.venue === currentVenueFilter);
  }
  
  if (currentArtistFilter) {
    filtered = filtered.filter(ev => ev.title === currentArtistFilter);
  }

  if (currentSearchQuery) {
    const query = currentSearchQuery.toLocaleLowerCase('pt-BR');
    filtered = filtered.filter(ev => [ev.title, ev.genre, getEventVenueName(ev)]
      .filter(Boolean)
      .join(' ')
      .toLocaleLowerCase('pt-BR')
      .includes(query));
  }

  if (currentSyncFilter === 'synced') {
    filtered = filtered.filter(ev => Boolean(ev.calendarEventId));
  } else if (currentSyncFilter === 'pending') {
    filtered = filtered.filter(ev => !ev.calendarEventId);
  }
  
  return filtered.sort(compareEventsByDate);
}

function compareEventsByDate(first, second) {
  const eventKey = event => {
    const date = String(event.date || '').trim();
    const time = String(event.times?.[0] || '23:59').trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? `${date}T${/^\d{2}:\d{2}$/.test(time) ? time : '23:59'}`
      : '9999-12-31T23:59';
  };

  return eventKey(first).localeCompare(eventKey(second));
}

// ── NAVIGATION ──
function setupNavigation() {
  const tabs = document.querySelectorAll('.nav-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      switchTab(tab.dataset.tab);
    });
  });

  document.getElementById('btn-theme')?.addEventListener('click', toggleTheme);
  document.getElementById('btn-google-login')?.addEventListener('click', handleLoginClick);
  document.getElementById('btn-settings')?.addEventListener('click', openSettings);
  document.getElementById('btn-add-event')?.addEventListener('click', () => openEventModal());
  document.getElementById('btn-sync-pending')?.addEventListener('click', syncPendingEvents);
  document.getElementById('event-search')?.addEventListener('input', event => {
    currentSearchQuery = event.target.value.trim();
    renderEvents();
  });
  document.getElementById('event-sync-filter')?.addEventListener('change', event => {
    currentSyncFilter = event.target.value;
    renderEvents();
  });
  document.getElementById('btn-cancel-event')?.addEventListener('click', closeEventModal);
  document.getElementById('btn-close-event')?.addEventListener('click', closeEventModal);
  document.getElementById('event-form')?.addEventListener('submit', saveManualEvent);
  document.getElementById('btn-extract-event')?.addEventListener('click', extractEventFromLink);
  document.getElementById('btn-open-movies')?.addEventListener('click', openMovieSearchModal);
  document.getElementById('btn-open-sesc')?.addEventListener('click', openSescSearchModal);
  document.getElementById('btn-close-movie-search')?.addEventListener('click', () => closeSearchModal('movie-search-modal'));
  document.getElementById('btn-close-sesc-search')?.addEventListener('click', () => closeSearchModal('sesc-search-modal'));
  document.getElementById('btn-close-settings')?.addEventListener('click', closeSettings);
  document.getElementById('btn-close-settings-secondary')?.addEventListener('click', closeSettings);
  document.getElementById('settings-form')?.addEventListener('submit', saveSettings);
  document.getElementById('btn-chat-toggle')?.addEventListener('click', toggleChatbot);
  document.getElementById('venue-form')?.addEventListener('submit', saveVenue);
  document.getElementById('event-type')?.addEventListener('change', updateEventTypeFields);
  document.getElementById('event-poster-url')?.addEventListener('input', previewPosterUrl);
  document.getElementById('event-poster-file')?.addEventListener('change', previewPosterFile);
  document.getElementById('event-modal')?.addEventListener('click', event => {
    if (event.target.id === 'event-modal') closeEventModal();
  });
  document.getElementById('movie-search-modal')?.addEventListener('click', event => {
    if (event.target.id === 'movie-search-modal') closeSearchModal('movie-search-modal');
  });
  document.getElementById('sesc-search-modal')?.addEventListener('click', event => {
    if (event.target.id === 'sesc-search-modal') closeSearchModal('sesc-search-modal');
  });
  document.getElementById('settings-modal')?.addEventListener('click', event => {
    if (event.target.id === 'settings-modal') closeSettings();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (!document.getElementById('event-modal')?.classList.contains('hidden')) closeEventModal();
    else if (!document.getElementById('movie-search-modal')?.classList.contains('hidden')) closeSearchModal('movie-search-modal');
    else if (!document.getElementById('sesc-search-modal')?.classList.contains('hidden')) closeSearchModal('sesc-search-modal');
    else if (!document.getElementById('settings-modal')?.classList.contains('hidden')) closeSettings();
  });
}

function openSettings() {
  const modal = document.getElementById('settings-modal');
  if (!modal) return;
  lastFocusedElement = document.activeElement;
  document.getElementById('settings-client-id').value = cfg.clientId || '';
  document.getElementById('settings-calendar-id').value = cfg.calendarId || 'primary';
  modal.classList.remove('hidden');
  document.getElementById('settings-client-id')?.focus();
}

function closeSettings() {
  document.getElementById('settings-modal')?.classList.add('hidden');
  lastFocusedElement?.focus?.();
  lastFocusedElement = null;
}

function saveSettings(event) {
  event.preventDefault();
  const clientId = document.getElementById('settings-client-id')?.value.trim() || '';
  const calendarId = document.getElementById('settings-calendar-id')?.value.trim() || 'primary';

  try {
    if (clientId) localStorage.setItem('google_client_id', clientId);
    else localStorage.removeItem('google_client_id');
    localStorage.setItem('google_calendar_id', calendarId);
    closeSettings();
    chatMessage('bot', '✅ Configuração salva. Recarregando o dashboard...');
    window.setTimeout(() => window.location.reload(), 400);
  } catch (error) {
    chatMessage('bot', `❌ Não foi possível salvar a configuração: ${error.message}`);
  }
}

function openEventModal(eventId = null) {
  const modal = document.getElementById('event-modal');
  const form = document.getElementById('event-form');
  if (!modal || !form) return;
  lastFocusedElement = document.activeElement;
  editingEventId = eventId;
  form.reset();
  const existing = eventId ? events.find(item => item.id === eventId) : null;
  populateVenueSelect(existing?.venue || '');
  const preview = document.getElementById('event-poster-preview');
  const saveButton = document.getElementById('btn-save-event');
  document.getElementById('event-modal-title').textContent = existing ? 'Editar evento' : 'Cadastrar evento';
  if (saveButton) saveButton.textContent = existing ? 'Salvar alterações' : 'Salvar evento';

  if (existing) {
    document.getElementById('event-source-link').value = existing.ticketLink || '';
    document.getElementById('event-title').value = existing.title || '';
    document.getElementById('event-type').value = existing.type || detectEventType(existing.title || '');
    document.getElementById('event-date').value = existing.date || '';
    document.getElementById('event-time').value = existing.times?.[0] || '';
    document.getElementById('event-genre').value = existing.genre || '';
    document.getElementById('event-venue').value = existing.venue || '';
    document.getElementById('event-ticket').value = existing.ticketLink || '';
    document.getElementById('event-description').value = existing.desc || existing.description || '';
    if (/^https?:\/\//i.test(existing.posterUrl || '')) {
      document.getElementById('event-poster-url').value = existing.posterUrl;
    }
    if (preview && existing.posterUrl) {
      preview.src = existing.posterUrl;
      preview.style.display = 'block';
    } else if (preview) {
      preview.style.display = 'none';
    }
  } else if (preview) {
    preview.style.display = 'none';
  }

  updateEventTypeFields();

  modal.classList.remove('hidden');
  document.getElementById('event-title')?.focus();
}

async function extractEventFromLink() {
  const sourceInput = document.getElementById('event-source-link');
  const button = document.getElementById('btn-extract-event');
  const status = document.getElementById('event-extraction-status');
  const url = sourceInput?.value.trim() || '';

  if (!/^https?:\/\//i.test(url)) {
    if (status) status.textContent = 'Cole um link completo começando com https://.';
    sourceInput?.focus();
    return;
  }

  if (typeof extractFromLinkEnhanced !== 'function') {
    if (status) status.textContent = 'O extrator de links não está disponível nesta página.';
    return;
  }

  if (button) {
    button.disabled = true;
    button.textContent = '⏳ Extraindo...';
  }
  if (status) status.textContent = 'Analisando o link...';

  try {
    const extracted = await extractFromLinkEnhanced(url);
    const title = extracted.title || '';
    const ticketLink = extracted.ticketLink || url;

    if (title) document.getElementById('event-title').value = title;
    if (extracted.date) document.getElementById('event-date').value = extracted.date;
    if (extracted.times?.[0]) document.getElementById('event-time').value = extracted.times[0];
    if (extracted.genre) document.getElementById('event-genre').value = extracted.genre;

    const extractedVenue = extracted.venue || '';
    if (extractedVenue) {
      populateVenueSelect(extractedVenue);
      document.getElementById('event-venue').value = extractedVenue;
    }

    document.getElementById('event-ticket').value = ticketLink;
    if (extracted.desc) document.getElementById('event-description').value = extracted.desc;

    const type = detectEventType(title);
    document.getElementById('event-type').value = type;
    updateEventTypeFields();

    try {
      const posterUrl = await discoverPoster({title, ticketLink});
      if (posterUrl) {
        document.getElementById('event-poster-url').value = posterUrl;
        previewPosterUrl({target: {value: posterUrl}});
      }
    } catch (posterError) {
      console.warn('Não foi possível descobrir o poster:', posterError.message);
    }

    if (status) status.textContent = '✅ Informações preenchidas. Revise antes de salvar.';
  } catch (error) {
    console.error('Erro ao extrair evento:', error);
    if (status) status.textContent = `❌ Não foi possível extrair: ${error.message}`;
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = '🔎 Extrair informações';
    }
  }
}

async function fetchSourceCandidates(url) {
  const proxies = [
    url => 'https://r.jina.ai/http://' + url.replace(/^https?:\/\//i, ''),
    url => 'https://api.allorigins.win/raw?url=' + encodeURIComponent(url),
    url => 'https://corsproxy.io/?' + encodeURIComponent(url),
    url => 'https://api.codetabs.com/v1/proxy?quest=' + encodeURIComponent(url),
    url => url
  ];
  const attempts = await Promise.allSettled(proxies.map(async makeUrl => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(makeUrl(url), {signal: controller.signal});
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.text();
    } finally {
      window.clearTimeout(timeout);
    }
  }));
  const successful = attempts
    .filter(result => result.status === 'fulfilled' && result.value.trim())
    .map(result => result.value);
  if (successful.length) return successful;
  const lastError = attempts.reverse().find(result => result.status === 'rejected')?.reason;
  throw lastError || new Error('Não foi possível acessar a fonte.');
}

async function fetchSourceText(url) {
  return (await fetchSourceCandidates(url))[0];
}

function parseJsonLd(document) {
  const nodes = [];
  document.querySelectorAll('script[type="application/ld+json"]').forEach(script => {
    try {
      const data = JSON.parse(script.textContent || 'null');
      const graph = Array.isArray(data) ? data : (data?.['@graph'] || [data]);
      nodes.push(...graph.filter(Boolean));
    } catch (error) {
      console.warn('JSON-LD inválido na fonte:', error.message);
    }
  });
  return nodes;
}

function renderEventSearchResults(items, sourceLabel, resultsId) {
  const results = document.getElementById(resultsId);
  if (!results) return;

  eventSearchResults = items;
  if (!items.length) {
    results.innerHTML = `<div class="event-extractor-status">Nenhum resultado encontrado em ${escapeHtml(sourceLabel)}.</div>`;
    results.classList.remove('hidden');
    return;
  }

  results.innerHTML = items.map((item, index) => {
    const poster = sanitizeImageUrl(item.poster);
    return `
    <button type="button" class="event-source-result ${poster ? 'has-poster' : ''}" data-event-source-index="${index}">
      ${poster ? `<img class="event-source-result-poster" src="${escapeHtml(poster)}" alt="Poster de ${escapeHtml(item.title || 'evento')}" loading="lazy">` : ''}
      <span>
        <span class="event-source-result-title">${escapeHtml(item.title || 'Sem título')}</span>
        <span class="event-source-result-meta">${escapeHtml([item.date, item.genre, item.venue].filter(Boolean).join(' · ') || sourceLabel)}</span>
      </span>
    </button>
  `;
  }).join('');
  results.classList.remove('hidden');

  results.querySelectorAll('[data-event-source-index]').forEach(button => {
    button.addEventListener('click', () => {
      const item = eventSearchResults[Number(button.dataset.eventSourceIndex)];
      if (item) void selectEventSearchResult(item);
    });
  });
}

function normalizeMovieReleaseDate(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  const iso = text.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const brazilian = text.match(/(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})/);
  if (brazilian) {
    return `${brazilian[3]}-${brazilian[2].padStart(2, '0')}-${brazilian[1].padStart(2, '0')}`;
  }
  return '';
}

function getMoviePosterFromDocument(document, pageUrl) {
  const image = document.querySelector('[data-testid="movie-poster-overlay"] img');
  const source = image?.getAttribute('src') || image?.getAttribute('data-src') ||
    image?.getAttribute('data-lazy-src') || image?.getAttribute('srcset')?.split(',')[0]?.trim().split(' ')[0] || '';
  const fallback = source || document.querySelector('meta[property="og:image"], meta[name="twitter:image"]')?.getAttribute('content') || '';
  if (!fallback) return '';
  try {
    return sanitizeImageUrl(new URL(fallback, pageUrl).href);
  } catch (error) {
    return sanitizeImageUrl(fallback);
  }
}

function getMovieReleaseDateFromDocument(document) {
  const movieNode = parseJsonLd(document).find(node => {
    const type = node?.['@type'];
    return type === 'Movie' || (Array.isArray(type) && type.includes('Movie'));
  });
  const structuredDate = movieNode?.releaseDate || movieNode?.premiereDate?.localDate ||
    movieNode?.premiereDate || movieNode?.datePublished || movieNode?.dateCreated || '';
  const structuredResult = normalizeMovieReleaseDate(structuredDate);
  if (structuredResult) return structuredResult;

  const releaseElement = document.querySelector(
    '[data-testid*="release"], [data-testid*="premiere"], [class*="release"], [class*="premiere"]'
  );
  const releaseText = releaseElement?.getAttribute('datetime') || releaseElement?.textContent || '';
  const elementResult = normalizeMovieReleaseDate(releaseText);
  if (elementResult) return elementResult;

  const bodyText = document.body?.textContent || '';
  const labeledDate = bodyText.match(/(?:data de lançamento|lançamento|estreia|nos cinemas)\s*:?\s*(\d{1,2}[/.\-]\d{1,2}[/.\-]\d{4}|\d{4}-\d{2}-\d{2})/i);
  return normalizeMovieReleaseDate(labeledDate?.[1] || '');
}

function normalizeSearchText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function getMoviePosterFromRawText(rawText, movieTitle, pageUrl) {
  const images = Array.from(rawText.matchAll(/!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/gi))
    .map(match => ({alt: match[1], url: match[2]}))
    .filter(image => /\/movie\//i.test(image.url));
  if (!images.length) return '';

  const titleWords = normalizeSearchText(movieTitle).split(' ').filter(word => word.length > 2);
  const matchingImage = images.find(image => {
    const alt = normalizeSearchText(image.alt);
    return !alt.includes('banner') && titleWords.filter(word => alt.includes(word)).length >= Math.min(2, titleWords.length);
  });
  const image = matchingImage || images.find(item => !normalizeSearchText(item.alt).includes('banner')) || images[0];
  try {
    return sanitizeImageUrl(new URL(image.url, pageUrl).href);
  } catch (error) {
    return sanitizeImageUrl(image.url);
  }
}

function getMovieReleaseDateFromRawText(rawText) {
  const releaseMatch = rawText.match(/(?:ESTREIA|LAN[CÇ]AMENTO)\s+(\d{1,2}[/.\-]\d{1,2}(?:[/.\-]\d{4})?)/i);
  if (!releaseMatch) return '';
  const date = releaseMatch[1].includes('/') || releaseMatch[1].includes('.') || releaseMatch[1].includes('-')
    ? releaseMatch[1]
    : '';
  const withYear = /\d{4}$/.test(date) ? date : `${date}/${new Date().getFullYear()}`;
  return normalizeMovieReleaseDate(withYear);
}

async function fetchMovieDetails(movieUrl, movieTitle = '') {
  if (!/^https?:\/\/.*ingresso\.com\/filme\//i.test(movieUrl || '')) return {};
  const sources = await fetchSourceCandidates(movieUrl);
  for (const html of sources) {
    const document = new DOMParser().parseFromString(html, 'text/html');
    const poster = getMoviePosterFromDocument(document, movieUrl) || getMoviePosterFromRawText(html, movieTitle, movieUrl);
    const releaseDate = getMovieReleaseDateFromDocument(document) || getMovieReleaseDateFromRawText(html);
    const movieNode = parseJsonLd(document).find(node => {
      const type = node?.['@type'];
      return type === 'Movie' || (Array.isArray(type) && type.includes('Movie'));
    });
    const genre = Array.isArray(movieNode?.genre)
      ? movieNode.genre.join(', ')
      : String(movieNode?.genre || '').trim();
    if (poster || releaseDate || genre) return {poster, date: releaseDate, genre};
  }
  return {};
}

async function selectEventSearchResult(item) {
  closeSearchModal('movie-search-modal');
  closeSearchModal('sesc-search-modal');
  openEventModal();
  document.getElementById('event-title').value = item.title || '';
  document.getElementById('event-date').value = /^\d{4}-\d{2}-\d{2}$/.test(item.date || '') ? item.date : '';
  document.getElementById('event-time').value = item.time || '';
  document.getElementById('event-type').value = item.type || 'show';
  document.getElementById('event-genre').value = item.genre || '';
  updateEventTypeFields();

  if (item.type !== 'movie' && item.venue) {
    populateVenueSelect(item.venue);
    document.getElementById('event-venue').value = item.venue;
  } else {
    document.getElementById('event-venue').value = '';
  }

  document.getElementById('event-ticket').value = item.ticketLink || item.sourceUrl || '';
  document.getElementById('event-source-link').value = item.sourceUrl || item.ticketLink || '';
  document.getElementById('event-description').value = item.description || '';
  if (item.poster) {
    document.getElementById('event-poster-url').value = item.poster;
    previewPosterUrl({target: {value: item.poster}});
  }

  const status = document.getElementById('event-extraction-status');
  if (item.type === 'movie' && item.ticketLink) {
    if (status) status.textContent = '⏳ Buscando data de lançamento e poster na página do filme...';
    try {
      const details = await fetchMovieDetails(item.ticketLink, item.title);
      if (details.date) document.getElementById('event-date').value = details.date;
      if (details.genre) document.getElementById('event-genre').value = details.genre;
      if (details.poster) {
        document.getElementById('event-poster-url').value = details.poster;
        previewPosterUrl({target: {value: details.poster}});
      }
    } catch (error) {
      console.warn('Não foi possível carregar os detalhes do filme:', error.message);
    }
  }
  if (status) status.textContent = '✅ Resultado selecionado. Revise os dados antes de salvar.';
}

function openMovieSearchModal() {
  lastFocusedElement = document.activeElement;
  document.getElementById('movie-search-modal')?.classList.remove('hidden');
  void searchMoviesForEvent();
}

function openSescSearchModal() {
  lastFocusedElement = document.activeElement;
  document.getElementById('sesc-search-modal')?.classList.remove('hidden');
  void searchSescForEvent();
}

function closeSearchModal(modalId) {
  document.getElementById(modalId)?.classList.add('hidden');
  lastFocusedElement?.focus?.();
  lastFocusedElement = null;
}

async function searchMoviesForEvent() {
  const results = document.getElementById('movie-search-results');
  const status = document.getElementById('movie-search-status');
  if (status) status.textContent = '🎬 Buscando filmes no Ingresso.com...';
  if (results) {
    results.classList.remove('hidden');
    results.innerHTML = '<div class="event-extractor-status">Baixando lista de filmes...</div>';
  }

  try {
    const sources = await fetchSourceCandidates(INGRESSO_MOVIES_URL);
    const movies = [];
    const movieKeys = new Set();
    const addMovie = movie => {
      const key = String(movie.title || '').trim().toLowerCase();
      if (!key || movieKeys.has(key)) return;
      movieKeys.add(key);
      movies.push(movie);
    };

    for (const html of sources) {
      const sourceDocument = new DOMParser().parseFromString(html, 'text/html');
      parseJsonLd(sourceDocument).forEach(node => {
        const nodeType = node['@type'];
        const isItemList = nodeType === 'ItemList' || (Array.isArray(nodeType) && nodeType.includes('ItemList'));
        if (!isItemList || !Array.isArray(node.itemListElement)) return;
        node.itemListElement.forEach(listItem => {
          const movie = listItem?.item;
          const movieType = movie?.['@type'];
          const isMovie = movieType === 'Movie' || (Array.isArray(movieType) && movieType.includes('Movie'));
          if (!movie || !isMovie || !movie.name) return;
          const movieImage = Array.isArray(movie.image)
            ? movie.image[0]
            : movie.image;
          const poster = typeof movieImage === 'object'
            ? movieImage?.url || movieImage?.contentUrl || ''
            : String(movieImage || '');
          const slug = String(poster).match(/\/movie\/([^/]+)\//)?.[1];
          const genre = Array.isArray(movie.genre)
            ? movie.genre.join(', ')
            : String(movie.genre || movie.genres || '').trim();
          const movieDateValue = movie.premiereDate?.localDate || movie.premiereDate || movie.releaseDate || movie.datePublished || movie.dateCreated || '';
          const movieDate = String(movieDateValue).slice(0, 10);
          const movieUrl = movie.url || movie.mainEntityOfPage?.['@id'] || INGRESSO_MOVIES_URL;
          addMovie({
            type: 'movie',
            title: movie.name.substring(0, 200),
            date: /^\d{4}-\d{2}-\d{2}$/.test(movieDate) ? movieDate : '',
            genre,
            ticketLink: slug ? `https://www.ingresso.com/filme/${slug}` : movieUrl,
            sourceUrl: movieUrl,
            poster
          });
        });
      });

      if (!movies.length) {
        sourceDocument.querySelectorAll('[data-testid="event-item"]').forEach(item => {
          const titleElement = item.querySelector('h1, h2, h3, h4, a[title], [class*="title"], [class*="name"]');
          const title = titleElement?.getAttribute('title') || titleElement?.textContent.trim() || '';
          const link = item.querySelector('a')?.href || INGRESSO_MOVIES_URL;
          const poster = item.querySelector('img')?.src || item.querySelector('img')?.dataset.src || '';
          if (title) addMovie({type: 'movie', title: title.substring(0, 200), ticketLink: link, sourceUrl: INGRESSO_MOVIES_URL, poster});
        });
      }

      sourceDocument.querySelectorAll('a[href*="/filme/"]').forEach(link => {
        const title = link.getAttribute('title') || link.textContent.trim();
        const href = link.href || '';
        if (title && title.length > 2) {
          const poster = link.querySelector('img')?.src || link.querySelector('img')?.dataset.src || '';
          addMovie({type: 'movie', title: title.substring(0, 200), ticketLink: href, sourceUrl: href, poster});
        }
      });

      for (const match of html.matchAll(/(?:https?:\/\/www\.ingresso\.com)?\/filme\/([a-z0-9][a-z0-9-]+)/gi)) {
        const slug = match[1];
        const title = slug.replace(/-/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase());
        addMovie({
          type: 'movie',
          title,
          ticketLink: `https://www.ingresso.com/filme/${slug}`,
          sourceUrl: INGRESSO_MOVIES_URL
        });
      }
      if (movies.length) break;
    }

    renderEventSearchResults(movies, 'Ingresso.com', 'movie-search-results');
    if (status) status.textContent = movies.length
      ? `🎬 ${movies.length} filme${movies.length === 1 ? '' : 's'} encontrado${movies.length === 1 ? '' : 's'}.`
      : 'Nenhum filme encontrado na página.';
  } catch (error) {
    if (status) status.textContent = `❌ Erro ao buscar filmes: ${error.message}`;
    if (results) results.classList.add('hidden');
  }
}

async function searchSescForEvent() {
  const results = document.getElementById('sesc-search-results');
  const status = document.getElementById('sesc-search-status');
  if (status) status.textContent = '🎭 Buscando shows no Sesc...';
  if (results) {
    results.classList.remove('hidden');
    results.innerHTML = '<div class="event-extractor-status">Baixando programação do Sesc...</div>';
  }

  try {
    const sources = await fetchSourceCandidates(SESC_SHOWS_API_URL);
    let payload = null;
    for (const text of sources) {
      try {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed.atividade)) {
          payload = parsed;
          break;
        }
      } catch (error) {
        console.warn('Resposta não JSON do Sesc:', error.message);
      }
    }
    if (!payload) throw new Error('A programação do Sesc não retornou dados válidos.');
    const shows = (payload.atividade || []).map(item => {
      const unit = item.unidade?.[0];
      return {
        type: 'show',
        title: String(item.titulo || '').substring(0, 200),
        date: String(item.dataPrimeiraSessao || '').match(/^\d{4}-\d{2}-\d{2}/)?.[0] || '',
        venue: unit ? `Sesc ${unit.name}` : '',
        ticketLink: item.link ? `https://www.sescsp.org.br${item.link}` : 'https://www.sescsp.org.br/tipos-linguagens/shows-espetaculos-e-performances/',
        sourceUrl: 'https://www.sescsp.org.br/tipos-linguagens/shows-espetaculos-e-performances/',
        poster: item.imagem || ''
      };
    }).filter(item => item.title);

    renderEventSearchResults(shows, 'Sesc São Paulo', 'sesc-search-results');
    if (status) status.textContent = shows.length
      ? `🎭 ${shows.length} show${shows.length === 1 ? '' : 's'} encontrado${shows.length === 1 ? '' : 's'}.`
      : 'Nenhum show encontrado na programação do Sesc.';
  } catch (error) {
    if (status) status.textContent = `❌ Erro ao buscar shows: ${error.message}`;
    if (results) results.classList.add('hidden');
  }
}

function updateEventTypeFields() {
  const type = document.getElementById('event-type')?.value;
  document.getElementById('event-venue-field')?.classList.toggle('hidden', type === 'movie');
  document.getElementById('event-genre-field')?.classList.toggle('hidden', type !== 'movie');
}

function closeEventModal() {
  document.getElementById('event-modal')?.classList.add('hidden');
  editingEventId = null;
  lastFocusedElement?.focus?.();
  lastFocusedElement = null;
}

function previewPosterUrl(event) {
  const url = sanitizeImageUrl(event.target.value);
  const preview = document.getElementById('event-poster-preview');
  if (!preview) return;
  preview.src = url;
  preview.style.display = url ? 'block' : 'none';
}

function previewPosterFile(event) {
  const file = event.target.files?.[0];
  const preview = document.getElementById('event-poster-preview');
  if (!file || !preview || !file.type.startsWith('image/')) return;
  preview.src = URL.createObjectURL(file);
  preview.style.display = 'block';
}

function readImageFile(file) {
  if (!file) return Promise.resolve('');
  if (!file.type.startsWith('image/')) throw new Error('Selecione um arquivo de imagem.');
  if (file.size > 3 * 1024 * 1024) throw new Error('O poster deve ter no máximo 3 MB.');

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(sanitizeImageUrl(reader.result));
    reader.onerror = () => reject(new Error('Não foi possível ler o poster.'));
    reader.readAsDataURL(file);
  });
}

async function saveManualEvent(event) {
  event.preventDefault();
  if (!accessToken) {
    chatMessage('bot', '🔐 Faça login no Google antes de salvar alterações.');
    return;
  }

  const file = document.getElementById('event-poster-file')?.files?.[0];
  const posterInput = document.getElementById('event-poster-url')?.value.trim() || '';

  try {
    const existing = editingEventId ? events.find(item => item.id === editingEventId) : null;
    const posterUrl = file
      ? await readImageFile(file)
      : sanitizeImageUrl(posterInput) || existing?.posterUrl || '';
    if (posterInput && !file && !posterUrl) {
      throw new Error('A URL do poster deve começar com http:// ou https://.');
    }

    const updatedEvent = normalizeEvent({
      ...existing,
      id: existing?.id || `manual-${Date.now()}`,
      title: document.getElementById('event-title').value.trim(),
      date: document.getElementById('event-date').value,
      times: [document.getElementById('event-time').value || '19:00'],
      venue: document.getElementById('event-type').value === 'movie'
        ? ''
        : document.getElementById('event-venue').value.trim(),
      ticketLink: document.getElementById('event-ticket').value.trim(),
      genre: document.getElementById('event-type').value === 'movie'
        ? document.getElementById('event-genre').value.trim()
        : '',
      posterUrl,
      desc: document.getElementById('event-description').value.trim(),
      type: document.getElementById('event-type').value,
      platform: 'manual'
    });

    const remoteEvent = existing
      ? await updateCalendarEvent(updatedEvent)
      : await createCalendarEvent(updatedEvent);
    updatedEvent.calendarEventId = remoteEvent.id;

    if (existing) Object.assign(existing, updatedEvent);
    else events.unshift(updatedEvent);
    if (!saveEvents()) return;
    extractArtists();
    renderDashboard();
    closeEventModal();
    chatMessage('bot', existing ? '✅ Evento atualizado!' : '✅ Evento cadastrado com poster!');
  } catch (error) {
    chatMessage('bot', `❌ ${error.message}`);
  }
}

function switchTab(tabName) {
  currentTab = tabName;
  
  // Update buttons
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.tab === tabName);
    tab.setAttribute('aria-selected', tab.dataset.tab === tabName ? 'true' : 'false');
  });
  
  // Hide all content
  ['home-tab', 'venues-tab', 'artists-tab'].forEach(id => {
    document.getElementById(id)?.classList.add('hidden');
  });
  
  // Show selected content
  const tab = document.getElementById(`${tabName}-tab`);
  if (tab) {
    tab.classList.remove('hidden');
    
    // Render specific tab content
    if (tabName === 'venues') renderVenues();
    if (tabName === 'artists') renderArtists();
  }
}

// ── RENDERING ──
function renderDashboard() {
  renderStats();
  renderEvents();
  renderVenues();
  renderArtists();
}

function renderStats() {
  const statEls = {
    events: document.getElementById('stat-events'),
    venues: document.getElementById('stat-venues'),
    artists: document.getElementById('stat-artists'),
    next: document.getElementById('stat-next'),
    pending: document.getElementById('stat-pending'),
  };
  
  if (statEls.events) statEls.events.textContent = events.length;
  if (statEls.venues) statEls.venues.textContent = venues.length;
  if (statEls.artists) statEls.artists.textContent = Object.keys(artists).length;
  if (statEls.pending) statEls.pending.textContent = events.filter(event => !event.calendarEventId).length;
  
  if (statEls.next) {
    const nextEvent = getNextEvent();
    if (nextEvent) {
      const date = new Date(nextEvent.date);
      statEls.next.textContent = date.toLocaleDateString('pt-BR', { 
        month: 'short', 
        day: 'numeric' 
      });
    } else {
      statEls.next.textContent = '—';
    }
  }
}

function getNextEvent() {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return events
    .filter(ev => new Date(ev.date) >= now)
    .sort((a, b) => new Date(a.date) - new Date(b.date))[0];
}

function renderEvents() {
  const grid = document.getElementById('events-grid');
  if (!grid) return;
  
  const filtered = getFilteredEvents();
  
  if (filtered.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 60px 20px;">
        <div style="font-size: 48px; margin-bottom: 16px;">📅</div>
        <div style="color: var(--sage); font-size: 16px;">
          ${events.length === 0 ? 'Nenhum evento cadastrado' : 'Nenhum evento encontrado com os filtros aplicados'}
        </div>
      </div>
    `;
    return;
  }
  
  grid.innerHTML = '';
  filtered.forEach(ev => {
    grid.appendChild(createEventCard(ev));
  });
}

function createEventCard(ev) {
  const card = document.createElement('div');
  const isMovie = ev.type === 'movie';
  card.className = `event-card ${isMovie ? 'event-card-movie' : 'event-card-show'}`;
  
  const times = Array.isArray(ev.times) ? ev.times : ['19:00'];
  const date = formatDate(ev.date);
  const posterUrl = sanitizeImageUrl(ev.posterUrl);
  const venue = getEventVenueName(ev);
  
  card.innerHTML = `
    <div class="event-poster-wrap">
      ${posterUrl ? '<img class="event-poster" alt="Poster do evento">' : ''}
      <div class="event-poster-placeholder" ${posterUrl ? 'style="display:none"' : ''}>🎵</div>
    </div>
    <div class="event-card-header">
      <div class="event-title">${escapeHtml(ev.title || 'Sem título')}</div>
      <span class="event-date">${date}</span>
    </div>
    <div class="event-card-body">
      ${!isMovie ? `
        <div class="event-row">
          <span class="event-label">📍 Local</span>
          <span class="event-value">${escapeHtml(venue)}</span>
        </div>
      ` : ''}
      ${isMovie && ev.genre ? `
        <div class="event-row">
          <span class="event-label">🏷️ Gênero</span>
          <span class="event-value">${escapeHtml(ev.genre)}</span>
        </div>
      ` : ''}
      <div class="event-row">
        <span class="event-label">🕐 Horário</span>
        <div class="time-slots">
          ${times.map(t => `<span class="time-slot">${escapeHtml(t)}</span>`).join('')}
        </div>
      </div>
      ${ev.ticketLink ? `
        <div class="event-row">
          <span class="event-label">🎫 Ingressos</span>
          <span class="event-value">
            <a href="${escapeHtml(ev.ticketLink)}" target="_blank" rel="noopener" style="color: var(--bl);">
              Ver ingressos
            </a>
          </span>
        </div>
      ` : ''}
      <div class="event-row event-sync-row">
        <span class="event-label">☁️ Agenda</span>
        <span class="event-value event-sync-status ${ev.calendarEventId ? 'synced' : 'pending'}">
          ${ev.calendarEventId ? 'Sincronizado' : 'Pendente'}
        </span>
      </div>
    </div>
    <div class="event-card-footer">
      <button class="btn-small edit-action">✏️ Editar</button>
      ${!ev.calendarEventId ? '<button class="btn-small sync-action">☁️ Sincronizar</button>' : ''}
      <button class="btn-small delete-action">🗑️ Deletar</button>
    </div>
  `;

  if (posterUrl) {
    const poster = card.querySelector('.event-poster');
    poster.src = posterUrl;
    poster.addEventListener('error', () => {
      poster.remove();
      card.querySelector('.event-poster-placeholder').style.display = 'flex';
    }, {once: true});
  }

  card.querySelector('.edit-action')?.addEventListener('click', () => openEventModal(ev.id));
  card.querySelector('.sync-action')?.addEventListener('click', () => syncEventToGoogle(ev.id));
  card.querySelector('.delete-action')?.addEventListener('click', () => deleteEvent(ev.id));
  
  return card;
}

function getEventVenueName(event) {
  const directName = String(event.venue || event.venue_name || '').trim();
  if (directName && directName !== 'Local não especificado') {
    const addressMatch = venues.find(venue =>
      String(venue.addr || '').toLowerCase() === directName.toLowerCase()
    );
    return addressMatch?.name || directName;
  }

  const address = String(event.venue_addr || event.location || '').trim().toLowerCase();
  if (address) {
    const addressMatch = venues.find(venue => {
      const knownAddress = String(venue.addr || '').toLowerCase();
      return knownAddress && (address === knownAddress || address.includes(knownAddress) || knownAddress.includes(address));
    });
    if (addressMatch) return addressMatch.name;
  }

  return 'Local não informado';
}

function saveVenue(event) {
  event.preventDefault();
  const nameInput = document.getElementById('venue-name');
  const addressInput = document.getElementById('venue-address');
  const name = nameInput?.value.trim() || '';
  const addr = addressInput?.value.trim() || '';

  if (!name || !addr) {
    chatMessage('bot', '❌ Informe o nome e o endereço da casa de show.');
    return;
  }

  if (venues.some(venue => String(venue.name || '').trim().toLowerCase() === name.toLowerCase())) {
    chatMessage('bot', '⚠️ Essa casa de show já está cadastrada.');
    nameInput?.focus();
    return;
  }

  venues.unshift({name, addr});
  try {
    localStorage.setItem('eventbot_venues', JSON.stringify(venues));
    populateVenueSelect();
    renderVenues();
    document.getElementById('venue-form')?.reset();
    chatMessage('bot', `✅ Local "${name}" cadastrado com sucesso.`);
  } catch (error) {
    venues.shift();
    chatMessage('bot', `❌ Não foi possível salvar o local: ${error.message}`);
  }
}

function renderVenues() {
  const grid = document.getElementById('venues-grid');
  if (!grid) return;
  
  grid.innerHTML = '';
  venues.forEach(venue => {
    const card = document.createElement('div');
    card.className = 'venue-card';
    card.innerHTML = `
      <div class="venue-name">${escapeHtml(venue.name)}</div>
      <div class="venue-address">📍 ${escapeHtml(venue.addr)}</div>
    `;
    grid.appendChild(card);
  });
}

function renderArtists() {
  const grid = document.getElementById('artists-grid');
  if (!grid) return;
  
  const sorted = Object.entries(artists).sort((a, b) => b[1] - a[1]);
  
  if (sorted.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 60px 20px;">
        <div style="font-size: 48px; margin-bottom: 16px;">🎤</div>
        <div style="color: var(--sage); font-size: 16px;">Nenhum artista encontrado</div>
      </div>
    `;
    return;
  }
  
  grid.innerHTML = '';
  sorted.forEach(([name, count]) => {
    const card = document.createElement('div');
    card.className = 'artist-card';
    card.innerHTML = `
      <div class="artist-icon">🎤</div>
      <div class="artist-name">${escapeHtml(name)}</div>
      <div class="artist-count">${count} ${count === 1 ? 'evento' : 'eventos'}</div>
    `;
    grid.appendChild(card);
  });
}

// ── EVENT ACTIONS ──
async function deleteEvent(eventId) {
  if (!confirm('Tem certeza que deseja deletar este evento?')) return;

  const event = events.find(item => (item.id || item.date) === eventId);
  if (!event) return;
  if (!accessToken) {
    chatMessage('bot', '🔐 Faça login no Google antes de excluir eventos.');
    return;
  }

  try {
    await deleteCalendarEvent(event);
    events = events.filter(item => item !== event);
    saveEvents();
    extractArtists();
    renderDashboard();
    chatMessage('bot', '✅ Evento excluído da plataforma e do Google Calendar.');
  } catch (error) {
    console.error('Erro ao excluir evento:', error);
    chatMessage('bot', `❌ O evento não foi excluído do Google Calendar: ${error.message}`);
  }
}

async function syncEventToGoogle(eventId) {
  if (!accessToken) {
    chatMessage('bot', '🔐 Faça login no Google antes de sincronizar eventos.');
    return;
  }

  const event = events.find(item => item.id === eventId);
  if (!event) return;

  try {
    const existingRemote = await findCalendarEvent(event);
    const eventToSync = existingRemote
      ? {...event, calendarEventId: existingRemote.id}
      : event;
    const remote = existingRemote
      ? await updateCalendarEvent(eventToSync)
      : await createCalendarEvent(eventToSync);

    event.calendarEventId = remote.id;
    saveEvents();
    renderDashboard();
    chatMessage('bot', `✅ “${event.title}” sincronizado com o Google Calendar.`);
  } catch (error) {
    console.error('Erro ao sincronizar evento:', error);
    chatMessage('bot', `❌ Não foi possível sincronizar “${event.title}”: ${error.message}`);
  }
}

// ── CHATBOT ──
function setupChatbot() {
  const input = document.getElementById('chat-input');
  const sendBtn = document.getElementById('btn-send');
  const chatbot = document.getElementById('chatbot');
  const chatHeader = document.getElementById('chat-header');
  const resizeHandle = document.getElementById('resize-handle');
  
  if (input) {
    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendChat();
      }
    });
  }
  
  sendBtn?.addEventListener('click', sendChat);
  
  // Drag functionality
  if (chatHeader && chatbot) {
    chatHeader.style.cursor = 'move';
    
    chatHeader.addEventListener('mousedown', (e) => {
      if (e.target.closest('#btn-chat-close')) return;
      
      isDragging = true;
      const rect = chatbot.getBoundingClientRect();
      dragStartX = e.clientX - rect.left;
      dragStartY = e.clientY - rect.top;
      chatbot.style.transition = 'none';
    });
  }
  
  // Resize functionality
  if (resizeHandle && chatbot) {
    resizeHandle.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      isResizing = true;
      const rect = chatbot.getBoundingClientRect();
      resizeStartWidth = rect.width;
      resizeStartHeight = rect.height;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      chatbot.style.transition = 'none';
    });
  }
  
  // Global mouse handlers
  document.addEventListener('mousemove', (e) => {
    if (isDragging && chatbot) {
      const x = e.clientX - dragStartX;
      const y = e.clientY - dragStartY;
      
      chatbot.style.right = 'auto';
      chatbot.style.bottom = 'auto';
      chatbot.style.left = `${Math.max(0, Math.min(x, window.innerWidth - chatbot.offsetWidth))}px`;
      chatbot.style.top = `${Math.max(0, Math.min(y, window.innerHeight - chatbot.offsetHeight))}px`;
    }
    
    if (isResizing && chatbot) {
      const newWidth = Math.max(300, resizeStartWidth + (e.clientX - dragStartX));
      const newHeight = Math.max(400, resizeStartHeight + (e.clientY - dragStartY));
      
      chatbot.style.width = `${newWidth}px`;
      chatbot.style.height = `${newHeight}px`;
    }
  });
  
  document.addEventListener('mouseup', () => {
    if (isDragging || isResizing) {
      chatbot.style.transition = '';
    }
    isDragging = false;
    isResizing = false;
  });
  
  // Close button
  document.getElementById('btn-chat-close')?.addEventListener('click', () => {
    if (chatbot) chatbot.classList.add('is-closed');
    document.getElementById('btn-chat-toggle')?.classList.remove('hidden');
  });
}

function toggleChatbot() {
  const chatbot = document.getElementById('chatbot');
  const toggle = document.getElementById('btn-chat-toggle');
  if (!chatbot) return;
  chatbot.classList.remove('is-closed');
  toggle?.classList.add('hidden');
  document.getElementById('chat-input')?.focus();
}

function sendChat() {
  const input = document.getElementById('chat-input');
  const msg = input?.value?.trim();
  if (!msg) return;
  
  chatMessage('user', msg);
  input.value = '';
  
  setTimeout(() => handleChatCommand(msg), 300);
}

function handleChatCommand(msg) {
  const lower = msg.toLowerCase();
  
  if (lower.includes('ajuda') || lower.includes('help')) {
    chatMessage('bot', `💡 Comandos disponíveis:
• "login" - Conectar Google Calendar
• "sync" - Sincronizar eventos
• "eventos" - Ver estatísticas
• "locais" - Ver locais cadastrados
• "artistas" - Ver artistas`);
  } else if (lower.includes('login') || lower.includes('conectar')) {
    chatMessage('bot', '🔐 Clique no botão "Login Google" no topo da página');
  } else if (lower.includes('sync') || lower.includes('sincronizar')) {
    if (accessToken) {
      syncCalendarEvents();
    } else {
      chatMessage('bot', '⚠️ Faça login primeiro');
    }
  } else if (lower.includes('eventos')) {
    chatMessage('bot', `📊 Total: ${events.length} eventos`);
  } else if (lower.includes('locais')) {
    chatMessage('bot', `🗺️ Total: ${venues.length} locais cadastrados`);
  } else if (lower.includes('artistas')) {
    chatMessage('bot', `🎤 Total: ${Object.keys(artists).length} artistas`);
  } else {
    chatMessage('bot', 'Digite "ajuda" para ver os comandos disponíveis');
  }
}

function chatMessage(role, text) {
  const container = document.getElementById('chat-messages');
  if (!container) return;
  
  const msgEl = document.createElement('div');
  msgEl.className = `chat-message ${role}`;
  
  const avatar = role === 'bot' ? '🤖' : '👤';
  msgEl.innerHTML = `
    <div class="chat-avatar">${avatar}</div>
    <div class="chat-bubble">${escapeHtml(text).replace(/\n/g, '<br>')}</div>
  `;
  
  container.appendChild(msgEl);
  container.scrollTop = container.scrollHeight;
}

// ── UTILITIES ──
function formatDate(dateStr) {
  try {
    const date = new Date(dateStr + 'T00:00:00');
    if (Number.isNaN(date.getTime())) return dateStr || 'Data não informada';
    return date.toLocaleDateString('pt-BR', { 
      weekday: 'short',
      day: '2-digit',
      month: 'short'
    });
  } catch (e) {
    return dateStr || 'Data não informada';
  }
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ── EXPORTS ──
window.deleteEvent = deleteEvent;
window.syncEventToGoogle = syncEventToGoogle;
window.handleLoginClick = handleLoginClick;
window.openEventModal = openEventModal;
window.toggleTheme = toggleTheme;
window.applyFilter = applyFilter;
window.resetFilters = resetFilters;
