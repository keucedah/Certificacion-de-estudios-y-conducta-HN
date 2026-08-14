// js/plantillas.js
// Permite subir, reemplazar y quitar las dos plantillas .docx (Estudios y Conducta)
// que el sistema usará como base para generar los certificados.

import { guardarPlantilla, obtenerPlantilla, eliminarPlantilla } from "./db.js";
import { mostrarToast, confirmarAccion } from "./utils.js";

const TIPOS = ["estudios", "conducta"];

function leerArchivoComoArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = (e) => resolve(e.target.result);
    lector.onerror = () => reject(lector.error);
    lector.readAsArrayBuffer(file);
  });
}

function validarDocx(file) {
  const nombreValido = /\.docx$/i.test(file.name);
  const tipoValido =
    file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    file.type === "" ||
    nombreValido;
  return nombreValido && tipoValido;
}

async function renderizarEstadoPlantilla(tipo) {
  const plantilla = await obtenerPlantilla(tipo);
  const nombreEl = document.getElementById(`plantilla-${tipo}-nombre`);
  const fechaEl = document.getElementById(`plantilla-${tipo}-fecha`);
  const estadoEl = document.getElementById(`plantilla-${tipo}-estado`);
  const btnQuitar = document.getElementById(`btn-quitar-plantilla-${tipo}`);

  if (plantilla) {
    nombreEl.textContent = plantilla.nombreArchivo;
    fechaEl.textContent = `Subida el ${new Date(plantilla.fechaSubida).toLocaleDateString("es-HN", {
      day: "numeric", month: "long", year: "numeric",
    })}`;
    estadoEl.textContent = "Cargada";
    estadoEl.classList.add("etiqueta--exito");
    estadoEl.classList.remove("etiqueta--pendiente");
    btnQuitar?.classList.remove("is-hidden");
  } else {
    nombreEl.textContent = "Ninguna plantilla subida todavía";
    fechaEl.textContent = "";
    estadoEl.textContent = "Pendiente";
    estadoEl.classList.add("etiqueta--pendiente");
    estadoEl.classList.remove("etiqueta--exito");
    btnQuitar?.classList.add("is-hidden");
  }
}

async function manejarSubida(tipo, file) {
  if (!validarDocx(file)) {
    mostrarToast("El archivo debe ser un documento Word (.docx).", "error");
    return;
  }
  try {
    const arrayBuffer = await leerArchivoComoArrayBuffer(file);
    await guardarPlantilla(tipo, { nombreArchivo: file.name, arrayBuffer });
    mostrarToast(
      `Plantilla de ${tipo === "estudios" ? "Certificado de Estudios" : "Certificado de Conducta"} guardada.`,
      "exito"
    );
    await renderizarEstadoPlantilla(tipo);
    document.dispatchEvent(new CustomEvent("plantillas-actualizadas"));
  } catch (err) {
    console.error(err);
    mostrarToast("No se pudo guardar la plantilla.", "error");
  }
}

async function manejarQuitar(tipo) {
  if (!confirmarAccion("¿Quitar esta plantilla? Tendrás que volver a subirla para generar certificados de este tipo.")) return;
  await eliminarPlantilla(tipo);
  mostrarToast("Plantilla eliminada.", "info");
  await renderizarEstadoPlantilla(tipo);
  document.dispatchEvent(new CustomEvent("plantillas-actualizadas"));
}

export function inicializarModuloPlantillas() {
  TIPOS.forEach((tipo) => {
    const input = document.getElementById(`input-plantilla-${tipo}`);
    input?.addEventListener("change", (evento) => {
      const file = evento.target.files[0];
      if (file) manejarSubida(tipo, file);
      evento.target.value = "";
    });

    document.getElementById(`btn-quitar-plantilla-${tipo}`)?.addEventListener("click", () => manejarQuitar(tipo));

    renderizarEstadoPlantilla(tipo);
  });
}
