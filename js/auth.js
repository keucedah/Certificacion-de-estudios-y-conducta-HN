// js/auth.js
// Maneja el inicio/cierre de sesión con Google y protege el acceso al sistema.

import { auth, googleProvider } from "./firebase-config.js";
import {
  signInWithPopup,
  onAuthStateChanged,
  signOut,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const paginaActual = document.body.dataset.page; // "login" | "dashboard"

/** Traduce los códigos de error de Firebase a mensajes en español. */
function traducirErrorAuth(codigo) {
  const mapa = {
    "auth/popup-closed-by-user": "Cerraste la ventana de inicio de sesión antes de completarla.",
    "auth/popup-blocked": "El navegador bloqueó la ventana emergente. Habilítala e intenta de nuevo.",
    "auth/cancelled-popup-request": "Se canceló la solicitud anterior. Intenta de nuevo.",
    "auth/network-request-failed": "Falló la conexión de red. Verifica tu internet.",
    "auth/unauthorized-domain":
      "Este dominio no está autorizado en Firebase Authentication (Authorized domains).",
  };
  return mapa[codigo] || "No se pudo iniciar sesión. Intenta de nuevo.";
}

// ---------- Página de login ----------
if (paginaActual === "login") {
  const btnGoogle = document.getElementById("btn-google-login");
  const mensajeError = document.getElementById("login-error");
  const loginCard = document.getElementById("login-card");

  btnGoogle?.addEventListener("click", async () => {
    mensajeError.textContent = "";
    btnGoogle.disabled = true;
    btnGoogle.classList.add("is-loading");
    try {
      await signInWithPopup(auth, googleProvider);
      // onAuthStateChanged (abajo) se encarga de la redirección.
    } catch (err) {
      console.error(err);
      mensajeError.textContent = traducirErrorAuth(err.code);
      btnGoogle.disabled = false;
      btnGoogle.classList.remove("is-loading");
    }
  });

  onAuthStateChanged(auth, (user) => {
    if (user) {
      window.location.href = "dashboard.html";
    } else {
      loginCard?.classList.remove("is-hidden");
    }
  });
}

// ---------- Dashboard (ruta protegida) ----------
if (paginaActual === "dashboard") {
  const shell = document.getElementById("app-shell");
  const nombreUsuarioEl = document.getElementById("usuario-nombre");
  const correoUsuarioEl = document.getElementById("usuario-correo");
  const fotoUsuarioEl = document.getElementById("usuario-foto");
  const btnLogout = document.getElementById("btn-logout");

  onAuthStateChanged(auth, (user) => {
    if (!user) {
      window.location.href = "index.html";
      return;
    }
    if (nombreUsuarioEl) nombreUsuarioEl.textContent = user.displayName || "Usuario";
    if (correoUsuarioEl) correoUsuarioEl.textContent = user.email || "";
    if (fotoUsuarioEl && user.photoURL) {
      fotoUsuarioEl.src = user.photoURL;
      fotoUsuarioEl.classList.remove("is-hidden");
    }
    shell?.classList.remove("is-hidden");
    // Avisa al resto de la app (main.js) que ya hay sesión y puede inicializar datos.
    document.dispatchEvent(new CustomEvent("sesion-lista", { detail: { user } }));
  });

  btnLogout?.addEventListener("click", async () => {
    await signOut(auth);
    window.location.href = "index.html";
  });
}
