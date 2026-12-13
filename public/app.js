/* SemSite — front-end sem framework */
(() => {
  'use strict';

  /* ------------------------------------------------------------ utils */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const UF = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];

  const CATEGORIES = [
    { id: 'all', label: 'Tudo' },
    { id: 'restaurants', label: 'Restaurantes' },
    { id: 'cafes', label: 'Cafeterias' },
    { id: 'bars', label: 'Bares' },
    { id: 'fast_food', label: 'Fast food' },
    { id: 'markets', label: 'Mercados' },
    { id: 'barbers', label: 'Barbearias' },
    { id: 'clinics', label: 'Clínicas' },
    { id: 'dentists', label: 'Dentistas' },
    { id: 'pharmacies', label: 'Farmácias' },
    { id: 'workshops', label: 'Oficinas' },
    { id: 'vehicles', label: 'Veículos' },
    { id: 'stores', label: 'Lojas' },
    { id: 'gyms', label: 'Academias' },
    { id: 'real_estate', label: 'Imobiliárias' },
    { id: 'bakeries', label: 'Padarias' },
    { id: 'pet_shops', label: 'Pet shops' },
    { id: 'accountants', label: 'Contabilidades' },
    { id: 'lawyers', label: 'Advocacia' },
    { id: 'finance', label: 'Finanças' },
    { id: 'trades', label: 'Prestadores' },
    { id: 'education', label: 'Escolas' },
    { id: 'hotels', label: 'Hotéis' },
    { id: 'leisure', label: 'Lazer' },
    { id: 'spas', label: 'Spa' },
    { id: 'print', label: 'Gráficas' },
    { id: 'funeral', label: 'Funerárias' },
    { id: 'rentals', label: 'Locadoras' },
    { id: 'services', label: 'Serviços' },
  ];

  const STAGES = [
    { id: 'novo', label: 'Novo' },
    { id: 'contatado', label: 'Contatado' },
    { id: 'proposta', label: 'Proposta' },
    { id: 'fechado', label: 'Cliente' },
    { id: 'perdido', label: 'Perdido' },
  ];

  const ICONS = {
    pin: '<path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/>',
    scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><circle cx="12" cy="12" r="3.2"/>',
    slash: '<circle cx="12" cy="12" r="9"/><path d="m6 18 12-12"/>',
    phone: '<path d="M6.5 3h3l1.5 4-2 1.5a12 12 0 0 0 5.5 5.5L16 12l4 1.5v3A2.5 2.5 0 0 1 17.5 19C10.6 18.4 5.6 13.4 5 6.5A2.5 2.5 0 0 1 6.5 3Z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6 8.5-6"/>',
    instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle cx="12" cy="12" r="3.6"/><circle cx="17" cy="7" r=".9" fill="currentColor" stroke="none"/>',
    facebook: '<path d="M14.5 8.5H17V5h-2.5A4.5 4.5 0 0 0 10 9.5V12H7.5v3.5H10V21h3.5v-5.5H16l.6-3.5h-3.1V9.6c0-.7.4-1.1 1-1.1Z"/>',
    whatsapp: '<path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4.2A8 8 0 1 1 20 11.5Z"/><path d="M8.6 8.4c.3-.7.6-.7.9-.7h.7c.2 0 .5 0 .7.5l.8 1.8c.1.3 0 .5-.1.7l-.5.6c-.2.2-.3.4-.1.7a6 6 0 0 0 2.7 2.3c.3.1.5.1.7-.1l.6-.7c.2-.2.4-.2.6-.1l1.7.8c.4.2.5.3.5.5 0 .3-.1 1-.6 1.5-.5.6-1.3.9-2 .9-1 0-2.6-.5-4.3-2-1.4-1.2-2.4-2.8-2.6-3.7-.3-1 0-1.9.4-2.3Z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3.5 12h17M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    map: '<path d="M9 4 3.5 6.5v13L9 17l6 2.5 5.5-2.5v-13L15 6.5 9 4Z"/><path d="M9 4v13M15 6.5v13"/>',
    external: '<path d="M14 4h6v6M20 4l-8.5 8.5M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',
    check: '<path d="m4.5 12.5 5 5 10-11"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    download: '<path d="M12 3v12m0 0 4.5-4.5M12 15l-4.5-4.5M4 20h16"/>',
    trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l.8 12a1.5 1.5 0 0 0 1.5 1.4h6.4a1.5 1.5 0 0 0 1.5-1.4L17.5 7"/><path d="M10 11v5M14 11v5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.2 2"/>',
    star: '<path d="m12 3.8 2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8L12 3.8Z"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    alert: '<path d="M12 3.5 21 19H3L12 3.5Z"/><path d="M12 9.5v4.2M12 16.6v.1"/>',
    building: '<path d="M4 21V6.5L12 3l8 3.5V21"/><path d="M9 21v-5h6v5M8 8.5h1M12 8.5h1M16 8.5h1M8 12h1M12 12h1M16 12h1"/>',
  };

  function icon(name, cls = '') {
    const path = ICONS[name] || '';
    return `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  }

  function paintIcons(root = document) {
    $$('[data-icon]', root).forEach((el) => {
      if (el.dataset.painted === '1') return;
      el.innerHTML = icon(el.dataset.icon);
      el.dataset.painted = '1';
    });
  }

  const esc = (value) => String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const norm = (value) => String(value ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  const fmt = new Intl.NumberFormat('pt-BR');

  function digits(value) { return String(value || '').replace(/\D/g, ''); }

  function waNumber(phone) {
    let d = digits(phone);
    if (!d) return '';
    if (!d.startsWith('55') && d.length >= 10) d = '55' + d;
    return d;
  }

  function relativeTime(ts) {
    const diff = Math.max(0, Date.now() - ts);
    const min = Math.round(diff / 60000);
    if (min < 1) return 'agora';
    if (min < 60) return `há ${min} min`;
    const hours = Math.round(min / 60);
    if (hours < 24) return `há ${hours} h`;
    const days = Math.round(hours / 24);
    if (days === 1) return 'ontem';
    if (days < 30) return `há ${days} dias`;
    return new Date(ts).toLocaleDateString('pt-BR');
  }

  function readStore(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  }

  function writeStore(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage cheio */ }
  }

  /* ------------------------------------------------------------ estado */
  const state = {
    page: 'radar',
    category: 'all',
    source: 'osm',
    results: [],
    job: null,
    jobId: null,
    running: false,
    startAt: 0,
    ticker: null,
    poller: null,
    pollAbort: null,
    lastCount: -1,
    filters: { text: '', noSite: true, phone: false, social: false, email: false },
    sort: 'score',
    selected: new Set(),
    drawerItem: null,
    drawerReturnFocus: null,
    saved: readStore('ss:saved:v1', []),
    history: readStore('ss:history:v1', []),
    savedStage: 'all',
  };
  const prefs = readStore('ss:prefs:v1', {});

  /* ------------------------------------------------------------ navegação */
  const pages = ['radar', 'salvos', 'historico', 'ajuda'];

  function route() {
    const raw = (location.hash || '#/radar').replace(/^#\/?/, '');
    const page = pages.includes(raw.split('?')[0]) ? raw.split('?')[0] : 'radar';
    state.page = page;
    pages.forEach((name) => { $(`#page-${name}`).hidden = name !== page; });
    $$('[data-nav]').forEach((a) => {
      const active = a.dataset.nav === page;
      a.classList.toggle('is-active', active);
      if (active) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    document.title = page === 'radar'
      ? 'SemSite — radar de negócios sem site'
      : `SemSite — ${page === 'salvos' ? 'leads salvos' : page === 'historico' ? 'histórico' : 'como funciona'}`;
    if (page === 'salvos') renderSaved();
    if (page === 'historico') renderHistory();
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  /* ------------------------------------------------------------ fórmula */
  const STATUS = {
    none: { label: 'Sem site', cls: 'badge-none', icon: 'slash' },
    ok: { label: 'Site ativo', cls: 'badge-ok', icon: 'check' },
    parked: { label: 'Site parado', cls: 'badge-warn', icon: 'alert' },
    error: { label: 'Site com erro', cls: 'badge-dead', icon: 'alert' },
    blocked: { label: 'Site bloqueado', cls: 'badge-muted', icon: 'alert' },
    unverified: { label: 'Não verificado', cls: 'badge-muted', icon: 'clock' },
  };

  function statusBadge(item) {
    const meta = STATUS[item.websiteState] || STATUS.unverified;
    return `<span class="badge ${meta.cls}">${icon(meta.icon)}${esc(meta.label)}</span>`;
  }

  function levelLabel(item) {
    return item.level === 'high' ? 'Alta' : item.level === 'medium' ? 'Média' : 'Baixa';
  }

  function ring(item) {
    const c = 2 * Math.PI * 12;
    const filled = (Math.max(0, Math.min(100, item.score)) / 100) * c;
    return `<svg class="ring ${item.level}" viewBox="0 0 30 30" aria-hidden="true">
      <circle class="track" cx="15" cy="15" r="12"></circle>
      <circle class="value" cx="15" cy="15" r="12" stroke-dasharray="${filled.toFixed(1)} ${(c - filled).toFixed(1)}"></circle>
    </svg>`;
  }

  /* ------------------------------------------------------------ categorias */
  function renderChips() {
    const wrap = $('#category-chips');
    wrap.innerHTML = CATEGORIES.map((cat) => `
      <button type="button" class="chip${cat.id === state.category ? ' is-active' : ''}" data-cat="${cat.id}" aria-pressed="${cat.id === state.category}">
        <span class="chip-dot"></span>${esc(cat.label)}
      </button>`).join('');
  }

  function renderUFs() {
    $('#f-state').innerHTML = UF.map((uf) => `<option value="${uf}">${uf}</option>`).join('');
  }

  /* ------------------------------------------------------------ busca */
  function setRunning(on) {
    state.running = on;
    $('#btn-search').disabled = on;
    if (!on) {
      clearInterval(state.ticker);
      state.ticker = null;
    }
  }

  function startTicker() {
    clearInterval(state.ticker);
    state.startAt = Date.now();
    const tick = () => {
      const secs = Math.floor((Date.now() - state.startAt) / 1000);
      $('#runner-time').textContent = `${secs} s`;
    };
    tick();
    state.ticker = setInterval(tick, 1000);
  }

  function showRunner(phase, progress, sub) {
    $('#runner').hidden = false;
    $('#runner-phase').textContent = phase || 'Preparando…';
    $('#runner-sub').textContent = sub || 'Consultando dados abertos do OpenStreetMap';
    $('#runner-fill').style.width = `${Math.max(2, progress || 2)}%`;
    $('#runner-bar').setAttribute('aria-valuenow', String(progress || 0));
  }

  function hideRunner() {
    $('#runner').hidden = true;
  }

  function showAlert(message) {
    const el = $('#search-alert');
    if (!message) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    el.innerHTML = `<strong>Não deu para concluir a busca</strong>${esc(message)}`;
  }

  function resetResults() {
    state.results = [];
    state.job = null;
    state.selected.clear();
    state.lastCount = -1;
    $('#results').hidden = true;
    $('#blank').hidden = true;
    $('#list').innerHTML = '';
    $('#stats').innerHTML = '';
  }

  function skeleton() {
    return Array.from({ length: 6 }).map(() => `
      <div class="skeleton-row">
        <span></span>
        <div><div class="sk w60"></div><div class="sk w40" style="margin-top:7px"></div></div>
        <div class="sk w75"></div>
        <div class="sk w60"></div>
        <div class="sk w40"></div>
        <div class="sk w30"></div>
      </div>`).join('');
  }

  /* ------------------------------------------------------------ modo estático (GitHub Pages) */
  const STATE_NAMES_DIRECT = {
    AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará',
    DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MT: 'Mato Grosso',
    MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba', PR: 'Paraná',
    PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte',
    RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo',
    SE: 'Sergipe', TO: 'Tocantins',
  };
  const DIRECT_FILTERS = {
    restaurants: [['amenity', '^(restaurant|cafe|fast_food|bar|pub|biergarten|food_court)$']],
    cafes: [['amenity', '^cafe$']],
    bars: [['amenity', '^(bar|pub|biergarten)$']],
    fast_food: [['amenity', '^fast_food$']],
    markets: [['shop', '^(supermarket|convenience|kiosk)$']],
    barbers: [['shop', '^(barber|hairdresser|beauty)$']],
    clinics: [['amenity', '^(clinic|doctors|dentist)$']],
    dentists: [['amenity', '^dentist$']],
    pharmacies: [['shop', '^chemist$'], ['amenity', '^pharmacy$']],
    workshops: [['shop', '^(car_repair|motorcycle_repair|tyres|car_parts|bicycle_repair_station)$']],
    vehicles: [['amenity', '^(fuel|vehicle_inspection)$'], ['shop', '^(car|motorcycle|car_parts|car_repair|motorcycle_repair|tyres|bicycle|bicycle_repair_station|car_wash)$']],
    stores: [['shop', '.']],
    gyms: [['leisure', '^(fitness_centre|sports_centre)$'], ['amenity', '^gym$']],
    real_estate: [['office', '^estate_agent$']],
    bakeries: [['shop', '^(bakery|pastry)$']],
    pet_shops: [['shop', '^(pet|pet_grooming)$']],
    accountants: [['office', '^(accountant|tax_advisor)$']],
    lawyers: [['office', '^lawyer$']],
    finance: [['amenity', '^(bank|bureau_de_change)$'], ['office', '^(financial_advisor|insurance|credit_union)$']],
    trades: [['craft', '^(builder|carpenter|electrician|plumber|painter|roofing|flooring|hvac|locksmith|tile|glazier)$']],
    education: [['amenity', '^(school|university|college|library|language_school|driving_school|music_school|kindergarten|childcare)$']],
    hotels: [['tourism', '^(hotel|hostel|guest_house|apartment|motel|museum|attraction|gallery)$']],
    leisure: [['leisure', '^(cinema|theatre|nightclub|arts_centre|amphitheatre|marina|dance)$'], ['amenity', '^(community_centre|events_venue|casino|gambling)$']],
    spas: [['shop', '^(massage|tattoo)$'], ['leisure', '^(sauna|spa)$']],
    print: [['shop', '^(copyshop|copy_shop|printing_shop)$']],
    funeral: [['amenity', '^funeral_home$'], ['shop', '^funeral_directors$']],
    rentals: [['amenity', '^(car_rental|bicycle_rental|boat_rental)$'], ['shop', '^rental$']],
    services: [['craft', '.'], ['shop', '^(laundry|dry_cleaning|travel_agency|copyshop|copy_shop|photo|tailor|shoe_repair|watchmaker)$'], ['office', '^(company|it|consulting|employment_agency|insurance|lawyer|telecommunication)$']],
  };
  const DIRECT_EXCLUDE_SHOP = new Set(['barber','hairdresser','beauty','bakery','pastry','pet','pet_grooming','car_repair','motorcycle_repair','tyres','car_parts','bicycle_repair_station','car','motorcycle','bicycle','car_wash','chemist','supermarket','convenience','kiosk','laundry','dry_cleaning','travel_agency','copyshop','copy_shop','photo','tailor','shoe_repair','watchmaker','tattoo','massage','funeral_directors','rental']);

  let backendProbe = null;
  async function hasBackend() {
    if (backendProbe !== null) return backendProbe;
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      backendProbe = res.ok;
    } catch { backendProbe = false; }
    return backendProbe;
  }

  async function fetchTimeout(url, opts = {}, ms = 70000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ms);
    try { return await fetch(url, { ...opts, signal: controller.signal }); }
    finally { clearTimeout(timer); }
  }

  function directFirst(tags, keys) {
    for (const key of keys) if (tags[key] && String(tags[key]).trim()) return String(tags[key]).trim();
    return '';
  }
  function directList(tags, keys) {
    const out = [];
    for (const key of keys) {
      if (!tags[key]) continue;
      for (const piece of String(tags[key]).split(/[;,]/).map((x) => x.trim()).filter(Boolean)) {
        if (!out.includes(piece)) out.push(piece);
      }
    }
    return out;
  }
  function directPhone(raw) {
    const value = String(raw || '').trim();
    if (!value) return '';
    const digits = value.replace(/[^\d+]/g, '');
    if (digits.startsWith('+')) return value;
    let d = digits;
    if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
    if (d.length === 10 || d.length === 11) {
      const ddd = d.slice(0, 2); const rest = d.slice(2);
      return rest.length === 9 ? `+55 ${ddd} ${rest.slice(0, 5)}-${rest.slice(5)}` : `+55 ${ddd} ${rest.slice(0, 4)}-${rest.slice(4)}`;
    }
    return value;
  }
  function directSocialUrl(key, value) {
    const v = String(value || '').trim();
    if (v.startsWith('http')) return v;
    const handle = v.replace(/^@/, '');
    if (key.includes('instagram')) return `https://instagram.com/${handle}`;
    if (key.includes('facebook')) return `https://facebook.com/${handle}`;
    if (key.includes('tiktok')) return `https://tiktok.com/@${handle}`;
    if (key.includes('telegram')) return `https://t.me/${handle}`;
    if (key.includes('youtube')) return `https://youtube.com/@${handle}`;
    return v;
  }
  function directCap(value) {
    const text = String(value || '').replace(/_/g, ' ').trim();
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
  }
  function directDetect(tags) {
    const a = tags.amenity || ''; const s = tags.shop || ''; const o = tags.office || '';
    const l = tags.leisure || ''; const t = tags.tourism || ''; const c = tags.craft || '';
    if (a === 'restaurant') return 'Restaurante';
    if (a === 'cafe') return 'Cafeteria';
    if (a === 'fast_food') return 'Fast food';
    if (['bar', 'pub', 'biergarten'].includes(a)) return 'Bar';
    if (['supermarket', 'convenience', 'kiosk'].includes(s)) return 'Mercado';
    if (['barber', 'hairdresser', 'beauty'].includes(s)) return 'Barbearia / salão';
    if (['clinic', 'doctors'].includes(a)) return 'Clínica';
    if (a === 'dentist') return 'Dentista';
    if (s === 'chemist' || a === 'pharmacy') return 'Farmácia';
    if (['car_repair', 'motorcycle_repair', 'tyres', 'bicycle_repair_station'].includes(s)) return 'Oficina';
    if (l.includes('fitness') || l.includes('sports') || a === 'gym') return 'Academia';
    if (o === 'estate_agent') return 'Imobiliária';
    if (['bakery', 'pastry'].includes(s)) return 'Padaria';
    if (['pet', 'pet_grooming'].includes(s)) return 'Pet shop';
    if (['accountant', 'tax_advisor'].includes(o)) return 'Contabilidade';
    if (o === 'lawyer') return 'Advocacia';
    if (c) return 'Prestador / obra';
    if (s) return directCap(s);
    if (o) return directCap(o);
    if (t) return directCap(t);
    if (a) return directCap(a);
    if (l) return directCap(l);
    return 'Empresa local';
  }
  function directScore(item) {
    let score = 35;
    const hasSite = Boolean(item.website); const hasSocial = item.socials.length > 0;
    const hasPhone = item.phones.length > 0; const hasEmail = Boolean(item.email);
    const hasHours = Boolean(item.extras.opening_hours); const hasStreet = Boolean(item.addressParts.street);
    if (!hasSite) {
      score += 30;
      if (hasSocial) score += 6;
      if (hasPhone) score += 8;
      if (hasEmail) score += 6;
      if (hasHours) score += 4;
      if (hasStreet) score += 3;
      if (!hasSocial && !hasPhone && !hasEmail) score -= 12;
    } else {
      score -= 6;
      if (hasSocial) score += 2;
      if (hasPhone) score += 2;
    }
    item.score = Math.max(0, Math.min(100, Math.round(score)));
    item.level = item.score >= 70 ? 'high' : item.score >= 45 ? 'medium' : 'low';
    return item;
  }
  function directNormalize(element, geo, category) {
    const tags = element.tags || {};
    const name = directFirst(tags, ['name', 'name:pt', 'brand', 'operator', 'official_name']);
    if (!name) return null;
    if (category === 'stores' && DIRECT_EXCLUDE_SHOP.has(tags.shop)) return null;
    const lat = element.lat ?? element.center?.lat;
    const lon = element.lon ?? element.center?.lon;
    if (lat == null || lon == null) return null;
    const phones = [...new Set(directList(tags, ['phone', 'contact:phone', 'mobile', 'contact:mobile']).map(directPhone).filter(Boolean))];
    let website = directFirst(tags, ['website', 'contact:website', 'url', 'contact:url']);
    if (website && !/^https?:\/\//i.test(website)) website = website.startsWith('//') ? `https:${website}` : `https://${website}`;
    const socials = [];
    for (const key of ['contact:instagram','contact:facebook','contact:tiktok','contact:whatsapp','instagram','facebook','tiktok','whatsapp','twitter','contact:twitter','contact:telegram','telegram','contact:youtube','youtube','linkedin']) {
      if (tags[key]) socials.push({ kind: key.split(':').pop(), handle: String(tags[key]).trim().replace(/^@/, ''), url: directSocialUrl(key, tags[key]) });
    }
    const emails = directList(tags, ['email', 'contact:email']);
    const street = directFirst(tags, ['addr:street', 'addr:place']);
    const number = directFirst(tags, ['addr:housenumber']);
    const district = directFirst(tags, ['addr:suburb', 'addr:district']);
    const cityTag = directFirst(tags, ['addr:city', 'addr:town', 'addr:village']);
    const postcode = directFirst(tags, ['addr:postcode']);
    const streetLine = [street, number].filter(Boolean).join(' ');
    const tail = [district, cityTag].filter(Boolean).join(' · ');
    const addressParts = [streetLine, tail].filter(Boolean);
    if (postcode) addressParts.push(`CEP ${postcode}`);
    const extras = {};
    for (const key of ['opening_hours','cuisine','brand','operator','description','wheelchair','takeaway','delivery','outdoor_seating','capacity','shop','amenity','office','craft','leisure','tourism','healthcare','network','ref','addr:street','addr:housenumber','addr:postcode','addr:suburb','addr:city','phone','contact:phone','email','contact:email','website','contact:website','check_date','survey:date','start_date']) {
      if (tags[key]) extras[key] = tags[key];
    }
    const osmType = element.type || 'node'; const osmId = String(element.id || '');
    return directScore({
      id: `${osmType}/${osmId}`, source: 'osm', sources: ['osm'], googlePlaceId: '', googleMapsUri: '',
      osmType, osmId, name, category: directDetect(tags),
      city: cityTag || (geo.scope === 'state' ? '' : geo.name), state: geo.uf || '',
      address: addressParts.join(' · ') || geo.display.split(',')[0], addressParts: { street, number, district, city: cityTag, postcode },
      phones, phone: phones[0] || '', emails, email: emails[0] || '', website, socials,
      lat: Number(lat), lon: Number(lon), osmUrl: `https://www.openstreetmap.org/${osmType}/${osmId}`,
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`,
      extras, tags: Object.fromEntries(Object.entries(tags).sort(([a], [b]) => a.localeCompare(b))),
      websiteState: website ? 'unverified' : 'none', websiteCode: null, websiteFinal: website || '',
      score: 0, level: 'low', checkedAt: new Date().toISOString(),
    });
  }

  async function directGeocode(city, uf) {
    const isState = !city;
    const params = isState
      ? new URLSearchParams({ state: STATE_NAMES_DIRECT[uf] || uf, country: 'Brasil', featuretype: 'state', format: 'jsonv2', limit: '3', addressdetails: '1', 'accept-language': 'pt-BR' })
      : new URLSearchParams({ q: `${city}, ${uf}, Brasil`, format: 'jsonv2', limit: '1', addressdetails: '1', 'accept-language': 'pt-BR' });
    const res = await fetchTimeout(`https://nominatim.openstreetmap.org/search?${params}`, {}, 20000);
    if (!res.ok) throw new Error('Não foi possível localizar o local.');
    const data = await res.json();
    if (!data.length) throw new Error(isState ? 'Estado não encontrado.' : 'Cidade não encontrada. Confira o nome ou o estado.');
    let item = data[0];
    if (isState) {
      const stateName = STATE_NAMES_DIRECT[uf] || uf;
      item = data.slice().sort((a, b) => {
        const bbA = a.boundingbox.map(Number); const bbB = b.boundingbox.map(Number);
        const scoreA = ((a.address?.state === stateName) ? 1e9 : 0) + Math.abs(bbA[1] - bbA[0]) * Math.abs(bbA[3] - bbA[2]);
        const scoreB = ((b.address?.state === stateName) ? 1e9 : 0) + Math.abs(bbB[1] - bbB[0]) * Math.abs(bbB[3] - bbB[2]);
        return scoreB - scoreA;
      })[0];
    }
    const [s, n, w, e] = item.boundingbox.map(Number);
    if (!isState && (n - s) * (e - w) > 9) throw new Error('Localização muito ampla. Informe cidade e estado.');
    const osmType = item.osm_type || ''; const osmId = item.osm_id;
    let areaId = null;
    if (osmId != null) areaId = osmType === 'relation' ? 3600000000 + Number(osmId) : Number(osmId);
    return {
      name: isState ? (STATE_NAMES_DIRECT[uf] || item.display_name.split(',')[0]) : item.display_name.split(',')[0].trim(),
      display: item.display_name, lat: Number(item.lat), lon: Number(item.lon), bbox: [s, w, n, e],
      scope: isState ? 'state' : 'city', uf, osm_type: osmType, osm_id: osmId, area_id: areaId,
    };
  }

  async function directOverpass(geo, category, term, limit) {
    const isState = geo.scope === 'state';
    const [s, w, n, e] = geo.bbox;
    const suffix = isState && geo.area_id ? `(area:${geo.area_id})` : `(${s.toFixed(6)},${w.toFixed(6)},${n.toFixed(6)},${e.toFixed(6)})`;
    const filters = category === 'all' || !DIRECT_FILTERS[category]
      ? Object.values(DIRECT_FILTERS).flat()
      : DIRECT_FILTERS[category];
    const parts = [];
    if (term) parts.push(`  nwr["name"~"${term.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}",i]${suffix};`);
    for (const [key, regex] of filters) parts.push(`  nwr["${key}"~"${regex}"]${suffix};`);
    const query = `[out:json][timeout:${isState ? 180 : 60}];\n(\n${parts.join('\n')}\n);\nout center tags qt ${limit};`;
    const body = new URLSearchParams({ data: query });
    let lastError = null;
    for (let attempt = 0; attempt < (isState ? 2 : 3); attempt += 1) {
      try {
        const res = await fetchTimeout('https://overpass-api.de/api/interpreter', {
          method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }, body,
        }, isState ? 195000 : 70000);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      } catch (err) {
        lastError = err;
        if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 2000 + attempt * 3000));
      }
    }
    throw lastError || new Error('A fonte pública (OpenStreetMap) não respondeu.');
  }

  async function startDirectSearch({ city, uf, term, source }) {
    const started = Date.now();
    try {
      showRunner(city ? 'Localizando a cidade' : 'Localizando o estado inteiro', 14, city ? `Geocodificando ${city}/${uf}` : `Sem cidade: varrendo todo o ${uf}`);
      const geo = await directGeocode(city, uf);
      const isState = geo.scope === 'state';
      $('#table-skeleton')?.remove();
      showRunner('Lendo dados do OpenStreetMap', 34, isState ? 'Estado inteiro — pode levar vários minutos' : 'Varrendo o OpenStreetMap');
      const deep = await directOverpass(geo, state.category, term, isState ? 1000 : 400);
      const items = [];
      for (const element of deep.elements || []) {
        const item = directNormalize(element, geo, state.category === 'term' ? 'all' : state.category);
        if (item) items.push(item);
      }
      const dedup = new Map(items.map((item) => [item.id, item]));
      state.results = [...dedup.values()].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'pt-BR'));
      const notice = source === 'osm'
        ? 'Dados abertos do OpenStreetMap, consultados agora. “Sem site no mapa” é um sinal de oportunidade, não uma prova de ausência de site.'
        : 'Google Maps não entrou nesta versão publicada; mostrando OpenStreetMap. Para usar o Google, rode o servidor com GOOGLE_PLACES_API_KEY.';
      finishSearch({
        city, state: uf, category: state.category, term, source,
        results: state.results, notice, tookMs: Date.now() - started,
      });
    } catch (err) {
      failSearch(err?.message && err.message.startsWith('HTTP') ? 'A fonte pública (OpenStreetMap) não respondeu. Tente de novo em instantes.' : (err.message || 'A busca falhou.'));
    }
  }

  async function startSearch() {
    const city = $('#f-city').value.trim();
    const uf = $('#f-state').value;
    const term = $('#f-term').value.trim();
    const source = $('#f-source')?.value || 'osm';
    if (!uf) {
      showAlert('Escolha o estado — a cidade é opcional.');
      $('#f-state').focus();
      return;
    }
    writeStore('ss:prefs:v1', { city, state: uf, category: state.category, term, source });
    state.source = source;

    showAlert('');
    resetResults();
    setRunning(true);
    showRunner(
      city ? 'Localizando a cidade' : 'Localizando o estado inteiro',
      4,
      city
        ? `Geocodificando ${city}/${uf}`
        : `Sem cidade: varrendo todo o ${uf} — pode levar vários minutos`
    );
    startTicker();

    $('#blank').hidden = true;
    $('#results').hidden = false;
    $('#stats').innerHTML = '';
    $('#list-meta').textContent = 'Buscando…';
    $('#table-skeleton')?.remove();
    const sk = document.createElement('div');
    sk.id = 'table-skeleton';
    sk.innerHTML = skeleton();
    $('#list').after(sk);
    $('#results-empty').hidden = true;

    if (!(await hasBackend())) {
      await startDirectSearch({ city, uf, term, source });
      return;
    }

    const params = new URLSearchParams({
      city, state: uf, category: state.category, term, source,
    });

    try {
      const res = await fetch(`/api/search?${params}`, { headers: { Accept: 'application/json' } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'A busca falhou.');
      state.jobId = data.jobId;
      pollJob();
    } catch (err) {
      failSearch(err.message || 'A busca falhou.');
    }
  }

  function failSearch(message) {
    $('#table-skeleton')?.remove();
    setRunning(false);
    hideRunner();
    showAlert(message);
    $('#list-meta').textContent = '';
    if (!state.results.length) {
      $('#results').hidden = true;
      $('#blank').hidden = false;
    }
  }

  async function pollJob() {
    if (!state.jobId) return;
    if (state.pollAbort) state.pollAbort.abort();
    state.pollAbort = new AbortController();
    try {
      const res = await fetch(`/api/search/${state.jobId}`, { signal: state.pollAbort.signal });
      if (!res.ok) throw new Error('Não foi possível acompanhar a busca.');
      const job = await res.json();
      state.job = job;
      if (job.state === 'error') {
        failSearch(job.error || 'A fonte de dados não respondeu.');
        return;
      }
      const sourceLabel = job.source === 'google'
        ? 'Consultando o Google Maps'
        : job.source === 'both'
          ? 'OpenStreetMap + Google Maps'
          : 'Varrendo o OpenStreetMap';
      showRunner(job.phase, job.progress, job.state === 'fast'
        ? `${fmt.format(job.results.length)} resultados rápidos — a varredura completa continua`
        : sourceLabel);
      state.results = job.results || [];

      if (state.results.length !== state.lastCount) {
        state.lastCount = state.results.length;
        $('#table-skeleton')?.remove();
        renderResults();
      }

      if (job.state === 'done') {
        finishSearch(job);
        return;
      }
      state.poller = setTimeout(pollJob, 1200);
    } catch (err) {
      if (err.name === 'AbortError') return;
      failSearch(err.message || 'A conexão caiu.');
    }
  }

  function finishSearch(job) {
    setRunning(false);
    hideRunner();
    state.jobId = null;
    $('#table-skeleton')?.remove();
    state.results = job.results || [];
    state.lastCount = state.results.length;
    renderResults();
    recordHistory(job);
    $('#source-note').textContent = job.notice || '';
    $('#source-note').classList.toggle('is-warn', Boolean(job.notice && (job.notice.startsWith('A varredura') || job.notice.startsWith('Google Maps não'))));
    if (state.results.length) {
      toast(`${fmt.format(state.results.length)} negócios lidos em ${Math.round((job.tookMs || 0) / 1000)} s`);
    }
  }

  function cancelSearch() {
    clearTimeout(state.poller);
    if (state.pollAbort) state.pollAbort.abort();
    setRunning(false);
    hideRunner();
    state.jobId = null;
    $('#table-skeleton')?.remove();
    if (state.results.length) {
      renderResults();
      toast('Busca cancelada — mantivemos o que já tinha chegado');
    } else {
      $('#results').hidden = true;
      $('#blank').hidden = false;
    }
  }

  /* ------------------------------------------------------------ filtros */
  function filteredResults() {
    const text = norm(state.filters.text.trim());
    let list = state.results.filter((item) => {
      if (state.filters.noSite && item.website) return false;
      if (state.filters.phone && !item.phones.length) return false;
      if (state.filters.social && !item.socials.length) return false;
      if (state.filters.email && !item.emails.length) return false;
      if (text) {
        const haystack = norm([
          item.name, item.category, item.address, item.phones.join(' '), item.emails.join(' '),
          item.socials.map((s) => s.handle).join(' '), item.website,
        ].join(' '));
        if (!haystack.includes(text)) return false;
      }
      return true;
    });
    if (state.sort === 'name') {
      list = list.slice().sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    } else if (state.sort === 'contact') {
      list = list.slice().sort((a, b) => {
        const scoreA = a.phones.length * 2 + a.emails.length * 2 + a.socials.length;
        const scoreB = b.phones.length * 2 + b.emails.length * 2 + b.socials.length;
        return scoreB - scoreA || b.score - a.score;
      });
    } else {
      list = list.slice().sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'pt-BR'));
    }
    return list;
  }

  function sourceLabel(item) {
    const sources = item.sources || (item.source ? [item.source] : []);
    if (sources.includes('google') && sources.includes('osm')) return 'OSM+Google';
    if (sources.includes('google')) return 'Google';
    return '';
  }

  function renderStats() {
    const all = state.results;
    const noSite = all.filter((x) => !x.website).length;
    const withPhone = all.filter((x) => x.phones.length).length;
    const withSocial = all.filter((x) => x.socials.length).length;
    const avg = all.length ? Math.round(all.reduce((sum, x) => sum + x.score, 0) / all.length) : 0;
    $('#stats').innerHTML = `
      <div class="stat"><div class="stat-value">${fmt.format(all.length)}</div><div class="stat-label">Negócios lidos</div></div>
      <div class="stat"><div class="stat-value">${fmt.format(noSite)}</div><div class="stat-label">Sem site cadastrado</div></div>
      <div class="stat"><div class="stat-value">${fmt.format(withPhone)}</div><div class="stat-label">Com telefone</div></div>
      <div class="stat"><div class="stat-value">${avg}<small>/100</small></div><div class="stat-label">Pontuação média · ${fmt.format(withSocial)} com rede</div></div>`;
  }

  function rowHTML(item) {
    const phone = item.phones[0] || '';
    const email = item.email || '';
    const social = item.socials[0];
    const contactLines = [];
    if (phone) contactLines.push(`<span class="contact-line">${icon('phone')}${esc(phone)}</span>`);
    if (email) contactLines.push(`<span class="contact-line">${icon('mail')}${esc(email)}</span>`);
    if (!phone && !email) contactLines.push('<span class="contact-line muted">Sem contato direto</span>');
    const tags = [];
    if (!item.website && social) tags.push(`<span class="mini-tag tag-social">${icon('instagram')}só rede</span>`);
    if (!item.website && item.emails.length) tags.push('<span class="mini-tag">e-mail</span>');
    if (item.extras?.opening_hours) tags.push('<span class="mini-tag">horário</span>');

    return `
      <div class="row${state.selected.has(item.id) ? ' is-selected' : ''}" role="button" tabindex="0" data-id="${esc(item.id)}" aria-label="${esc(item.name)}, ${esc(item.category)}">
        <span class="row-check"><input type="checkbox" data-check="${esc(item.id)}" ${state.selected.has(item.id) ? 'checked' : ''} aria-label="Selecionar ${esc(item.name)}"></span>
        <div class="cell-name">
          <div class="row-name">${esc(item.name)}</div>
          <div class="row-sub">${esc(item.category)} · ${esc(item.addressParts.city || item.city || item.state)}${sourceLabel(item) ? ` · ${esc(sourceLabel(item))}` : ''}</div>
        </div>
        <div class="cell-contact">
          ${contactLines.join('')}
          ${tags.length ? `<div class="tag-row">${tags.join('')}</div>` : ''}
        </div>
        <div class="cell-address"><span>${esc(item.address)}</span></div>
        <div class="cell-status">${statusBadge(item)}${social && !item.website ? `<span class="mini-tag">${icon('instagram')}${esc(social.handle.slice(0, 18))}</span>` : ''}</div>
        <div class="cell-score"><span class="score-num">${item.score}</span>${ring(item)}</div>
      </div>`;
  }

  function renderResults() {
    $('#results').hidden = false;
    renderStats();
    const list = filteredResults();
    const visible = list.slice(0, 300);
    $('#list').innerHTML = visible.map(rowHTML).join('');
    $('#results-empty').hidden = list.length !== 0;
    $('#blank').hidden = true;

    const total = state.results.length;
    const shown = visible.length;
    const running = state.running;
    const pieces = [];
    pieces.push(`<b>${fmt.format(list.length)}</b> ${list.length === 1 ? 'resultado' : 'resultados'} com os filtros`);
    if (shown < list.length) pieces.push(`exibindo ${fmt.format(shown)}`);
    if (state.selected.size) pieces.push(`${fmt.format(state.selected.size)} selecionados`);
    if (running) pieces.push('varredura em andamento');
    $('#list-meta').innerHTML = pieces.join(' · ');
    renderBulkbar();
    updateNavCount();
  }

  function renderBulkbar() {
    let bar = $('#bulkbar');
    if (!state.selected.size) { bar?.remove(); return; }
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'bulkbar';
      bar.className = 'bulkbar';
      $('#list').before(bar);
    }
    bar.innerHTML = `
      <span><b>${fmt.format(state.selected.size)}</b> selecionado${state.selected.size > 1 ? 's' : ''}</span>
      <button type="button" class="btn btn-primary btn-sm" id="bulk-save">${icon('star')} Salvar no pipeline</button>
      <button type="button" class="btn btn-ghost btn-sm" id="bulk-csv">${icon('download')} CSV</button>
      <button type="button" class="icon-btn" id="bulk-clear" aria-label="Limpar seleção">${icon('x')}</button>`;
  }

  /* ------------------------------------------------------------ drawer */
  function contactRows(item) {
    const rows = [];
    item.phones.forEach((phone) => {
      rows.push(`<a class="d-contact" href="tel:${esc(digits(phone))}">
        <span class="d-ico">${icon('phone')}</span>
        <span class="d-contact-text"><b>${esc(phone)}</b><span>Telefone</span></span>
        <span class="ext">${icon('external')}</span></a>`);
      if (waNumber(phone)) {
        rows.push(`<a class="d-contact" href="https://wa.me/${waNumber(phone)}" target="_blank" rel="noopener">
          <span class="d-ico">${icon('whatsapp')}</span>
          <span class="d-contact-text"><b>WhatsApp</b><span>${esc(phone)}</span></span>
          <span class="ext">${icon('external')}</span></a>`);
      }
    });
    item.emails.forEach((email) => {
      rows.push(`<a class="d-contact" href="mailto:${esc(email)}">
        <span class="d-ico">${icon('mail')}</span>
        <span class="d-contact-text"><b>${esc(email)}</b><span>E-mail</span></span>
        <span class="ext">${icon('external')}</span></a>`);
    });
    if (item.website) {
      rows.push(`<a class="d-contact" href="${esc(item.website)}" target="_blank" rel="noopener">
        <span class="d-ico">${icon('globe')}</span>
        <span class="d-contact-text"><b>${esc(item.website.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</b><span>${esc((STATUS[item.websiteState] || {}).label || 'Site')}</span></span>
        <span class="ext">${icon('external')}</span></a>`);
    }
    item.socials.forEach((social) => {
      const ico = ['instagram', 'facebook', 'whatsapp'].includes(social.kind) ? social.kind : 'globe';
      rows.push(`<a class="d-contact" href="${esc(social.url)}" target="_blank" rel="noopener">
        <span class="d-ico">${icon(ico)}</span>
        <span class="d-contact-text"><b>@${esc(social.handle)}</b><span>${esc(social.kind)}</span></span>
        <span class="ext">${icon('external')}</span></a>`);
    });
    if (!rows.length) {
      rows.push('<p class="d-address muted">Este registro não tem telefone, e-mail, site ou rede social no mapa. Vale procurar o nome no Instagram ou no Google.</p>');
    }
    return rows.join('');
  }

  function fact(label, value) {
    if (!value) return '';
    return `<div class="d-fact"><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`;
  }

  function openDrawer(item) {
    state.drawerItem = item;
    if ($('#drawer-wrap').hidden) {
      const active = document.activeElement;
      state.drawerReturnFocus = active && active !== document.body ? active : null;
    }
    const isSaved = state.saved.some((x) => x.id === item.id);

    $('#drawer-kicker').textContent = item.category;
    $('#drawer-title').textContent = item.name;
    $('#drawer-badges').innerHTML = [
      statusBadge(item),
      `<span class="badge ${item.level === 'high' ? 'badge-ok' : item.level === 'medium' ? 'badge-warn' : 'badge-muted'}">${esc(levelLabel(item))} oportunidade</span>`,
      isSaved ? '<span class="badge badge-soft">salvo</span>' : '',
    ].join('');

    const extras = item.extras || {};
    const facts = [
      fact('Fonte', sourceLabel(item) === 'OSM+Google' ? 'OpenStreetMap + Google Maps' : sourceLabel(item) === 'Google' ? 'Google Maps' : 'OpenStreetMap'),
      fact('Tipo no Google', extras['google:primary_type']),
      fact('Horário', extras.opening_hours),
      fact('Cozinha / tipo', extras.cuisine),
      fact('Acessibilidade', extras.wheelchair === 'yes' ? 'Acessível' : extras.wheelchair === 'limited' ? 'Parcial' : extras.wheelchair === 'no' ? 'Não acessível' : ''),
      fact('Bairro', item.addressParts.district),
      fact('CEP', item.addressParts.postcode),
      fact('Marca', extras.brand),
      fact('Operador', extras.operator),
      fact('Telefone', item.phones.join(' · ')),
    ].filter(Boolean).join('');

    $('#drawer-body').innerHTML = `
      <div class="d-section">
        <div class="d-score-card">
          <div class="big">${item.score}</div>
          <div class="d-score-txt"><b>${esc(levelLabel(item))} prioridade</b>0 a 100, considerando site, contato, horário e endereço.</div>
        </div>
      </div>
      <div class="d-section">
        <div class="d-label">Contato</div>
        <div class="d-contact-grid">${contactRows(item)}</div>
      </div>
      <div class="d-section">
        <div class="d-label">Endereço</div>
        <p class="d-address">${esc(item.address)}</p>
      </div>
      ${facts ? `<div class="d-section"><div class="d-label">Detalhes</div><dl class="d-facts">${facts}</dl></div>` : ''}
      <div class="d-section">
        <div class="d-label">No mapa</div>
        <div class="d-contact-grid">
          ${item.mapsUrl ? `<a class="d-contact" href="${esc(item.mapsUrl)}" target="_blank" rel="noopener">
            <span class="d-ico">${icon('map')}</span>
            <span class="d-contact-text"><b>Abrir no Google Maps</b><span>${item.lat.toFixed(5)}, ${item.lon.toFixed(5)}</span></span>
            <span class="ext">${icon('external')}</span></a>` : ''}
          ${item.googleMapsUri ? `<a class="d-contact" href="${esc(item.googleMapsUri)}" target="_blank" rel="noopener">
            <span class="d-ico">${icon('map')}</span>
            <span class="d-contact-text"><b>Ficha no Google Maps</b><span>Place ID ${esc(item.googlePlaceId || '')}</span></span>
            <span class="ext">${icon('external')}</span></a>` : ''}
          ${item.osmUrl ? `<a class="d-contact" href="${esc(item.osmUrl)}" target="_blank" rel="noopener">
            <span class="d-ico">${icon('globe')}</span>
            <span class="d-contact-text"><b>Ver no OpenStreetMap</b><span>${esc(item.osmType)} ${esc(item.osmId)}</span></span>
            <span class="ext">${icon('external')}</span></a>` : ''}
        </div>
      </div>
      ${Object.keys(item.tags || {}).length ? `<div class="d-section">
        <div class="d-label">Dados originais</div>
        <details class="d-tags">
          <summary><span>${Object.keys(item.tags || {}).length} ${sourceLabel(item) === 'Google' ? 'dados do Google Maps' : 'tags do OpenStreetMap'}</span><span>${icon('chevron')}</span></summary>
          <table class="d-tag-table"><tbody>
            ${Object.entries(item.tags || {}).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}
          </tbody></table>
        </details>
      </div>` : ''}
      <p class="d-note">Registro consultado em ${new Date(item.checkedAt).toLocaleString('pt-BR')}. “Sem site” significa sem site cadastrado nas fontes consultadas.</p>`;

    $('#drawer-foot').innerHTML = `
      <button type="button" class="btn btn-primary" id="drawer-save">${icon(isSaved ? 'check' : 'star')} ${isSaved ? 'Salvo no pipeline' : 'Salvar lead'}</button>
      ${item.phones.length ? '<button type="button" class="btn btn-ghost" id="drawer-copy">Copiar contato</button>' : ''}`;

    $('#drawer-wrap').hidden = false;
    document.body.style.overflow = 'hidden';
    $('#drawer').focus();
  }

  function closeDrawer() {
    if ($('#drawer-wrap').hidden) return;
    const item = state.drawerItem;
    $('#drawer-wrap').hidden = true;
    document.body.style.overflow = '';
    state.drawerItem = null;
    const fallback = item && document.querySelector(`#list .row[data-id="${CSS.escape(item.id)}"]`);
    const target = state.drawerReturnFocus && state.drawerReturnFocus.isConnected
      ? state.drawerReturnFocus
      : fallback;
    if (target && typeof target.focus === 'function') target.focus();
  }

  /* ------------------------------------------------------------ salvos */
  function saveItem(item, silent) {
    const existing = state.saved.find((x) => x.id === item.id);
    if (existing) {
      if (!silent) toast('Este lead já estava salvo');
      return existing;
    }
    const record = {
      ...item,
      stage: 'novo',
      note: '',
      savedAt: Date.now(),
    };
    state.saved.unshift(record);
    writeStore('ss:saved:v1', state.saved);
    updateNavCount();
    if (!silent) toast(`“${item.name}” salvo no pipeline`);
    return record;
  }

  function removeSaved(id) {
    state.saved = state.saved.filter((x) => x.id !== id);
    writeStore('ss:saved:v1', state.saved);
    updateNavCount();
    renderSaved();
  }

  function updateNavCount() {
    const el = $('#nav-saved-count');
    el.textContent = String(state.saved.length);
    el.hidden = state.saved.length === 0;
  }

  function renderSaved() {
    updateNavCount();
    const stats = {
      total: state.saved.length,
      contacted: state.saved.filter((x) => x.stage !== 'novo').length,
      proposal: state.saved.filter((x) => x.stage === 'proposta').length,
      closed: state.saved.filter((x) => x.stage === 'fechado').length,
    };
    $('#saved-stats').innerHTML = `
      <div class="stat"><div class="stat-value">${fmt.format(stats.total)}</div><div class="stat-label">Leads salvos</div></div>
      <div class="stat"><div class="stat-value">${fmt.format(stats.contacted)}</div><div class="stat-label">Já contatados</div></div>
      <div class="stat"><div class="stat-value">${fmt.format(stats.proposal)}</div><div class="stat-label">Com proposta</div></div>
      <div class="stat"><div class="stat-value">${fmt.format(stats.closed)}</div><div class="stat-label">Clientes</div></div>`;

    const counts = { all: state.saved.length };
    STAGES.forEach((stage) => { counts[stage.id] = state.saved.filter((x) => x.stage === stage.id).length; });
    $('#saved-stages').innerHTML = [
      `<button type="button" data-stage="all" class="${state.savedStage === 'all' ? 'is-active' : ''}">Todos <span class="seg-count">${counts.all}</span></button>`,
      ...STAGES.map((stage) => `<button type="button" data-stage="${stage.id}" class="${state.savedStage === stage.id ? 'is-active' : ''}">${stage.label} <span class="seg-count">${counts[stage.id] || 0}</span></button>`),
    ].join('');

    const list = state.savedStage === 'all'
      ? state.saved
      : state.saved.filter((x) => x.stage === state.savedStage);

    $('#saved-empty').hidden = state.saved.length !== 0;
    $('#saved-list').innerHTML = list.map((item) => {
      const stageOptions = STAGES.map((s) => `<option value="${s.id}" ${item.stage === s.id ? 'selected' : ''}>${s.label}</option>`).join('');
      return `<article class="saved-card" data-id="${esc(item.id)}">
        <div class="saved-top">
          <div class="saved-main">
            <div class="saved-name">${esc(item.name)} ${statusBadge(item)}</div>
            <div class="saved-meta">${esc(item.category)} · ${esc(item.address)}</div>
            <div class="saved-meta">${item.phones.length ? esc(item.phones.join(' · ')) : 'Sem telefone'}${item.emails.length ? ' · ' + esc(item.emails[0]) : ''}</div>
          </div>
          <div class="saved-side">
            <span class="score-num">${item.score}</span>${ring(item)}
            <label class="select-shell"><span class="sr-only">Estágio</span><select data-stage-select="${esc(item.id)}">${stageOptions}</select></label>
          </div>
        </div>
        <textarea class="saved-note" data-note="${esc(item.id)}" placeholder="Anote o que falou, quando retornar…" rows="2">${esc(item.note || '')}</textarea>
        <div class="saved-actions">
          ${item.phones.length ? `<a class="btn btn-ghost btn-sm" href="https://wa.me/${waNumber(item.phones[0])}" target="_blank" rel="noopener">${icon('whatsapp')} WhatsApp</a>
          <a class="btn btn-ghost btn-sm" href="tel:${digits(item.phones[0])}">${icon('phone')} Ligar</a>` : ''}
          ${item.website ? `<a class="btn btn-ghost btn-sm" href="${esc(item.website)}" target="_blank" rel="noopener">${icon('globe')} Site</a>` : ''}
          <a class="btn btn-ghost btn-sm" href="${esc(item.mapsUrl)}" target="_blank" rel="noopener">${icon('map')} Mapa</a>
          <button type="button" class="btn btn-ghost btn-sm btn-danger-ghost" data-remove="${esc(item.id)}">${icon('trash')} Remover</button>
        </div>
      </article>`;
    }).join('');
    paintIcons($('#page-salvos'));
  }

  /* ------------------------------------------------------------ histórico */
  function recordHistory(job) {
    const entry = {
      id: Date.now().toString(36),
      city: job.city,
      state: job.state,
      category: job.category,
      term: job.term,
      source: job.source || 'osm',
      count: state.results.length,
      at: Date.now(),
    };
    state.history = [entry, ...state.history.filter((x) => !(x.city === entry.city && x.state === entry.state && x.category === entry.category && x.term === entry.term && (x.source || 'osm') === entry.source))].slice(0, 30);
    writeStore('ss:history:v1', state.history);
  }

  function categoryLabel(id) {
    return (CATEGORIES.find((c) => c.id === id) || {}).label || 'Tudo';
  }

  function renderHistory() {
    $('#history-empty').hidden = state.history.length !== 0;
    $('#history-list').innerHTML = state.history.map((entry) => `
      <div class="history-row">
        <span class="history-icon">${icon('scan')}</span>
        <div class="history-main">
          <div class="history-title">${entry.city ? esc(entry.city) + (entry.state ? '/' + esc(entry.state) : '') : `Todo o estado${entry.state ? ' ' + esc(entry.state) : ''}`} · ${esc(categoryLabel(entry.category))}${entry.term ? ' · “' + esc(entry.term) + '”' : ''}${entry.source && entry.source !== 'osm' ? ` · ${entry.source === 'both' ? 'OSM+Google' : 'Google'}` : ''}</div>
          <div class="history-sub">${relativeTime(entry.at)} · ${fmt.format(entry.count)} resultados</div>
        </div>
        <div class="history-side">
          <span class="history-count">${new Date(entry.at).toLocaleDateString('pt-BR')}</span>
          <button type="button" class="btn btn-ghost btn-sm" data-rerun="${entry.id}">${icon('search')} Repetir</button>
        </div>
      </div>`).join('');
  }

  /* ------------------------------------------------------------ CSV */
  function csvCell(value) {
    const text = String(value ?? '');
    return /[",\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }

  function downloadCSV(items, filename, withPipeline) {
    if (!items.length) { toast('Nada para exportar'); return; }
    const header = [
      'Nome', 'Segmento', 'Cidade', 'Bairro', 'Endereço', 'Telefone', 'WhatsApp', 'E-mail',
      'Site', 'Situação do site', 'Instagram', 'Facebook', 'Horário', 'Pontuação', 'Prioridade',
      'Latitude', 'Longitude', 'OpenStreetMap', 'Fonte',
    ];
    if (withPipeline) header.push('Estágio', 'Observação');
    const lines = [header.join(';')];
    items.forEach((item) => {
      const instagram = (item.socials || []).find((s) => s.kind === 'instagram');
      const facebook = (item.socials || []).find((s) => s.kind === 'facebook');
      const row = [
        item.name, item.category, item.addressParts?.city || item.city || '', item.addressParts?.district || '',
        item.address, item.phones?.[0] || '', item.phones?.[0] ? waNumber(item.phones[0]) : '',
        item.emails?.[0] || '', item.website || '', (STATUS[item.websiteState] || {}).label || '',
        instagram ? '@' + instagram.handle : '', facebook ? facebook.url : '',
        item.extras?.opening_hours || '', item.score, levelLabel(item),
        item.lat, item.lon, item.osmUrl || item.googleMapsUri || '',
        sourceLabel(item) === 'OSM+Google' ? 'OpenStreetMap + Google Maps' : sourceLabel(item) === 'Google' ? 'Google Maps' : 'OpenStreetMap',
      ];
      if (withPipeline) {
        const stage = STAGES.find((s) => s.id === item.stage);
        row.push(stage ? stage.label : '', item.note || '');
      }
      lines.push(row.map(csvCell).join(';'));
    });
    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast(`${fmt.format(items.length)} linhas exportadas`);
  }

  /* ------------------------------------------------------------ toast */
  let toastTimer = null;
  function toast(message) {
    const wrap = $('#toasts');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `${icon('check')}<span>${esc(message)}</span>`;
    wrap.appendChild(el);
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 220);
    }, 3200);
  }

  /* ------------------------------------------------------------ eventos */
  function bindEvents() {
    $('#search-form').addEventListener('submit', (event) => {
      event.preventDefault();
      if (!state.running) startSearch();
    });

    $('#category-chips').addEventListener('click', (event) => {
      const btn = event.target.closest('[data-cat]');
      if (!btn) return;
      state.category = btn.dataset.cat;
      renderChips();
      writeStore('ss:prefs:v1', {
        city: $('#f-city').value.trim(), state: $('#f-state').value,
        category: state.category, term: $('#f-term').value.trim(), source: $('#f-source')?.value || state.source,
      });
    });

    $('#f-source')?.addEventListener('change', (event) => {
      state.source = event.target.value;
      writeStore('ss:prefs:v1', {
        city: $('#f-city').value.trim(), state: $('#f-state').value,
        category: state.category, term: $('#f-term').value.trim(), source: state.source,
      });
    });

    $('#btn-cancel').addEventListener('click', cancelSearch);

    $('#f-filter-text').addEventListener('input', (event) => {
      state.filters.text = event.target.value;
      renderResults();
    });

    $('#filter-toggles').addEventListener('click', (event) => {
      const btn = event.target.closest('[data-filter]');
      if (!btn) return;
      const key = btn.dataset.filter;
      state.filters[key] = !state.filters[key];
      btn.setAttribute('aria-pressed', String(state.filters[key]));
      renderResults();
    });

    $('#f-sort').addEventListener('change', (event) => {
      state.sort = event.target.value;
      renderResults();
    });

    $('#btn-clear-filters').addEventListener('click', () => {
      state.filters = { text: '', noSite: false, phone: false, social: false, email: false };
      $('#f-filter-text').value = '';
      $$('#filter-toggles [data-filter]').forEach((btn) => btn.setAttribute('aria-pressed', 'false'));
      renderResults();
    });

    $('#btn-export').addEventListener('click', () => {
      const selected = state.results.filter((x) => state.selected.has(x.id));
      const items = selected.length ? selected : filteredResults();
      const city = ($('#f-city').value || 'busca').trim().toLowerCase().replace(/\s+/g, '-');
      const date = new Date().toISOString().slice(0, 10);
      downloadCSV(items, `semsite-${city}-${date}.csv`, false);
    });

    $('#list').addEventListener('click', (event) => {
      const check = event.target.closest('[data-check]');
      if (check) {
        const id = check.dataset.check;
        if (check.checked) state.selected.add(id); else state.selected.delete(id);
        check.closest('.row').classList.toggle('is-selected', check.checked);
        renderBulkbar();
        updateMetaSelection();
        return;
      }
      if (event.target.closest('#bulk-save') || event.target.closest('#bulk-csv') || event.target.closest('#bulk-clear')) return;
      const row = event.target.closest('.row');
      if (!row) return;
      const item = state.results.find((x) => x.id === row.dataset.id);
      if (item) openDrawer(item);
    });

    $('#list').addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const row = event.target.closest('.row');
      if (!row || event.target.matches('input')) return;
      event.preventDefault();
      const item = state.results.find((x) => x.id === row.dataset.id);
      if (item) openDrawer(item);
    });

    document.addEventListener('click', (event) => {
      const id = event.target.closest('#bulk-save') ? 'save' : event.target.closest('#bulk-csv') ? 'csv' : event.target.closest('#bulk-clear') ? 'clear' : null;
      if (!id) return;
      if (id === 'clear') {
        state.selected.clear();
        $$('.row .row-check input').forEach((c) => { c.checked = false; });
        $$('.row').forEach((r) => r.classList.remove('is-selected'));
        renderBulkbar();
        updateMetaSelection();
        return;
      }
      const items = state.results.filter((x) => state.selected.has(x.id));
      if (id === 'save') {
        items.forEach((item) => saveItem(item, true));
        toast(`${items.length} lead${items.length > 1 ? 's' : ''} no pipeline`);
        updateNavCount();
      } else {
        downloadCSV(items, `semsite-selecao-${new Date().toISOString().slice(0, 10)}.csv`, false);
      }
    });

    $('#drawer-close').addEventListener('click', closeDrawer);
    $('#drawer-scrim').addEventListener('click', closeDrawer);
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeDrawer();
    });

    $('#drawer').addEventListener('click', (event) => {
      if (event.target.closest('#drawer-save')) {
        const item = state.drawerItem;
        if (!item) return;
        saveItem(item);
        openDrawer(item);
        if (state.page === 'salvos') renderSaved();
      }
      if (event.target.closest('#drawer-copy')) {
        const item = state.drawerItem;
        if (!item) return;
        const text = [item.name, item.phones[0], item.emails[0], item.website].filter(Boolean).join(' · ');
        navigator.clipboard?.writeText(text)
          .then(() => toast('Contato copiado'))
          .catch(() => toast('Não foi possível copiar'));
      }
    });

    $('#saved-stages').addEventListener('click', (event) => {
      const btn = event.target.closest('[data-stage]');
      if (!btn) return;
      state.savedStage = btn.dataset.stage;
      renderSaved();
    });

    $('#saved-list').addEventListener('click', (event) => {
      const remove = event.target.closest('[data-remove]');
      if (remove) {
        const item = state.saved.find((x) => x.id === remove.dataset.remove);
        if (item && confirm(`Remover “${item.name}” do pipeline?`)) removeSaved(item.id);
      }
    });

    $('#saved-list').addEventListener('change', (event) => {
      const select = event.target.closest('[data-stage-select]');
      if (!select) return;
      const item = state.saved.find((x) => x.id === select.dataset.stageSelect);
      if (item) {
        item.stage = select.value;
        writeStore('ss:saved:v1', state.saved);
        renderSaved();
        toast('Estágio atualizado');
      }
    });

    $('#saved-list').addEventListener('input', (event) => {
      const note = event.target.closest('[data-note]');
      if (!note) return;
      const item = state.saved.find((x) => x.id === note.dataset.note);
      if (!item) return;
      item.note = note.value;
      clearTimeout(note._timer);
      note._timer = setTimeout(() => writeStore('ss:saved:v1', state.saved), 400);
    });

    $('#btn-saved-export').addEventListener('click', () => {
      downloadCSV(state.saved, `semsite-pipeline-${new Date().toISOString().slice(0, 10)}.csv`, true);
    });

    $('#btn-saved-clear').addEventListener('click', () => {
      if (!state.saved.length) { toast('O pipeline já está vazio'); return; }
      if (!confirm(`Apagar os ${state.saved.length} leads salvos? Isso não pode ser desfeito.`)) return;
      state.saved = [];
      writeStore('ss:saved:v1', state.saved);
      renderSaved();
      toast('Pipeline limpo');
    });

    $('#history-list').addEventListener('click', (event) => {
      const btn = event.target.closest('[data-rerun]');
      if (!btn) return;
      const entry = state.history.find((x) => x.id === btn.dataset.rerun);
      if (!entry) return;
      $('#f-city').value = entry.city || '';
      $('#f-state').value = entry.state || 'SP';
      $('#f-term').value = entry.term || '';
      if ($('#f-source')) $('#f-source').value = entry.source || 'osm';
      state.category = entry.category || 'all';
      renderChips();
      location.hash = '#/radar';
      startSearch();
    });

    $('#btn-history-clear').addEventListener('click', () => {
      if (!state.history.length) { toast('Nada para limpar'); return; }
      if (!confirm('Apagar todo o histórico de buscas?')) return;
      state.history = [];
      writeStore('ss:history:v1', state.history);
      renderHistory();
    });

    window.addEventListener('hashchange', route);

    window.addEventListener('beforeunload', () => {
      if (state.pollAbort) state.pollAbort.abort();
    });
  }

  function updateMetaSelection() {
    if (!state.running) renderResultsMetaOnly();
  }

  function renderResultsMetaOnly() {
    const list = filteredResults();
    const pieces = [`<b>${fmt.format(list.length)}</b> ${list.length === 1 ? 'resultado' : 'resultados'} com os filtros`];
    if (list.length > 300) pieces.push('exibindo 300');
    if (state.selected.size) pieces.push(`${fmt.format(state.selected.size)} selecionados`);
    $('#list-meta').innerHTML = pieces.join(' · ');
  }

  /* ------------------------------------------------------------ boot */
  function boot() {
    renderUFs();
    document.body.insertAdjacentHTML('afterbegin', '');
    // UF inicial
    const initialUF = prefs.state || 'SP';
    if (UF.includes(initialUF)) $('#f-state').value = initialUF;
    if (prefs.city) $('#f-city').value = prefs.city;
    if (prefs.term) $('#f-term').value = prefs.term;
    if (prefs.category && CATEGORIES.some((c) => c.id === prefs.category)) state.category = prefs.category;
    if (prefs.source && ['osm', 'google', 'both'].includes(prefs.source)) {
      state.source = prefs.source;
      const sourceSelect = $('#f-source');
      if (sourceSelect) sourceSelect.value = prefs.source;
    }

    renderChips();
    paintIcons();
    updateNavCount();
    bindEvents();
    route();
    if (!location.hash) location.hash = '#/radar';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
