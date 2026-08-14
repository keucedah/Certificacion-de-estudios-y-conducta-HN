// js/firebase-config.js
// Inicializa Firebase (Auth con Google) usando el SDK modular servido desde CDN.
// No se requiere backend ni npm: todo corre directamente en el navegador.

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCZhnkG-ljVBwPcRIkC6WuJ8GY6n6vEiGA",
  authDomain: "gen-lang-client-0527772426.firebaseapp.com",
  projectId: "gen-lang-client-0527772426",
  storageBucket: "gen-lang-client-0527772426.firebasestorage.app",
  messagingSenderId: "375537108418",
  appId: "1:375537108418:web:7fe63f82feedb46086025b",
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
// Fuerza el selector de cuenta de Google en cada intento de inicio de sesión.
googleProvider.setCustomParameters({ prompt: "select_account" });
