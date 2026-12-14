import { db } from "./firebase-config.js";
import {
  collection,
  getDocs,
  addDoc,
  deleteDoc,
  doc
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// ==========================================
// CONFIGURACIÓN DEL WORKER PROXY PARA BGG
// ==========================================
// Sustituye esta URL por la de tu Cloudflare Worker desplegado
const WORKER_BGG_URL = "https://tu-worker.tu-usuario.workers.dev/bgg";

// ==========================================
// REFERENCIAS AL DOM
// ==========================================
const formJuego = document.getElementById("form-juego");
const btnBuscarBGG = document.getElementById("btn-buscar-bgg");
const inputTitulo = document.getElementById("titulo");
const statusBgg = document.getElementById("bgg-status");
const resultadosDiv = document.getElementById("bgg-resultados");
const previewContainer = document.getElementById("preview-container");
const imgPreview = document.getElementById("img-preview");
const inputImagenUrl = document.getElementById("imagenUrl");
const listaJuegosEl = document.getElementById("lista-juegos-bd");
const countJuegosEl = document.getElementById("count-juegos");

// ==========================================
// 1. CARGAR Y ELIMINAR JUEGOS EN FIRESTORE
// ==========================================
async function cargarJuegos() {
  try {
    const snap = await getDocs(collection(db, "juegos"));
    countJuegosEl.innerText = snap.size;

    if (snap.empty) {
      listaJuegosEl.innerHTML = `<p class="empty-text">No hay juegos cargados aún.</p>`;
      return;
    }

    listaJuegosEl.innerHTML = "";
    snap.forEach((docSnap) => {
      const juego = docSnap.data();
      const div = document.createElement("div");
      div.style.cssText =
        "display:flex; justify-content:space-between; align-items:center; gap:0.75rem; padding:0.55rem 0; border-bottom:1px solid var(--border-color);";
      div.innerHTML = `
        <div style="display:flex; align-items:center; gap:0.75rem;">
          <img src="${juego.imagenUrl || "https://via.placeholder.com/40"}" alt="${juego.titulo}" style="width:40px; height:40px; object-fit:cover; border-radius:4px;">
          <div>
            <strong style="font-size:0.9rem; display:block;">${juego.titulo}</strong>
            <span style="font-size:0.75rem; color:var(--text-muted);">${juego.minJugadores}-${juego.maxJugadores} jug. | ${juego.duracion} min</span>
          </div>
        </div>
        <button type="button" data-id="${docSnap.id}" class="btn-eliminar-juego" style="background:none; border:none; color:#ef4444; cursor:pointer;" title="Eliminar">✕</button>
      `;
      listaJuegosEl.appendChild(div);
    });

    listaJuegosEl.querySelectorAll(".btn-eliminar-juego").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await deleteDoc(doc(db, "juegos", btn.dataset.id));
        cargarJuegos();
      });
    });
  } catch (error) {
    console.error("Error cargando juegos:", error);
    listaJuegosEl.innerHTML = `<p class="empty-text">Error al cargar juegos de Firestore.</p>`;
  }
}

// ==========================================
// 2. BUSCAR JUEGOS A TRAVÉS DEL WORKER (/bgg)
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
        `${WORKER_BGG_URL}?action=search&q=${encodeURIComponent(query)}`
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
      if (statusBgg) {
        statusBgg.innerText = "No se pudo conectar con BGG. Puedes rellenar los datos a mano.";
      }
    }
  });
}

async function obtenerDetalleJuegoBGG(bggId) {
  if (statusBgg) statusBgg.innerText = "Cargando detalles del juego...";
  if (resultadosDiv) resultadosDiv.style.display = "none";

  try {
    const response = await fetch(
      `${WORKER_BGG_URL}?action=thing&id=${encodeURIComponent(bggId)}`
    );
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
    if (inputImagenUrl) inputImagenUrl.value = image;

    actualizarVistaPrevia(image);

    if (statusBgg) statusBgg.innerText = "¡Datos rellenados automáticamente!";
  } catch (error) {
    console.error("Error obteniendo detalles del juego:", error);
    if (statusBgg) {
      statusBgg.innerText = "Error al cargar la ficha. Completa los campos manualmente.";
    }
  }
}

function actualizarVistaPrevia(url) {
  if (!previewContainer || !imgPreview) return;
  if (url) {
    imgPreview.src = url;
    previewContainer.style.display = "flex";
  } else {
    imgPreview.src = "";
    previewContainer.style.display = "none";
  }
}

if (inputImagenUrl) {
  inputImagenUrl.addEventListener("input", (e) => {
    actualizarVistaPrevia(e.target.value.trim());
  });
}

// ==========================================
// 3. GUARDAR JUEGO EN FIRESTORE
// ==========================================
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
    imagenUrl: inputImagenUrl ? inputImagenUrl.value.trim() : "",
    fechaCreacion: new Date()
  };

  try {
    await addDoc(collection(db, "juegos"), nuevoJuego);
    formJuego.reset();
    if (statusBgg) statusBgg.innerText = "";
    if (resultadosDiv) {
      resultadosDiv.style.display = "none";
      resultadosDiv.innerHTML = "";
    }
    actualizarVistaPrevia("");
    await cargarJuegos();
  } catch (error) {
    console.error("Error al guardar el juego:", error);
    alert("Hubo un error al guardar el juego en Firestore.");
  }
});

window.addEventListener("DOMContentLoaded", cargarJuegos);