const API = "http://localhost:3000";

// Utilidades
const qs = (s, p=document) => p.querySelector(s);
const fmtPrice = v => (v==null ? "—" :
  new Intl.NumberFormat("es-MX",{style:"currency",currency:"MXN"}).format(Number(v)));
const safe = v => (v===null||v===undefined||v==="") ? "—" : String(v);

// Lee ?id=...
function getId(){
  const u = new URL(location.href);
  return u.searchParams.get("id");
}

// Render
function setHeader(game){
  const header = qs(".game-header");
  const title  = qs(".game-title");
  const sdesc  = qs(".short-description");

  header.style.backgroundImage = `url('${game.image_url || "../Imagenes/placeholder_cover.png"}')`;
  title.textContent = safe(game.title);
  sdesc.textContent = safe(game.short_description || game.description);
}

function setInfo(game){
  const grid = qs(".info-section .info-grid"); // la primera grid
  if (!grid) return;
  grid.innerHTML = `
    <p><strong>Género:</strong> ${safe(game.genre)}</p>
    <p><strong>Motor:</strong> ${safe(game.game_engine)}</p>
    <p><strong>Plataformas:</strong> ${safe(game.platforms)}</p>
    <p><strong>Tamaño:</strong> ${game.file_size!=null ? safe(game.file_size)+" GB" : "—"}</p>
    <p><strong>Resolución mínima:</strong> ${game.min_resolution!=null ? safe(game.min_resolution)+"p" : "—"}</p>
    <p><strong>Idiomas:</strong> ${safe(game.languages)}</p>
    <p><strong>Número de jugadores:</strong> ${safe(game.players_number)}</p>
    <p><strong>Clasificación por edad:</strong> ${safe(game.age_rating)}</p>
    <p><strong>Fecha de lanzamiento:</strong> ${safe(game.release_date)}</p>
    <p><strong>Tiempo de desarrollo:</strong> ${game.development_time!=null ? safe(game.development_time)+" meses" : "—"}</p>
  `;

  // Sección "Sobre el desarrollador"
  const devNotes = qs(".info-section:nth-of-type(2) p:last-of-type");
  if (devNotes) devNotes.innerHTML = `<strong>Notas del desarrollador:</strong> ${safe(game.developer_notes)}`;
}

function setContract(game){
  const grid = qs(".contract-grid");
  if (!grid) return;
  grid.innerHTML = `
    <p><strong>Precio:</strong> ${fmtPrice(game.price)}</p>
    <p><strong>Duración del contrato:</strong> ${safe(game.contract_duration)}</p>
    <p><strong>Exclusividad:</strong> ${safe(game.exclusivity)}</p>
    <p><strong>Territorio:</strong> ${safe(game.territory)}</p>
    <p><strong>Derechos comerciales:</strong> ${safe(game.commercial_rights)}</p>
    <p><strong>Derechos de modificación:</strong> ${safe(game.modification_rights)}</p>
    <p><strong>Derechos de distribución:</strong> ${safe(game.distribution_rights)}</p>
    <p><strong>Regalías:</strong> ${game.royalty!=null ? safe(game.royalty)+"%" : "—"}</p>
  `;

  const extra = qs(".contract-section + p, .contract-section .extra-conditions");
  // En tu HTML original, las condiciones adicionales están como <p> debajo de la grid
  // Buscamos ese <p> (o creamos uno si no existe)
  let extraP = qs(".contract-section").querySelector(".extra-conditions");
  if (!extraP) {
    extraP = document.createElement("p");
    extraP.className = "extra-conditions";
    qs(".contract-section").appendChild(extraP);
  }
  extraP.innerHTML = `<strong>Condiciones adicionales:</strong> ${safe(game.extra_conditions)}`;
}

async function load(){
  const id = getId();
  if (!id){
    alert("Falta el id del juego en la URL (?id=...)");
    return;
  }
  try{
    const r = await fetch(`${API}/games/${encodeURIComponent(id)}`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const game = await r.json();

    setHeader(game);
    setInfo(game);
    setContract(game);
  }catch(err){
    console.error(err);
    alert("No se pudo cargar la información del juego.");
  }
}

document.addEventListener("DOMContentLoaded", load);
