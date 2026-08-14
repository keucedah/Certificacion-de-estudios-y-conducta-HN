// js/plantillas.js
// Permite subir, reemplazar y quitar las plantillas .docx, organizadas por
// nivel educativo (Sexto Grado / III Ciclo / Educación Media) y tipo
// (Certificado de Estudios / Certificado de Conducta) — seis plantillas en total.

import { guardarPlantilla, obtenerPlantilla, eliminarPlantilla } from "./db.js";
import { mostrarToast, confirmarAccion } from "./utils.js";
import { NIVELES } from "./niveles.js";

const TIPOS = [
  {
    id: "estudios",
    etiqueta: "Certificado de Estudios",
    marcadores: [
      "{nombre_completo}", "{grado}", "{seccion}", "{modalidad}", "{anio_lectivo}",
      "{centro_educativo}", "{municipio}", "{departamento}", "{director}", "{fecha_emision}",
    ],
    marcadorTabla: "{#materias} {nombre_materia} — {nota} {/materias}",
  },
  {
    id: "conducta",
    etiqueta: "Certificado de Conducta",
    marcadores: [
      "{nombre_completo}", "{grado}", "{seccion}", "{modalidad}", "{anio_lectivo}",
      "{centro_educativo}", "{director}", "{fecha_emision}",
      "{puntualidad}", "{espiritu_trabajo}", "{orden_presentacion}", "{sociabilidad}", "{moralidad}",
    ],
    marcadorTabla: null,
  },
];

let nivelActivo = NIVELES[0].id;

const idInput = (nivel, tipo) => `input-plantilla-${nivel}-${tipo}`;
const idNombre = (nivel, tipo) => `plantilla-${nivel}-${tipo}-nombre`;
const idFecha = (nivel, tipo) => `plantilla-${nivel}-${tipo}-fecha`;
const idEstado = (nivel, tipo) => `plantilla-${nivel}-${tipo}-estado`;
const idQuitar = (nivel, tipo) => `btn-quitar-plantilla-${nivel}-${tipo}`;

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

async function renderizarEstadoPlantilla(nivel, tipo) {
  const plantilla = await obtenerPlantilla(nivel, tipo);
  const nombreEl = document.getElementById(idNombre(nivel, tipo));
  const fechaEl = document.getElementById(idFecha(nivel, tipo));
  const estadoEl = document.getElementById(idEstado(nivel, tipo));
  const btnQuitar = document.getElementById(idQuitar(nivel, tipo));
  if (!nombreEl) return;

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

async function manejarSubida(nivel, tipo, file) {
  if (!validarDocx(file)) {
    mostrarToast("El archivo debe ser un documento Word (.docx).", "error");
    return;
  }
  try {
    const arrayBuffer = await leerArchivoComoArrayBuffer(file);
    await guardarPlantilla(nivel, tipo, { nombreArchivo: file.name, arrayBuffer });
    const infoTipo = TIPOS.find((t) => t.id === tipo);
    const infoNivel = NIVELES.find((n) => n.id === nivel);
    mostrarToast(`${infoTipo.etiqueta} de ${infoNivel.etiqueta} guardado.`, "exito");
    await renderizarEstadoPlantilla(nivel, tipo);
    document.dispatchEvent(new CustomEvent("plantillas-actualizadas"));
  } catch (err) {
    console.error(err);
    mostrarToast("No se pudo guardar la plantilla.", "error");
  }
}

async function manejarQuitar(nivel, tipo) {
  if (!confirmarAccion("¿Quitar esta plantilla? Tendrás que volver a subirla para generar certificados de este tipo y nivel.")) return;
  await eliminarPlantilla(nivel, tipo);
  mostrarToast("Plantilla eliminada.", "info");
  await renderizarEstadoPlantilla(nivel, tipo);
  document.dispatchEvent(new CustomEvent("plantillas-actualizadas"));
}

// ---------- Construcción de la interfaz (pestañas por nivel) ----------

function tarjetaHtml(nivel, tipoInfo) {
  const marcadoresHtml = tipoInfo.marcadores.map((m) => `<li>${m}</li>`).join("");
  const tablaHtml = tipoInfo.marcadorTabla
    ? `<li style="grid-column:1/-1;">${tipoInfo.marcadorTabla}</li>`
    : "";
  return `
    <div class="tarjeta tarjeta-plantilla">
      <div class="tarjeta-plantilla-encabezado">
        <h2 class="tarjeta-titulo">${tipoInfo.etiqueta}</h2>
        <span class="etiqueta etiqueta--pendiente" id="${idEstado(nivel, tipoInfo.id)}">Pendiente</span>
      </div>

      <div class="plantilla-info">
        <span class="plantilla-icono">▤</span>
        <div class="plantilla-info-texto">
          <strong id="${idNombre(nivel, tipoInfo.id)}">Ninguna plantilla subida todavía</strong>
          <span id="${idFecha(nivel, tipoInfo.id)}"></span>
        </div>
      </div>

      <div class="acciones-form" style="margin:0;">
        <div class="input-file-envoltorio">
          <button class="btn btn--primario" type="button">Subir / reemplazar .docx</button>
          <input type="file" id="${idInput(nivel, tipoInfo.id)}" accept=".docx" />
        </div>
        <button class="btn btn--secundario is-hidden" id="${idQuitar(nivel, tipoInfo.id)}" type="button">Quitar</button>
      </div>

      <div>
        <p class="tarjeta-subtitulo" style="margin-bottom:8px;">Marcadores disponibles:</p>
        <ul class="lista-marcadores">${marcadoresHtml}${tablaHtml}</ul>
      </div>
    </div>`;
}

function renderTabs() {
  const contenedor = document.getElementById("tabs-nivel-plantillas");
  if (!contenedor) return;
  contenedor.innerHTML = NIVELES.map(
    (n) => `<button type="button" class="tab-nivel ${n.id === nivelActivo ? "is-activo" : ""}" data-nivel="${n.id}">${n.etiqueta}</button>`
  ).join("");

  contenedor.querySelectorAll(".tab-nivel").forEach((btn) => {
    btn.addEventListener("click", () => cambiarNivelActivo(btn.dataset.nivel));
  });
}

function cambiarNivelActivo(nuevoNivel) {
  nivelActivo = nuevoNivel;
  document.querySelectorAll("#tabs-nivel-plantillas .tab-nivel").forEach((btn) => {
    btn.classList.toggle("is-activo", btn.dataset.nivel === nivelActivo);
  });
  NIVELES.forEach((n) => {
    document.getElementById(`panel-nivel-${n.id}`)?.classList.toggle("is-hidden", n.id !== nivelActivo);
  });
}

function renderPaneles() {
  const contenedor = document.getElementById("paneles-nivel-plantillas");
  if (!contenedor) return;

  contenedor.innerHTML = NIVELES.map(
    (n) => `
    <div class="panel-nivel-plantilla ${n.id === nivelActivo ? "" : "is-hidden"}" id="panel-nivel-${n.id}">
      <p class="tarjeta-subtitulo" style="margin:-6px 0 16px;">${n.descripcion}</p>
      <div class="grid-plantillas">
        ${tarjetaHtml(n.id, TIPOS[0])}
        ${tarjetaHtml(n.id, TIPOS[1])}
      </div>
    </div>`
  ).join("");

  NIVELES.forEach((n) => {
    TIPOS.forEach((t) => {
      const input = document.getElementById(idInput(n.id, t.id));
      input?.addEventListener("change", (evento) => {
        const file = evento.target.files[0];
        if (file) manejarSubida(n.id, t.id, file);
        evento.target.value = "";
      });
      document.getElementById(idQuitar(n.id, t.id))?.addEventListener("click", () => manejarQuitar(n.id, t.id));
      renderizarEstadoPlantilla(n.id, t.id);
    });
  });
}

export function inicializarModuloPlantillas() {
  renderTabs();
  renderPaneles();
}
