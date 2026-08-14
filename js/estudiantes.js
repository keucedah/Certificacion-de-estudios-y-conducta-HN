// js/estudiantes.js
// Registro manual, listado, edición y eliminación de estudiantes.

import {
  agregarEstudiante,
  actualizarEstudiante,
  eliminarEstudiante,
  obtenerTodosEstudiantes,
} from "./db.js";
import { formatoFolio, mostrarToast, confirmarAccion } from "./utils.js";

let cacheEstudiantes = [];
let idEnEdicion = null;
let contadorFilasMaterias = 0;

const RATINGS_CONDUCTA = ["Excelente", "Muy Buena", "Buena", "Regular", "Mala"];

// ---------- Construcción de filas de materias en el formulario ----------

function crearFilaMateria(nombre = "", nota = "") {
  contadorFilasMaterias += 1;
  const fila = document.createElement("div");
  fila.className = "fila-materia";
  fila.dataset.filaId = contadorFilasMaterias;
  fila.innerHTML = `
    <input type="text" class="input-materia-nombre" placeholder="Materia (ej. Español)" value="${escaparHtml(nombre)}" />
    <input type="number" class="input-materia-nota" placeholder="Nota" min="0" max="100" step="0.1" value="${escaparHtml(nota)}" />
    <button type="button" class="btn btn--icono btn-quitar-materia" title="Quitar materia" aria-label="Quitar materia">✕</button>
  `;
  fila.querySelector(".btn-quitar-materia").addEventListener("click", () => fila.remove());
  return fila;
}

function inicializarFormularioMaterias() {
  const contenedor = document.getElementById("contenedor-materias");
  const btnAgregar = document.getElementById("btn-agregar-materia");
  if (!contenedor || !btnAgregar) return;

  btnAgregar.addEventListener("click", () => {
    contenedor.appendChild(crearFilaMateria());
  });
}

function limpiarFilasMaterias() {
  const contenedor = document.getElementById("contenedor-materias");
  if (contenedor) contenedor.innerHTML = "";
}

function cargarFilasMaterias(materias = []) {
  limpiarFilasMaterias();
  const contenedor = document.getElementById("contenedor-materias");
  if (!contenedor) return;
  if (materias.length === 0) {
    contenedor.appendChild(crearFilaMateria());
    return;
  }
  materias.forEach((m) => contenedor.appendChild(crearFilaMateria(m.nombre_materia, m.nota)));
}

function leerMateriasDelFormulario() {
  const filas = document.querySelectorAll("#contenedor-materias .fila-materia");
  const materias = [];
  filas.forEach((fila) => {
    const nombre = fila.querySelector(".input-materia-nombre").value.trim();
    const nota = fila.querySelector(".input-materia-nota").value.trim();
    if (nombre !== "") {
      materias.push({ nombre_materia: nombre, nota: nota === "" ? "" : nota });
    }
  });
  return materias;
}

function escaparHtml(valor) {
  return String(valor ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ---------- Formulario principal (crear / editar) ----------

function poblarSelectConducta(select, valorActual) {
  select.innerHTML = RATINGS_CONDUCTA
    .map((r) => `<option value="${r}" ${r === valorActual ? "selected" : ""}>${r}</option>`)
    .join("");
}

function inicializarSelectsConducta() {
  ["puntualidad", "espiritu_trabajo", "orden_presentacion", "sociabilidad", "moralidad"].forEach((campo) => {
    const select = document.getElementById(`campo-${campo}`);
    if (select) poblarSelectConducta(select, "Excelente");
  });
}

function leerFormulario() {
  const form = document.getElementById("form-estudiante");
  const fd = new FormData(form);
  return {
    nombre_completo: fd.get("nombre_completo")?.toString().trim() || "",
    grado: fd.get("grado")?.toString().trim() || "",
    seccion: fd.get("seccion")?.toString().trim().toUpperCase() || "",
    modalidad: fd.get("modalidad")?.toString().trim() || "",
    anio_lectivo: fd.get("anio_lectivo")?.toString().trim() || "",
    centro_educativo: fd.get("centro_educativo")?.toString().trim() || "",
    municipio: fd.get("municipio")?.toString().trim() || "",
    departamento: fd.get("departamento")?.toString().trim() || "",
    director: fd.get("director")?.toString().trim() || "",
    materias: leerMateriasDelFormulario(),
    puntualidad: fd.get("puntualidad")?.toString() || "",
    espiritu_trabajo: fd.get("espiritu_trabajo")?.toString() || "",
    orden_presentacion: fd.get("orden_presentacion")?.toString() || "",
    sociabilidad: fd.get("sociabilidad")?.toString() || "",
    moralidad: fd.get("moralidad")?.toString() || "",
  };
}

function validarFormulario(datos) {
  const errores = [];
  if (!datos.nombre_completo) errores.push("El nombre completo es obligatorio.");
  if (!datos.grado) errores.push("Selecciona el grado.");
  if (!datos.seccion) errores.push("La sección es obligatoria.");
  if (!datos.anio_lectivo) errores.push("El año lectivo es obligatorio.");
  return errores;
}

function limpiarFormulario() {
  document.getElementById("form-estudiante")?.reset();
  inicializarSelectsConducta();
  cargarFilasMaterias([]);
  idEnEdicion = null;
  const titulo = document.getElementById("titulo-form-estudiante");
  if (titulo) titulo.textContent = "Nuevo registro de estudiante";
  const btnGuardar = document.getElementById("btn-guardar-estudiante");
  if (btnGuardar) btnGuardar.textContent = "Guardar estudiante";
  document.getElementById("btn-cancelar-edicion")?.classList.add("is-hidden");
}

async function manejarEnvioFormulario(evento) {
  evento.preventDefault();
  const datos = leerFormulario();
  const errores = validarFormulario(datos);
  if (errores.length > 0) {
    mostrarToast(errores[0], "error");
    return;
  }

  try {
    if (idEnEdicion) {
      await actualizarEstudiante(idEnEdicion, datos);
      mostrarToast("Estudiante actualizado correctamente.", "exito");
    } else {
      await agregarEstudiante(datos);
      mostrarToast("Estudiante registrado correctamente.", "exito");
    }
    limpiarFormulario();
    await refrescarListado();
    document.dispatchEvent(new CustomEvent("estudiantes-actualizados"));
  } catch (err) {
    console.error(err);
    mostrarToast("No se pudo guardar el registro. Intenta de nuevo.", "error");
  }
}

export function iniciarEdicion(estudiante) {
  idEnEdicion = estudiante.id;
  const form = document.getElementById("form-estudiante");
  form.nombre_completo.value = estudiante.nombre_completo || "";
  form.grado.value = estudiante.grado || "";
  form.seccion.value = estudiante.seccion || "";
  form.modalidad.value = estudiante.modalidad || "";
  form.anio_lectivo.value = estudiante.anio_lectivo || "";
  form.centro_educativo.value = estudiante.centro_educativo || "";
  form.municipio.value = estudiante.municipio || "";
  form.departamento.value = estudiante.departamento || "";
  form.director.value = estudiante.director || "";
  poblarSelectConducta(document.getElementById("campo-puntualidad"), estudiante.puntualidad);
  poblarSelectConducta(document.getElementById("campo-espiritu_trabajo"), estudiante.espiritu_trabajo);
  poblarSelectConducta(document.getElementById("campo-orden_presentacion"), estudiante.orden_presentacion);
  poblarSelectConducta(document.getElementById("campo-sociabilidad"), estudiante.sociabilidad);
  poblarSelectConducta(document.getElementById("campo-moralidad"), estudiante.moralidad);
  cargarFilasMaterias(estudiante.materias || []);

  document.getElementById("titulo-form-estudiante").textContent = `Editando: ${estudiante.nombre_completo}`;
  document.getElementById("btn-guardar-estudiante").textContent = "Actualizar estudiante";
  document.getElementById("btn-cancelar-edicion")?.classList.remove("is-hidden");

  document.querySelector('[data-vista-destino="nuevo-registro"]')?.click();
  document.getElementById("nombre_completo")?.focus();
}

async function manejarEliminar(id, nombre) {
  if (!confirmarAccion(`¿Eliminar el registro de "${nombre}"? Esta acción no se puede deshacer.`)) return;
  try {
    await eliminarEstudiante(id);
    mostrarToast("Registro eliminado.", "exito");
    await refrescarListado();
    document.dispatchEvent(new CustomEvent("estudiantes-actualizados"));
  } catch (err) {
    console.error(err);
    mostrarToast("No se pudo eliminar el registro.", "error");
  }
}

// ---------- Listado / tabla ----------

function opcionesUnicas(lista, campo) {
  return [...new Set(lista.map((e) => e[campo]).filter(Boolean))].sort();
}

function poblarFiltros() {
  const selGrado = document.getElementById("filtro-grado");
  const selSeccion = document.getElementById("filtro-seccion");
  const selModalidad = document.getElementById("filtro-modalidad");
  if (!selGrado || !selSeccion || !selModalidad) return;

  const gradoActual = selGrado.value;
  const seccionActual = selSeccion.value;
  const modalidadActual = selModalidad.value;

  selGrado.innerHTML = `<option value="">Todos los grados</option>` +
    opcionesUnicas(cacheEstudiantes, "grado").map((g) => `<option value="${g}">${g}</option>`).join("");
  selSeccion.innerHTML = `<option value="">Todas las secciones</option>` +
    opcionesUnicas(cacheEstudiantes, "seccion").map((s) => `<option value="${s}">${s}</option>`).join("");
  selModalidad.innerHTML = `<option value="">Todas las modalidades</option>` +
    opcionesUnicas(cacheEstudiantes, "modalidad").map((m) => `<option value="${m}">${m}</option>`).join("");

  selGrado.value = gradoActual;
  selSeccion.value = seccionActual;
  selModalidad.value = modalidadActual;
}

function aplicarFiltros(lista) {
  const busqueda = document.getElementById("filtro-busqueda")?.value.trim().toLowerCase() || "";
  const grado = document.getElementById("filtro-grado")?.value || "";
  const seccion = document.getElementById("filtro-seccion")?.value || "";
  const modalidad = document.getElementById("filtro-modalidad")?.value || "";

  return lista.filter((e) => {
    if (grado && e.grado !== grado) return false;
    if (seccion && e.seccion !== seccion) return false;
    if (modalidad && e.modalidad !== modalidad) return false;
    if (busqueda && !e.nombre_completo?.toLowerCase().includes(busqueda)) return false;
    return true;
  });
}

function renderizarTabla() {
  const cuerpo = document.getElementById("tabla-estudiantes-cuerpo");
  const contadorEl = document.getElementById("contador-estudiantes");
  const estadoVacio = document.getElementById("estado-vacio-estudiantes");
  if (!cuerpo) return;

  const filtrados = aplicarFiltros(cacheEstudiantes).sort((a, b) =>
    (a.nombre_completo || "").localeCompare(b.nombre_completo || "", "es")
  );

  if (contadorEl) {
    contadorEl.textContent = `${filtrados.length} de ${cacheEstudiantes.length} estudiante(s)`;
  }

  if (filtrados.length === 0) {
    cuerpo.innerHTML = "";
    estadoVacio?.classList.remove("is-hidden");
    return;
  }
  estadoVacio?.classList.add("is-hidden");

  cuerpo.innerHTML = filtrados
    .map(
      (e) => `
    <tr>
      <td class="celda-folio">${formatoFolio(e.id)}</td>
      <td>
        <label class="checkbox-fila">
          <input type="checkbox" class="chk-estudiante" value="${e.id}" />
        </label>
      </td>
      <td>${escaparHtml(e.nombre_completo)}</td>
      <td>${escaparHtml(e.grado)}</td>
      <td>${escaparHtml(e.seccion)}</td>
      <td>${escaparHtml(e.modalidad)}</td>
      <td>${escaparHtml(e.anio_lectivo)}</td>
      <td class="celda-acciones">
        <button class="btn btn--texto btn-editar-fila" data-id="${e.id}">Editar</button>
        <button class="btn btn--texto btn--peligro btn-eliminar-fila" data-id="${e.id}">Eliminar</button>
      </td>
    </tr>`
    )
    .join("");

  cuerpo.querySelectorAll(".btn-editar-fila").forEach((btn) =>
    btn.addEventListener("click", () => {
      const est = cacheEstudiantes.find((e) => e.id === Number(btn.dataset.id));
      if (est) iniciarEdicion(est);
    })
  );
  cuerpo.querySelectorAll(".btn-eliminar-fila").forEach((btn) =>
    btn.addEventListener("click", () => {
      const est = cacheEstudiantes.find((e) => e.id === Number(btn.dataset.id));
      if (est) manejarEliminar(est.id, est.nombre_completo);
    })
  );
}

export async function refrescarListado() {
  cacheEstudiantes = await obtenerTodosEstudiantes();
  poblarFiltros();
  renderizarTabla();
  return cacheEstudiantes;
}

export function obtenerCacheEstudiantes() {
  return cacheEstudiantes;
}

export function obtenerSeleccionados() {
  const marcados = document.querySelectorAll(".chk-estudiante:checked");
  const ids = [...marcados].map((c) => Number(c.value));
  return cacheEstudiantes.filter((e) => ids.includes(e.id));
}

function inicializarFiltros() {
  ["filtro-busqueda", "filtro-grado", "filtro-seccion", "filtro-modalidad"].forEach((id) => {
    document.getElementById(id)?.addEventListener("input", renderizarTabla);
    document.getElementById(id)?.addEventListener("change", renderizarTabla);
  });

  document.getElementById("chk-seleccionar-todos")?.addEventListener("change", (evento) => {
    document.querySelectorAll(".chk-estudiante").forEach((chk) => {
      chk.checked = evento.target.checked;
    });
  });
}

// ---------- Inicialización del módulo ----------

export function inicializarModuloEstudiantes() {
  inicializarFormularioMaterias();
  inicializarSelectsConducta();
  cargarFilasMaterias([]);
  inicializarFiltros();

  document.getElementById("form-estudiante")?.addEventListener("submit", manejarEnvioFormulario);
  document.getElementById("btn-cancelar-edicion")?.addEventListener("click", limpiarFormulario);

  refrescarListado();
}
