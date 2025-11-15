/* =================== CONFIG =================== */
const API = 'http://localhost:3000'; // tu backend
const safe = v => (v === null || v === undefined || v === '' ? '—' : v);

/* =================== TABS =================== */
const tabUsers   = document.getElementById('tabUsers');
const tabGames   = document.getElementById('tabGames');
const usersPanel = document.getElementById('usersPanel');
const gamesPanel = document.getElementById('gamesPanel');

function showPanel(which) {
  const isUsers = which === 'users';
  tabUsers?.classList.toggle('active', isUsers);
  tabGames?.classList.toggle('active', !isUsers);
  usersPanel?.classList.toggle('active', isUsers);
  gamesPanel?.classList.toggle('active', !isUsers);
}

tabUsers?.addEventListener('click', () => showPanel('users'));
tabGames?.addEventListener('click', () => {
  showPanel('games');
  // carga juegos la primera vez que abre la pestaña
  if (!gamesGrid.dataset.loaded) { loadPendingGames(); gamesGrid.dataset.loaded = '1'; }
});

/* =================== MODAL =================== */
const modal     = document.getElementById('deliverablesModal');
const modalList = document.getElementById('deliverablesList');

function openModal(){ if (!modal) return; modal.classList.add('show'); modal.setAttribute('aria-hidden', 'false'); }
function closeModal(){ if (!modal) return; modal.classList.remove('show'); modal.setAttribute('aria-hidden', 'true'); modalList && (modalList.innerHTML = ''); }

document.addEventListener('click', (e)=>{
  if (e.target.matches('[data-close-modal]')) closeModal();
});

/* =================== USUARIOS =================== */
const usersBody = document.getElementById('usersBody');

async function loadPendingUsers(){
  try{
    const res = await fetch(`${API}/pending-users`);
    const data = await res.json();
    if (!Array.isArray(data) || !data.length){
      usersBody.innerHTML = `<tr><td colspan="6">No hay usuarios pendientes.</td></tr>`;
      return;
    }
    usersBody.innerHTML = '';
    data.forEach(u=>{
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${safe(u.name)}</td>
        <td>${safe(u.email)}</td>
        <td>${safe(u.password)}</td>
        <td>${safe(u.idType)} (${safe(u.idNumber)})</td>
        <td>${u.idPhotoURL ? `<a href="${u.idPhotoURL}" target="_blank" rel="noopener">Ver foto</a>` : '—'}</td>
        <td class="actions">
          <button type="button" class="btn btn--ok" data-user-id="${u.id}" data-action="approve-user">✓ Aprobar</button>
          <button type="button" class="btn btn--danger" data-user-id="${u.id}" data-action="reject-user">✗ Rechazar</button>
        </td>
      `;
      usersBody.appendChild(tr);
    });
  }catch(err){
    console.error(err);
    usersBody.innerHTML = `<tr><td colspan="6">Error al cargar usuarios.</td></tr>`;
  }
}

/* Delegación para acciones de usuarios */
usersPanel?.addEventListener('click', async (e)=>{
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;

  const action = btn.dataset.action;
  const row    = btn.closest('tr');
  const email  = row?.children[1]?.textContent?.trim();
  const name   = row?.children[0]?.textContent?.trim();
  const pass   = row?.children[2]?.textContent?.trim();
  const id     = btn.dataset.userId;

  try{
    if (action === 'approve-user'){
      const r = await fetch(`${API}/approve`, {
        method: 'POST',
        headers: { 'Content-Type':'application/json' },
        body: JSON.stringify({ id, email, password: pass, nombre: name })
      });
      const j = await r.json();
      if (!j.success) throw new Error(j.error || 'Error al aprobar');
      row.remove();
    }
    if (action === 'reject-user'){
      const r = await fetch(`${API}/reject`, {
        method: 'POST',
        headers: { 'Content-Type':'application/json' },
        body: JSON.stringify({ id })
      });
      const j = await r.json();
      if (!j.success) throw new Error(j.error || 'Error al rechazar');
      row.remove();
    }
  }catch(err){
    alert(err.message);
  }
});

/* =================== JUEGOS =================== */
const gamesGrid = document.getElementById('gamesGrid');

function meta(label, value){
  // 1) Nunca mostrar "Deliverables" en Detalles
  if (String(label).toLowerCase().includes('deliverables')) {
    return document.createDocumentFragment(); // no pinta nada
  }
  // 2) Si no hay valor, omite el campo para evitar huecos
  if (value === null || value === undefined || value === '') {
    return document.createDocumentFragment();
  }
  // 3) Usa tu helper `safe` si existe; si no, fallback simple
  const _safe = (typeof safe === 'function')
    ? safe
    : (x => String(x ?? ''));

  const div = document.createElement('div');
  div.className = 'meta';
  div.innerHTML = `<b>${_safe(label)}:</b> ${_safe(value)}`;
  return div;
}


function renderGameCard(g){
  const card = document.createElement('article');
  card.className = 'card';
  card.dataset.card = 'game';
  card.dataset.gameId = g.id;

  const cover = document.createElement('div');
  cover.className = 'card__cover';
  if (g.image_url) cover.style.backgroundImage = `url(${g.image_url})`;

  const head = document.createElement('div');
  head.className = 'card__head';

  const title = document.createElement('h3');
  title.className = 'card__title';
  title.textContent = safe(g.title);

  const price = document.createElement('span');
  price.className = 'meta';
  price.textContent = `$${safe(g.price)}`;

  head.append(title, price);

  const metaBox = document.createElement('div');
  metaBox.className = 'card__meta';
  metaBox.append(
    meta('Descripción corta', g.short_description),
    meta('Género', g.genre),
    meta('Precio (USD)', g.price),
    meta('Plataformas', g.platforms),
    meta('Lenguajes', g.languages),
    meta('Duración contrato', g.contract_duration || g.agreement_type)
  );

  const detailsGrid = document.createElement('div');
  detailsGrid.className = 'details-grid';
  detailsGrid.append(
    meta('Descripción larga', g.description),
    meta('Estado', g.state),
    meta('Game Engine', g.game_engine),
    meta('N° jugadores', g.players_number),
    meta('Age Rating', g.age_rating),
    meta('Lanzamiento', g.release_date),
    meta('Tiempo desarrollo (meses)', g.development_time),
    meta('Tamaño archivo (MB)', g.file_size),
    meta('Resolución mínima', g.min_resolution),
    meta('Exclusividad', g.exclusivity),
    meta('Territorio', g.territory),
    meta('Modificación', g.modification_rights),
    meta('Distribución', g.distribution_rights),
    meta('Comercialización', g.commercial_rights),
    meta('Royalty', g.royalty),
    meta('Soporte post-venta', g.support),
    meta('Terceros', g.third_party_assets),
    meta('Notas dev', g.developer_notes),
    meta('Extra conditions', g.extra_conditions),
    meta('Deliverables (texto)', g.deliverables),
  );
  const details = document.createElement('div');
  details.className = 'details';
  details.appendChild(detailsGrid);

  const actions = document.createElement('div');
  actions.className = 'actions';
  actions.innerHTML = `
    <button type="button" class="btn btn--ghost"  data-action="toggle-details">Ver detalles</button>
    <button type="button" class="btn"            data-action="show-deliverables">Ver deliverables</button>
    <button type="button" class="btn btn--ok"    data-action="approve-game">Aprobar</button>
    <button type="button" class="btn btn--danger"data-action="reject-game">Rechazar</button>
  `;

  const body = document.createElement('div');
  body.className = 'card__body';
  body.append(head, metaBox, actions, details);

  card.append(cover, body);
  return card;
}

async function loadPendingGames(){
  try{
    const res = await fetch(`${API}/pending-games`);
    const data = await res.json();
    gamesGrid.innerHTML = '';
    if (!Array.isArray(data) || !data.length){
      gamesGrid.innerHTML = `<p class="loading">No hay juegos pendientes.</p>`;
      return;
    }
    data.forEach(g => gamesGrid.appendChild(renderGameCard(g)));
  }catch(err){
    console.error(err);
    gamesGrid.innerHTML = `<p class="loading">Error al cargar juegos.</p>`;
  }
}

/* ------- Deliverables helpers (REEMPLAZA TODO ESTE BLOQUE) ------- */

function pretty(k){ return k.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase()); }
function isAbsoluteUrl(p){ return /^https?:\/\//i.test(p); }

/** deliverables viene como string con un JSON array. Parsear robusto. */
function parseMaybeJsonArray(s){
  if (Array.isArray(s)) return s;
  if (typeof s !== 'string') return [];
  const t = s.trim();
  if (!t) return [];
  // Si es JSON válido -> array o string
  try {
    const v = JSON.parse(t);
    if (Array.isArray(v)) return v.filter(Boolean).map(String);
    if (typeof v === 'string') return [v];
  } catch(_) {
    // Extraer rutas del texto como fallback
    const m = t.match(/\b(?:pending|deliverables|game_imgs)\/[^\s",\]]+/gi);
    if (m) return m;
  }
  return [];
}

/** Junta todos los deliverables reales con tus nombres de columna */
function collectDeliverables(g){
  const items = [];

  // Campos "simples" en tu esquema (text)
  const singles = [
    'executable_build','source_code','game_assets','tech_docs',
    'marketing_materials','license_agreement','ownership_proof',
    'third_party_licenses','integration_docs','extra_files'
  ];
  singles.forEach(f => {
    if (g[f]) items.push({ label: pretty(f), field: f, path: String(g[f]).trim() });
  });

  // El campo deliverables (string -> JSON array con "pending/…")
  parseMaybeJsonArray(g.deliverables).forEach((p,i)=>{
    if (p) items.push({ label: `Deliverable ${i+1}`, field: 'deliverables', path: String(p).trim() });
  });

  // De-dup por path
  const seen = new Set();
  return items.filter(it => it.path && !seen.has(it.path) && seen.add(it.path));
}

/** Bucket: URLs absolutas -> null; 'game_imgs/...' -> game_imgs; resto -> deliverables */
function guessBucket(path){
  if (isAbsoluteUrl(path)) return null;
  if (path.startsWith('game_imgs/')) return 'game_imgs';
  // tus "pending/..." están en el bucket privado deliverables
  return 'deliverables';
}

/** Devuelve <a> para abrir el archivo: directo (URL) o firmado (Storage) */
async function linkFor(path, field, text){
  if (isAbsoluteUrl(path)){
    const a=document.createElement('a');
    a.href=path; a.target='_blank'; a.rel='noopener'; a.textContent=text;
    return a;
  }
  const bucket = guessBucket(path);
  // aceptar tanto 'deliverables/...', 'game_imgs/...' como 'pending/...'
  const clean = path.replace(/^(?:deliverables\/|game_imgs\/)/,'');
  const url = `${API}/signed-url?bucket=${encodeURIComponent(bucket)}&path=${encodeURIComponent(clean)}&expiresIn=300`;

  const r = await fetch(url);
  const j = await r.json();

  const a = document.createElement('a');
  a.href = j.url || '#'; a.target = '_blank'; a.rel = 'noopener';
  a.textContent = text + (j.url ? '' : ' — no accesible');
  return a;
}

async function openDeliverablesModal(game){
  if (!modal || !modalList){ alert('Modal no encontrado'); return; }
  modalList.innerHTML = '';

  const items = collectDeliverables(game);
  if (!items.length){
    modalList.innerHTML = `<li>No hay deliverables para este registro.</li>`;
    openModal(); return;
  }

  for (const it of items){
    const li = document.createElement('li');
    const name = it.path.split('/').pop();
    const a = await linkFor(it.path, it.field, `${it.label} — ${name}`);
    li.appendChild(a);
    modalList.appendChild(li);
  }
  openModal();
}


/* ------- Aprobar / Rechazar ------- */
async function approveGame(id, cardEl){
  const r = await fetch(`${API}/approve-game`,{
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ id })
  });
  const j = await r.json();
  if (!j.success) throw new Error(j.error || 'Error al aprobar');
  cardEl?.remove();
}
async function rejectGame(id, cardEl){
  const r = await fetch(`${API}/reject-game`,{
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ id })
  });
  const j = await r.json();
  if (!j.success) throw new Error(j.error || 'Error al rechazar');
  cardEl?.remove();
}

/* ------- Delegación de eventos en el grid ------- */
gamesGrid?.addEventListener('click', async (e)=>{
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const card = btn.closest('[data-card="game"]');
  if (!card) return;

  const id = card.dataset.gameId;
  // recupera el objeto juego desde la tarjeta (lo guardamos en dataset si quieres),
  // o vuelve a consultar por id si lo necesitas. Aquí lo reconstruimos a partir del DOM
  // Pero es mejor guardarlo cuando lo renders (simple):
  const game = window.__gamesCache?.[id];

  try{
    switch(btn.dataset.action){
      case 'toggle-details': {
        const details = card.querySelector('.details');
        details?.classList.toggle('show');
        btn.textContent = details?.classList.contains('show') ? 'Ocultar detalles' : 'Ver detalles';
        break;
      }
      case 'show-deliverables': {
        if (!game){ alert('No se encontró el juego en caché.'); break; }
        await openDeliverablesModal(game);
        break;
      }
      case 'approve-game': {
        await approveGame(id, card);
        break;
      }
      case 'reject-game': {
        await rejectGame(id, card);
        break;
      }
    }
  }catch(err){
    alert(err.message);
  }
});

/* Guardar en caché los juegos por id para el modal */
window.__gamesCache = {};
async function loadPendingGames(){
  try{
    const res = await fetch(`${API}/pending-games`);
    const data = await res.json();
    gamesGrid.innerHTML = '';
    if (!Array.isArray(data) || !data.length){
      gamesGrid.innerHTML = `<p class="loading">No hay juegos pendientes.</p>`;
      return;
    }
    data.forEach(g => {
      window.__gamesCache[g.id] = g;
      gamesGrid.appendChild(renderGameCard(g));
    });
  }catch(err){
    console.error(err);
    gamesGrid.innerHTML = `<p class="loading">Error al cargar juegos.</p>`;
  }
}

/* =================== INIT =================== */
document.addEventListener('DOMContentLoaded', ()=>{
  showPanel('users');
  loadPendingUsers();
});
