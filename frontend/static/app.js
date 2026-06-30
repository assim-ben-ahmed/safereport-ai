/* ── SafeReport AI — frontend logic ─────────────────────────── */

const API = '';  // same origin

// ── Toast notifications ───────────────────────────────────────────────────────

function toast(msg, type = 'info', duration = 4000) {
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warn: '⚠️' };
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.innerHTML = `
    <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
    <span class="toast-msg">${esc(msg)}</span>
    <button class="toast-close" onclick="this.closest('.toast').remove()">×</button>`;
  container.appendChild(el);
  setTimeout(() => {
    el.style.animation = 'toastOut .25s ease forwards';
    setTimeout(() => el.remove(), 260);
  }, duration);
}

// ── Typewriter effect ─────────────────────────────────────────────────────────

function typewrite(el, text, speed = 18) {
  el.innerHTML = '';
  const cursor = document.createElement('span');
  cursor.className = 'typewriter-cursor';
  el.appendChild(cursor);
  let i = 0;
  const interval = setInterval(() => {
    if (i >= text.length) {
      clearInterval(interval);
      cursor.remove();
      return;
    }
    cursor.insertAdjacentText('beforebegin', text[i++]);
  }, speed);
}

// ── Input quality meter ───────────────────────────────────────────────────────

function updateQuality(text) {
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const pct   = Math.min(100, Math.round((words / 80) * 100));
  const bar   = document.getElementById('quality-bar');
  const label = document.getElementById('quality-label');
  if (!bar) return;
  bar.style.width = pct + '%';
  if (pct < 30)      { bar.style.background = 'var(--high)';   label.textContent = `${words} mots — court`; }
  else if (pct < 70) { bar.style.background = 'var(--medium)'; label.textContent = `${words} mots — moyen`; }
  else               { bar.style.background = 'var(--low)';    label.textContent = `${words} mots — détaillé`; }
}

// ── Shortcut overlay ──────────────────────────────────────────────────────────

function openShortcuts()  { document.getElementById('shortcut-overlay').classList.remove('hidden'); }
function closeShortcuts(e) {
  if (e && e.target !== document.getElementById('shortcut-overlay')) return;
  document.getElementById('shortcut-overlay').classList.add('hidden');
}

// ── Skeleton loaders ──────────────────────────────────────────────────────────

function showHistorySkeleton() {
  const tbody = document.getElementById('history-tbody');
  tbody.innerHTML = Array(6).fill(0).map(() =>
    `<tr>${Array(7).fill(0).map(() =>
      `<td><div class="skeleton skeleton-row" style="height:18px;width:${60+Math.random()*30|0}%"></div></td>`
    ).join('')}</tr>`
  ).join('');
}

function showDashboardSkeleton() {
  document.getElementById('kpi-total').innerHTML      = '<div class="skeleton" style="height:32px;width:60px"></div>';
  document.getElementById('kpi-categories').innerHTML = '<div class="skeleton" style="height:32px;width:40px"></div>';
  document.getElementById('kpi-high').innerHTML       = '<div class="skeleton" style="height:32px;width:40px"></div>';
  document.getElementById('kpi-top-cat').innerHTML    = '<div class="skeleton" style="height:32px;width:100px"></div>';
}

// ── Animated counter ──────────────────────────────────────────────────────────

function animateCount(el, target, duration = 600) {
  const start = parseInt(el.textContent) || 0;
  const diff  = target - start;
  if (diff === 0) return;
  const startTime = performance.now();
  function step(now) {
    const t = Math.min((now - startTime) / duration, 1);
    const ease = t < 0.5 ? 2*t*t : -1+(4-2*t)*t;
    el.textContent = Math.round(start + diff * ease);
    if (t < 1) requestAnimationFrame(step);
    else el.textContent = target;
  }
  requestAnimationFrame(step);
}

// ── Connection check (auto-retry if server not ready yet) ────────────────────
async function waitForServer() {
  const banner = document.createElement('div');
  banner.id = 'conn-banner';
  banner.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:999;background:#1e293b;color:#f59e0b;text-align:center;padding:10px;font-size:.9rem;border-bottom:1px solid #f59e0b;';
  banner.textContent = '⏳ Connexion au serveur en cours…';

  let attempts = 0;
  while (attempts < 30) {
    try {
      const r = await fetch('/api/health', { cache: 'no-store' });
      if (r.ok) {
        const b = document.getElementById('conn-banner');
        if (b) b.remove();
        return;
      }
    } catch (_) {}
    if (attempts === 1) document.body.prepend(banner);
    await new Promise(r => setTimeout(r, 1000));
    attempts++;
  }
  banner.style.background = '#7f1d1d';
  banner.style.color = '#fca5a5';
  banner.style.borderColor = '#ef4444';
  banner.textContent = '❌ Impossible de joindre le serveur. Lancez start.bat et rafraîchissez la page.';
}

waitForServer();

const EXAMPLES = [
  {
    label: 'Bird Strike',
    text: `ON ROTATION AT V1, A FLOCK OF CANADA GEESE STRUCK BOTH ENGINES SIMULTANEOUSLY. ENGINE 1 FLAMED OUT IMMEDIATELY. ENGINE 2 SURGED AND LOST 60% THRUST. CREW DECLARED MAYDAY, ABORTED CLIMB, AND EXECUTED FORCED LANDING ON REMAINING RUNWAY. ALL 142 PASSENGERS EVACUATED VIA SLIDES. 3 MINOR INJURIES REPORTED DURING EVACUATION. BOTH ENGINES DESTROYED.`,
  },
  {
    label: 'Runway Incursion',
    text: `CLEARED TO LAND RUNWAY 28R, WE WERE ON SHORT FINAL AT 200 FT AGL WHEN A CORPORATE JET ENTERED THE RUNWAY FROM TAXIWAY CHARLIE WITHOUT CLEARANCE. WE EXECUTED AN IMMEDIATE GO-AROUND WITH FULL POWER. MINIMUM SEPARATION WAS ESTIMATED AT 50 FT VERTICALLY AND 300 FT HORIZONTALLY. TOWER CONFIRMED THE INCURSION WAS DUE TO A MISREAD TAXI CLEARANCE BY THE OTHER CREW.`,
  },
  {
    label: 'Engine Failure',
    text: `DURING CLIMB THROUGH FL180, THE NUMBER 2 HYDRAULIC SYSTEM PRESSURE DROPPED TO ZERO. CREW CONSULTED QRH AND COMPLETED HYDRAULIC FAILURE CHECKLIST. FLIGHT CONTROLS SHIFTED TO BACKUP SYSTEM. AUTOPILOT DISCONNECTED. WE DECLARED PAN PAN AND DIVERTED TO CHICAGO O HARE FOR PRECAUTIONARY LANDING. GROUND INSPECTION REVEALED A RUPTURED HYDRAULIC LINE IN THE WHEEL WELL.`,
  },
  {
    label: 'Weather / Windshear',
    text: `WHILE DESCENDING THROUGH 10000 FT INTO DENVER, WE ENCOUNTERED UNEXPECTED SEVERE ICING CONDITIONS NOT REPORTED BY PIREPS. PITOT HEAT WAS ON BUT AIRSPEED FLUCTUATED BY PLUS OR MINUS 25 KTS FOR APPROXIMATELY 4 MINUTES. ICE ACCUMULATED ON WINDSHIELD AND WING LEADING EDGES. WE REQUESTED IMMEDIATE DEVIATION TO WARMER ALTITUDE. CONDITIONS CLEARED AT 8000 FT. NO STRUCTURAL DAMAGE NOTED POST FLIGHT.`,
  },
  {
    label: 'Human Error',
    text: `CREW ACKNOWLEDGED DESCENT CLEARANCE TO FL240 BUT INADVERTENTLY SET FL340 IN THE AUTOPILOT. THE ERROR WAS CAUGHT BY THE FIRST OFFICER DURING CROSSCHECK 2 MINUTES AFTER CLEARANCE. AIRCRAFT HAD DESCENDED ONLY 200 FT BEFORE CORRECTION. ATC WAS NOTIFIED. NO TRAFFIC CONFLICT. CREW ATTRIBUTED ERROR TO HIGH WORKLOAD DURING SIMULTANEOUS FREQUENCY CHANGE AND ATIS RECEPTION.`,
  },
];

const CATEGORY_LABELS = {
  bird_strike: '🐦 Bird Strike',
  runway_incursion: '✈️ Runway Incursion',
  mechanical_failure: '🔧 Panne mécanique',
  weather_related: '⛈️ Météo',
  human_error: '👤 Erreur humaine',
  communication_issue: '📡 Communication',
  fuel_issue: '⛽ Carburant',
  other: '❓ Autre',
};

const PHASE_LABELS = {
  takeoff: '🛫 Décollage', climb: '⬆️ Montée', cruise: '✈️ Croisière',
  descent: '⬇️ Descente', landing: '🛬 Atterrissage', taxi: '🚦 Roulage',
  parked: '🅿️ Stationnement', unknown: '❓ Inconnu',
};

const CONF_LABELS = { high: '🟢 Haute', medium: '🟡 Moyenne', low: '🔴 Faible' };

// ── Utility ───────────────────────────────────────────────────────────────────

function esc(str) {
  return String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function highlightKeywords(text, keywords) {
  if (!keywords || !keywords.length) return esc(text);
  let escaped = esc(text);
  keywords.forEach(kw => {
    const safe = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    escaped = escaped.replace(new RegExp(`\\b${safe}\\b`, 'gi'), m => `<mark class="kw">${m}</mark>`);
  });
  return escaped;
}

function calcRiskScore(severity, confidence) {
  const s = { low: 20, medium: 55, high: 90 }[severity] ?? 50;
  const c = { high: 8, medium: 0, low: -10 }[confidence] ?? 0;
  return Math.min(100, Math.max(0, s + c));
}

function formatDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('fr-FR', { day:'2-digit', month:'short', year:'numeric' });
  } catch { return iso.slice(0,10); }
}

// ── Tabs ──────────────────────────────────────────────────────────────────────

let activeTab = 'analyze';

function showTab(name) {
  document.querySelectorAll('.tab').forEach(t => {
    t.classList.remove('active');
    t.classList.add('hidden');
  });
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  const tab = document.getElementById(`tab-${name}`);
  tab.classList.remove('hidden');
  tab.classList.add('active');
  document.getElementById(`nav-${name}`).classList.add('active');
  activeTab = name;
  if (name === 'dashboard') loadDashboard();
  if (name === 'history')   { historyPage = 1; loadHistory(); }
}

// ── Analyze ───────────────────────────────────────────────────────────────────

function loadExample(idx) {
  const ta = document.getElementById('report-input');
  ta.value = EXAMPLES[idx].text;
  ta.dispatchEvent(new Event('input'));
  ta.focus();
}

document.getElementById('report-input').addEventListener('input', function() {
  document.getElementById('char-count').textContent = `${this.value.length} caractères`;
  updateQuality(this.value);
});

async function analyzeReport() {
  const text = document.getElementById('report-input').value.trim();
  if (!text) { toast('Veuillez entrer un rapport avant d\'analyser.', 'warn'); return; }

  const btn    = document.getElementById('analyze-btn');
  const btnTxt = document.getElementById('btn-text');
  const spin   = document.getElementById('btn-spinner');

  btn.disabled = true;
  btnTxt.textContent = 'Analyse en cours...';
  spin.classList.remove('hidden');
  document.getElementById('results').classList.add('hidden');

  try {
    const resp = await fetch(`${API}/api/classify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      throw new Error(err.detail || `HTTP ${resp.status}`);
    }
    const data = await resp.json();
    renderResult(data, text);
    toast('Rapport analysé et sauvegardé.', 'success');
  } catch (e) {
    toast(`Erreur d'analyse : ${e.message}`, 'error');
  } finally {
    btn.disabled = false;
    btnTxt.textContent = 'Analyser le rapport';
    spin.classList.add('hidden');
  }
}

let _lastResult = null;

function copyResult() {
  if (!_lastResult) return;
  const d = _lastResult;
  const text = [
    `SafeReport AI — Résultat de classification`,
    `─────────────────────────────────────────`,
    `Catégorie  : ${CATEGORY_LABELS[d.anomaly_category] || d.anomaly_category}`,
    `Sévérité   : ${d.severity?.toUpperCase()}`,
    `Phase      : ${PHASE_LABELS[d.phase_of_flight] || d.phase_of_flight}`,
    `Aéronef    : ${d.aircraft_type !== 'unknown' ? d.aircraft_type : '—'}`,
    `Confiance  : ${CONF_LABELS[d.confidence] || d.confidence}`,
    `Score      : ${calcRiskScore(d.severity, d.confidence)}/100`,
    ``,
    `Résumé     : ${d.summary}`,
    `Mots-clés  : ${(d.keywords || []).join(', ')}`,
  ].join('\n');
  navigator.clipboard.writeText(text).then(() => {
    const icon = document.getElementById('copy-icon');
    icon.textContent = '✅';
    setTimeout(() => { icon.textContent = '📋'; }, 2000);
  });
}

function renderResult(data, originalText) {
  const severity   = data.severity   || 'unknown';
  const category   = data.anomaly_category || 'other';
  const phase      = data.phase_of_flight  || 'unknown';
  const aircraft   = data.aircraft_type    || 'unknown';
  const confidence = data.confidence       || 'medium';
  const keywords   = data.keywords || [];
  const summary    = data.summary  || '—';

  // Banner
  const banner = document.getElementById('severity-banner');
  banner.className = `severity-banner sev-${severity}`;

  const icons = { high: '🔴', medium: '🟡', low: '🟢' };
  const labels = { high: 'HAUTE SÉVÉRITÉ', medium: 'SÉVÉRITÉ MOYENNE', low: 'FAIBLE SÉVÉRITÉ' };
  document.getElementById('sev-icon').textContent  = icons[severity]  || '⚪';
  document.getElementById('sev-label').textContent = labels[severity] || severity.toUpperCase();

  const score = calcRiskScore(severity, confidence);
  document.getElementById('risk-score').textContent = `${score}/100`;

  // Metrics
  document.getElementById('m-category').textContent = CATEGORY_LABELS[category] || category;
  document.getElementById('m-phase').textContent    = PHASE_LABELS[phase]        || phase;
  document.getElementById('m-aircraft').textContent = aircraft !== 'unknown' ? aircraft : '—';

  // Confidence bar instead of plain text
  const confPct = { high: 90, medium: 55, low: 25 }[confidence] ?? 50;
  document.getElementById('m-confidence').innerHTML = `
    <div class="conf-bar-wrap">
      <div class="conf-bar-label">
        <span>${CONF_LABELS[confidence] || confidence}</span>
        <span>${confPct}%</span>
      </div>
      <div class="conf-bar-track">
        <div class="conf-bar-fill conf-${confidence}" style="width:0%"
             data-target="${confPct}"></div>
      </div>
    </div>`;
  // Animate the bar after paint
  requestAnimationFrame(() => {
    const fill = document.querySelector('.conf-bar-fill');
    if (fill) fill.style.width = fill.dataset.target + '%';
  });

  // Summary — typewriter effect
  typewrite(document.getElementById('result-summary'), summary);

  // Keywords chips
  const chips = document.getElementById('keyword-chips');
  chips.innerHTML = keywords.map(k => `<span class="kw-chip">${esc(k)}</span>`).join('');

  // Highlighted text
  document.getElementById('highlighted-text').innerHTML = highlightKeywords(originalText, keywords);

  _lastResult = data;

  // Show results
  document.getElementById('results').classList.remove('hidden');
  document.getElementById('results').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

let charts = {};

function destroyChart(id) {
  if (charts[id]) { charts[id].destroy(); delete charts[id]; }
}

const CHART_DEFAULTS = {
  responsive: true,
  plugins: { legend: { labels: { color: '#94a3b8' } } },
  scales: {
    x: { ticks: { color: '#94a3b8' }, grid: { color: '#334155' } },
    y: { ticks: { color: '#94a3b8' }, grid: { color: '#334155' } },
  },
};

async function loadDashboard() {
  showDashboardSkeleton();
  try {
    const resp = await fetch(`${API}/api/stats`);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const stats = await resp.json();
    renderDashboard(stats);
  } catch (e) {
    document.getElementById('dash-empty').classList.remove('hidden');
    document.getElementById('dash-empty').innerHTML = `<div class="empty-icon">⚠️</div><p>Erreur de chargement : ${e.message}<br/>Assurez-vous que le serveur tourne sur le bon port.</p>`;
  }
}

function renderDashboard(stats) {
  const total = stats.total || 0;

  if (total === 0) {
    document.getElementById('dash-empty').classList.remove('hidden');
    return;
  }
  document.getElementById('dash-empty').classList.add('hidden');

  // KPIs (animated)
  const byCat = stats.by_category || {};
  const bySev = stats.by_severity || {};
  const topCat = Object.entries(byCat).sort((a,b) => b[1]-a[1])[0];

  animateCount(document.getElementById('kpi-total'),      total);
  animateCount(document.getElementById('kpi-categories'), Object.keys(byCat).length);
  animateCount(document.getElementById('kpi-high'),       bySev['high'] || 0);
  document.getElementById('kpi-top-cat').textContent = topCat
    ? CATEGORY_LABELS[topCat[0]] || topCat[0]
    : '—';

  // Chart: categories (horizontal bar)
  destroyChart('cat');
  const catLabels = Object.keys(byCat).map(k => CATEGORY_LABELS[k] || k);
  const catData   = Object.values(byCat);
  charts['cat'] = new Chart(document.getElementById('chart-category'), {
    type: 'bar',
    data: {
      labels: catLabels,
      datasets: [{ data: catData, backgroundColor: 'rgba(59,130,246,0.7)',
        borderColor: 'rgba(59,130,246,1)', borderWidth: 1 }],
    },
    options: { ...CHART_DEFAULTS, indexAxis: 'y',
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color:'#94a3b8' }, grid: { color:'#334155' } },
        y: { ticks: { color:'#f1f5f9', font: { size: 11 } }, grid: { display: false } },
      },
    },
  });

  // Chart: severity (doughnut)
  destroyChart('sev');
  const sevOrder = ['high','medium','low'];
  charts['sev'] = new Chart(document.getElementById('chart-severity'), {
    type: 'doughnut',
    data: {
      labels: ['Haute 🔴', 'Moyenne 🟡', 'Faible 🟢'],
      datasets: [{
        data: sevOrder.map(k => bySev[k] || 0),
        backgroundColor: ['rgba(239,68,68,.7)','rgba(245,158,11,.7)','rgba(34,197,94,.7)'],
        borderColor: ['#ef4444','#f59e0b','#22c55e'],
        borderWidth: 1,
      }],
    },
    options: { responsive: true, plugins: { legend: { labels: { color:'#94a3b8' } } } },
  });

  // Chart: phase of flight (bar)
  destroyChart('phase');
  const byPhase = stats.by_phase || {};
  const phaseLabels = Object.keys(byPhase).map(k => PHASE_LABELS[k] || k);
  const phaseData   = Object.values(byPhase);
  charts['phase'] = new Chart(document.getElementById('chart-phase'), {
    type: 'bar',
    data: {
      labels: phaseLabels,
      datasets: [{ data: phaseData, backgroundColor: 'rgba(168,85,247,.7)',
        borderColor:'rgba(168,85,247,1)', borderWidth:1 }],
    },
    options: { ...CHART_DEFAULTS, plugins: { legend: { display: false } } },
  });

  // Keyword cloud
  const kwFreq = stats.top_keywords || {};
  const kwCloud = document.getElementById('kw-cloud');
  if (kwCloud) {
    const entries = Object.entries(kwFreq).sort((a,b) => b[1]-a[1]).slice(0, 30);
    if (entries.length) {
      const maxCount = entries[0][1] || 1;
      kwCloud.innerHTML = entries.map(([kw, count]) => {
        const size = 0.75 + (count / maxCount) * 0.7;
        return `<span class="kw-cloud-word" style="font-size:${size.toFixed(2)}rem;opacity:${(0.5 + count/maxCount*0.5).toFixed(2)}" title="${count} occurrence(s)">${esc(kw)}</span>`;
      }).join('');
    } else {
      kwCloud.innerHTML = '<p style="color:var(--text-muted);font-size:.85rem;padding:8px">Pas encore de données de mots-clés.</p>';
    }
  }

  // Chart: timeline (line)
  destroyChart('time');
  const byDay = (stats.by_day || []).slice().reverse();
  charts['time'] = new Chart(document.getElementById('chart-timeline'), {
    type: 'line',
    data: {
      labels: byDay.map(d => d.day),
      datasets: [{
        label: 'Rapports analysés',
        data: byDay.map(d => d.count),
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59,130,246,.1)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#3b82f6',
      }],
    },
    options: { ...CHART_DEFAULTS,
      plugins: { legend: { labels: { color:'#94a3b8' } } },
    },
  });
}

// ── History ───────────────────────────────────────────────────────────────────

let historyPage = 1;
let searchTimer = null;

function quickFilter(type, value) {
  // Toggle chip active state
  document.querySelectorAll('.qf-chip').forEach(c => c.classList.remove('active'));
  if (value) {
    event.target.classList.add('active');
    // Deactivate the other filter type
    if (type === 'severity') {
      document.getElementById('filter-sev').value = value;
      document.getElementById('filter-cat').value = '';
    } else {
      document.getElementById('filter-cat').value = value;
      document.getElementById('filter-sev').value = '';
    }
  } else {
    document.getElementById('filter-sev').value = '';
    document.getElementById('filter-cat').value = '';
    // Mark "Tous" chip active
    event.target.classList.add('active');
  }
  historyPage = 1;
  loadHistory();
}

function debounceSearch() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { historyPage = 1; loadHistory(); }, 350);
}

async function loadHistory() {
  showHistorySkeleton();
  const search   = document.getElementById('search-input').value;
  const category = document.getElementById('filter-cat').value;
  const severity = document.getElementById('filter-sev').value;

  const params = new URLSearchParams({
    page: historyPage, per_page: 15,
    search, category, severity,
  });

  try {
    const resp = await fetch(`${API}/api/history?${params}`);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    renderHistory(data);
  } catch (e) {
    const empty = document.getElementById('history-empty');
    empty.classList.remove('hidden');
    empty.innerHTML = `<div class="empty-icon">⚠️</div><p>Erreur de chargement : ${e.message}<br/>Assurez-vous que le serveur tourne sur le bon port.</p>`;
  }
}

function hlSearch(text, term) {
  if (!term || !term.trim()) return esc(text);
  const safe = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return esc(text).replace(new RegExp(safe, 'gi'), m => `<mark class="search-hl">${m}</mark>`);
}

function renderHistory(data) {
  // Cache items by id for modal use
  (data.items || []).forEach(r => { _historyCache[r.id] = r; });

  const tbody = document.getElementById('history-tbody');
  const empty = document.getElementById('history-empty');

  if (!data.items || data.items.length === 0) {
    tbody.innerHTML = '';
    empty.classList.remove('hidden');
    document.getElementById('pagination').innerHTML = '';
    return;
  }
  empty.classList.add('hidden');

  const searchTerm = document.getElementById('search-input').value;
  tbody.innerHTML = data.items.map(r => `
    <tr onclick="openModal(${r.id})">
      <td style="white-space:nowrap;color:var(--text-muted)">${formatDate(r.created_at)}</td>
      <td><div class="excerpt" title="${esc(r.full_text || '')}">${hlSearch(r.text_excerpt || '', searchTerm)}</div></td>
      <td><span class="badge-category">${CATEGORY_LABELS[r.anomaly_category] || esc(r.anomaly_category || '—')}</span></td>
      <td><span class="badge badge-${r.severity}">${r.severity?.toUpperCase() || '—'}</span></td>
      <td>${PHASE_LABELS[r.phase_of_flight] || esc(r.phase_of_flight || '—')}</td>
      <td><div class="summary-cell" title="${esc(r.summary || '')}">${esc(r.summary || '—')}</div></td>
      <td>
        <button class="delete-btn" onclick="event.stopPropagation();deleteReport(${r.id})" title="Supprimer">🗑</button>
      </td>
    </tr>
  `).join('');

  renderPagination(data.total, data.page, data.per_page);
}

function renderPagination(total, page, perPage) {
  const pages = Math.ceil(total / perPage);
  const pg = document.getElementById('pagination');
  if (pages <= 1) { pg.innerHTML = ''; return; }

  let html = '';
  if (page > 1) html += `<button class="page-btn" onclick="goPage(${page-1})">← Préc.</button>`;

  const start = Math.max(1, page-2);
  const end   = Math.min(pages, page+2);
  for (let i = start; i <= end; i++) {
    html += `<button class="page-btn ${i===page?'active':''}" onclick="goPage(${i})">${i}</button>`;
  }

  if (page < pages) html += `<button class="page-btn" onclick="goPage(${page+1})">Suiv. →</button>`;
  pg.innerHTML = html;
}

function goPage(p) {
  historyPage = p;
  loadHistory();
  document.getElementById('tab-history').scrollIntoView({ behavior: 'smooth' });
}

async function deleteReport(id) {
  if (!confirm('Supprimer ce rapport de l\'historique ?')) return;
  await fetch(`${API}/api/history/${id}`, { method: 'DELETE' });
  closeModal();
  loadHistory();
  if (activeTab === 'dashboard') loadDashboard();
  toast('Rapport supprimé.', 'info');
}

// ── History detail modal ──────────────────────────────────────────────────────

let _historyCache = {};

async function openModal(id) {
  _modalReportId = id;
  let r = _historyCache[id];
  if (!r) {
    try {
      const resp = await fetch(`${API}/api/history?per_page=1&page=1`);
      // fallback: search all items for matching id
    } catch(_) {}
  }
  if (!r) { toast('Impossible de charger les détails.', 'error'); return; }

  const icons  = { high: '🔴', medium: '🟡', low: '🟢' };
  const labels = { high: 'HAUTE SÉVÉRITÉ', medium: 'SÉVÉRITÉ MOYENNE', low: 'FAIBLE SÉVÉRITÉ' };
  const sev    = r.severity || 'low';

  document.getElementById('modal-title').textContent = `Rapport #${r.id} — ${formatDate(r.created_at)}`;
  document.getElementById('modal-banner').className  = `modal-banner sev-${sev}`;
  document.getElementById('modal-banner').innerHTML  = `
    <span style="font-size:1.6rem">${icons[sev] || '⚪'}</span>
    <div>
      <div style="font-weight:700;font-size:1rem">${labels[sev] || sev.toUpperCase()}</div>
      <div style="font-size:.82rem;opacity:.8">Score de risque : ${calcRiskScore(sev, r.confidence)}/100</div>
    </div>`;

  document.getElementById('modal-meta').innerHTML = [
    { label: 'Catégorie',  value: CATEGORY_LABELS[r.anomaly_category] || r.anomaly_category },
    { label: 'Phase',      value: PHASE_LABELS[r.phase_of_flight]      || r.phase_of_flight },
    { label: 'Aéronef',   value: r.aircraft_type !== 'unknown' ? r.aircraft_type : '—' },
    { label: 'Confiance',  value: CONF_LABELS[r.confidence]            || r.confidence },
  ].map(m => `
    <div class="modal-meta-item">
      <span class="modal-meta-label">${m.label}</span>
      <span class="modal-meta-value">${esc(m.value || '—')}</span>
    </div>`).join('');

  document.getElementById('modal-summary').textContent = r.summary || '—';

  const kws = Array.isArray(r.keywords) ? r.keywords : [];
  document.getElementById('modal-keywords').innerHTML =
    kws.length ? kws.map(k => `<span class="kw-chip">${esc(k)}</span>`).join('') : '<em style="color:var(--text-muted)">Aucun</em>';

  document.getElementById('modal-fulltext').innerHTML =
    highlightKeywords(r.full_text || r.text_excerpt || '—', kws);

  document.getElementById('modal-overlay').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeModal(e) {
  if (e && e.target !== document.getElementById('modal-overlay')) return;
  document.getElementById('modal-overlay').classList.add('hidden');
  document.body.style.overflow = '';
}

let _modalReportId = null;

function reAnalyzeFromModal() {
  const r = _historyCache[_modalReportId];
  if (!r) return;
  closeModal();
  showTab('analyze');
  const ta = document.getElementById('report-input');
  ta.value = r.full_text || '';
  ta.dispatchEvent(new Event('input'));
  setTimeout(() => analyzeReport(), 100);
}

function copyModalText() {
  const r = _historyCache[_modalReportId];
  if (!r) return;
  navigator.clipboard.writeText(r.full_text || '').then(() =>
    toast('Texte copié dans le presse-papiers.', 'success', 2500)
  );
}

function exportCSV() {
  window.location.href = `${API}/api/export`;
}

// ── Batch processing ──────────────────────────────────────────────────────────

let batchRows = [];       // parsed CSV rows (objects)
let batchNarrativeCol = '';
let batchResults = [];    // classified results
let batchStopped = false;

// RFC-4180 CSV parser
function parseCSV(text) {
  const rows = [];
  let row = [], field = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') { if (text[i+1] === '"') { field += '"'; i++; } else inQ = false; }
      else field += c;
    } else {
      if      (c === '"') { inQ = true; }
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n') { row.push(field); field = ''; rows.push(row); row = []; }
      else if (c !== '\r') { field += c; }
    }
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

function csvToObjects(rows) {
  if (rows.length < 2) return { headers: [], objects: [] };
  const headers = rows[0].map(h => h.trim());
  const objects = rows.slice(1).map(r => {
    const obj = {};
    headers.forEach((h, i) => { obj[h] = (r[i] || '').trim(); });
    return obj;
  });
  return { headers, objects };
}

function detectNarrativeCol(headers) {
  const candidates = ['Narrative', 'narrative', 'NARRATIVE', 'text', 'Text', 'report', 'Report', 'description'];
  for (const c of candidates) if (headers.includes(c)) return c;
  return headers[0] || '';
}

function batchDragOver(e) {
  e.preventDefault();
  document.getElementById('drop-zone').classList.add('drag-over');
}
function batchDragLeave() {
  document.getElementById('drop-zone').classList.remove('drag-over');
}
function batchDrop(e) {
  e.preventDefault();
  batchDragLeave();
  const file = e.dataTransfer.files[0];
  if (file) loadBatchFile(file);
}
function batchFileSelected(e) {
  const file = e.target.files[0];
  if (file) loadBatchFile(file);
}

async function loadBatchFile(file) {
  if (!file.name.endsWith('.csv')) {
    showBatchEmpty('Le fichier doit être au format CSV.');
    return;
  }
  const text = await file.text();
  const rows = parseCSV(text);
  const { headers, objects } = csvToObjects(rows);

  if (objects.length === 0) {
    showBatchEmpty('Le fichier CSV est vide ou mal formaté.');
    return;
  }

  batchRows = objects;
  batchNarrativeCol = detectNarrativeCol(headers);

  // Populate column selector
  const sel = document.getElementById('batch-col-select');
  sel.innerHTML = headers.map(h =>
    `<option value="${esc(h)}" ${h === batchNarrativeCol ? 'selected' : ''}>${esc(h)}</option>`
  ).join('');

  document.getElementById('batch-filename').textContent = file.name;
  document.getElementById('batch-rowcount').textContent = `${objects.length} lignes`;
  document.getElementById('batch-config').classList.remove('hidden');
  document.getElementById('drop-zone').classList.add('hidden');
  document.getElementById('batch-results').classList.add('hidden');
  document.getElementById('batch-empty').classList.add('hidden');
}

async function startBatch() {
  const col   = document.getElementById('batch-col-select').value;
  const limit = parseInt(document.getElementById('batch-limit').value) || 0;

  let items = batchRows.map(r => r[col] || '').filter(t => t.trim().length >= 50);
  if (limit > 0) items = items.slice(0, limit);

  if (items.length === 0) {
    showBatchEmpty(`Aucun texte utilisable dans la colonne "${col}".`);
    return;
  }

  // UI: start
  const btn = document.getElementById('batch-start-btn');
  btn.disabled = true;
  document.getElementById('batch-btn-text').textContent = 'Classification…';
  document.getElementById('batch-spinner').classList.remove('hidden');
  document.getElementById('batch-progress-wrap').classList.remove('hidden');
  document.getElementById('batch-results').classList.add('hidden');
  document.getElementById('batch-empty').classList.add('hidden');

  batchResults = [];
  batchStopped = false;
  const tbody = document.getElementById('batch-tbody');
  tbody.innerHTML = '';

  for (let i = 0; i < items.length; i++) {
    if (batchStopped) break;
    const text = items[i];
    const pct = Math.round((i / items.length) * 100);

    document.getElementById('batch-progress-bar').style.width = `${pct}%`;
    document.getElementById('batch-progress-label').textContent = `Classification du rapport ${i+1} / ${items.length}…`;
    document.getElementById('batch-progress-count').textContent = `${pct}%`;
    document.getElementById('batch-current-text').textContent = text.slice(0, 120) + '…';

    let result = null;
    let errMsg = '';

    // Up to 3 attempts with exponential backoff on rate-limit (429)
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const resp = await fetch(`${API}/api/classify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text }),
        });
        if (resp.ok) {
          result = await resp.json();
          break;
        }
        if (resp.status === 429) {
          errMsg = 'Rate limit (429)';
          // Wait 4s, 8s before retrying
          await new Promise(r => setTimeout(r, 4000 * (attempt + 1)));
        } else {
          const body = await resp.json().catch(() => ({}));
          errMsg = `HTTP ${resp.status}${body.detail ? ' — ' + body.detail : ''}`;
          break; // non-retryable error
        }
      } catch (e) {
        errMsg = e.message;
        break;
      }
    }

    batchResults.push({ text, result });

    // Add row to table live
    const tr = document.createElement('tr');
    if (result) {
      tr.innerHTML = `
        <td style="color:var(--text-muted);font-size:.8rem">${i+1}</td>
        <td><div class="excerpt">${esc(text.slice(0,100))}</div></td>
        <td><span class="badge-category">${CATEGORY_LABELS[result.anomaly_category] || result.anomaly_category}</span></td>
        <td><span class="badge badge-${result.severity}">${result.severity?.toUpperCase()}</span></td>
        <td>${PHASE_LABELS[result.phase_of_flight] || result.phase_of_flight}</td>
        <td>${CONF_LABELS[result.confidence] || result.confidence}</td>
        <td><div class="summary-cell">${esc(result.summary || '—')}</div></td>`;
    } else {
      tr.innerHTML = `<td>${i+1}</td><td colspan="6" style="color:var(--high);font-size:.82rem">⚠️ ${esc(errMsg || 'Erreur inconnue')}</td>`;
    }
    tbody.appendChild(tr);

    if (i < items.length - 1) await new Promise(r => setTimeout(r, 1000));
  }

  // Done
  document.getElementById('batch-progress-bar').style.width = '100%';
  document.getElementById('batch-progress-label').textContent = '✅ Classification terminée !';
  document.getElementById('batch-current-text').textContent = '';

  const ok = batchResults.filter(r => r.result).length;
  document.getElementById('batch-results-title').textContent =
    `${ok} rapport(s) classifié(s) sur ${batchResults.length}`;
  document.getElementById('batch-results').classList.remove('hidden');

  btn.disabled = false;
  document.getElementById('batch-btn-text').textContent = 'Relancer';
  document.getElementById('batch-spinner').classList.add('hidden');
}

function downloadBatchCSV() {
  if (!batchResults.length) return;
  const headers = ['text_excerpt','anomaly_category','severity','phase_of_flight',
                   'aircraft_type','confidence','keywords','summary'];
  const lines = [headers.join(',')];
  batchResults.forEach(({ text, result }) => {
    if (!result) return;
    const row = [
      text.slice(0,150),
      result.anomaly_category, result.severity, result.phase_of_flight,
      result.aircraft_type, result.confidence,
      (result.keywords || []).join('; '),
      result.summary,
    ].map(v => `"${String(v || '').replace(/"/g, '""')}"`);
    lines.push(row.join(','));
  });
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'safereport_batch_results.csv';
  a.click();
}

function resetBatch() {
  batchStopped = true;
  batchRows = []; batchResults = [];
  document.getElementById('batch-config').classList.add('hidden');
  document.getElementById('batch-progress-wrap').classList.add('hidden');
  document.getElementById('batch-results').classList.add('hidden');
  document.getElementById('batch-empty').classList.add('hidden');
  document.getElementById('drop-zone').classList.remove('hidden');
  document.getElementById('csv-input').value = '';
}

function showBatchEmpty(msg) {
  const el = document.getElementById('batch-empty');
  el.classList.remove('hidden');
  document.getElementById('batch-empty-msg').textContent = msg;
}

// ── Boot ──────────────────────────────────────────────────────────────────────

// Keyboard shortcuts
document.addEventListener('keydown', e => {
  const tag = document.activeElement?.tagName;
  const typing = tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT';

  if (e.key === 'Escape') {
    closeModal();
    document.getElementById('shortcut-overlay').classList.add('hidden');
    return;
  }
  if (e.key === '?' && !typing) { openShortcuts(); return; }
  if (e.altKey) {
    const tabs = ['analyze','batch','dashboard','history'];
    const idx  = parseInt(e.key) - 1;
    if (idx >= 0 && idx < tabs.length) { e.preventDefault(); showTab(tabs[idx]); }
  }
});
document.getElementById('report-input').addEventListener('keydown', e => {
  if (e.ctrlKey && e.key === 'Enter') analyzeReport();
});
