// js/generar-certificados.js
// Usa PizZip + docxtemplater (cargados como globales desde CDN) para rellenar
// las plantillas .docx con los datos de un estudiante o de un grupo completo,
// y JSZip + FileSaver para empaquetar y descargar el resultado.

import { obtenerPlantilla, obtenerConfigCentro } from "./db.js";
import { obtenerCacheEstudiantes, refrescarListado, obtenerSeleccionados } from "./estudiantes.js";
import { fechaLargaHoy, nombreArchivoSeguro, mostrarToast } from "./utils.js";

let modoActual = "individual"; // "individual" | "masivo"

// ---------- Construcción de los datos que recibe la plantilla ----------

function construirDatosPlantilla(estudiante, config) {
  const centro = {
    centro_educativo: estudiante.centro_educativo || config?.centro_educativo || "",
    municipio: estudiante.municipio || config?.municipio || "",
    departamento: estudiante.departamento || config?.departamento || "",
    director: estudiante.director || config?.director || "",
  };

  return {
    nombre_completo: estudiante.nombre_completo || "",
    grado: estudiante.grado || "",
    seccion: estudiante.seccion || "",
    modalidad: estudiante.modalidad || config?.modalidad || "",
    anio_lectivo: estudiante.anio_lectivo || "",
    ...centro,
    fecha_emision: fechaLargaHoy(),
    materias: (estudiante.materias || []).map((m) => ({
      nombre_materia: m.nombre_materia || "",
      nota: m.nota ?? "",
    })),
    puntualidad: estudiante.puntualidad || "",
    espiritu_trabajo: estudiante.espiritu_trabajo || "",
    orden_presentacion: estudiante.orden_presentacion || "",
    sociabilidad: estudiante.sociabilidad || "",
    moralidad: estudiante.moralidad || "",
  };
}

/** Rellena una plantilla .docx (ArrayBuffer) con los datos dados y devuelve un Blob. */
function generarDocxBlob(arrayBuffer, datos) {
  const zip = new window.PizZip(arrayBuffer);
  const doc = new window.docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    nullGetter: () => "", // marcadores sin valor se dejan en blanco, no como "undefined"
  });
  try {
    doc.render(datos);
  } catch (err) {
    const detalles = err.properties?.errors
      ?.map((e) => e.properties?.explanation)
      .filter(Boolean)
      .join(" · ");
    throw new Error(
      detalles
        ? `Error en la plantilla: ${detalles}`
        : "Revisa que los marcadores de la plantilla coincidan con los datos disponibles."
    );
  }
  return doc.getZip().generate({
    type: "blob",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
}

// ---------- UI: modo individual / masivo ----------

function poblarSelectEstudiante() {
  const select = document.getElementById("select-estudiante-individual");
  if (!select) return;
  const lista = [...obtenerCacheEstudiantes()].sort((a, b) =>
    (a.nombre_completo || "").localeCompare(b.nombre_completo || "", "es")
  );
  select.innerHTML =
    `<option value="">Selecciona un estudiante…</option>` +
    lista.map((e) => `<option value="${e.id}">${e.nombre_completo} — ${e.grado} "${e.seccion}"</option>`).join("");
}

function poblarFiltrosMasivo() {
  const lista = obtenerCacheEstudiantes();
  const selGrado = document.getElementById("select-grado-masivo");
  const selSeccion = document.getElementById("select-seccion-masivo");
  const selModalidad = document.getElementById("select-modalidad-masivo");
  if (!selGrado) return;

  const unicos = (campo) => [...new Set(lista.map((e) => e[campo]).filter(Boolean))].sort();

  selGrado.innerHTML = `<option value="">Todos</option>` + unicos("grado").map((g) => `<option value="${g}">${g}</option>`).join("");
  selSeccion.innerHTML = `<option value="">Todas</option>` + unicos("seccion").map((s) => `<option value="${s}">${s}</option>`).join("");
  selModalidad.innerHTML = `<option value="">Todas</option>` + unicos("modalidad").map((m) => `<option value="${m}">${m}</option>`).join("");
}

function actualizarConteoMasivo() {
  const lista = filtrarEstudiantesMasivo();
  const el = document.getElementById("conteo-masivo");
  if (el) el.textContent = `${lista.length} estudiante(s) coinciden con el filtro`;
}

function filtrarEstudiantesMasivo() {
  const grado = document.getElementById("select-grado-masivo")?.value || "";
  const seccion = document.getElementById("select-seccion-masivo")?.value || "";
  const modalidad = document.getElementById("select-modalidad-masivo")?.value || "";
  return obtenerCacheEstudiantes().filter(
    (e) =>
      (!grado || e.grado === grado) &&
      (!seccion || e.seccion === seccion) &&
      (!modalidad || e.modalidad === modalidad)
  );
}

function cambiarModo(nuevoModo) {
  modoActual = nuevoModo;
  document.querySelectorAll("[data-modo-generacion]").forEach((btn) => {
    btn.classList.toggle("is-activo", btn.dataset.modoGeneracion === nuevoModo);
  });
  document.getElementById("panel-modo-individual")?.classList.toggle("is-hidden", nuevoModo !== "individual");
  document.getElementById("panel-modo-masivo")?.classList.toggle("is-hidden", nuevoModo !== "masivo");
}

// ---------- Generación ----------

function tiposSeleccionados() {
  const tipos = [];
  if (document.getElementById("chk-tipo-estudios")?.checked) tipos.push("estudios");
  if (document.getElementById("chk-tipo-conducta")?.checked) tipos.push("conducta");
  return tipos;
}

async function obtenerPlantillasCargadas(tipos) {
  const plantillas = {};
  for (const tipo of tipos) {
    const p = await obtenerPlantilla(tipo);
    if (!p) {
      throw new Error(
        `No hay una plantilla subida para "Certificado de ${tipo === "estudios" ? "Estudios" : "Conducta"}". Ve a la sección Plantillas para subirla.`
      );
    }
    plantillas[tipo] = p;
  }
  return plantillas;
}

const NOMBRES_TIPO = { estudios: "Certificado_Estudios", conducta: "Certificado_Conducta" };

async function generarParaEstudiante(estudiante, plantillas, config, tipos) {
  const datos = construirDatosPlantilla(estudiante, config);
  const archivos = [];
  for (const tipo of tipos) {
    const blob = generarDocxBlob(plantillas[tipo].arrayBuffer, datos);
    const nombreArchivo = `${NOMBRES_TIPO[tipo]}_${nombreArchivoSeguro(estudiante.nombre_completo)}.docx`;
    archivos.push({ nombreArchivo, blob });
  }
  return archivos;
}

async function manejarGenerar() {
  const tipos = tiposSeleccionados();
  if (tipos.length === 0) {
    mostrarToast("Selecciona al menos un tipo de certificado (Estudios y/o Conducta).", "error");
    return;
  }

  const btn = document.getElementById("btn-generar-certificados");
  const textoOriginal = btn.textContent;
  btn.disabled = true;
  btn.textContent = "Generando…";

  try {
    const plantillas = await obtenerPlantillasCargadas(tipos);
    const config = await obtenerConfigCentro();

    if (modoActual === "individual") {
      const idSeleccionado = document.getElementById("select-estudiante-individual")?.value;
      if (!idSeleccionado) {
        mostrarToast("Selecciona un estudiante.", "error");
        return;
      }
      const estudiante = obtenerCacheEstudiantes().find((e) => e.id === Number(idSeleccionado));
      const archivos = await generarParaEstudiante(estudiante, plantillas, config, tipos);

      if (archivos.length === 1) {
        window.saveAs(archivos[0].blob, archivos[0].nombreArchivo);
      } else {
        const zip = new window.JSZip();
        archivos.forEach((a) => zip.file(a.nombreArchivo, a.blob));
        const contenidoZip = await zip.generateAsync({ type: "blob" });
        window.saveAs(contenidoZip, `Certificados_${nombreArchivoSeguro(estudiante.nombre_completo)}.zip`);
      }
      mostrarToast("Certificado generado correctamente.", "exito");
    } else {
      const lista = filtrarEstudiantesMasivo();
      if (lista.length === 0) {
        mostrarToast("No hay estudiantes que coincidan con el filtro seleccionado.", "error");
        return;
      }
      const zip = new window.JSZip();
      let contadorErrores = 0;
      for (const estudiante of lista) {
        try {
          const archivos = await generarParaEstudiante(estudiante, plantillas, config, tipos);
          archivos.forEach((a) => zip.file(a.nombreArchivo, a.blob));
        } catch (err) {
          console.error(`Error con ${estudiante.nombre_completo}:`, err);
          contadorErrores += 1;
        }
      }
      const contenidoZip = await zip.generateAsync({ type: "blob" });
      const grado = document.getElementById("select-grado-masivo")?.value || "Todos";
      const seccion = document.getElementById("select-seccion-masivo")?.value || "Todas";
      window.saveAs(contenidoZip, `Certificados_${nombreArchivoSeguro(grado)}_${nombreArchivoSeguro(seccion)}.zip`);

      if (contadorErrores > 0) {
        mostrarToast(`Se generaron los certificados, pero ${contadorErrores} estudiante(s) tuvieron errores.`, "error");
      } else {
        mostrarToast(`${lista.length} certificado(s) generados y comprimidos en un .zip.`, "exito");
      }
    }
  } catch (err) {
    console.error(err);
    mostrarToast(err.message || "Ocurrió un error al generar los certificados.", "error");
  } finally {
    btn.disabled = false;
    btn.textContent = textoOriginal;
  }
}

// ---------- Inicialización ----------

export function refrescarPanelGeneracion() {
  poblarSelectEstudiante();
  poblarFiltrosMasivo();
  actualizarConteoMasivo();
}

export function inicializarModuloGenerar() {
  document.querySelectorAll("[data-modo-generacion]").forEach((btn) =>
    btn.addEventListener("click", () => cambiarModo(btn.dataset.modoGeneracion))
  );
  ["select-grado-masivo", "select-seccion-masivo", "select-modalidad-masivo"].forEach((id) =>
    document.getElementById(id)?.addEventListener("change", actualizarConteoMasivo)
  );
  document.getElementById("btn-generar-certificados")?.addEventListener("click", manejarGenerar);

  refrescarPanelGeneracion();
}
