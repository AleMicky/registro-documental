# Sprint 0: Plan de Ejecución (Humano + Agentes IA) y Entregables

> **Objetivo:** Cerrar las definiciones funcionales, catálogos oficiales, matriz de permisos, proyectos piloto y aprobación de plataforma antes de disparar los agentes de implementación del **Sprint 1**.  
> **Participantes:** Gerencia de Planificación y Proyectos (**GPP**), Departamento de TIC (**DTIC**) y Responsable del Proyecto.  
> **Documentos relacionados:** [requerimientos-repositorio.md](./requerimientos-repositorio.md) · [plan-implementacion-sprints.md](./plan-implementacion-sprints.md)

---

## 1. Secuencia de Ejecución del Sprint 0 (Sin Días — Por Etapas y Gates)

| Etapa | Responsable | Acción | Salida / Artefacto |
| :---: | :--- | :--- | :--- |
| **0.1** | GPP + DTIC | Resolver las **7 decisiones de unificación** (Sección 2) o aprobar las recomendaciones técnicas por defecto. | Ficha de Decisiones cerrada |
| **0.2** | GPP | Completar el **Inventario inicial** (Sección 3) y seleccionar **2–3 proyectos piloto** + **4–5 usuarios evaluadores** (Sección 4). | Inventario + Matriz Piloto |
| **0.3** | Agente IA | Generar los archivos definitivos de **Norma/Matriz de Codificación** (Sección 5) y **Seeds JSON/SQL** listos para el Sprint 1 a partir de las decisiones de `0.1`. | Matriz Maestra + Seeds listos |
| **0.4** | DTIC | Validar y firmar el **Informe de Evaluación de Plataforma** (Alfresco + Keycloak + PostgreSQL + App ENDE, Sección 6). | Informe DTIC aprobado |
| **0.5** | GPP + DTIC | Verificar el **Gate Go/No-Go** (Sección 7) para liberar el inicio automático del **Sprint 1**. | Acta de Cierre Sprint 0 |

> **Atajo para desarrollo inmediato con IA:** Si deseas avanzar con el desarrollo técnico mientras GPP/DTIC firman los documentos administrativos (`0.2` y `0.4`), basta con aprobar la **Sección 2 (7 decisiones)** para desbloquear de inmediato los **Sprints 1, 2, 3 y 4**.

---

## 2. Ficha de Decisiones — Cierre de las 7 Inconsistencias (Gate Técnico)

> **Instrucción:** Marca la opción elegida en cada punto. Con esto el agente congela el esquema SQL (`008`–`010`), el modelo XML de Alfresco y los catálogos del sistema.

### Decisión 1 — Catálogo de Especialidades
- **Inconsistencia:** Sección 3.4.7 define 12 códigos de 3 letras (`ARQ`, `CIV`, `HID`, `GEO`, `TOP`, `HLG`, `COS`, `ING`, `MEC`, `ELE`, `EME`, `AMB`, + `OTR`); Sección 3.4.3.6 solo lista 8 (`ESP-01` a `ESP-08`).
- **Recomendación técnica:** Adoptar los **13 códigos de 3 letras** (`ARQ`, `CIV`, `HID`, `GEO`, `TOP`, `HLG`, `COS`, `ING`, `MEC`, `ELE`, `EME`, `AMB`, `OTR`) como identificador único en codificación y metadatos.
- **Decisión:** `[ ] Recomendada (13 códigos)` / `[ ] Otra:` _______________

### Decisión 2 — Catálogo de Tipos Documentales
- **Inconsistencia:** Sección 3.4.8 tiene 23 códigos alfabéticos (`EST`, `MEM`, `INF`, `PLN`, etc.) y Sección 3.4.3.5 tiene 29 códigos numéricos (`TD-01` a `TD-29`).
- **Recomendación técnica:** Usar un **catálogo único con código alfabético de 3–4 letras** (compatible con `EC-PRY-...`), incorporando códigos diferenciados donde aporte valor (`MANO` Manual de operación, `MANM` Manual de mantenimiento, `PRT` Protocolo de pruebas, `INFE` Informe de ejecución, `OTR` Otro) y dejando la etapa (`ET02`–`ET04`) en su propio campo sin duplicarla en el tipo documental.
- **Decisión:** `[ ] Recomendada (catálogo único alfabético)` / `[ ] Otra:` _______________

### Decisión 3 — Catálogo de Etapas del Proyecto
- **Inconsistencia:** Sección 3.4.6 usa `ET01`–`ET14` (sin guion, incluye `ET14 Aplicación transversal`); Sección 3.4.3.7 usa `ET-01`–`ET-13` (con guion, sin `ET14`).
- **Recomendación técnica:** Adoptar **`ET01` a `ET14` sin guion** (incluyendo `ET14 Aplicación transversal`) para coincidir exactamente con el segmento `ETEE` del código documental.
- **Decisión:** `[ ] Recomendada (ET01–ET14 sin guion)` / `[ ] Otra:` _______________

### Decisión 4 — Estados del Documento
- **Inconsistencia:** Sección 3.4.3.8 define 10 estados (`Borrador`, `En revisión`, `Observado`, `Corregido`, `Aprobado`, `Vigente`, `Sustituido`, `Obsoleto`, `Rechazado`, `Archivado`); Paso 6 (3.4.7) solo lista 7.
- **Recomendación técnica:** Adoptar los **10 estados completos** para cubrir todo el flujo del Paso 8 (`Carga → Revisión → Observaciones → Corrección → Aprobación → Publicación → Vigencia → Sustitución/Obsolescencia/Archivo`).
- **Decisión:** `[ ] Recomendada (10 estados)` / `[ ] Solo 7 estados`

### Decisión 5 — Formato de Revisión y Código Documental
- **Inconsistencia:** Se alterna `RV00` (3.4.10 / 3.4.3.9) con `R00` (3.4.7), y `EC-PRY-PPP-ETEE-ESP-TD-NNN-RVXX` con el ejemplo antiguo `PRO-2026-001-CIV-INF-001`.
- **Recomendación técnica:** Confirmar formato oficial único **`EC-PRY-PPP-ETEE-ESP-TD-NNN-RVXX`** con revisión **`RV00`, `RV01`, `RV02`...** almacenada en columna separada en BD.
- **Decisión:** `[ ] Recomendada (EC-PRY-...-RVXX)` / `[ ] Otra:` _______________

### Decisión 6 — Niveles de Confidencialidad
- **Inconsistencia:** El sistema actual usa `PUBLICA / INTERNA / CONFIDENCIAL / RESERVADA`; el `.docx` define `Público / Interno / Confidencial / Restringido`.
- **Recomendación técnica:** Estandarizar en **`PUBLICO`, `INTERNO`, `CONFIDENCIAL`, `RESTRINGIDO`** (`CONF-01` a `CONF-04`).
- **Decisión:** `[ ] Recomendada` / `[ ] Mantener RESERVADA`

### Decisión 7 — Permisos Especiales en la Matriz GPP (Paso 7)
- **Inconsistencia:**
  1. `RESPONSABLE DTIC` figura como `ADMINISTRADOR BIBLIOTECA` pero solo tiene `Consultar` y `Descargar`.
  2. `REVISOR TÉCNICO` solo tiene `Consultar` y `Descargar` (sin acción explícita de revisión/observación).
  3. Dentro de `USUARIO AUTORIZADO`, 11 usuarios tienen `Descargar = Sí` y 4 tienen `Descargar = No`.
- **Recomendación técnica:**
  1. Asignar a `RESPONSABLE DTIC` el perfil **Administrador DTIC** (administración técnica de plataforma).
  2. Otorgar a **Revisor Técnico** permiso explícito de **Revisar / Observar** en el flujo (sin editar archivo ni aprobar).
  3. Modelar los 6 permisos (`Consultar`, `Descargar`, `Cargar`, `Modificar`, `Aprobar`, `Eliminar`) de forma **granular** (perfil base + override por usuario).
- **Decisión:** `[ ] Recomendada` / `[ ] Ajustes:` _______________

---

## 3. Plantilla de Entregable 1 — Diagnóstico e Inventario Inicial (Paso 1)

| N.º | Nombre del Proyecto | Tipo (Hidro/Eólico/Civil/etc.) | Ubicación actual | Volumen aprox. | Formatos predominantes | ¿Duplicados / versiones sueltas? | ¿Requiere digitalización? | Responsable / Custodio |
| :---: | :--- | :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| 1 | | | | | | Sí / No | Sí / No | |
| 2 | | | | | | Sí / No | Sí / No | |
| 3 | | | | | | Sí / No | Sí / No | |
| 4 | | | | | | Sí / No | Sí / No | |
| 5 | | | | | | Sí / No | Sí / No | |

### Checklist de Diagnóstico
- [ ] Fuentes de almacenamiento actuales mapeadas (servidores, discos locales, repositorio previo, físico).
- [ ] Formatos técnicos críticos verificados (PDF, DOCX, XLSX, DWG/DXF, RVT/IFC, SHP/KMZ, multimedia).
- [ ] Problemas actuales de acceso, búsqueda, duplicidad y documentación faltante/obsoleta documentados.
- [ ] Responsables documentales por Gerencia/Unidad identificados.

---

## 4. Plantilla de Entregable 2 — Proyectos Priorizados y Equipo Piloto (Paso 2)

> Seleccionar **2 a 3 proyectos** de GPP (escala 1–5 por criterio).

| Proyecto Candidato | Volumen (1–5) | Importancia (1–5) | Diversidad documental (1–5) | Disponibilidad (1–5) | **Total** | **¿Piloto?** |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| 1. | | | | | | `[ ] Sí` `[ ] No` |
| 2. | | | | | | `[ ] Sí` `[ ] No` |
| 3. | | | | | | `[ ] Sí` `[ ] No` |
| 4. | | | | | | `[ ] Sí` `[ ] No` |

### Equipo Evaluador Piloto GPP (4 a 5 integrantes)
| N.º | Nombre completo | Cargo / Especialidad | Rol en el piloto |
| :---: | :--- | :--- | :--- |
| 1 | | | Administrador Biblioteca / Carga |
| 2 | | | Revisor Técnico |
| 3 | | | Aprobador |
| 4 | | | Usuario Autorizado (con descarga) |
| 5 | | | Usuario Consulta (sin descarga) |

---

## 5. Borrador de Entregable 3 — Matriz Maestra de Codificación (Paso 4)

| Segmento | Código / Patrón | Descripción | Regla de aplicación | Responsable | Vigencia | Fecha aprobación |
| :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| Institución | `EC` | ENDE CORANI S.A. | Prefijo fijo obligatorio | GPP / DTIC | Vigente | `____-__-__` |
| Proyecto | `PRY-001`..`PRY-999` | Identificador único de proyecto | Correlativo maestro permanente, no reutilizable | Administrador Repositorio | Vigente | `____-__-__` |
| Etapa | `ET01`..`ET14` | Fase del ciclo de vida | Lista controlada; etapa principal en código | GPP | Vigente | `____-__-__` |
| Especialidad | `ARQ`, `CIV`, `HID`, ... | Área técnica predominante | Lista controlada de 3 letras | GPP | Vigente | `____-__-__` |
| Tipo documental | `EST`, `MEM`, `INF`, ... | Naturaleza del documento | Lista controlada unificada | GPP | Vigente | `____-__-__` |
| Correlativo | `001`..`999` | Secuencia por combinación | Generado automáticamente, no reutilizable | Sistema / DTIC | Vigente | `____-__-__` |
| Revisión | `RV00`, `RV01`, ... | Control de versión formal | Campo separado en BD, concatenado en código visible | Sistema / DTIC | Vigente | `____-__-__` |

---

## 6. Borrador de Entregable 4 — Evaluación de Plataforma para DTIC (Paso 9)

| Criterio de Evaluación (Paso 9) | Estado en Arquitectura Actual | Evidencia / Nota para DTIC |
| :--- | :---: | :--- |
| Integración con usuarios institucionales | ✅ Cumple | Keycloak SSO + sincronización/reconciliación con Alfresco (`seguridad`). |
| Seguridad y gestión de permisos | ✅ Cumple (ajuste Sprint 4) | RBAC + confidencialidad + permisos por carpeta/sitio; se separa Consultar/Descargar y Aprobar. |
| Control de versiones | ✅ Cumple (ajuste Sprint 3) | Versionado Alfresco + historial de revisiones `RV00`+ en BD de negocio. |
| Metadatos y búsqueda | ✅ Cumple (ajuste Sprint 1–2) | Modelo XML (`ende-documental-model.xml`) + OpenSearch full-text/OCR. |
| Trazabilidad y auditoría | ✅ Cumple | Bitácora `auditoria_logs` con consulta web y exportación CSV. |
| Flujos de aprobación | 🟡 En implementación (Sprint 3) | Máquina de 10 estados y evidencias en capa de negocio NestJS. |
| Almacenamiento, respaldo y recuperación | ✅ Cumple | ContentStore + `backup-all.sh` sincronizado con SHA-256 (prueba de restore en Sprint 5). |
| Costos de licenciamiento | ✅ Óptimo | Open Source (Alfresco Community, Keycloak, PostgreSQL, NestJS, React) sin licencias por usuario. |
| Compatibilidad con infraestructura | ✅ Cumple | Contenedores Docker reproducibles con `.env` centralizado. |

- [ ] **Visto bueno DTIC:** Aprobar recomendación de **Alfresco Community + Plataforma ENDE**.

---

## 7. Gate de Cierre del Sprint 0 (Go / No-Go para Sprint 1)

- [ ] **Gate Técnico (bloqueante para código):** Las **7 decisiones** de la Sección 2 están aprobadas (o autorizadas con las recomendaciones por defecto).
- [ ] **Gate Institucional (bloqueante para carga piloto):**
  - [ ] Inventario inicial (Paso 1) completado.
  - [ ] 2–3 proyectos piloto y 4–5 evaluadores de GPP (Paso 2) confirmados.
  - [ ] Norma y Matriz Maestra de Codificación (Paso 4) aprobadas.
  - [ ] Estructura de carpetas (10 áreas + Diseño Final, Paso 3) validada.
  - [ ] Informe de plataforma (Paso 9) aprobado por DTIC.

| Aprobación Sprint 0 | Nombre | Cargo / Unidad | Fecha | Firma |
| :--- | :--- | :--- | :--- | :--- |
| Gerencia de Planificación y Proyectos (GPP) | | | | |
| Departamento de TIC (DTIC) | | | | |
| Responsable de Implementación | | | | |
