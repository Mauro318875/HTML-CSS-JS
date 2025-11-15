// --- CONFIG ---
const BASES = ["http://127.0.0.1:3000", "http://localhost:3000"]; // cambia puerto si usas otro
const ENDPOINT = "/games"; // si tu backend está usando /games-all, cambia aquí a "/games-all"

// --- UTILS ---
const qs  = (s, p=document) => p.querySelector(s);
const qsa = (s, p=document) => [...p.querySelectorAll(s)];
const safe = v => (v === null || v === undefined || v === "") ? "—" : String(v);
const fmtPrice = v => (v == null ? "—" :
  new Intl.NumberFormat("es-MX",{style:"currency",currency:"MXN",maximumFractionDigits:0}).format(Number(v)));
function el(tag, cls, html) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html !== undefined) n.innerHTML = html;
  return n;
}
async function apiGet(path){
  let lastErr;
  for (const base of BASES){
    try {
      const r = await fetch(base + path, { credentials:"omit" });
      if (r.ok) return await r.json();
      lastErr = new Error(`HTTP ${r.status}`);
    } catch(e){ lastErr = e; }
  }
  throw lastErr || new Error("No se pudo conectar al backend");
}

// --- RENDER ---
function renderCard(g){
  const art = el("article","game-card");
  art.dataset.link = `gameInfo.html?id=${g.id}`;

  const media = el("div","game-card__media");
  media.style.backgroundImage = `url('${safe(g.image_url) === "—" ? "../Imagenes/placeholder_cover.png" : g.image_url}')`;

  const body  = el("div","game-card__body");
  const head  = el("header","game-card__head");
  const title = el("h2","game-card__title", safe(g.title));

  const meta  = el("div","game-card__meta");
  meta.append(
    el("span","badge", safe(g.genre)),         // género
    el("span","price", fmtPrice(g.price))      // precio
  );
  head.append(title, meta);

  const descText = safe(g.short_description || g.description);
  const desc = el("p","game-card__desc", descText);

  const actions = el("div","game-card__actions");
  const btn1 = el("button","btn btn--primary","Ver detalles");
  btn1.dataset.link = `gameInfo.html?id=${g.id}`;
  const btn2 = el("button","btn btn--ghost","Añadir a lista");
  actions.append(btn1, btn2);

  const foot = el("footer","game-card__foot");
  foot.append(
    el("span","label","Duración del contrato: "),
    el("span","contract-duration", safe(g.contract_duration))
  );

  body.append(head, desc, actions, foot);
  art.append(media, body);
  return art;
}

async function loadGames(){
  // Garantiza que exista #catalog
  let grid = qs("#catalog");
  if (!grid){
    const main = qs("main.page") || document.body;
    grid = el("section","catalog"); grid.id = "catalog";
    main.appendChild(grid);
  }
  grid.innerHTML = "<p>Cargando juegos…</p>";

  try{
    const data = await apiGet(ENDPOINT);
    if (!Array.isArray(data) || data.length === 0){
      grid.innerHTML = "<p>No hay juegos aprobados aún.</p>";
      return;
    }
    grid.innerHTML = "";
    data.forEach(g => grid.append(renderCard(g)));
  }catch(err){
    console.error("API error:", err);
    grid.innerHTML = `<p style="color:#f99">Error: ${safe(err.message)}</p>`;
  }
}

// Navegación por data-link
document.addEventListener("DOMContentLoaded", () => {
  document.body.addEventListener("click", (ev) => {
    const btn  = ev.target.closest("[data-link]");
    const card = ev.target.closest(".game-card[data-link]");
    const link = btn?.dataset.link || card?.dataset.link;
    if (link) { window.location.href = link; }
  });
  loadGames();
});
