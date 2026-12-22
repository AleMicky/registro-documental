# Plan Maestro de Implementación con IA — Repositorio Digital de Proyectos (ENDE CORANI)

> **Propósito:** Blueprint técnico ejecutable de punta a punta para implementar todos los requerimientos de [repositorio.docx](./repositorio.docx) sobre el monorepo `registro-documental` mediante agentes de IA, sin estimaciones en días y con criterios verificables de aceptación por sprint.
>
> **Referencias:**
> - Requerimientos extraídos: [requerimientos-repositorio.md](./requerimientos-repositorio.md)
> - Brechas contra el sistema actual: [checklist-brechas-sistema.md](./checklist-brechas-sistema.md)
> - Decisiones y entregables institucionales: [sprint-0-plan-y-entregables.md](./sprint-0-plan-y-entregables.md)

---

## 1. Decisiones Técnicas Base (Estándar para Ejecución IA)

Se adoptan las recomendaciones técnicas del Sprint 0 para evitar bloqueos y ambigüedades en código (todas parametrizables desde catálogos en BD si GPP/DTIC solicita ajustes posteriores):

1. **Código Documental Único:** `EC-PRY-PPP-ETEE-ESP-TD-NNN-RVXX` (almacenando `codigo_base` y `revision` en columnas separadas; mayúsculas, sin espacios ni tildes, sin reutilización de correlativos).
2. **Especialidades (13 códigos):** `ARQ`, `CIV`, `HID`, `GEO`, `TOP`, `HLG`, `COS`, `ING`, `MEC`, `ELE`, `EME`, `AMB`, `OTR`.
3. **Etapas (14 códigos sin guion):** `ET01` a `ET14` (incluyendo `ET14` *Aplicación transversal*).
4. **Tipos Documentales:** Catálogo único alfabético de 3–4 letras (`EST`, `MEM`, `INF`, `PLN`, `ESP`, `CMT`, `PRE`, `APU`, `CRO`, `MAN`, `MANO`, `MANM`, `PRO`, `PRT`, `TER`, `CON`, `SUP`, `INFE`, `LAB`, `AMB`, `ASB`, `ACT`, `ADM`, `COR`, `INFP`, `REJ`, `RFO`, `OTR`).
5. **Estados Documentales (10):** `BORRADOR`, `EN_REVISION`, `OBSERVADO`, `CORREGIDO`, `APROBADO`, `VIGENTE`, `SUSTITUIDO`, `OBSOLETO`, `RECHAZADO`, `ARCHIVADO`.
6. **Revisión:** `RV00`, `RV01`, `RV02`... (conservando historial inmutable).
7. **Confidencialidad (4):** `PUBLICO`, `INTERNO`, `CONFIDENCIAL`, `RESTRINGIDO` (migrando `PUBLICA`/`INTERNA`/`RESERVADA` existentes).
8. **Permisos Granulares (6 acciones independientes):** `CONSULTAR`, `DESCARGAR`, `CARGAR`, `MODIFICAR`, `APROBAR`, `ELIMINAR` (perfil base + override por usuario).
9. **Estándar de Auditoría en Entidades (`AuditableEntity`):** Toda entidad nueva (catálogos, historial, adjuntos, revisiones, flujo, permisos) **debe heredar de `AuditableEntity`** ([auditable.entity.ts](../../apps/api/src/common/entities/auditable.entity.ts)) e incluir en SQL las columnas estándar `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `creado_por VARCHAR(120) NOT NULL`, `actualizado_por VARCHAR(120) NULL`, `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`, pobladas siempre mediante `buildCreateAudit(user)` y `buildUpdateAudit(user)` ([audit.util.ts](../../apps/api/src/common/utils/audit.util.ts)).

---

## 2. Mapa de Ejecución y Paralelización

```mermaid
flowchart TD
    S1["Sprint 1\nBD (008) + Catálogos + Proyectos\n+ Plantillas + Alfresco XML"]
    S2["Sprint 2\nBD (009) + Codificación Automática\n+ 18 Metadatos + Formularios"]
    S3["Sprint 3\nBD (010) + Flujo 10 Estados\n+ Revisiones RVXX + Auditoría"]
    S4["Sprint 4\nBD (011) + 6 Permisos Granulares\n+ Visor sin Descarga + Piloto GPP"]
    S5["Sprint 5\nBúsqueda Avanzada + Sinónimos\n+ Monitoreo + Backup/Restore"]
    S6["Sprint 6\nSuite E2E + Manuales Admin/Usuario\n+ Scripts Piloto y Cierre"]

    S1 --> S2
    S2 --> S3
    S2 --> S4
    S3 --> S5
    S4 --> S5
    S5 --> S6
```

---

## 3. Plan Técnico Detallado por Sprint

---

### SPRINT 1 — Base de Datos, Catálogos Controlados, Proyectos y Modelo Alfresco

**Objetivo:** Establecer las tablas maestras, catálogos administrables, Registro Maestro de Proyectos (`PRY-PPP`), plantillas de carpetas institucionales y propiedades indexadas en Alfresco.

#### 1.1 Base de Datos (`apps/api/src/database/migrations/008_catalogos_y_proyectos.sql`)
- Crear tablas:
  - `cat_especialidades (id, codigo UNIQUE, nombre UNIQUE, descripcion, activo, created_at, updated_at)`
  - `cat_etapas (id, codigo UNIQUE, nombre UNIQUE, orden, descripcion, activo, created_at, updated_at)`
  - `cat_palabras_clave (id, codigo UNIQUE, nombre_normalizado UNIQUE, categoria, sinonimos JSONB, estado VARCHAR(20), observaciones, activo, created_at, updated_at)`
  - `cat_formatos_archivo (id, categoria, extension UNIQUE, mime_type, visualizable_web, activo, created_at, updated_at)`
  - `cat_matriz_codificacion (id, segmento, codigo, descripcion, regla_aplicacion, responsable, vigente, fecha_aprobacion, created_at, updated_at)`
  - `correlativos_proyectos (prefijo VARCHAR(10) PRIMARY KEY, ultimo_numero INT NOT NULL DEFAULT 0)`
  - `correlativos_documentos (proyecto_codigo, etapa_codigo, especialidad_codigo, tipo_documental_codigo, ultimo_numero INT NOT NULL DEFAULT 0, PRIMARY KEY (...))`
  - `proyectos_historial_nombres (id, expediente_id FK, nombre_anterior, nombre_nuevo, cambiado_por, motivo, created_at)`
  - `proyectos_relacionados (proyecto_id FK, proyecto_relacionado_id FK, tipo_relacion, created_at, PRIMARY KEY (proyecto_id, proyecto_relacionado_id))`
- Ampliar `expedientes` con `tipo_proyecto`, `responsable_unidad`, `codigo_permanente` (validado `PRY-PPP`).
- Crear script seed idempotente (`apps/api/scripts/seed-catalogos-corani.ts` o SQL) que cargue:
  - 13 Especialidades, 14 Etapas, 28 Tipos Documentales, Formatos por categoría, Palabras Clave iniciales de las 7 categorías, Matriz Maestra de Codificación.
  - **2 Plantillas en `cat_plantillas_carpetas`**:
    1. `Estructura Base Ciclo de Vida (10 Áreas)`
    2. `Proyecto a Diseño Final (ENDE Corani)` (14 carpetas + `Memorias`, `Anexos`, `Planos`)

#### 1.2 Modelo Alfresco (`infrastructure/alfresco/model/ende-documental-model.xml`)
- Actualizar metadatos/restricciones a ENDE Corani:
  - `ende:confidencialidadLista`: `PUBLICO`, `INTERNO`, `CONFIDENCIAL`, `RESTRINGIDO`.
  - `ende:estadoDocumentoLista`: los 10 estados (`BORRADOR`..`ARCHIVADO`).
  - Nuevas propiedades en `ende:fichaDocumental` (todas con `<index enabled="true">`): `codigoBase`, `revision`, `codigoOrigen`, `especialidad`, `etapa`, `fechaDocumento`, `fechaAprobacion`, `responsable`, `elaboro`, `reviso`, `aprobo`, `palabrasClave` (`multiple="true"`), `proyectosRelacionados` (`multiple="true"`).

#### 1.3 Backend (`apps/api/src/modules/catalogos/` y `expedientes/`)
- Nuevas entidades, DTOs, servicios y controladores en `catalogos`:
  - `GET/POST/PATCH/DELETE /catalogos/especialidades`
  - `GET/POST/PATCH/DELETE /catalogos/etapas`
  - `GET/POST/PATCH/DELETE /catalogos/palabras-clave` (+ `POST /catalogos/palabras-clave/:id/aprobar`)
  - `GET/POST/PATCH/DELETE /catalogos/formatos`
  - `GET/POST/PATCH /catalogos/matriz-codificacion`
- En `expedientes` (Proyectos):
  - Generación automática atómica de `PRY-001`, `PRY-002`... (no reutilizable).
  - Registro automático en `proyectos_historial_nombres` al editar `titulo`.
  - Endpoints `GET/POST/DELETE /expedientes/:id/relacionados`.
  - Aplicación automática de plantilla de carpetas en Alfresco al crear un proyecto (`plantillaId`).

#### 1.4 Frontend (`apps/web/src/modules/catalogos/` y `expedientes/`)
- Agregar pestañas en `CatalogosPage`: Especialidades, Etapas, Palabras Clave (con gestión de sinónimos y categoría), Formatos y Matriz de Codificación.
- Actualizar `ExpedientesPage` (etiquetado como **Proyectos**): selector de plantilla al crear, visualización de historial de denominaciones y panel de proyectos relacionados.

#### 1.5 Verificación Sprint 1
- `bun run db:migrate` y ejecución del seed sin errores.
- Tests unitarios de servicios nuevos (`vitest`).
- `bun run build:api` y `bun run build:web` en verde.

---

### SPRINT 2 — Sistema de Codificación Documental y los 18 Metadatos

**Objetivo:** Implementar generación/validación automática del código `EC-PRY-PPP-ETEE-ESP-TD-NNN-RVXX` y soporte completo de los 18 metadatos en API, Alfresco y Frontend.

#### 2.1 Base de Datos (`apps/api/src/database/migrations/009_documentos_18_metadatos.sql`)
- Migrar valores antiguos en `documentos.confidencialidad` (`PUBLICA` → `PUBLICO`, `INTERNA` → `INTERNO`, `RESERVADA` → `RESTRINGIDO`).
- Agregar columnas a `documentos`:
  - `codigo_base VARCHAR(80) UNIQUE`
  - `revision VARCHAR(10) NOT NULL DEFAULT 'RV00'`
  - `codigo_origen VARCHAR(120) NULL`
  - `especialidad_codigo VARCHAR(20) NULL`
  - `etapa_codigo VARCHAR(20) NULL`
  - `fecha_documento DATE NULL`
  - `fecha_no_identificada BOOLEAN NOT NULL DEFAULT FALSE`
  - `fecha_ultima_revision TIMESTAMPTZ NULL`
  - `fecha_aprobacion TIMESTAMPTZ NULL`
  - `responsable VARCHAR(160) NULL`
  - `elaboro VARCHAR(200) NULL`
  - `reviso JSONB NOT NULL DEFAULT '[]'::jsonb`
  - `aprobo VARCHAR(160) NULL`
  - `evidencia_aprobacion TEXT NULL`
  - `formato_extension VARCHAR(20) NULL`
  - `alfresco_consulta_node_id VARCHAR(128) NULL` (copia de consulta separada del original)
- Crear tablas puente:
  - `documento_palabras_clave (documento_id FK, palabra_clave_id FK, PRIMARY KEY)`
  - `documento_proyectos_relacionados (documento_id FK, expediente_id FK, PRIMARY KEY)`
  - `documento_adjuntos (id, documento_id FK, nombre_archivo, formato_extension, mime_type, tamano_bytes, alfresco_node_id, es_copia_consulta, created_at)`
- Índices en `especialidad_codigo`, `etapa_codigo`, `revision`, `fecha_documento`, `codigo_base`.

#### 2.2 Backend (`apps/api/src/modules/documentos/`)
- Crear `CodificacionService`:
  - `generarCodigoDocumento(proyectoCodigo, etapaCodigo, especialidadCodigo, tipoDocCodigo)` en transacción con `SELECT ... FOR UPDATE` sobre `correlativos_documentos`.
  - Validación regex estricta `^EC-PRY-\d{3}-ET\d{2}-[A-Z]{3,4}-[A-Z]{3,4}-\d{3}$` + revisión `^RV\d{2,}$`.
  - Función `normalizarNombreArchivo(codigoBase, revision, extension)` para nombrar archivos descargados y almacenados.
- Actualizar `Documento` entity, `CreateDocumentoDto`, `UpdateDocumentoDto`, `CatalogarDocumentoDto`, `DocumentosService` y `AlfrescoService`:
  - Autocompletar `nombre_proyecto`, `formato_extension` y `created_at`.
  - Validar extensión contra `cat_formatos_archivo` y relaciones contra catálogos activos.
  - Sincronizar los 18 metadatos hacia `ende:fichaDocumental` en Alfresco.
  - Endpoints para adjuntos / copia de consulta (`POST/GET/DELETE /documentos/:id/adjuntos`).
  - Endpoint de vista previa de código (`GET /documentos/preview-codigo`).

#### 2.3 Frontend (`apps/web/src/modules/documentos/`)
- Rediseñar `DocumentoFormPage` (modos `create`, `edit`, `catalog`) en secciones claras:
  1. **Proyecto y Codificación** (proyecto, etapa, especialidad, tipo documental, vista previa en vivo de `EC-PRY-...-RV00`, campo opcional `codigo_origen` para históricos).
  2. **Descripción y Fechas** (título, descripción, fecha del documento o checkbox «No identificada»).
  3. **Responsables** (responsable/custodio, elaboró, revisó múltiple, aprobó).
  4. **Seguridad y Clasificación** (nivel de confidencialidad obligatorio, proyectos relacionados N:M, palabras clave 3–8 términos con autocompletado).
  5. **Archivo y Adjuntos** (archivo principal + copia de consulta opcional + adjuntos adicionales).
- Actualizar `CargaMasivaPage` para permitir asignar proyecto, etapa, especialidad, confidencialidad y codificación automática por lote.

#### 2.4 Verificación Sprint 2
- Tests unitarios de `CodificacionService` (unicidad, concurrencia, rechazo de tildes/espacios, no reutilización).
- Tests de `DocumentosService` creando y actualizando con los 18 metadatos.
- `bun run db:migrate`, `bun run build:api`, `bun run build:web` en verde.

---

### SPRINT 3 — Flujo de Gestión Documental, 10 Estados, Revisiones `RVXX` y Auditoría

*(Puede ejecutarse en paralelo con el Sprint 4)*

**Objetivo:** Implementar el ciclo de vida formal de 10 estados, observaciones/aprobaciones con evidencia, control de revisiones `RV00`+ inmutable y auditoría ampliada.

#### 3.1 Base de Datos (`apps/api/src/database/migrations/010_flujo_y_revisiones.sql`)
- Migrar estados previos en `documentos.estado` (`ACTIVO` → `VIGENTE`, `ANULADO` → `OBSOLETO`).
- Crear tablas:
  - `documento_revisiones (id, documento_id FK, revision VARCHAR(10), alfresco_version_id, nombre_archivo, estado, motivo_cambio, responsable, evidencia_aprobacion, es_vigente BOOLEAN, created_at)`
  - `documento_flujo_eventos (id, documento_id FK, revision, estado_anterior, estado_nuevo, accion, comentario, evidencia, actor_username, created_at)`
  - `documento_historial_responsables (id, documento_id FK, responsable_anterior, responsable_nuevo, cambiado_por, motivo, created_at)`

#### 3.2 Backend (`apps/api/src/modules/documentos/` y `auditoria/`)
- Actualizar `DocumentoEstado` a los 10 estados oficiales.
- Crear `DocumentosFlujoService` y `DocumentosFlujoController`:
  - Validar matriz de transiciones permitidas:
    - `BORRADOR` → `EN_REVISION`
    - `EN_REVISION` → `OBSERVADO` | `APROBADO` | `RECHAZADO`
    - `OBSERVADO` → `CORREGIDO`
    - `CORREGIDO` → `EN_REVISION`
    - `APROBADO` → `VIGENTE`
    - `VIGENTE` → `SUSTITUIDO` (automático al publicar nueva revisión) | `OBSOLETO` | `ARCHIVADO`
    - `OBSOLETO` → `ARCHIVADO`
  - Endpoints:
    - `POST /documentos/:id/flujo/enviar-revision`
    - `POST /documentos/:id/flujo/observar` (comentario obligatorio)
    - `POST /documentos/:id/flujo/corregir`
    - `POST /documentos/:id/flujo/aprobar` (evidencia/registro verificable obligatorio; llena `aprobo` y `fecha_aprobacion`)
    - `POST /documentos/:id/flujo/publicar` (pasa a `VIGENTE`, marca versión anterior como `SUSTITUIDO`)
    - `POST /documentos/:id/flujo/rechazar`
    - `POST /documentos/:id/flujo/obsoleto`
    - `POST /documentos/:id/flujo/archivar`
    - `GET /documentos/:id/flujo/historial`
- Actualizar `DocumentosVersionesService`:
  - Al subir nueva versión: incrementar `RV00` → `RV01` → `RV02`..., registrar en `documento_revisiones` con motivo, mantener `codigo_base`.
  - Bloquear `DELETE` físico y `PATCH` destructivo en documentos `APROBADO`/`VIGENTE` y revisiones históricas.
  - Agregar `GET /documentos/:id/versions/:versionId/download` (con registro de auditoría).
- Ampliar `AuditoriaService`: auditar automáticamente cada transición de flujo, cambio de confidencialidad, cambio de responsable y cambios en catálogos.

#### 3.3 Frontend (`apps/web/src/modules/documentos/`)
- Crear componentes en el detalle del documento:
  - `DocumentoFlujoStepper.tsx` (estado actual + botones de acción permitidos según estado y rol).
  - `DocumentoObservacionesPanel.tsx` (hilo de observaciones y correcciones).
  - `AprobarDocumentoDialog.tsx` (registro de evidencia/referencia de aprobación).
  - `DocumentoRevisionesTab.tsx` (tabla `RV00`, `RV01`... con badge «Vigente», motivo del cambio y botón de descarga/consulta por versión).
- Banner de advertencia visible cuando un documento está en estado `OBSOLETO`, `SUSTITUIDO` o `RECHAZADO`.

#### 3.4 Verificación Sprint 3
- Tests unitarios de todas las transiciones válidas e inválidas de `DocumentosFlujoService`.
- Test verificando que al publicar `RV01` como `VIGENTE`, `RV00` queda `SUSTITUIDO` y descargable en el historial.
- `bun run db:migrate`, `bun run build:api`, `bun run build:web` en verde.

---

### SPRINT 4 — Permisos Granulares (6 Acciones), Grupos y Piloto GPP

*(Puede ejecutarse en paralelo con el Sprint 3)*

**Objetivo:** Implementar el modelo exacto de 6 permisos independientes (`Consultar`, `Descargar`, `Cargar`, `Modificar`, `Aprobar`, `Eliminar`), separar visualización en línea de descarga y provisionar los 5 grupos y 23 usuarios piloto de GPP.

#### 4.1 Base de Datos (`apps/api/src/database/migrations/011_permisos_granulares.sql`)
- Crear tablas:
  - `seg_perfiles_permisos (perfil VARCHAR(60) PRIMARY KEY, puede_consultar, puede_descargar, puede_cargar, puede_modificar, puede_aprobar, puede_eliminar, puede_revisar BOOLEAN, updated_at)`
  - `seg_usuarios_permisos_override (username VARCHAR(120) PRIMARY KEY, perfil VARCHAR(60), puede_consultar, puede_descargar, puede_cargar, puede_modificar, puede_aprobar, puede_eliminar, puede_revisar BOOLEAN, updated_at)`

#### 4.2 Backend (`apps/api/src/modules/seguridad/`, `auth/`, `documentos/`)
- Crear `PermisosService` + decorador `@RequirePermiso('DESCARGAR' | 'APROBAR' | ...)` + `PermisosGuard`:
  - Resuelve permisos efectivos (override de usuario > perfil base > admin bypass).
  - En `GET /documentos/:id/download`:
    - Si `attachment=true` → exige permiso `DESCARGAR` (devuelve `403 Forbidden` si no lo tiene).
    - Si `attachment=false` → exige permiso `CONSULTAR`, devuelve `Content-Disposition: inline`, `Cache-Control: no-store`, y si existe copia de consulta PDF/imagen sirve esa vista protegida.
  - En `POST /documentos`, `POST /documentos/catalogar` → exige `CARGAR`.
  - En `PATCH /documentos/:id`, `PUT /documentos/:id/version`, `POST /documentos/:id/mover` → exige `MODIFICAR`.
  - En endpoints de aprobación/publicación → exige `APROBAR`.
  - En `DELETE /documentos/:id` → exige `ELIMINAR`.
- Endpoints en `SeguridadController`:
  - `GET/PUT /seguridad/permisos/perfiles`
  - `GET/PUT /seguridad/permisos/usuarios/:username`
  - `GET /auth/perfil` devuelve `permisosEfectivos` al frontend.
- Script idempotente `apps/api/scripts/provision-piloto-gpp.ts`:
  - Crea/verifica los 5 grupos (`GG`, `GAF`, `GPP`, `GOM`, `GRS`) en Keycloak + Alfresco.
  - Provisiona los perfiles y la matriz exacta de los **23 usuarios piloto de GPP** en `seg_usuarios_permisos_override`.

#### 4.3 Frontend (`apps/web/src/modules/seguridad/` y `documentos/`)
- Hook `usePermisos()` leyendo `permisosEfectivos` de la sesión.
- Ocultar/deshabilitar acciones (`Descargar`, `Cargar`, `Modificar`, `Aprobar`, `Eliminar`) según permisos.
- Componente `DocumentoVisorProtegido.tsx` (renderizado inline sin botón de descarga ni menú contextual para usuarios con `CONSULTAR = true` y `DESCARGAR = false`).
- Pestaña `MatrizPermisosTab.tsx` en `SeguridadPage` para editar los 6 permisos por perfil y por usuario.

#### 4.4 Verificación Sprint 4
- Tests unitarios y E2E de `PermisosGuard` verificando las 6 acciones, especialmente `CONSULTAR=true, DESCARGAR=false` (`inline -> 200`, `attachment -> 403`).
- Dry-run / ejecución verificada de `provision-piloto-gpp.ts`.
- `bun run db:migrate`, `bun run build:api`, `bun run build:web` en verde.

---

### SPRINT 5 — Búsqueda Avanzada con Sinónimos, Monitoreo y Backup/Restore

**Objetivo:** Maximizar la capacidad de recuperación documental y asegurar la observabilidad operativa y recuperación ante fallos.

#### 5.1 Búsqueda Avanzada (`apps/api/src/modules/documentos/` y `apps/web/src/modules/busqueda/`)
- Ampliar `BuscarDocumentosQueryDto` y `DocumentosBusquedaService`:
  - Filtros: `q` (full-text/OCR), `codigoProyecto`, `codigoDocumento`, `especialidad`, `etapa`, `tipoDocumental`, `estado`, `confidencialidad`, `revision`, `soloVigentes` (boolean), `fechaDesde`, `fechaHasta`, `palabrasClave[]` (expandiendo automáticamente `sinonimos` desde `cat_palabras_clave`), `proyectoRelacionadoId`.
  - Consulta híbrida OpenSearch (Alfresco) + PostgreSQL manteniendo control de confidencialidad y permisos.
- Actualizar `BusquedaPage` con panel colapsable de filtros combinados, chips activos, toggle «Solo versión vigente» y enlaces a proyectos relacionados.

#### 5.2 Monitoreo y Respaldo (`apps/api/src/modules/repositorio/` e `infrastructure/`)
- Ampliar `SistemaController` / `SistemaService` y `SistemaTab`:
  - Estadísticas de almacenamiento total (bytes/GB por proyecto, por especialidad y por tipo de archivo), conteo de documentos por estado y salud de servicios (PostgreSQL, Alfresco, OpenSearch, Keycloak).
- Crear script complementario `infrastructure/scripts/verify-restore.sh` (o procedimiento automatizado) para validar integridad de los backups generados por `backup-all.sh` (verificación `SHA256SUMS` + prueba de restauración en entorno de prueba).

#### 5.3 Verificación Sprint 5
- Tests unitarios de búsqueda con expansión de sinónimos y filtro `soloVigentes`.
- Prueba verificada de `backup-all.sh` + verificación de checksums.
- `bun run build:api` y `bun run build:web` en verde.

---

### SPRINT 6 — Suite de Validación Piloto, Manuales y Documentación de Operación

**Objetivo:** Automatizar la validación de los 15 criterios del Paso 13, generar los manuales oficiales desde la implementación real y dejar listo el paquete de cierre institucional.

#### 6.1 Pruebas Integrales (Paso 13)
- Suite E2E en `apps/api/test/` cubriendo los **15 escenarios del Paso 13**:
  1. Ingreso (auth Keycloak)
  2. Búsqueda avanzada y sinónimos
  3. Consulta en línea
  4. Descarga (permitida vs bloqueada)
  5. Carga y codificación automática
  6. Asignación de los 18 metadatos
  7. Modificación controlada
  8. Revisión y observaciones
  9. Aprobación y publicación vigente
  10. Control de versiones (`RV00` → `RV01`)
  11. Recuperación/descarga de versiones anteriores
  12. Aplicación de permisos (6 acciones + confidencialidad)
  13. Trazabilidad de historial
  14. Auditoría y exportación CSV
  15. Respaldo y recuperación

#### 6.2 Manuales y Documentación Institucional (Pasos 14, 15, 17, 18)
- Generar en `docs/manuales/`:
  - `manual-administracion.md`: usuarios, grupos, permisos, metadatos, catálogos, plantillas, versiones, flujos, respaldo, recuperación y auditoría.
  - `manual-usuario.md`: ingreso, búsqueda, consulta, descarga, carga, clasificación, metadatos, versiones, seguimiento de estados y solicitud de revisión/aprobación.
  - `guia-capacitacion-por-perfil.md`: temario y ejercicios prácticos por cada uno de los 5 perfiles del Paso 15.
  - `modelo-operacion-y-migracion.md`: secuencia de migración progresiva (Paso 17) y procedimientos permanentes de operación, auditoría y mantenimiento (Paso 18).

#### 6.3 Verificación Sprint 6
- Suite completa de tests unitarios y E2E en verde.
- Build de producción (`bun run build:api && bun run build:web`) limpio sin errores.
- Todos los entregables documentales listos para revisión y firma del Acta de Aprobación Institucional (Paso 16).

---

## 4. Protocolo de Trabajo con IA (Cómo Ejecutaremos Cada Sprint)

1. **Un Sprint a la vez (o Sprints 3 y 4 en paralelo):** Antes de avanzar al siguiente sprint, se ejecutan migraciones, tests y builds (`build:api` y `build:web`).
2. **Cambios atómicos y verificables:** Cada migración SQL es idempotente y compatible con datos previos; cada servicio nuevo incluye tests unitarios en Vitest.
3. **Actualización viva del checklist:** Al cerrar cada sprint, se marcan los ítems completados en [checklist-brechas-sistema.md](./checklist-brechas-sistema.md).
