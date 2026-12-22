# Plan de Implementación por Sprints (Ejecución con Agentes IA) — Repositorio Digital de Proyectos (ENDE CORANI)

> **Documentos base:**
> - Requerimientos: [requerimientos-repositorio.md](./requerimientos-repositorio.md)
> - Análisis de brechas: [checklist-brechas-sistema.md](./checklist-brechas-sistema.md)
> - Plataforma base: Monorepo `registro-documental` (NestJS + React/Vite + PostgreSQL 17 + Alfresco Community + Keycloak)
> - **Enfoque:** Sprints orientados a ejecución con agentes de IA (sin estimaciones en días/semanas; organizados por dependencias técnicas, bloques paralelizables y criterios verificables de aceptación).

---

## 1. Flujo de Ejecución y Dependencias

```mermaid
flowchart LR
    S0["Sprint 0\nDecisiones y Catálogos Base\n(Humano + IA)"] --> S1["Sprint 1\nBD, Catálogos, Proyectos\ny Modelo Alfresco"]
    S1 --> S2["Sprint 2\nCodificación y\n18 Metadatos"]
    S2 --> S3["Sprint 3\nFlujo, 10 Estados,\nRVXX y Auditoría"]
    S2 --> S4["Sprint 4\nPermisos Granulares\ny Piloto GPP"]
    S3 --> S5["Sprint 5\nBúsqueda Avanzada,\nMonitoreo y Piloto"]
    S4 --> S5
    S5 --> S6["Sprint 6\nPruebas, Manuales\ny Cierre Institucional"]
```

> **Paralelización con agentes:** Una vez completado el **Sprint 2**, los **Sprints 3 y 4** pueden ejecutarse en paralelo (agentes independientes en ramas/workspaces separados), integrándose antes del **Sprint 5**.

### Resumen de Sprints

| Sprint | Tipo de Ejecución | Foco Principal | Pasos del `.docx` |
| :--- | :--- | :--- | :--- |
| **Sprint 0** | Humano (GPP/DTIC) + IA | Cierre de las 7 decisiones, inventario, proyectos piloto y aprobación de plataforma | Pasos 1, 2, 4 (norma), 9 |
| **Sprint 1** | Agente IA | Migraciones BD, catálogos controlados, Proyectos (`PRY-PPP`), plantillas y `ende-documental-model.xml` | Pasos 3, 5 (catálogos), 10 |
| **Sprint 2** | Agente IA | Servicio de codificación `EC-PRY-...-RVXX`, 18 metadatos, formularios y carga masiva | Pasos 4, 5, 10 |
| **Sprint 3** | Agente IA | Motor de flujo documental (10 estados), observaciones, aprobaciones, `RV00`+ y auditoría | Pasos 6, 8, 10 |
| **Sprint 4** | Agente IA + Config | Permisos granulares (`Consultar` vs `Descargar`, `Aprobar`), grupos y 23 usuarios piloto GPP | Pasos 7, 10 |
| **Sprint 5** | Agente IA + GPP | Búsqueda avanzada con sinónimos, métricas de almacenamiento, prueba backup/restore y carga piloto | Pasos 10, 11, 12 |
| **Sprint 6** | GPP/DTIC + IA | Validación E2E/piloto, Manuales (Admin y Usuario), capacitación, aprobación y operación | Pasos 13, 14, 15, 16, 17, 18 |

---

## Sprint 0 — Definiciones, Gobernanza y Catálogos Oficiales

**Detalle completo y plantillas listas para llenar:** [sprint-0-plan-y-entregables.md](./sprint-0-plan-y-entregables.md)

- [ ] Cerrar las 7 decisiones de unificación (Especialidades, Tipos Documentales, Etapas, Estados, `RV00`, Confidencialidad y Permisos GPP).
- [ ] Completar inventario inicial (Paso 1) y selección de 2–3 proyectos piloto + 4–5 evaluadores de GPP (Paso 2).
- [ ] Aprobar Norma/Matriz Maestra de Codificación (Paso 4) e Informe de Plataforma DTIC (Paso 9).

**Gate para Sprint 1:** Ficha de decisiones cerrada (o aprobación explícita de usar las recomendaciones técnicas por defecto).

---

## Sprint 1 — Base de Datos, Catálogos Controlados, Proyectos y Modelo Alfresco

**Objetivo:** Establecer la capa de datos, catálogos administrables, Registro Maestro de Proyectos y modelo XML de Alfresco.

### Alcance para Agentes IA
- **Bloque A — Base de Datos (`apps/api/src/database/migrations/`):**
  - [ ] Estándar obligatorio en todas las nuevas tablas/entidades: heredar de `AuditableEntity` (`id`, `creado_por`, `actualizado_por`, `created_at`, `updated_at`) y usar `buildCreateAudit` / `buildUpdateAudit`.
  - [ ] Migración `008`: tablas `cat_especialidades`, `cat_etapas`, `cat_palabras_clave` (con categoría y sinónimos), `cat_formatos_archivo`, `cat_matriz_codificacion`.
  - [ ] Tablas de secuencias sin reutilización: `correlativos_proyectos` (`PRY-001`...) y `correlativos_documentos`.
  - [ ] Evolución de `expedientes` → Proyectos (`PRY-PPP` permanente, `proyectos_historial_nombres`, `proyectos_relacionados` N:M).
  - [ ] Script seed con catálogos oficiales y las **2 plantillas de carpetas** en `cat_plantillas_carpetas` (10 áreas ciclo de vida + Proyecto a Diseño Final).
- **Bloque B — Modelo Alfresco (`infrastructure/alfresco/model/ende-documental-model.xml`):**
  - [ ] Actualizar entidad a ENDE Corani y listas de restricciones (10 estados + confidencialidad `RESTRINGIDO`).
  - [ ] Añadir propiedades indexadas en OpenSearch: `especialidad`, `etapa`, `revision`, `fechaDocumento`, `fechaAprobacion`, `responsable`, `elaboro`, `reviso`, `aprobo`, `palabrasClave`, `codigoOrigen`, `proyectosRelacionados`.
- **Bloque C — API (`apps/api/src/modules/catalogos`, `expedientes`):**
  - [ ] CRUD y tests unitarios para Especialidades, Etapas, Palabras Clave (con flujo de aprobación de términos nuevos), Formatos y Matriz de Codificación.
  - [ ] Actualizar módulo `expedientes` (Proyectos) con generación `PRY-PPP`, historial de nombres, proyectos relacionados y creación de árbol de carpetas desde plantilla.
- **Bloque D — Frontend (`apps/web/src/modules/catalogos`, `expedientes`):**
  - [ ] Nuevas pestañas en `CatalogosPage` para administrar todos los catálogos.
  - [ ] Actualizar `ExpedientesPage` (Proyectos) con selector de plantilla y proyectos relacionados.

### Criterios de Verificación (DoD)
- `bun run db:migrate` ejecuta sin errores y seed carga catálogos + 2 plantillas.
- `bun run build:api`, `bun run build:web` y tests unitarios pasan en verde.
- Crear un proyecto genera `PRY-XXX` y crea su jerarquía de carpetas en Alfresco.

---

## Sprint 2 — Sistema de Codificación Documental y los 18 Metadatos

**Objetivo:** Implementar la generación/validación automática de `EC-PRY-PPP-ETEE-ESP-TD-NNN-RVXX` y el soporte integral de los 18 metadatos.

### Alcance para Agentes IA
- **Bloque A — Base de Datos:**
  - [ ] Migración `009`: ampliar `documentos` con `codigo_base`, `revision` (`RV00`...), `codigo_origen`, `especialidad_codigo`, `etapa_codigo`, `fecha_documento`, `fecha_no_identificada`, `fecha_ultima_revision`, `fecha_aprobacion`, `responsable`, `elaboro`, `reviso` (JSONB), `aprobo`, `evidencia_aprobacion`, `formato_extension`.
  - [ ] Tablas puente `documento_palabras_clave`, `documento_proyectos_relacionados` y `documento_adjuntos` (múltiples archivos / copia de consulta separada del original).
- **Bloque B — Backend (`apps/api/src/modules/documentos`):**
  - [ ] `CodificacionService`: generación transaccional atómica de correlativos (`NNN`) sin duplicados ni reutilización; validación estricta (mayúsculas, sin espacios/tildes); renombrado del archivo digital con código + revisión.
  - [ ] Actualizar DTOs, `DocumentosService`, `DocumentosOperacionesService` y sincronización con Alfresco para los 18 metadatos + autocompletado de campos derivados (nombre proyecto, formato, fecha de carga) + modo histórico (`codigo_origen`, `fecha_no_identificada`).
- **Bloque C — Frontend (`apps/web/src/modules/documentos`):**
  - [ ] Actualizar `DocumentoFormPage` (crear, editar, catalogar) con los 18 metadatos, vista previa del código generado, selector de 3–8 palabras clave y proyectos relacionados.
  - [ ] Actualizar `CargaMasivaPage` para codificación y metadatos por lote.

### Criterios de Verificación (DoD)
- Tests unitarios de concurrencia y validación de `CodificacionService` en verde.
- Un documento nuevo o catalogado guarda los 18 metadatos en PostgreSQL y Alfresco con código `EC-PRY-...-RV00`.
- `bun run build:api` y `bun run build:web` en verde.

---

## Sprint 3 — Flujo de Gestión Documental, Estados y Control de Revisiones `RVXX`

**Objetivo:** Implementar el ciclo de vida formal de 10 estados, revisiones secuenciales `RV00`+ inmutables y auditoría completa.

### Alcance para Agentes IA
- **Bloque A — Base de Datos:**
  - [ ] Migración `010`: `documento_revisiones` (`RV00`, `RV01`..., `alfresco_version_id`, fecha, responsable, motivo, estado, evidencia, `es_vigente`) y `documento_flujo_eventos` (transiciones, observaciones, correcciones).
- **Bloque B — Backend (`apps/api/src/modules/documentos`, `auditoria`):**
  - [ ] Máquina de estados (`BORRADOR`, `EN_REVISION`, `OBSERVADO`, `CORREGIDO`, `APROBADO`, `VIGENTE`, `SUSTITUIDO`, `OBSOLETO`, `RECHAZADO`, `ARCHIVADO`).
  - [ ] Endpoints de flujo: `enviar-revision`, `observar`, `corregir`, `aprobar` (con evidencia), `publicar-vigente` (marca anterior como `SUSTITUIDO`), `rechazar`, `obsoleto`, `archivar`.
  - [ ] En `DocumentosVersionesService`: incremento automático `RV01`, `RV02`... manteniendo `codigo_base`; prohibición de eliminar versiones históricas; bloqueo de edición en `APROBADO`/`VIGENTE`; endpoint `GET /documentos/:id/versions/:versionId/download`.
  - [ ] Registrar en `auditoria_logs`: transiciones de estado, observaciones, aprobaciones, cambios de confidencialidad y cambios de responsable/custodio.
- **Bloque C — Frontend (`apps/web/src/modules/documentos`, `auditoria`):**
  - [ ] Stepper de estado, bandeja de observaciones/correcciones y modal de aprobación con evidencia.
  - [ ] Historial de revisiones `RVXX` destacando la versión vigente, con descarga/consulta de históricas y alertas visuales para `OBSOLETO`/`SUSTITUIDO`.

### Criterios de Verificación (DoD)
- Tests de integración/unitarios verificando el ciclo completo `BORRADOR → EN_REVISION → OBSERVADO → CORREGIDO → APROBADO → VIGENTE → RV01 (SUSTITUIDO)`.
- Bloqueo confirmado de modificación/eliminación sobre documentos vigentes e históricos.

---

## Sprint 4 — Permisos Granulares, Grupos y Aprovisionamiento Piloto GPP

**Objetivo:** Implementar los 6 permisos independientes (`Consultar`, `Descargar`, `Cargar`, `Modificar`, `Aprobar`, `Eliminar`) y provisionar los grupos y 23 usuarios piloto de GPP.

### Alcance para Agentes IA
- **Bloque A — Backend (`apps/api/src/modules/seguridad`, `auth`, `documentos`):**
  - [ ] Modelo de 6 permisos granulares por perfil + override individual por usuario.
  - [ ] **Separación estricta `Consultar` vs `Descargar`:** en `GET /documentos/:id/download`, exigir `DESCARGAR` si `attachment=true` y `CONSULTAR` si `attachment=false` (inline sin descarga).
  - [ ] Guards/validaciones de `APROBAR`, `CARGAR`, `MODIFICAR` y `ELIMINAR` coherentes con Alfresco.
  - [ ] Script idempotente de aprovisionamiento en Keycloak + Alfresco + BD para los 5 grupos (`GG`, `GAF`, `GPP`, `GOM`, `GRS`), perfiles y los **23 usuarios piloto de GPP**.
- **Bloque B — Frontend (`apps/web/src/modules/seguridad`, `documentos`):**
  - [ ] Visor en línea sin botón de descarga ni menú de guardado para usuarios con `Consultar = Sí` y `Descargar = No`.
  - [ ] Renderizado condicional de acciones según los 6 permisos efectivos.
  - [ ] Matriz visual de los 6 permisos en `SeguridadPage`.

### Criterios de Verificación (DoD)
- Tests E2E: usuario con `Consultar = Sí, Descargar = No` visualiza en línea (`200`) y recibe `403` al intentar descarga (`attachment=true`).
- Los 5 grupos y 23 usuarios piloto quedan provisionados y sincronizados con Alfresco.

---

## Sprint 5 — Búsqueda Avanzada, Monitoreo, Respaldo y Carga Piloto GPP

**Objetivo:** Completar recuperación avanzada de información, monitoreo operativo/recovery y ejecutar la carga de los proyectos piloto.

### Alcance para Agentes IA + GPP
- **Bloque A — Búsqueda (`apps/api/src/modules/documentos`, `apps/web/src/modules/busqueda`):**
  - [ ] Ampliar `GET /documentos/buscar` con filtros combinados: código proyecto, código documental, especialidad, etapa, revisión, «Solo vigentes», rango de fechas, palabras clave (con **expansión de sinónimos**) y proyectos relacionados.
  - [ ] Actualizar `BusquedaPage` con panel de filtros avanzados y navegación cruzada entre proyectos relacionados.
- **Bloque B — Monitoreo y Respaldo (`apps/api/src/modules/repositorio`, `infrastructure/`):**
  - [ ] Métricas de almacenamiento (ContentStore + PostgreSQL + uso por proyecto/gerencia) en `SistemaTab`.
  - [ ] Ejecutar y documentar prueba de respaldo y restauración con `infrastructure/scripts/backup-all.sh`.
- **Bloque C — Carga Piloto (Pasos 11 y 12 — GPP + Implementador):**
  - [ ] Depurar y cargar los 2–3 proyectos piloto de GPP con diversidad de tipos documentales (planos, memorias, especificaciones, contratos, informes, fotos, ejecución, cierre, O&M).

### Criterios de Verificación (DoD)
- Búsqueda por sinónimos, especialidad, etapa, código y «Solo vigentes» retorna resultados exactos sobre los proyectos piloto.
- Prueba de backup + restore verificada con checksums SHA-256.

---

## Sprint 6 — Validación Piloto, Manuales, Capacitación y Cierre Institucional

**Objetivo:** Validar la plataforma con usuarios reales, generar documentación oficial y preparar el escalamiento institucional.

### Alcance para Agentes IA + GPP/DTIC
- [ ] **Validación (Paso 13):** Ejecutar suite de pruebas (automatizadas + UAT con los 4–5 evaluadores GPP) sobre los 15 criterios del Paso 13, corregir hallazgos y generar el **Informe de pruebas y validación**.
- [ ] **Manuales (Paso 14 — generables con IA desde el código/UI final):**
  - [ ] **Manual de Administración del Repositorio Digital** (usuarios, grupos, permisos, metadatos, catálogos, versiones, flujos, respaldo, recuperación y auditoría).
  - [ ] **Manual de Usuario** (ingreso, búsqueda, consulta, descarga, carga, clasificación, metadatos, versiones, estados y revisión/aprobación).
- [ ] **Capacitación y Cierre (Pasos 15–18):**
  - [ ] Material de capacitación diferenciada por perfil y registro de usuarios habilitados.
  - [ ] Acta de aprobación institucional (Paso 16), plan de migración progresiva (Paso 17) y modelo de operación/mantenimiento permanente (Paso 18).

### Criterios de Verificación (DoD)
- 15/15 criterios de prueba del Paso 13 aprobados.
- Manuales entregados y Acta de Aprobación Institucional firmada.
