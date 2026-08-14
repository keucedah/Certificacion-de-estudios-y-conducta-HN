// js/importar-excel.js
// Lee un archivo .xls/.xlsx con SheetJS, lo interpreta contra columnas conocidas
// (el resto de columnas se tratan como materias) y permite previsualizar antes
// de guardar todo en IndexedDB.

import { agregarEstudiantesMasivo } from "./db.js";
import { normalizarEncabezado, mostrarToast } from "./utils.js";
import { refrescarListado } from "./estudiantes.js";

// Encabezados reconocidos como campos fijos del estudiante (no son materias).
const CAMPOS_FIJOS = {
  nombre_completo: ["nombre_completo", "nombre", "estudiante", "nombre_del_estudiante"],
  grado: ["grado"],
  seccion: ["seccion"],
  modalidad: ["modalidad"],
  anio_lectivo: ["anio_lectivo", "ano_lectivo", "anio", "ano"],
  centro_educativo: ["centro_educativo", "centro", "escuela", "instituto", "colegio"],
  municipio: ["municipio"],
  departamento: ["departamento"],
  director: ["director", "directora", "director_a"],
  puntualidad: ["puntualidad"],
  espiritu_trabajo: ["espiritu_de_trabajo", "espiritu_trabajo"],
  orden_presentacion: ["orden_y_presentacion", "orden_presentacion"],
  sociabilidad: ["sociabilidad"],
  moralidad: ["moralidad"],
};

function mapaInverso() {
  const mapa = {};
  Object.entries(CAMPOS_FIJOS).forEach(([campo, alias]) => {
    alias.forEach((a) => (mapa[a] = campo));
  });
  return mapa;
}

let filasInterpretadas = []; // resultado listo para guardar
let erroresFilas = [];

function leerArchivoComoWorkbook(file) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = (evento) => {
      try {
        const datos = new Uint8Array(evento.target.result);
        const libro = window.XLSX.read(datos, { type: "array" });
        resolve(libro);
      } catch (err) {
        reject(err);
      }
    };
    lector.onerror = () => reject(lector.error);
    lector.readAsArrayBuffer(file);
  });
}

function interpretarHoja(libro) {
  const nombreHoja = libro.SheetNames[0];
  const hoja = libro.Sheets[nombreHoja];
  const filas = window.XLSX.utils.sheet_to_json(hoja, { defval: "" });
  return filas;
}

function procesarFilas(filasCrudas) {
  const inverso = mapaInverso();
  const resultado = [];
  const errores = [];

  filasCrudas.forEach((filaCruda, indice) => {
    const numeroFila = indice + 2; // +2 por encabezado + índice base 1
    const registro = {
      nombre_completo: "",
      grado: "",
      seccion: "",
      modalidad: "",
      anio_lectivo: "",
      centro_educativo: "",
      municipio: "",
      departamento: "",
      director: "",
      puntualidad: "",
      espiritu_trabajo: "",
      orden_presentacion: "",
      sociabilidad: "",
      moralidad: "",
      materias: [],
    };

    Object.entries(filaCruda).forEach(([encabezadoOriginal, valor]) => {
      const clave = normalizarEncabezado(encabezadoOriginal);
      const valorTexto = String(valor ?? "").trim();
      if (valorTexto === "") return;

      if (inverso[clave]) {
        registro[inverso[clave]] = valorTexto;
      } else {
        // Cualquier columna no reconocida se interpreta como una materia con su nota.
        registro.materias.push({ nombre_materia: encabezadoOriginal.trim(), nota: valorTexto });
      }
    });

    if (!registro.nombre_completo || !registro.grado || !registro.seccion || !registro.anio_lectivo) {
      errores.push(
        `Fila ${numeroFila}: faltan datos obligatorios (nombre, grado, sección o año lectivo).`
      );
      return;
    }
    registro.seccion = registro.seccion.toUpperCase();
    resultado.push(registro);
  });

  return { resultado, errores };
}

function renderizarPrevia() {
  const contenedor = document.getElementById("previa-excel-cuerpo");
  const panelPrevia = document.getElementById("panel-previa-excel");
  const contadorEl = document.getElementById("previa-excel-contador");
  const erroresEl = document.getElementById("previa-excel-errores");
  const btnConfirmar = document.getElementById("btn-confirmar-importacion");

  if (!contenedor) return;

  if (filasInterpretadas.length === 0 && erroresFilas.length === 0) {
    panelPrevia?.classList.add("is-hidden");
    return;
  }

  panelPrevia?.classList.remove("is-hidden");
  contadorEl.textContent = `${filasInterpretadas.length} registro(s) listos para importar`;
  btnConfirmar.disabled = filasInterpretadas.length === 0;

  erroresEl.innerHTML = erroresFilas.length
    ? `<strong>${erroresFilas.length} fila(s) con problemas (no se importarán):</strong><ul>${erroresFilas
        .map((e) => `<li>${e}</li>`)
        .join("")}</ul>`
    : "";

  contenedor.innerHTML = filasInterpretadas
    .slice(0, 50)
    .map(
      (r) => `
    <tr>
      <td>${r.nombre_completo}</td>
      <td>${r.grado}</td>
      <td>${r.seccion}</td>
      <td>${r.modalidad || "—"}</td>
      <td>${r.anio_lectivo}</td>
      <td>${r.materias.length}</td>
    </tr>`
    )
    .join("");

  if (filasInterpretadas.length > 50) {
    contenedor.innerHTML += `<tr><td colspan="6" class="celda-nota">…y ${
      filasInterpretadas.length - 50
    } registro(s) más</td></tr>`;
  }
}

async function manejarSeleccionArchivo(evento) {
  const file = evento.target.files[0];
  if (!file) return;

  try {
    const libro = await leerArchivoComoWorkbook(file);
    const filasCrudas = interpretarHoja(libro);
    const { resultado, errores } = procesarFilas(filasCrudas);
    filasInterpretadas = resultado;
    erroresFilas = errores;
    renderizarPrevia();

    if (resultado.length === 0 && errores.length === 0) {
      mostrarToast("El archivo no contiene filas de datos.", "error");
    }
  } catch (err) {
    console.error(err);
    mostrarToast("No se pudo leer el archivo. Verifica que sea un .xls o .xlsx válido.", "error");
  }
}

async function manejarConfirmarImportacion() {
  if (filasInterpretadas.length === 0) return;
  const btn = document.getElementById("btn-confirmar-importacion");
  btn.disabled = true;
  btn.textContent = "Importando…";
  try {
    await agregarEstudiantesMasivo(filasInterpretadas);
    mostrarToast(`${filasInterpretadas.length} estudiante(s) importado(s) correctamente.`, "exito");
    filasInterpretadas = [];
    erroresFilas = [];
    renderizarPrevia();
    document.getElementById("input-archivo-excel").value = "";
    await refrescarListado();
    document.dispatchEvent(new CustomEvent("estudiantes-actualizados"));
  } catch (err) {
    console.error(err);
    mostrarToast("Ocurrió un error durante la importación.", "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "Confirmar importación";
  }
}

/** Genera y descarga una plantilla Excel de ejemplo con los encabezados esperados. */
function descargarPlantillaExcel() {
  const encabezados = [
    "nombre_completo", "grado", "seccion", "modalidad", "anio_lectivo",
    "centro_educativo", "municipio", "departamento", "director",
    "Español", "Matemática", "Ciencias Naturales", "Ciencias Sociales",
    "puntualidad", "espiritu_trabajo", "orden_presentacion", "sociabilidad", "moralidad",
  ];
  const filaEjemplo = [
    "María José Pérez López", "9°", "A", "Educación Básica", "2026",
    "Instituto Departamental", "Tegucigalpa", "Francisco Morazán", "Lic. Juan Ramírez",
    "90", "85", "88", "92",
    "Excelente", "Excelente", "Muy Buena", "Excelente", "Excelente",
  ];

  const hoja = window.XLSX.utils.aoa_to_sheet([encabezados, filaEjemplo]);
  const libro = window.XLSX.utils.book_new();
  window.XLSX.utils.book_append_sheet(libro, hoja, "Estudiantes");
  window.XLSX.writeFile(libro, "plantilla_importacion_estudiantes.xlsx");
}

export function inicializarModuloImportarExcel() {
  document.getElementById("input-archivo-excel")?.addEventListener("change", manejarSeleccionArchivo);
  document.getElementById("btn-confirmar-importacion")?.addEventListener("click", manejarConfirmarImportacion);
  document.getElementById("btn-descargar-plantilla-excel")?.addEventListener("click", descargarPlantillaExcel);
  document.getElementById("btn-cancelar-importacion")?.addEventListener("click", () => {
    filasInterpretadas = [];
    erroresFilas = [];
    renderizarPrevia();
    document.getElementById("input-archivo-excel").value = "";
  });
}
