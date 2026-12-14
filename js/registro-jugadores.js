import { db } from "./firebase-config.js";
import { collection, getDocs, addDoc, deleteDoc, doc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const formJugador = document.getElementById("form-jugador");
const listaJugadoresEl = document.getElementById("lista-jugadores-bd");
const countJugadoresEl = document.getElementById("count-jugadores");

async function cargarJugadores() {
  try {
    const snap = await getDocs(collection(db, "jugadores"));
    countJugadoresEl.innerText = snap.size;

    if (snap.empty) {
      listaJugadoresEl.innerHTML = `<p class="empty-text">No hay jugadores añadidos.</p>`;
      return;
    }

    listaJugadoresEl.innerHTML = "";
    snap.forEach((docSnap) => {
      const jug = docSnap.data();
      const div = document.createElement("div");
      div.style.cssText = "display:flex; justify-content:space-between; align-items:center; gap:0.75rem; padding:0.55rem 0; border-bottom:1px solid var(--border-color);";
      div.innerHTML = `
        <div style="display:flex; align-items:center; gap:0.5rem;">
          <span style="display:inline-block; width:12px; height:12px; border-radius:50%; background-color:${jug.color || '#4f46e5'};"></span>
          <strong>${jug.nombre}</strong>
          ${jug.apodo ? `<span style="font-size:0.8rem; color:var(--text-muted);">"${jug.apodo}"</span>` : ""}
        </div>
        <button type="button" data-id="${docSnap.id}" class="btn-eliminar-jugador" style="background:none; border:none; color:#ef4444; cursor:pointer;" title="Eliminar">✕</button>
      `;
      listaJugadoresEl.appendChild(div);
    });

    listaJugadoresEl.querySelectorAll(".btn-eliminar-jugador").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await deleteDoc(doc(db, "jugadores", btn.dataset.id));
        cargarJugadores();
      });
    });
  } catch (error) {
    console.error("Error cargando jugadores:", error);
    listaJugadoresEl.innerHTML = `<p class="empty-text">Error al cargar jugadores de Firestore.</p>`;
  }
}

formJugador.addEventListener("submit", async (e) => {
  e.preventDefault();

  const nuevoJugador = {
    nombre: document.getElementById("nombreJugador").value.trim(),
    apodo: document.getElementById("apodoJugador").value.trim(),
    color: document.getElementById("colorJugador").value,
    nivel: document.getElementById("nivelJugador").value,
    juegoFavorito: document.getElementById("juegoFavorito").value.trim(),
    avatarUrl: document.getElementById("avatarUrl").value.trim(),
    fechaCreacion: new Date()
  };

  try {
    await addDoc(collection(db, "jugadores"), nuevoJugador);
    formJugador.reset();
    cargarJugadores();
  } catch (error) {
    console.error("Error al guardar el jugador:", error);
    alert("Hubo un error al guardar el jugador en Firestore.");
  }
});

window.addEventListener("DOMContentLoaded", cargarJugadores);