// js/utils.js
// Funciones pequeñas reutilizadas por varios módulos.

/** Quita acentos y pasa a minúsculas, para comparar encabezados de Excel sin errores. */
export function normalizarTexto(texto) {
  return String(texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

/** Convierte un encabezado de columna a snake_case comparable ("Año Lectivo" -> "anio_lectivo"). */
export function normalizarEncabezado(texto) {
  return normalizarTexto(texto).replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
}

/** Nombre de archivo seguro (sin acentos, espacios ni caracteres especiales). */
export function nombreArchivoSeguro(texto) {
  return normalizarTexto(texto)
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_-]/g, "")
    .replace(/_+/g, "_");
}

/** Fecha actual en formato largo en español: "14 de agosto de 2026". */
export function fechaLargaHoy() {
  const meses = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
  ];
  const hoy = new Date();
  return `${hoy.getDate()} de ${meses[hoy.getMonth()]} de ${hoy.getFullYear()}`;
}

/** Folio con ceros a la izquierda, estilo libro de registro: 000001. */
export function formatoFolio(id) {
  return String(id ?? 0).padStart(6, "0");
}

let contenedorToast = null;

/** Muestra una notificación breve en la esquina de la pantalla. */
export function mostrarToast(mensaje, tipo = "info") {
  if (!contenedorToast) {
    contenedorToast = document.createElement("div");
    contenedorToast.className = "toast-contenedor";
    document.body.appendChild(contenedorToast);
  }
  const toast = document.createElement("div");
  toast.className = `toast toast--${tipo}`;
  toast.textContent = mensaje;
  contenedorToast.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add("is-visible"));

  setTimeout(() => {
    toast.classList.remove("is-visible");
    setTimeout(() => toast.remove(), 250);
  }, 4200);
}

/** Pide confirmación antes de una acción destructiva (eliminar, etc.). */
export function confirmarAccion(mensaje) {
  return window.confirm(mensaje);
}
