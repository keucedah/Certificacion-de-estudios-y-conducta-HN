// js/main.js
// Punto de entrada del dashboard: arma la navegación entre vistas y arranca
// cada módulo una vez que auth.js confirma que hay una sesión activa.

import { inicializarModuloEstudiantes, refrescarListado } from "./estudiantes.js";
import { inicializarModuloImportarExcel } from "./importar-excel.js";
import { inicializarModuloPlantillas } from "./plantillas.js";
import { inicializarModuloConfiguracion } from "./configuracion.js";
import { inicializarModuloGenerar, refrescarPanelGeneracion } from "./generar-certificados.js";
import { obtenerTodosEstudiantes } from "./db.js";

const VISTAS = ["inicio", "estudiantes", "nuevo-registro", "importar-excel", "plantillas", "generar", "configuracion"];

function mostrarVista(idVista) {
  VISTAS.forEach((id) => {
    document.getElementById(`vista-${id}`)?.classList.toggle("is-hidden", id !== idVista);
  });
  document.querySelectorAll("[data-vista-destino]").forEach((btn) => {
    btn.classList.toggle("is-activo", btn.dataset.vistaDestino === idVista);
  });

  if (idVista === "generar") refrescarPanelGeneracion();
  if (idVista === "estudiantes") refrescarListado();

  document.getElementById("app-main")?.scrollTo({ top: 0, behavior: "instant" });
  cerrarMenuMovil();
}

function inicializarNavegacion() {
  document.querySelectorAll("[data-vista-destino]").forEach((btn) => {
    btn.addEventListener("click", () => mostrarVista(btn.dataset.vistaDestino));
  });
}

function cerrarMenuMovil() {
  document.getElementById("sidebar")?.classList.remove("is-abierto");
  document.getElementById("overlay-sidebar")?.classList.remove("is-visible");
}

function inicializarMenuMovil() {
  const btnAbrir = document.getElementById("btn-abrir-menu");
  const overlay = document.getElementById("overlay-sidebar");
  btnAbrir?.addEventListener("click", () => {
    document.getElementById("sidebar")?.classList.add("is-abierto");
    overlay?.classList.add("is-visible");
  });
  overlay?.addEventListener("click", cerrarMenuMovil);
}

async function actualizarResumenInicio() {
  const lista = await obtenerTodosEstudiantes();
  const totalEl = document.getElementById("resumen-total-estudiantes");
  const gradosEl = document.getElementById("resumen-total-grados");
  if (totalEl) totalEl.textContent = lista.length;
  if (gradosEl) gradosEl.textContent = new Set(lista.map((e) => e.grado).filter(Boolean)).size;
}

function refrescarResumenAlCambiar() {
  document.addEventListener("estudiantes-actualizados", actualizarResumenInicio);
}

async function iniciarDashboard() {
  inicializarNavegacion();
  inicializarMenuMovil();
  inicializarModuloEstudiantes();
  inicializarModuloImportarExcel();
  inicializarModuloPlantillas();
  inicializarModuloConfiguracion();
  inicializarModuloGenerar();
  refrescarResumenAlCambiar();
  await actualizarResumenInicio();
  mostrarVista("inicio");
}

// auth.js dispara este evento sólo cuando confirma que hay sesión activa.
document.addEventListener("sesion-lista", iniciarDashboard, { once: true });
