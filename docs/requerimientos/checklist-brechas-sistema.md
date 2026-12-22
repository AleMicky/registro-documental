# Checklist Comparativo: Sistema Actual vs. Requerimientos del Repositorio Digital (ENDE CORANI)

> **Base de comparación:**
> - Requerimientos: [requerimientos-repositorio.md](./requerimientos-repositorio.md) (extraído de `repositorio.docx` VER. 02)
> - Sistema actual: Monorepo `registro-documental` (`apps/api` NestJS + `apps/web` React/Vite + PostgreSQL 17 + Alfresco Community + Keycloak)
>
> **Leyenda:**
> - `[x]` **Implementado** — Ya existe y cumple el requerimiento.
> - `[ ]` **🟡 Parcial** — Existe una base en el sistema, pero requiere ajustes o ampliación para cumplir la norma.
> - `[ ]` **❌ Falta** — No existe todavía y debe desarrollarse o configurarse.

---

## Resumen Ejecutivo de Brechas

| Área | Estado General | Lo que ya tenemos | Brecha principal |
| :--- | :---: | :--- | :--- |
| **1. Plataforma e Infraestructura** | 🟢 Avanzado | Alfresco + Keycloak + PostgreSQL + NestJS + React + `backup-all.sh` | Ajustar modelo Alfresco (`ende-documental-model.xml`) a ENDE Corani y nuevos metadatos |
| **2. Estructura Documental y Proyectos** | 🟡 Parcial | Expedientes + Plantillas de carpetas jerárquicas con permisos | Adaptar Expedientes a Registro Maestro de Proyectos (`PRY-001`) y precargar plantillas |
| **3. Sistema de Codificación** | 🔴 Falta | Campo `codigo` de texto libre único | Generador/validador `EC-PRY-PPP-ETEE-ESP-TD-NNN-RVXX`, correlativos automáticos y `codigo_origen` |
| **4. Metadatos (18 campos)** | 🔴 Parcial (7/18) | Título, tipo, confidencialidad, formato, fecha carga, código libre, expediente | Faltan 11 campos clave (especialidad, etapa, revisión `RVXX`, fechas, responsables, palabras clave, proyecto relacionado) |
| **5. Estados, Versiones y Flujo** | 🔴 Parcial | Versionado Alfresco (`1.0`, `2.0`), listado de versiones, bloqueo en anulado/archivado | Flujo de revisión/observación/corrección/aprobación/vigencia, 10 estados y formato `RV00`+ |
| **6. Usuarios, Grupos y Permisos** | 🟡 Parcial | Keycloak + sync Alfresco, usuarios, grupos, roles y permisos por carpeta/sitio | Separar permiso **Consultar vs. Descargar** y permiso **Aprobar**; cargar grupos y 23 usuarios piloto |
| **7. Búsqueda Avanzada** | 🟡 Parcial | Búsqueda full-text/OCR (OpenSearch) + 4 filtros básicos | Indexar y filtrar por especialidad, etapa, revisión, fechas, palabras clave (con sinónimos) y proyectos |
| **8. Catálogos Controlados** | 🟡 Parcial | CRUD de Tipos Documentales y Plantillas de Carpetas | CRUD de Especialidades, Etapas, Palabras Clave (con sinónimos), Estados, Formatos y Matriz de Codificación |
| **9. Auditoría y Trazabilidad** | 🟢 Avanzado | Bitácora (`auditoria_logs`), filtros, UI y exportación CSV | Registrar eventos del nuevo flujo (revisiones, observaciones, aprobaciones, cambio de responsable/confidencialidad) |
| **10. Entregables de Implementación** | 🔴 Falta | Docs técnicos de arquitectura, Keycloak y backup | Diagnóstico, piloto GPP, pruebas formales, manuales finales, capacitación y aprobación institucional |

---

## 1. Plataforma Tecnológica e Infraestructura (Pasos 9–10 / RNF)

- [x] **Plataforma ECM operativa:** Alfresco Community desplegado con Docker (`infrastructure/alfresco/docker-compose.yml`).
- [x] **Integración con usuarios institucionales:** Autenticación y administración vía Keycloak (`apps/api/src/modules/auth`, `integrations/keycloak`) con sincronización/reconciliación hacia Alfresco (`seguridad`).
- [x] **Gestión de sitios, carpetas, papelera y estado del sistema:** Módulo `/repositorio` en API y Web (`SitiosTab`, `CarpetasPermisosTab`, `PapeleraTab`, `SistemaTab`).
- [x] **Respaldo sincronizado (Backup):** Script automatizado `infrastructure/scripts/backup-all.sh` (ContentStore + PostgreSQL Alfresco + PostgreSQL App + checksums SHA-256 + retención) y guía en `docs/deployment/backup-y-produccion.md`.
- [x] **Carga masiva y catalogación:** Pantallas `CargaMasivaPage` y endpoint `POST /documentos/catalogar` para vincular archivos ya existentes en Alfresco.
- [x] **Modelo de metadatos en Alfresco (`infrastructure/alfresco/model/ende-documental-model.xml`):** Actualizado a v2.0 ENDE Corani con los 10 estados, confidencialidad `RESTRINGIDO` y propiedades indexadas para los 18 metadatos (manteniendo compatibilidad hacia atrás con nodos previos).
- [ ] **❌ Falta — Monitoreo de capacidad de almacenamiento y alertas:** Dashboard o métrica de uso de disco/ContentStore y cuota por proyecto/gerencia.
- [ ] **❌ Falta — Pruebas documentadas de restauración (Recovery):** Evidencia de prueba de recuperación completa desde `backup-all.sh`.

---

## 2. Estructura Documental y Proyectos (RF-01 / Paso 3)

- [x] **Contenedor de proyectos/expedientes vinculado a Alfresco:** Módulo `expedientes` crea y vincula carpetas en Alfresco (`alfresco_folder_id`, `alfresco_path`).
- [x] **Plantillas de estructura de carpetas:** Módulo `cat_plantillas_carpetas` soporta árboles jerárquicos JSONB con herencia y permisos por subcarpeta.
- [x] **Registro Maestro de Proyectos (`Sprint 1`):** `expedientes` ampliado con código automático correlativo `PRY-001` no reutilizable (`correlativos_proyectos`), `tipoProyecto`, `responsableUnidad`, historial de cambios de denominación (`proyectos_historial_nombres`) y relación N:M (`proyectos_relacionados`).
- [x] **Plantillas institucionales precargadas (`Sprint 1`):** Precargadas en migración `008` la plantilla de 10 áreas del ciclo de vida y la plantilla **Proyecto a Diseño Final (ENDE Corani)**, aplicables automáticamente al crear un proyecto.

---

## 3. Sistema de Codificación Documental (RF-02 / Paso 4)

- [ ] **🟡 Parcial — Campo código documental:** Existe `documentos.codigo` (`VARCHAR(80)`, único, opcional), pero es texto libre sin validación ni generación automática.
- [ ] **❌ Falta — Generador y validador de estructura oficial `EC-PRY-PPP-ETEE-ESP-TD-NNN-RVXX`:**
  - [ ] Validación estricta: solo alfanuméricos en mayúsculas, sin espacios, sin tildes ni caracteres especiales (salvo guiones).
  - [ ] Almacenamiento separado de **código base permanente** (`EC-PRY-PPP-ETEE-ESP-TD-NNN`) y **revisión** (`RVXX`), combinados para el identificador visible.
- [ ] **❌ Falta — Correlativo automático (`NNN`) sin reutilización:** Reimplementar tabla/servicio de secuencias por combinación `(proyecto, etapa, especialidad, tipo_documental)` iniciando en `001` *(nota: la migración `007` eliminó `cat_correlativos_*`)*.
- [ ] **❌ Falta — Código de origen para documentos históricos:** Campo adicional `codigo_origen` para conservar la codificación previa cuando exista.
- [ ] **❌ Falta — Normalización del nombre de archivo digital:** Incluir automáticamente el código documental y la revisión (`RVXX`) en el nombre del archivo al almacenar/descargar.
- [ ] **❌ Falta — Matriz Maestra de Codificación administrable:** Registro con segmento, código, descripción, regla de aplicación, responsable, vigencia y fecha de aprobación.

---

## 4. Metadatos Documentales — 18 Campos (RF-03 / Paso 5)

| N.º | Metadato requerido | Estado | Situación actual / Qué falta |
| :---: | :--- | :---: | :--- |
| 1 | Código del proyecto | 🟡 Parcial | Existe `expedientes.codigo`; falta formato obligatorio `PRY-001` no reutilizable. |
| 2 | Nombre del proyecto | 🟡 Parcial | Existe `expedientes.titulo`; falta trazabilidad si cambia el nombre oficial. |
| 3 | Código documental | 🟡 Parcial | Existe `documentos.codigo` (opcional/libre); falta obligatoriedad, formato normado y generación automática. |
| 4 | Nombre del documento | ✅ Listo | Existe `documentos.titulo` obligatorio. |
| 5 | Tipo documental | 🟡 Parcial | Existe `documentos.tipo_documental` + `cat_tipos_documentales`; falta cargar catálogo oficial unificado (23 o 29 tipos) y hacerlo obligatorio. |
| 6 | Especialidad | ❌ Falta | No existe campo ni catálogo de especialidades (`ARQ`, `CIV`, `HID`, `GEO`, `TOP`, `HLG`, `COS`, `ING`, `MEC`, `ELE`, `EME`, `AMB`, `OTR`). |
| 7 | Etapa | ❌ Falta | No existe campo ni catálogo de etapas (`ET01`–`ET14`). |
| 8 | Estado | 🟡 Parcial | Hoy solo hay 3 estados (`ACTIVO`, `ARCHIVADO`, `ANULADO`); faltan los 10 estados del flujo (`BORRADOR` a `ARCHIVADO`). |
| 9 | Versión / revisión | 🟡 Parcial | Hoy usa `version_label` de Alfresco (`1.0`, `1.1`); falta formato controlado `RV00`, `RV01`, `RV02`... |
| 10 | Fecha | 🟡 Parcial | Solo existe `created_at` (fecha de carga). Faltan: **Fecha del documento** (emisión o «No identificada»), **Fecha de última revisión** y **Fecha de aprobación**. |
| 11 | Responsable (custodio) | ❌ Falta | Solo existe `creado_por`; falta campo `responsable` (usuario/unidad) con historial de cambios. |
| 12 | Elaboró | ❌ Falta | No existe campo para autor/equipo/empresa consultora (distinto de quien sube el archivo). |
| 13 | Revisó | ❌ Falta | No existe campo/relación para uno o múltiples revisores técnicos. |
| 14 | Aprobó | ❌ Falta | No existe campo para autoridad aprobadora con fecha y evidencia/firma verificable. |
| 15 | Nivel de confidencialidad | 🟡 Parcial | Existe `confidencialidad` (`PUBLICA`, `INTERNA`, `CONFIDENCIAL`, `RESERVADA`); alinear etiqueta `RESERVADA` → `RESTRINGIDO` y hacerlo obligatorio. |
| 16 | Proyecto relacionado | ❌ Falta | No existe relación N:M entre un documento y otros proyectos. |
| 17 | Palabras clave | ❌ Falta | No existe campo multiselección (3–8 términos) ni catálogo controlado con categorías y sinónimos. |
| 18 | Formato del archivo | ✅ Listo | Se captura automáticamente `mime_type` y extensión en `nombre_archivo` *(falta validar catálogo de extensiones permitidas y soporte de múltiples adjuntos / copia de consulta)*. |

---

## 5. Control de Estados, Versiones y Flujo Documental (RF-04, RF-05 / Pasos 6 y 8)

- [x] **Subida de nuevas versiones en Alfresco:** `PUT /documentos/:id/version` con comentario y control mayor/menor.
- [x] **Listado de historial de versiones:** `GET /documentos/:id/versions`.
- [x] **Bloqueo básico por estado:** Impide subir nuevas versiones si el documento está `ANULADO` o `ARCHIVADO` (salvo admin).
- [ ] **❌ Falta — Motor de flujo de aprobación documental:**
  - [ ] Transiciones controladas: `Carga (Borrador) → En revisión → Observado → Corregido → Aprobado → Vigente → Sustituido / Obsoleto / Rechazado / Archivado`.
  - [ ] Registro de **observaciones** del revisor y respuestas/correcciones.
  - [ ] Separación explícita entre estado **Aprobado** (requiere evidencia/registro formal) y **Vigente** (publicado para consulta oficial).
  - [ ] Protección de documentos `APROBADO` / `VIGENTE` contra edición o eliminación por usuarios no autorizados.
- [ ] **❌ Falta — Control de revisiones `RV00`, `RV01`, `RV02`...:**
  - [ ] Cada revisión guarda fecha, responsable, motivo del cambio y registro de aprobación.
  - [ ] Marcado inequívoco de cuál es la **última revisión aprobada y vigente**.
  - [ ] Conservación obligatoria de revisiones anteriores (prohibir borrado físico de versiones históricas aprobadas).
  - [ ] Descarga/visualización directa de cualquier versión histórica desde la API y UI (para usuarios autorizados).

---

## 6. Usuarios, Grupos, Perfiles y Permisos (RF-06 / Paso 7)

- [x] **Administración de usuarios, grupos y roles:** Módulo `seguridad` conectado a Keycloak y sincronizado con Alfresco.
- [x] **Permisos sobre carpetas y sitios en Alfresco:** `CarpetasPermisosTab` y `SitioMiembrosPanel`.
- [x] **Restricción por confidencialidad en documentos:** `DocumentosAccessService.assertConfidencialidadAccess`.
- [ ] **🟡 Parcial — Permisos granulares de 6 acciones independientes:**
  - [ ] **Separar `Consultar` (solo visualización en línea) de `Descargar`:** Hoy quien puede consultar un documento también puede descargarlo; la matriz de GPP requiere usuarios que puedan **Consultar = Sí** y **Descargar = No** (ej. Consultores y varios Usuarios Autorizados).
  - [ ] Agregar permiso explícito de **`Aprobar`** (hoy solo hay roles genéricos y permisos Alfresco `read`/`edit`/`delete`).
  - [ ] Verificar permisos diferenciados de `Cargar`, `Modificar` y `Eliminar` alineados a cada perfil.
- [ ] **❌ Falta — Configuración organizacional de ENDE CORANI:**
  - [ ] Crear los 5 grupos base: `GG`, `GAF`, `GPP`, `GOM`, `GRS`.
  - [ ] Configurar los perfiles definidos: *Administrador DTIC*, *Administrador de Repositorio/Biblioteca*, *Administrador*, *Responsable de Proyecto*, *Revisor Técnico*, *Aprobador*, *Usuario Autorizado*, *Usuario de Consulta / Consultor*.
  - [ ] Provisionar la matriz de los **23 usuarios piloto de GPP** con sus permisos exactos (previa validación de las observaciones sobre *Responsable DTIC* y *Revisor Técnico*).

---

## 7. Búsqueda y Recuperación Avanzada (RF-07)

- [x] **Búsqueda global full-text (OCR / OpenSearch en Alfresco):** `GET /documentos/buscar` y `BusquedaPage`.
- [x] **Filtros actuales:** Texto libre (`q`), `tipoDocumental`, `confidencialidad`, `estado`, `expedienteId`.
- [ ] **❌ Falta — Filtros adicionales requeridos:**
  - [ ] Código de proyecto y código documental (búsqueda exacta y parcial).
  - [ ] Especialidad.
  - [ ] Etapa del proyecto.
  - [ ] Revisión (`RV00`, `RV01`...) y filtro «Solo última versión vigente».
  - [ ] Rango de fechas (fecha del documento, fecha de carga, fecha de aprobación).
  - [ ] Palabras clave (incluyendo resolución de **sinónimos** del catálogo).
  - [ ] Proyectos relacionados.

---

## 8. Catálogos Controlados Administrables (RF-08)

- [x] **Catálogo de Tipos Documentales:** CRUD en `/catalogos` (`cat_tipos_documentales`).
- [x] **Catálogo de Plantillas de Carpetas:** CRUD en `/catalogos` (`cat_plantillas_carpetas`).
- [x] **Nuevos catálogos administrables (BD + API + UI — `Sprint 1`):**
  - [x] Catálogo de **Especialidades** (13 códigos oficiales).
  - [x] Catálogo de **Etapas del Proyecto** (`ET01`–`ET14`).
  - [x] Catálogo de **Palabras Clave** (categorías, sinónimos y flujo de aprobación).
  - [x] Catálogo de **Formatos de archivo autorizados** por categoría.
  - [x] **Matriz Maestra de Codificación**.

---

## 9. Auditoría y Trazabilidad (RF-09)

- [x] **Bitácora institucional:** Tabla `auditoria_logs`, consulta paginada y filtrable (`/auditoria`) y exportación a CSV.
- [x] **Eventos ya auditados:** Visualización, descarga, creación, actualización y operaciones básicas de documentos/seguridad.
- [ ] **🟡 Parcial — Ampliar cobertura de auditoría a nuevos eventos:**
  - [ ] Transiciones de estado en el flujo (envío a revisión, observaciones, correcciones, aprobaciones, publicación, obsolescencia).
  - [ ] Cambios de nivel de confidencialidad.
  - [ ] Cambios de responsable/custodio del documento.
  - [ ] Cambios en catálogos controlados y matriz de codificación.

---

## 10. Entregables de Gestión, Piloto y Operación (Pasos 1–2 y 11–18)

- [ ] **❌ Paso 1 — Diagnóstico:** Informe de diagnóstico e inventario documental inicial.
- [ ] **❌ Paso 2 — Priorización:** Matriz de proyectos priorizados para el piloto GPP.
- [ ] **❌ Paso 4/5/6 — Validación de inconsistencias (GPP + DTIC):** Unificar catálogos de especialidades, tipos documentales, etapas, estados, formato `RV00` vs `R00` y permisos de `RESPONSABLE DTIC` / `REVISOR TÉCNICO` (ver Sección 7 de [requerimientos-repositorio.md](./requerimientos-repositorio.md)).
- [ ] **❌ Paso 9 — Evaluación formal de plataforma:** Informe de evaluación y recomendación (Alfresco) aprobado por DTIC.
- [ ] **❌ Paso 11 — Depuración documental:** Eliminación de duplicados, normalización, clasificación, codificación y digitalización de documentos físicos priorizados.
- [ ] **❌ Paso 12 — Proyecto piloto:** Carga de 2 a 3 proyectos representativos de GPP con 4 a 5 usuarios.
- [ ] **❌ Paso 13 — Validación funcional y técnica:** Informe de pruebas con representantes de Gerencias (incluyendo recuperación de versiones y respaldo/recuperación).
- [ ] **❌ Paso 14 — Manuales:** Manual de Administración y Manual de Usuario final.
- [ ] **❌ Paso 15 — Capacitación:** Registro de capacitación diferenciada por perfil y usuarios habilitados.
- [ ] **❌ Paso 16 — Aprobación institucional:** Acta de aprobación del piloto para despliegue institucional.
- [ ] **❌ Paso 17–18 — Migración progresiva y operación permanente:** Plan de migración progresiva y modelo de administración/mantenimiento continuo.

---

## Orden Sugerido de Desarrollo (Roadmap Técnico)

1. **Definición con GPP + DTIC:** Cerrar las 7 inconsistencias de catálogos/permisos del documento fuente.
2. **Base de datos y Catálogos:** Crear catálogos faltantes (Especialidades, Etapas, Palabras Clave, Correlativos) y ampliar `documentos` + `expedientes` (Proyectos) + `ende-documental-model.xml`.
3. **Codificación y Metadatos:** Implementar generador/validador `EC-PRY-PPP-ETEE-ESP-TD-NNN-RVXX` y formulario con los 18 metadatos.
4. **Flujo de Aprobación y Revisiones `RVXX`:** Implementar estados, observaciones, aprobación con evidencia, protección de vigentes y descarga de versiones históricas.
5. **Permisos Granulares y Piloto GPP:** Separar `Consultar` vs. `Descargar`, agregar permiso `Aprobar`, crear grupos (`GG`, `GAF`, `GPP`, `GOM`, `GRS`) y cargar los 23 usuarios piloto.
6. **Búsqueda Avanzada y Plantillas:** Exponer nuevos filtros indexados en OpenSearch y precargar las plantillas de carpetas (10 áreas + Diseño Final).
