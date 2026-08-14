// js/niveles.js
// Define los tres niveles educativos que maneja el sistema y qué grados
// pertenece a cada uno. Se usa tanto para organizar las plantillas .docx
// (una de Estudios y una de Conducta por nivel) como para filtrar estudiantes
// al momento de generar certificados.

export const NIVELES = [
  {
    id: "sexto",
    etiqueta: "Sexto Grado",
    descripcion: "Educación Básica, II Ciclo — certificado de notas de sexto grado.",
    grados: ["6°"],
  },
  {
    id: "tercer_ciclo",
    etiqueta: "III Ciclo",
    descripcion: "7°, 8° y 9° grado — antes llamado Ciclo Común.",
    grados: ["7°", "8°", "9°"],
  },
  {
    id: "media",
    etiqueta: "Educación Media",
    descripcion: "10° y 11° grado (Bachillerato en Ciencias y Humanidades) — hasta 12° si es Bachillerato Técnico Profesional.",
    grados: ["10°", "11°", "12°"],
  },
];

/** Devuelve el id de nivel al que pertenece un grado (o null si no coincide con ninguno). */
export function nivelPorGrado(grado) {
  const encontrado = NIVELES.find((n) => n.grados.includes(grado));
  return encontrado ? encontrado.id : null;
}

export function obtenerNivel(id) {
  return NIVELES.find((n) => n.id === id) || null;
}

export function etiquetaNivel(id) {
  return obtenerNivel(id)?.etiqueta || id;
}
