// ==========================================
// LudoBiblioteca - Dashboard (js/app.js)
// ==========================================
import { db } from "./firebase-config.js";
import {
  collection,
  getDocs,
  addDoc
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// ==========================================
// REFERENCIAS AL DOM
// ==========================================
const totalJuegosEl = document.getElementById("total-juegos");
const totalJugadoresEl = document.getElementById("total-jugadores");
const totalPartidasEl = document.getElementById("total-partidas");

const listaJuegosEl = document.getElementById("lista-juegos");
const listaJugadoresEl = document.getElementById("lista-jugadores");
const listaPartidasEl = document.getElementById("lista-partidas");

// Modal de juego
const modalJuego = document.getElementById("modal-juego");
const btnAbrirModal = document.querySelector(".section-card:nth-child(1) .btn-secondary");
const btnCerrarModal = document.getElementById("btn-cerrar-modal");
const btnCancelar = document.getElementById("btn-cancelar");
const formJuego = document.getElementById("form-juego");

// Buscador BGG dentro del modal
const btnBuscarBGG = document.getElementById("btn-buscar-bgg");
const inputTitulo = document.getElementById("titulo");
const statusBgg = document.getElementById("bgg-status");
const resultadosDiv = document.getElementById("bgg-resultados");
const previewContainer = document.getElementById("preview-container");
const imgPreview = document.getElementById("img-preview");

// Endpoints XML API2 de BoardGameGeek
const BGG_API_SEARCH = "https://boardgamegeek.com/xmlapi2/search";
const BGG_API_THING = "https://boardgamegeek.com/xmlapi2/thing";

// ==========================================
// 1. CARGAR Y RENDERIZAR DASHBOARD
// ==========================================
async function cargarDashboard() {
  try {
    const [juegosSnap, jugadoresSnap, partidasSnap] = await Promise.all([
      getDocs(collection(db, "juegos")),
      getDocs(collection(db, "jugadores")),
      getDocs(collection(db, "partidas"))
    ]);

    if (totalJuegosEl) totalJuegosEl.innerText = juegosSnap.size;
    if (totalJugadoresEl) totalJugadoresEl.innerText = jugadoresSnap.size;
    if (totalPartidasEl) totalPartidasEl.innerText = partidasSnap.size;

    renderJuegos(juegosSnap);
    renderJugadores(jugadoresSnap);
    renderPartidas(partidasSnap);
  } catch (error) {
    console.error("Error cargando los datos de Firebase:", error);
  }
}

function renderJuegos(juegosSnap) {
  if (!listaJuegosEl) return;

  if (juegosSnap.empty) {
    listaJuegosEl.innerHTML = `<p class="empty-text">No hay juegos cargados aún.</p>`;
    return;
  }

  listaJuegosEl.innerHTML = "";
  juegosSnap.forEach((docSnap) => {
    const juego = docSnap.data();
    const div = document.createElement("div");
    div.className = "juego-item-mini";
    div.style.cssText =
      "display:flex; align-items:center; gap:0.75rem; padding:0.5rem 0; border-bottom:1px solid var(--border-color);";

    const imagen = juego.imagenUrl || "https://via.placeholder.com/40";
    div.innerHTML = `
      <img src="${imagen}" alt="${juego.titulo}" style="width:40px; height:40px; object-fit:cover; border-radius:4px;">
      <div>
        <strong style="font-size:0.9rem; display:block;">${juego.titulo}</strong>
        <span style="font-size:0.75rem; color:var(--text-muted);">${juego.minJugadores}-${juego.maxJugadores} jug. | ${juego.duracion} min</span>
      </div>
    `;
    listaJuegosEl.appendChild(div);
  });
}

function renderJugadores(jugadoresSnap) {
  if (!listaJugadoresEl) return;

  if (jugadoresSnap.empty) {
    listaJugadoresEl.innerHTML = `<p class="empty-text">No hay jugadores añadidos.</p>`;
    return;
  }

  listaJugadoresEl.innerHTML = "";
  jugadoresSnap.forEach((docSnap) => {
    const jugador = docSnap.data();
    const div = document.createElement("div");
    div.className = "jugador-item-mini";
    div.style.cssText =
      "display:flex; align-items:center; gap:0.75rem; padding:0.5rem 0; border-bottom:1px solid var(--border-color);";

    const inicial = (jugador.nombre || "?").charAt(0).toUpperCase();
    const colorFicha = jugador.color || "#10b981";
    const avatarHtml = jugador.avatarUrl
      ? `<img src="${jugador.avatarUrl}" alt="${jugador.nombre}" style="width:36px; height:36px; object-fit:cover; border-radius:50%;">`
      : `<span style="display:inline-flex; align-items:center; justify-content:center; width:36px; height:36px; border-radius:50%; background:${colorFicha}; color:#fff; font-weight:700; font-size:0.85rem;">${inicial}</span>`;

    const detalleSecundario = [
      jugador.apodo ? `"${jugador.apodo}"` : null,
      jugador.nivel || null,
      jugador.juegoFavorito ? `Fav: ${jugador.juegoFavorito}` : null
    ]
      .filter(Boolean)
      .join(" · ");

    div.innerHTML = `
      ${avatarHtml}
      <div>
        <strong style="font-size:0.9rem; display:block;">${jugador.nombre}</strong>
        <span style="font-size:0.75rem; color:var(--text-muted);">${detalleSecundario || "Sin detalles extra"}</span>
      </div>
    `;
    listaJugadoresEl.appendChild(div);
  });
}

function formatearFechaDashboard(valor) {
  if (!valor) return "";
  if (typeof valor === "string") return valor;
  if (valor.toDate) return valor.toDate().toISOString().split("T")[0];
  return "";
}

function renderPartidas(partidasSnap) {
  if (!listaPartidasEl) return;

  if (partidasSnap.empty) {
    listaPartidasEl.innerHTML = `<p class="empty-text">No hay partidas registradas.</p>`;
    return;
  }

  const partidas = [];
  partidasSnap.forEach((docSnap) => {
    partidas.push(docSnap.data());
  });

  partidas.sort((a, b) => {
    const tA = a.fechaCreacion?.toMillis ? a.fechaCreacion.toMillis() : new Date(a.fechaCreacion || 0).getTime();
    const tB = b.fechaCreacion?.toMillis ? b.fechaCreacion.toMillis() : new Date(b.fechaCreacion || 0).getTime();
    return tB - tA;
  });

  listaPartidasEl.innerHTML = "";
  partidas.slice(0, 5).forEach((partida) => {
    const div = document.createElement("div");
    div.className = "partida-item-mini";
    div.style.cssText =
      "display:flex; justify-content:space-between; align-items:center; gap:0.75rem; padding:0.5rem 0; border-bottom:1px solid var(--border-color);";

    const tituloJuego = partida.juegoTitulo || partida.juego || "Partida";
    const ganadorTexto = partida.ganador ? `Ganador: ${partida.ganador}` : "Sin ganador registrado";
    const fechaTexto = formatearFechaDashboard(partida.fecha);

    div.innerHTML = `
      <div>
        <strong style="font-size:0.9rem; display:block;">${tituloJuego}</strong>
        <span style="font-size:0.75rem; color:var(--text-muted);">${ganadorTexto}</span>
      </div>
      <span style="font-size:0.75rem; color:var(--text-muted);">${fechaTexto}</span>
    `;
    listaPartidasEl.appendChild(div);
  });
}
// ==========================================
// 2. CONTROL DEL MODAL DE JUEGO
// ==========================================
function abrirModal() {
  if (modalJuego) modalJuego.classList.add("active");
}

function cerrarModal() {
  if (!modalJuego) return;
  modalJuego.classList.remove("active");
  if (formJuego) formJuego.reset();
  if (statusBgg) statusBgg.innerText = "";
  if (resultadosDiv) {
    resultadosDiv.style.display = "none";
    resultadosDiv.innerHTML = "";
  }
  if (previewContainer) previewContainer.style.display = "none";
  if (imgPreview) imgPreview.src = "";
}

if (btnAbrirModal) btnAbrirModal.addEventListener("click", abrirModal);
if (btnCerrarModal) btnCerrarModal.addEventListener("click", cerrarModal);
if (btnCancelar) btnCancelar.addEventListener("click", cerrarModal);

if (modalJuego) {
  modalJuego.addEventListener("click", (e) => {
    if (e.target === modalJuego) cerrarModal();
  });
}

// ==========================================
// 3. INTEGRACIÓN CON BGG (SEARCH & THING)
// ==========================================
if (btnBuscarBGG) {
  btnBuscarBGG.addEventListener("click", async () => {
    const query = inputTitulo ? inputTitulo.value.trim() : "";
    if (!query) {
      if (statusBgg) statusBgg.innerText = "Por favor, escribe el nombre de un juego.";
      return;
    }

    if (statusBgg) statusBgg.innerText = "Buscando en BoardGameGeek...";
    if (resultadosDiv) {
      resultadosDiv.style.display = "none";
      resultadosDiv.innerHTML = "";
    }

    try {
      const response = await fetch(
        `${BGG_API_SEARCH}?type=boardgame&query=${encodeURIComponent(query)}`
      );
      if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);

      const xmlText = await response.text();
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(xmlText, "text/xml");
      const items = xmlDoc.getElementsByTagName("item");

      if (items.length === 0) {
        if (statusBgg) statusBgg.innerText = "No se encontraron coincidencias en BGG.";
        return;
      }

      if (statusBgg) statusBgg.innerText = "Selecciona el juego correcto:";
      if (resultadosDiv) resultadosDiv.style.display = "block";

      const maxResults = Math.min(items.length, 6);
      for (let i = 0; i < maxResults; i++) {
        const item = items[i];
        const id = item.getAttribute("id");
        const name = item.getElementsByTagName("name")[0]?.getAttribute("value") || "Sin título";
        const year = item.getElementsByTagName("yearpublished")[0]?.getAttribute("value") || "";

        const div = document.createElement("div");
        div.className = "bgg-item";
        div.innerHTML = `<span><strong>${name}</strong></span> <span class="bgg-item-year">${year ? `(${year})` : ""}</span>`;
        div.addEventListener("click", () => obtenerDetalleJuegoBGG(id));
        resultadosDiv.appendChild(div);
      }
    } catch (error) {
      console.error("Error buscando en BGG:", error);
      if (statusBgg) statusBgg.innerText = "Error de conexión con BGG.";
    }
  });
}

async function obtenerDetalleJuegoBGG(bggId) {
  if (statusBgg) statusBgg.innerText = "Cargando detalles del juego...";
  if (resultadosDiv) resultadosDiv.style.display = "none";

  try {
    const response = await fetch(`${BGG_API_THING}?id=${bggId}`);
    if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);

    const xmlText = await response.text();
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlText, "text/xml");
    const item = xmlDoc.getElementsByTagName("item")[0];

    if (!item) throw new Error("Juego no encontrado");

    const titulo = item.querySelector('name[type="primary"]')?.getAttribute("value") || "";
    const anio = item.querySelector("yearpublished")?.getAttribute("value") || "";
    const minPlayers = item.querySelector("minplayers")?.getAttribute("value") || 1;
    const maxPlayers = item.querySelector("maxplayers")?.getAttribute("value") || 4;
    const playingTime = item.querySelector("playingtime")?.getAttribute("value") || 60;
    const image =
      item.querySelector("image")?.textContent ||
      item.querySelector("thumbnail")?.textContent ||
      "";
    const autor = item.querySelector('link[type="boardgamedesigner"]')?.getAttribute("value") || "";
    const categoria =
      item.querySelector('link[type="boardgamecategory"]')?.getAttribute("value") || "";

    document.getElementById("titulo").value = titulo;
    document.getElementById("anio").value = anio;
    document.getElementById("autor").value = autor;
    document.getElementById("minJugadores").value = minPlayers;
    document.getElementById("maxJugadores").value = maxPlayers;
    document.getElementById("duracion").value = playingTime;
    document.getElementById("categoria").value = categoria;
    document.getElementById("imagenUrl").value = image;

    if (image && previewContainer && imgPreview) {
      imgPreview.src = image;
      previewContainer.style.display = "flex";
    }

    if (statusBgg) statusBgg.innerText = "¡Datos rellenados automáticamente!";
  } catch (error) {
    console.error("Error obteniendo detalles del juego:", error);
    if (statusBgg) statusBgg.innerText = "Error al cargar la ficha del juego.";
  }
}

// ==========================================
// 4. GUARDAR JUEGO EN FIRESTORE
// ==========================================
if (formJuego) {
  formJuego.addEventListener("submit", async (e) => {
    e.preventDefault();

    const nuevoJuego = {
      titulo: document.getElementById("titulo").value.trim(),
      autor: document.getElementById("autor").value.trim(),
      anio: Number(document.getElementById("anio").value) || null,
      minJugadores: Number(document.getElementById("minJugadores").value),
      maxJugadores: Number(document.getElementById("maxJugadores").value),
      duracion: Number(document.getElementById("duracion").value),
      categoria: document.getElementById("categoria").value.trim(),
      imagenUrl: document.getElementById("imagenUrl").value.trim(),
      fechaCreacion: new Date()
    };

    try {
      await addDoc(collection(db, "juegos"), nuevoJuego);
      cerrarModal();
      await cargarDashboard();
    } catch (error) {
      console.error("Error al guardar el juego:", error);
      alert("Hubo un error al guardar el juego en Firestore.");
    }
  });
}

// ==========================================
// INICIO
// ==========================================
window.addEventListener("DOMContentLoaded", cargarDashboard);