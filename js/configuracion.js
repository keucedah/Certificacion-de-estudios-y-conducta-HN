// js/configuracion.js
// Datos por defecto del centro educativo. Si un estudiante no trae estos datos
// (por ejemplo al importarlo por Excel sin esas columnas), se usan estos valores
// al momento de generar el certificado.

import { guardarConfigCentro, obtenerConfigCentro } from "./db.js";
import { mostrarToast } from "./utils.js";

async function cargarFormulario() {
  const config = await obtenerConfigCentro();
  if (!config) return;
  const form = document.getElementById("form-configuracion");
  if (!form) return;
  ["centro_educativo", "municipio", "departamento", "director", "modalidad"].forEach((campo) => {
    if (form[campo]) form[campo].value = config[campo] || "";
  });
}

async function manejarGuardar(evento) {
  evento.preventDefault();
  const form = document.getElementById("form-configuracion");
  const fd = new FormData(form);
  const datos = {
    centro_educativo: fd.get("centro_educativo")?.toString().trim() || "",
    municipio: fd.get("municipio")?.toString().trim() || "",
    departamento: fd.get("departamento")?.toString().trim() || "",
    director: fd.get("director")?.toString().trim() || "",
    modalidad: fd.get("modalidad")?.toString().trim() || "",
  };
  try {
    await guardarConfigCentro(datos);
    mostrarToast("Configuración del centro guardada.", "exito");
  } catch (err) {
    console.error(err);
    mostrarToast("No se pudo guardar la configuración.", "error");
  }
}

export function inicializarModuloConfiguracion() {
  document.getElementById("form-configuracion")?.addEventListener("submit", manejarGuardar);
  cargarFormulario();
}
