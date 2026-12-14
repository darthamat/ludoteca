import { db } from "./firebase-config.js";
import {
  collection,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  orderBy,
  query
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const formPartida = document.getElementById("form-partida");
const selectJuego = document.getElementById("juegoPartida");
const selectGanador = document.getElementById("ganadorPartida");
const inputFecha = document.getElementById("fechaPartida");
const listaPartidasEl = document.getElementById("lista-partidas-bd");
const countPartidasEl = document.getElementById("count-partidas");

function establecerFechaHoy() {
  if (!inputFecha) return;
  const hoy = new Date();
  const yyyy = hoy.getFullYear();
  const mm = String(hoy.getMonth() + 1).padStart(2, "0");
  const dd = String(hoy.getDate()).padStart(2, "0");
  inputFecha.value = `${yyyy}-${mm}-${dd}`;
}

function formatearFecha(valor) {
  if (!valor) return "";
  if (typeof valor === "string") return valor;
  if (valor.toDate) return valor.toDate().toISOString().split("T")[0];
  return "";
}

async function poblarSelectores() {
  try {
    const [juegosSnap, jugadoresSnap] = await Promise.all([
      getDocs(collection(db, "juegos")),
      getDocs(collection(db, "jugadores"))
    ]);

    if (juegosSnap.empty) {
      selectJuego.innerHTML = `<option value="">No hay juegos registrados aún</option>`;
    } else {
      selectJuego.innerHTML = `<option value="">Selecciona un juego...</option>`;
      juegosSnap.forEach((docSnap) => {
        const juego = docSnap.data();
        const option = document.createElement("option");
        option.value = docSnap.id;
        option.dataset.titulo = juego.titulo || "Sin título";
        option.textContent = juego.titulo || "Sin título";
        selectJuego.appendChild(option);
      });
    }

    selectGanador.innerHTML = `<option value="">Sin ganador / Cooperativa / Empate</option>`;
    jugadoresSnap.forEach((docSnap) => {
      const jug = docSnap.data();
      const option = document.createElement("option");
      const etiqueta = jug.apodo ? `${jug.nombre} ("${jug.apodo}")` : jug.nombre;
      option.value = jug.nombre;
      option.textContent = etiqueta;
      selectGanador.appendChild(option);
    });
  } catch (error) {
    console.error("Error cargando juegos o jugadores:", error);
    selectJuego.innerHTML = `<option value="">Error al cargar juegos</option>`;
  }
}

async function cargarPartidas() {
  try {
    const q = query(collection(db, "partidas"), orderBy("fechaCreacion", "desc"));
    const snap = await getDocs(q);
    countPartidasEl.innerText = snap.size;

    if (snap.empty) {
      listaPartidasEl.innerHTML = `<p class="empty-text">No hay partidas registradas.</p>`;
      return;
    }

    listaPartidasEl.innerHTML = "";
    snap.forEach((docSnap) => {
      const partida = docSnap.data();
      const div = document.createElement("div");
      div.style.cssText =
        "display:flex; justify-content:space-between; align-items:center; gap:0.75rem; padding:0.6rem 0; border-bottom:1px solid var(--border-color);";

      const ganadorTxt = partida.ganador ? `Ganador: ${partida.ganador}` : "Sin ganador";
      const fechaTxt = formatearFecha(partida.fecha);
      const extraTxt = [
        ganadorTxt,
        fechaTxt || null,
        partida.duracionReal ? `${partida.duracionReal} min` : null,
        partida.notas || null
      ]
        .filter(Boolean)
        .join(" · ");

      div.innerHTML = `
        <div>
          <strong style="font-size:0.9rem; display:block;">${partida.juegoTitulo || "Partida"}</strong>
          <span style="font-size:0.75rem; color:var(--text-muted);">${extraTxt}</span>
        </div>
        <button type="button" data-id="${docSnap.id}" class="btn-eliminar-partida" style="background:none; border:none; color:#ef4444; cursor:pointer;" title="Eliminar">✕</button>
      `;
      listaPartidasEl.appendChild(div);
    });

    listaPartidasEl.querySelectorAll(".btn-eliminar-partida").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await deleteDoc(doc(db, "partidas", btn.dataset.id));
        cargarPartidas();
      });
    });
  } catch (error) {
    console.error("Error cargando partidas:", error);
    listaPartidasEl.innerHTML = `<p class="empty-text">Error al cargar partidas de Firestore.</p>`;
  }
}

formPartida.addEventListener("submit", async (e) => {
  e.preventDefault();

  const opcionSeleccionada = selectJuego.options[selectJuego.selectedIndex];
  const juegoId = selectJuego.value;
  const juegoTitulo = opcionSeleccionada?.dataset?.titulo || opcionSeleccionada?.textContent || "";

  if (!juegoId) {
    alert("Selecciona un juego antes de guardar la partida.");
    return;
  }

  const nuevaPartida = {
    juegoId,
    juegoTitulo,
    fecha: inputFecha.value,
    duracionReal: Number(document.getElementById("duracionRealPartida").value) || null,
    ganador: selectGanador.value.trim() || null,
    notas: document.getElementById("notasPartida").value.trim(),
    fechaCreacion: new Date()
  };

  try {
    await addDoc(collection(db, "partidas"), nuevaPartida);
    formPartida.reset();
    establecerFechaHoy();
    await cargarPartidas();
  } catch (error) {
    console.error("Error guardando la partida:", error);
    alert("Hubo un error al guardar la partida en Firestore.");
  }
});

window.addEventListener("DOMContentLoaded", async () => {
  establecerFechaHoy();
  await Promise.all([poblarSelectores(), cargarPartidas()]);
});