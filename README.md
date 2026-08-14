# Sistema de Certificaciones — Honduras

Sistema web para gestionar estudiantes y generar **Certificados de Estudios**
y **Certificados de Conducta** a partir de tus propias plantillas de Word.

- HTML, CSS y JS en archivos separados, sin frameworks ni backend.
- Los datos (estudiantes, plantillas, configuración) se guardan en **IndexedDB**, en el navegador de cada usuario.
- El acceso requiere **iniciar sesión con Google** (Firebase Authentication).

## 1. Publicar el sitio

Sube toda la carpeta (`index.html`, `dashboard.html`, `css/`, `js/`) a donde vayas
a alojarla (hosting estático, Firebase Hosting, GitHub Pages, un servidor propio, etc.).
No requiere paso de compilación (`build`); son archivos estáticos.

## 2. Autorizar tu dominio en Firebase

Para que el botón "Iniciar sesión con Google" funcione en el dominio donde publiques el sitio:

1. Ve a [Firebase Console](https://console.firebase.google.com/) → tu proyecto (`gen-lang-client-0527772426`).
2. **Authentication → Settings → Authorized domains**.
3. Agrega el dominio donde vayas a publicar (por ejemplo `tudominio.com` o `tuusuario.github.io`).
   `localhost` ya viene autorizado por defecto para pruebas locales.

Si no agregas el dominio, el login mostrará el error *"Este dominio no está autorizado"*.

## 3. Preparar tus plantillas de Word (.docx)

El sistema maneja **tres niveles educativos**, cada uno con su propio par de
plantillas (Estudios y Conducta) — seis archivos `.docx` en total:

- **Sexto Grado**
- **III Ciclo** (7°, 8° y 9° grado)
- **Educación Media** (10° y 11° grado para Bachillerato en Ciencias y
  Humanidades — BCH; hasta 12° si es Bachillerato Técnico Profesional — BTP)

En **Plantillas**, elige la pestaña del nivel correspondiente y sube ahí sus
dos certificados. Dentro de cada Word, escribe los marcadores **tal cual**
(con las llaves) donde quieras que aparezca cada dato. Usa el mismo tipo de
letra, tamaño y color que quieras que tenga el texto final — el sistema solo
reemplaza el texto, respeta el formato.

**Certificado de Estudios:**
```
{nombre_completo}  {grado}  {seccion}  {modalidad}  {anio_lectivo}
{centro_educativo}  {municipio}  {departamento}  {director}  {fecha_emision}
```
Para la tabla de notas (fila repetible), crea una tabla en Word con una fila de
encabezado normal y, en la segunda fila (la que se repite por materia), escribe:
```
{#materias} {nombre_materia} | {nota} {/materias}
```
`{#materias}` va en la primera celda de esa fila y `{/materias}` al final de la
última celda de la misma fila — docxtemplater repetirá automáticamente esa fila
por cada materia del estudiante.

**Certificado de Conducta:**
```
{nombre_completo}  {grado}  {seccion}  {modalidad}  {anio_lectivo}
{centro_educativo}  {director}  {fecha_emision}
{puntualidad}  {espiritu_trabajo}  {orden_presentacion}  {sociabilidad}  {moralidad}
```

## 4. Cargar estudiantes

- **Manual:** "Nuevo registro" → llena el formulario (incluye materias y conducta).
- **Masivo:** "Importar Excel" → descarga la plantilla de ejemplo, complétala y súbela.
  Las columnas `nombre_completo`, `grado`, `seccion`, `modalidad`, `anio_lectivo`,
  `centro_educativo`, `municipio`, `departamento`, `director`, `puntualidad`,
  `espiritu_trabajo`, `orden_presentacion`, `sociabilidad` y `moralidad` se
  reconocen automáticamente. **Cualquier otra columna se interpreta como una
  materia**, usando el encabezado como nombre de la materia y el valor de la
  celda como nota — así puedes tener distinto número de materias por grado.

## 5. Generar certificados

En **Generar certificados**:
1. Elige el **nivel educativo** (Sexto Grado, III Ciclo o Educación Media) —
   esto determina qué par de plantillas se usa y filtra la lista de estudiantes a ese nivel.
2. Elige el tipo (Estudios, Conducta, o ambos).
3. Elige el alcance: un estudiante individual, o un grado + sección + modalidad
   completos (dentro del nivel elegido).
4. Pulsa "Generar y descargar". Si es un solo archivo, descarga el `.docx`
   directamente; si son varios, se agrupan en un `.zip`.

> **Nota:** si un estudiante quedó registrado con un grado que no pertenece a
> ninguno de los tres niveles (por ejemplo 1° a 5°), no aparecerá en ningún
> nivel al generar certificados — el sistema solo cubre Sexto Grado, III Ciclo
> y Educación Media.

## Notas técnicas

- Librerías usadas: SheetJS (`xlsx`), `PizZip`, `JSZip` y `FileSaver` se cargan
  desde CDN (unpkg) en `dashboard.html`. **`docxtemplater` se sirve localmente**
  desde `js/vendor/docxtemplater.browser.min.js`: el paquete oficial en npm no
  publica un bundle listo para `<script>` (su archivo principal usa `require()`
  de Node y se rompe en el navegador), así que ese archivo es un bundle propio
  generado con esbuild a partir de `docxtemplater@3.69.3`. No lo borres ni lo
  muevas de esa carpeta.
- Como todo corre en el navegador del usuario, **los datos no salen de esa
  computadora** (salvo el nombre/correo/foto que Google entrega al iniciar sesión).
  Cada navegador/dispositivo tiene su propia base de datos local — no hay
  sincronización entre dispositivos.
- Para restringir el acceso a correos institucionales específicos, se puede
  añadir esa validación en `js/auth.js` después del inicio de sesión (no viene
  incluida por defecto: cualquier cuenta de Google puede entrar).
