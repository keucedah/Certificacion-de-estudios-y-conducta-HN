// js/db.js
// Toda la persistencia de datos del sistema vive en IndexedDB, en el navegador.
// No se envía información a ningún servidor externo (excepto el login de Google).

const DB_NAME = "CertificadosHondurasDB";
const DB_VERSION = 2;

let dbPromise = null;

/** Abre (o crea) la base de datos y sus almacenes. Se cachea la promesa. */
export function abrirDB() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (evento) => {
      const db = evento.target.result;

      if (!db.objectStoreNames.contains("estudiantes")) {
        const store = db.createObjectStore("estudiantes", {
          keyPath: "id",
          autoIncrement: true,
        });
        store.createIndex("grado", "grado", { unique: false });
        store.createIndex("seccion", "seccion", { unique: false });
        store.createIndex("modalidad", "modalidad", { unique: false });
        store.createIndex("anio_lectivo", "anio_lectivo", { unique: false });
        store.createIndex("grado_seccion", ["grado", "seccion"], { unique: false });
      }

      if (!db.objectStoreNames.contains("config")) {
        db.createObjectStore("config", { keyPath: "key" });
      }

      // v2: las plantillas ahora se organizan por nivel educativo (sexto,
      // tercer_ciclo, media) además del tipo (estudios, conducta), así que el
      // almacén se recrea con una clave compuesta "nivel__tipo".
      if (db.objectStoreNames.contains("plantillas")) {
        db.deleteObjectStore("plantillas");
      }
      db.createObjectStore("plantillas", { keyPath: "clave" });
    };

    request.onsuccess = (evento) => resolve(evento.target.result);
    request.onerror = (evento) => reject(evento.target.error);
  });

  return dbPromise;
}

/** Envuelve una transacción en una promesa. */
function ejecutarTx(storeName, modo, callback) {
  return abrirDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, modo);
        const store = tx.objectStore(storeName);
        const resultado = callback(store);
        tx.oncomplete = () => resolve(resultado?.result ?? resultado);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      })
  );
}

// ---------------- Estudiantes ----------------

export function agregarEstudiante(datos) {
  return ejecutarTx("estudiantes", "readwrite", (store) => store.add(datos));
}

/** Inserta varios estudiantes en una sola transacción (carga masiva por Excel). */
export function agregarEstudiantesMasivo(listaDatos) {
  return abrirDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction("estudiantes", "readwrite");
        const store = tx.objectStore("estudiantes");
        listaDatos.forEach((item) => store.add(item));
        tx.oncomplete = () => resolve(listaDatos.length);
        tx.onerror = () => reject(tx.error);
      })
  );
}

export function actualizarEstudiante(id, datos) {
  return ejecutarTx("estudiantes", "readwrite", (store) =>
    store.put({ ...datos, id })
  );
}

export function eliminarEstudiante(id) {
  return ejecutarTx("estudiantes", "readwrite", (store) => store.delete(id));
}

export function obtenerEstudiante(id) {
  return abrirDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction("estudiantes", "readonly");
        const req = tx.objectStore("estudiantes").get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      })
  );
}

export function obtenerTodosEstudiantes() {
  return abrirDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction("estudiantes", "readonly");
        const req = tx.objectStore("estudiantes").getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      })
  );
}

export function eliminarTodosEstudiantes() {
  return ejecutarTx("estudiantes", "readwrite", (store) => store.clear());
}

// ---------------- Configuración del centro educativo ----------------

export function guardarConfigCentro(datos) {
  return ejecutarTx("config", "readwrite", (store) =>
    store.put({ key: "centro", ...datos })
  );
}

export function obtenerConfigCentro() {
  return abrirDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction("config", "readonly");
        const req = tx.objectStore("config").get("centro");
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      })
  );
}

// ---------------- Plantillas .docx (por nivel educativo + tipo) ----------------

function clavePlantilla(nivel, tipo) {
  return `${nivel}__${tipo}`;
}

/**
 * Guarda una plantilla .docx para un nivel y tipo específicos.
 * @param {"sexto"|"tercer_ciclo"|"media"} nivel
 * @param {"estudios"|"conducta"} tipo
 * @param {{nombreArchivo:string, arrayBuffer:ArrayBuffer}} datos
 */
export function guardarPlantilla(nivel, tipo, datos) {
  return ejecutarTx("plantillas", "readwrite", (store) =>
    store.put({
      clave: clavePlantilla(nivel, tipo),
      nivel,
      tipo,
      nombreArchivo: datos.nombreArchivo,
      arrayBuffer: datos.arrayBuffer,
      fechaSubida: new Date().toISOString(),
    })
  );
}

export function obtenerPlantilla(nivel, tipo) {
  return abrirDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction("plantillas", "readonly");
        const req = tx.objectStore("plantillas").get(clavePlantilla(nivel, tipo));
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      })
  );
}

export function eliminarPlantilla(nivel, tipo) {
  return ejecutarTx("plantillas", "readwrite", (store) => store.delete(clavePlantilla(nivel, tipo)));
}
