# Requerimientos: Implementación del Repositorio Digital de Proyectos – ENDE CORANI

> **Documento fuente:** `repositorio.docx` (VER. 02 — Octubre de 2026)  
> **Entidad:** ENDE CORANI S.A.  
> **Área inicial (Fase 1 / Piloto):** Gerencia de Planificación y Proyectos (GPP)

---

## 1. Contexto, Objeto y Alcance

### 1.1 Antecedentes
Actualmente ENDE CORANI no cuenta con un Repositorio Digital específico para la Gerencia de Planificación y Proyectos que centralice, organice y gestione la documentación técnica generada a lo largo de las etapas de los proyectos. La información se encuentra dispersa en archivos físicos y medios digitales, lo que dificulta su localización, consulta, actualización y reutilización, generando riesgos de duplicidad y pérdida de información técnica histórica.

### 1.2 Objetivo General
Establecer un sistema institucional de gestión documental técnica que permita **organizar, clasificar, consultar, controlar, actualizar, preservar y recuperar** la información de los proyectos, garantizando su **trazabilidad, integridad, disponibilidad y acceso** conforme a los niveles de autorización establecidos.

### 1.3 Alcance
- **Fase inicial / Piloto:** Gerencia de Planificación y Proyectos (GPP), con 2 a 3 proyectos representativos y 4 a 5 integrantes de la GPP.
- **Cobertura documental:** Estudios de prefactibilidad, factibilidad, diseño final, ingeniería de detalle, ejecución, supervisión, operación, mantenimiento, manuales, planos, informes, especificaciones técnicas, contratos, fotografías y documentación administrativa institucional.
- **Tipos de proyectos a priorizar:**
  - Centrales hidroeléctricas
  - Centrales eólicas
  - Infraestructura civil
  - Mantenimiento
  - Almacenes y campamentos
  - Estudios y proyectos de ingeniería
- **Criterios de priorización:** Volumen documental, importancia institucional, diversidad de documentos y disponibilidad de información.
- **Enfoque:** Implementación progresiva (de piloto a despliegue institucional y migración progresiva), basada en documentación existente y el repositorio previo.

---

## 2. Requerimientos Funcionales (RF)

### RF-01. Estructura Documental Normalizada
El sistema debe soportar una estructura documental jerárquica normalizada por proyecto que organice los archivos según el ciclo de vida del proyecto, contemplando como mínimo las siguientes 10 áreas/secciones:
1. Administración del proyecto
2. Estudios y factibilidad
3. Ingeniería
4. Planos
5. Presupuesto y costos
6. Procesos de contratación
7. Ejecución
8. Puesta en servicio
9. Cierre del proyecto
10. Operación y mantenimiento

#### Ejemplo de estructura de carpetas para un Proyecto a Diseño Final
```text
PROYECTO/
├── RESUMEN EJECUTIVO/
├── CARTOGRAFÍA Y TOPOGRAFÍA/
│   ├── Memorias/
│   ├── Anexos/
│   └── Planos/
├── HIDROLOGÍA/
│   ├── Memorias/
│   ├── Anexos/
│   └── Planos/
├── GEOLOGÍA Y GEOTECNIA/
│   ├── Memorias/
│   ├── Anexos/
│   └── Planos/
├── OBRAS DE CABECERA/
│   ├── Memorias/
│   ├── Anexos/
│   └── Planos/
├── HIDRÁULICA DE CONDUCCIONES/
│   ├── Memorias/
│   ├── Anexos/
│   └── Planos/
├── PRESA, EMBALSES/
│   ├── Memorias/
│   ├── Anexos/
│   └── Planos/
├── OBRAS SUBTERRÁNEAS/
│   ├── Memorias/
│   ├── Anexos/
│   └── Planos/
├── OBRA CIVIL TUBERÍA FORZADA/
│   ├── Memorias/
│   ├── Anexos/
│   └── Planos/
├── OBRA CIVIL CASA DE MAQUINAS/
├── CAMINOS DE ACCESO/
│   ├── Memorias/
│   ├── Anexos/
│   └── Planos/
├── LÍNEA TRANSMISIÓN/
│   ├── Memorias/
│   ├── Anexos/
│   └── Planos/
├── COSTOS/
└── PLAN- ENERGÉTICO/
```

---

### RF-02. Sistema de Codificación Documental
El sistema debe gestionar y validar un código único, normalizado y uniforme para cada proyecto y documento.

#### Estructura del Código Documental
```text
EC-PRY-PPP-ETEE-ESP-TD-NNN-RVXX
```
Ejemplo ilustrativo: `EC-PRY-001-ET04-CIV-MEM-001-RV00`

| Segmento | Significado | Formato / Regla |
| :--- | :--- | :--- |
| `EC` | Institución | Prefijo fijo para ENDE CORANI S.A. |
| `PRY-PPP` | Código de proyecto | Prefijo `PRY-` + correlativo de 3 dígitos (`001`, `002`...). Permanente y no reutilizable; asignado desde un registro maestro. |
| `ETEE` | Etapa del proyecto | Código controlado (`ET01` a `ET14`). |
| `ESP` | Especialidad | Código controlado de 3 letras (ej. `CIV`, `HID`, `ARQ`). |
| `TD` | Tipo documental | Código controlado de 3–4 letras (ej. `MEM`, `INF`, `PLN`, `INFP`). |
| `NNN` | Número correlativo | 3 dígitos iniciando en `001` por combinación de proyecto + etapa + especialidad + tipo documental. |
| `RVXX` | Revisión / versión | `RV00` (inicial), `RV01`, `RV02`, ..., `RV06+`. |

#### Reglas de Codificación
1. Usar solo caracteres alfanuméricos en **mayúsculas**, sin espacios, tildes ni caracteres especiales, salvo guiones (`-`).
2. Cada segmento debe provenir exclusivamente de los catálogos institucionales aprobados.
3. La asignación de códigos y correlativos debe ser centralizada o automática desde la plataforma.
4. No se permiten códigos duplicados ni reutilización de códigos de proyectos, documentos o correlativos retirados/obsoletos.
5. El **código documental base** se conserva inmutable a través de todas las revisiones; solo cambia el segmento `RVXX`.
6. En base de datos se recomienda almacenar el código documental permanente y la revisión en **campos separados**, combinándolos para formar el identificador visible y el nombre del archivo digital.
7. Si un documento aplica a múltiples proyectos, se asigna un proyecto principal en el código y los demás se vinculan mediante el metadato **Proyecto relacionado**.
8. Los documentos históricos sin codificación original reciben un código institucional al cargarse, conservando su código de origen en un campo adicional cuando exista.
9. El nombre del archivo digital debe incluir el código documental y la revisión para identificarlo fuera de la plataforma.
10. La norma de codificación debe respaldarse con una **Matriz Maestra** con los campos: segmento, código asignado, descripción, regla de aplicación, responsable de administración, estado de vigencia y fecha de aprobación/actualización.

---

### RF-03. Gestión de Metadatos
Cada documento registrado debe contar con 18 campos de metadatos estructurados:

| N.º | Campo | Tipo de dato recomendado | Obligatorio | Reglas y consideraciones clave |
| :---: | :--- | :--- | :--- | :--- |
| 1 | **Código del proyecto** | Texto / relación con proyecto (único) | Sí | Único, permanente, no reutilizable; vincula todos los documentos del proyecto. |
| 2 | **Nombre del proyecto** | Texto vinculado al registro maestro | Sí | Nombre oficial; sin abreviaturas informales; si cambia, conservar trazabilidad del nombre anterior. |
| 3 | **Código documental** | Texto único | Sí | Único por documento; el código base no cambia entre revisiones. |
| 4 | **Nombre del documento** | Texto | Sí | Claro y descriptivo (evitar «Documento final», «Informe nuevo»); incluir componente, ubicación, etapa y objeto cuando aplique. |
| 5 | **Tipo documental** | Lista controlada (selección única) | Sí | Catálogo controlado; diferenciar naturaleza del documento de la etapa. |
| 6 | **Especialidad** | Lista controlada (selección única) | Sí | Según contenido técnico predominante (no el área que carga); especialidades secundarias vía palabras clave o campo complementario. |
| 7 | **Etapa** | Lista controlada (selección única) | Sí | Fase del ciclo de vida en que se genera; se conserva aunque luego sea antecedente de otra fase. |
| 8 | **Estado** | Lista controlada (selección única) | Sí | Refleja la situación en el flujo (aplica a proyectos nuevos en consultoría, diseño o construcción). Cambio restringido a usuarios autorizados. |
| 9 | **Versión / revisión** | Texto controlado con validación | Sí | Formato `RV00`, `RV01`, `RV02`... Sin reutilización; el sistema debe identificar inequívocamente la última versión aprobada y vigente. |
| 10 | **Fecha** | Fecha (`AAAA-MM-DD`) | Sí (si está disponible) | Separar: *Fecha del documento* (emisión; si no existe, «No identificada», sin inventar), *Fecha de carga* (automática), *Fecha de última revisión* y *Fecha de aprobación*. |
| 11 | **Responsable** | Usuario y/o unidad organizacional | Sí | Custodio funcional del documento (no necesariamente el autor). Registrar cambios de responsable. |
| 12 | **Elaboró** | Texto controlado / directorio | Según disponibilidad | Persona, equipo, consultora o contratista autor del contenido (no confundir con quien sube el archivo). |
| 13 | **Revisó** | Usuario / texto controlado (múltiple) | Según corresponda | Uno o más revisores técnicos; no implica aprobación automática; respaldado por flujo/registro. |
| 14 | **Aprobó** | Usuario / autoridad institucional | Según corresponda | Solo cuando exista aprobación formal, vinculada a fecha y evidencia/firma/registro verificable. |
| 15 | **Nivel de confidencialidad** | Lista controlada (selección única) | Sí | `Público`, `Interno`, `Confidencial`, `Restringido`. Complementa (no sustituye) los permisos RBAC. Modificable solo por personal autorizado con registro. |
| 16 | **Proyecto relacionado** | Relación N:M con registro de proyectos | No | Vincula antecedentes, ampliaciones o estudios transversales; permite navegar entre proyectos relacionados. |
| 17 | **Palabras clave** | Selección múltiple (catálogo controlado) | Sí, preferentemente | Entre 3 y 8 términos relevantes; catálogo administrado con código, nombre normalizado, categoría, sinónimos, estado (activo/inactivo) y observaciones. Admite propuesta de nuevos términos sujetos a autorización. |
| 18 | **Formato del archivo** | Extensión / tipo (automático o controlado) | Sí (por archivo) | Detección automática al cargar; soporta múltiples adjuntos por documento; conservar archivo original aunque se genere copia de consulta. |

#### Reglas Generales de Metadatos
- **Normalización:** Usar catálogos controlados para todos los valores repetitivos.
- **Unicidad:** Garantizar identificadores únicos de proyectos y documentos.
- **Trazabilidad:** Registrar en el historial toda modificación de metadatos, revisiones, estados y aprobaciones.
- **Automatización:** Completar automáticamente campos derivados (nombre del proyecto, formato de archivo, fecha de carga).
- **Documentación histórica:** Incorporar con los datos disponibles marcando campos pendientes, sin inventar información.
- **Verificación de calidad:** Validar completitud y correspondencia de metadatos antes de publicar.

---

### RF-04. Control de Estados y Versiones
- El sistema debe gestionar el ciclo de vida de cada documento mediante estados controlados y revisiones secuenciales (`RV00`, `RV01`, `RV02`...).
- **Inmutabilidad histórica:** Las versiones anteriores de documentos aprobados, sustituidos u obsoletos **no deben eliminarse**; deben permanecer en el historial disponibles para consulta autorizada sin confundirse con la versión vigente.
- **Diferenciación Aprobado vs. Vigente:** El estado `Aprobado` requiere evidencia formal y no equivale automáticamente a `Vigente` (un documento aprobado puede no haber entrado aún en vigor).
- **Registro por revisión:** Cada nueva revisión debe guardar fecha, responsable, motivo del cambio y registro de aprobación.

---

### RF-05. Flujo de Gestión Documental
El sistema debe soportar un flujo formal desde la carga hasta el archivo/obsolescencia:

```text
Carga → Revisión → Observaciones → Corrección → Aprobación → Publicación → Vigencia → Revisión/Actualización → Obsolescencia/Archivo
```

- Los documentos aprobados/vigentes deben quedar **protegidos contra modificaciones** por parte de usuarios sin permisos de edición/administración (en especial usuarios de consulta).
- El cambio de estado dentro del flujo debe restringirse según el perfil autorizado y dejar registro de auditoría.

---

### RF-06. Gestión de Usuarios, Grupos, Perfiles y Permisos
#### Estructura de Grupos Organizacionales (mínima)
- `GG` – Gerencia General
- `GAF` – Gerencia Administrativa Financiera
- `GPP` – Gerencia de Planificación y Proyectos *(prueba piloto)*
- `GOM` – Gerencia de Operación y Mantenimiento
- `GRS` – Gerencia de Responsabilidad Social

#### Perfiles Funcionales Definidos
- Administrador DTIC
- Administrador de Repositorio / Biblioteca
- Administrador
- Responsable de Proyecto
- Revisor Técnico
- Aprobador
- Usuario Autorizado
- Usuario de Consulta / Consultor

#### Acciones Granulares de Permisos
El sistema debe diferenciar al menos 6 permisos independientes:
1. **Consultar**
2. **Descargar**
3. **Cargar**
4. **Modificar**
5. **Aprobar**
6. **Eliminar**

#### Matriz de Usuarios, Perfiles y Permisos (Fase Piloto GPP)

| N.º | Usuario | Perfil | Consultar | Descargar | Cargar | Modificar | Aprobar | Eliminar |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | Julio Augusto Rodriguez Humerez | Administrador | Sí | Sí | No | No | Sí | No |
| 2 | Gustavo Jose Ardaya Veizaga | Administrador | Sí | Sí | No | No | Sí | No |
| 3 | Oscar Renan Zarate Bermudez | Revisor Técnico | Sí | Sí | No | No | No | No |
| 4 | Ronald Gamboa Aguilar | Revisor Técnico | Sí | Sí | No | No | No | No |
| 5 | Esteban Baldiviezo Zamora | Usuario Autorizado | Sí | No | No | No | No | No |
| 6 | Juan Gabriel Chavez Navarro | Usuario Autorizado | Sí | Sí | No | No | No | No |
| 7 | Alejandro Celso Soria Guzman | Usuario Autorizado | Sí | No | No | No | No | No |
| 8 | David Enrique Alanis Rojas | Usuario Autorizado | Sí | Sí | No | No | No | No |
| 9 | Nelson Martin Urizar Acarapi | Usuario Autorizado | Sí | Sí | No | No | No | No |
| 10 | Paola Karen Beltran Mercado | Usuario Autorizado | Sí | Sí | No | No | No | No |
| 11 | Maria Teresa Saravia Davila | Usuario Autorizado | Sí | Sí | No | No | No | No |
| 12 | Sebastian Machicao Rojas | Usuario Autorizado | Sí | No | No | No | No | No |
| 13 | Karla Brisa Rocha Duran | Usuario Autorizado | Sí | No | No | No | No | No |
| 14 | Mayerlyn Florita Carvajal Castellon | Usuario Autorizado | Sí | Sí | No | No | No | No |
| 15 | Rainer Mauricio Olivares Huapalla | Usuario Autorizado | Sí | Sí | No | No | No | No |
| 16 | Delia Garcia Higueras | Usuario Autorizado | Sí | Sí | No | No | No | No |
| 17 | Julio Arnez Agreda | Administrador Biblioteca | Sí | Sí | Sí | Sí | Sí | Sí |
| 18 | David Jhon Rocha Echeverria | Usuario Autorizado | Sí | Sí | No | No | No | No |
| 19 | Willberth Ricaldes Galindo | Usuario Autorizado | Sí | Sí | No | No | No | No |
| 20 | Aidee Mabel Robles Pereira | Usuario Autorizado | Sí | Sí | No | No | No | No |
| 21 | Responsable DTIC | Administrador Biblioteca | Sí | Sí | No | No | No | No |
| 22 | Consultores | Consultor | Sí | No | No | No | No | No |
| 23 | Teresa Alfaro | Administrador Biblioteca | Sí | Sí | Sí | Sí | Sí | Sí |

---

### RF-07. Búsqueda y Recuperación Avanzada
El sistema debe permitir buscar y filtrar documentos de forma individual o combinada por:
- Código de proyecto y código documental
- Nombre del proyecto y nombre del documento
- Especialidad
- Tipo documental
- Etapa
- Estado
- Revisión / versión
- Fecha
- Palabras clave (incluyendo soporte de sinónimos en el catálogo)
- Proyectos relacionados

---

### RF-08. Administración de Catálogos Controlados
El sistema debe permitir a personal autorizado administrar (crear, actualizar, activar/inactivar) los catálogos controlados bajo un procedimiento formal:
- Registro maestro de proyectos
- Etapas del proyecto
- Especialidades
- Tipos documentales
- Estados documentales
- Niveles de confidencialidad
- Palabras clave (con categoría, sinónimos y estado)
- Formatos de archivo autorizados

---

### RF-09. Auditoría y Trazabilidad
El sistema debe registrar automáticamente logs de actividad y auditoría sobre:
- Accesos, consultas y descargas
- Carga y modificación de documentos y metadatos
- Cambios de estado, revisiones y aprobaciones (usuario, fecha, motivo, evidencia)
- Cambios de nivel de confidencialidad y de responsable/custodio
- Cambios en usuarios, grupos y permisos

---

## 3. Catálogos Controlados de Referencia

### 3.1 Etapas del Proyecto
| Código (Codificación) | Código (Metadatos) | Etapa |
| :--- | :--- | :--- |
| `ET01` | `ET-01` | Identificación y formulación |
| `ET02` | `ET-02` | Prefactibilidad |
| `ET03` | `ET-03` | Factibilidad |
| `ET04` | `ET-04` | Diseño final |
| `ET05` | `ET-05` | Ingeniería de detalle |
| `ET06` | `ET-06` | Contratación y adjudicación |
| `ET07` | `ET-07` | Ejecución de obras |
| `ET08` | `ET-08` | Supervisión y fiscalización |
| `ET09` | `ET-09` | Pruebas y puesta en marcha |
| `ET10` | `ET-10` | Operación |
| `ET11` | `ET-11` | Mantenimiento |
| `ET12` | `ET-12` | Rehabilitación o ampliación |
| `ET13` | `ET-13` | Cierre y recepción (del proyecto) |
| `ET14` | *(no listado en 3.4.3.7)* | Aplicación transversal |

### 3.2 Especialidades
| Código (Codificación 3.4.7) | Código (Metadatos 3.4.3.6) | Especialidad |
| :--- | :--- | :--- |
| `ARQ` | `ESP-01` | Arquitectura |
| `CIV` | `ESP-02` | Ingeniería civil |
| `HID` | `ESP-03` | Ingeniería hidráulica |
| `GEO` | `ESP-04` | Geología |
| `TOP` | `ESP-05` | Topografía |
| `HLG` | `ESP-06` | Hidrología |
| `COS` | `ESP-07` | Ingeniería de costos |
| `ING` | — | Ingeniería General |
| `MEC` | — | Ingeniería Mecánica |
| `ELE` | — | Ingeniería Eléctrica |
| `EME` | — | Ingeniería Electromecánica |
| `AMB` | — | Ingeniería Ambiental |
| `OTR` *(usado en ejemplo 3.4.11)* | `ESP-08` | Otros |

### 3.3 Tipos Documentales
**A. Catálogo de Codificación (Sección 3.4.8):**

| Código | Tipo documental | Código | Tipo documental |
| :--- | :--- | :--- | :--- |
| `EST` | Estudio técnico | `CON` | Documento contractual |
| `MEM` | Memoria de cálculo | `SUP` | Informe de supervisión |
| `INF` | Informe técnico | `LAB` | Informe de laboratorio |
| `PLN` | Plano | `AMB` | Documento ambiental |
| `ESP` | Especificación técnica | `ASB` | Plano conforme a obra (As Built) |
| `CMT` | Cómputo métrico | `ACT` | Acta o certificado |
| `PRE` | Presupuesto | `ADM` | Documento administrativo |
| `APU` | Análisis de precios unitarios | `COR` | Correspondencia |
| `CRO` | Cronograma | `INFP` | Informe principal |
| `MAN` | Manual | `REJ` | Resumen Ejecutivo |
| `PRO` | Procedimiento | `RFO` | Reporte Fotográfico |
| `TER` | Términos de referencia | | |

**B. Catálogo de Metadatos (Sección 3.4.3.5):**

| Código | Tipo documental | Código | Tipo documental |
| :--- | :--- | :--- | :--- |
| `TD-01` | Estudio de prefactibilidad | `TD-16` | Informe de supervisión |
| `TD-02` | Estudio de factibilidad | `TD-17` | Informe de ejecución |
| `TD-03` | Estudio de diseño final | `TD-18` | Manual de operación |
| `TD-04` | Ingeniería de detalle | `TD-19` | Manual de mantenimiento |
| `TD-05` | Estudio técnico especializado | `TD-20` | Procedimiento de trabajo |
| `TD-06` | Informe técnico | `TD-21` | Protocolo de pruebas |
| `TD-07` | Memoria de cálculo | `TD-22` | Informe de laboratorio |
| `TD-08` | Plano | `TD-23` | Registro fotográfico |
| `TD-09` | Especificación técnica | `TD-24` | Plano conforme a obra (As Built) |
| `TD-10` | Cómputo métrico | `TD-25` | Acta o certificado |
| `TD-11` | Presupuesto | `TD-26` | Documento ambiental |
| `TD-12` | Análisis de precios unitarios | `TD-27` | Documento administrativo |
| `TD-13` | Cronograma | `TD-28` | Correspondencia |
| `TD-14` | Términos de referencia | `TD-29` | Otro |
| `TD-15` | Documento de contratación | | |

### 3.4 Estados Documentales
| Código | Estado | Descripción | En Paso 6 (3.4.7) |
| :--- | :--- | :--- | :---: |
| `EST-01` | Borrador | Documento en elaboración | Sí |
| `EST-02` | En revisión | Documento remitido para revisión | Sí |
| `EST-03` | Observado | Documento que requiere correcciones | Sí |
| `EST-04` | Corregido | Documento modificado para atender observaciones | No |
| `EST-05` | Aprobado | Documento formalmente aprobado | Sí |
| `EST-06` | Vigente | Documento válido para aplicación o consulta oficial | Sí |
| `EST-07` | Sustituido | Documento reemplazado por una revisión posterior | No |
| `EST-08` | Obsoleto | Documento que ya no debe utilizarse como referencia vigente | Sí |
| `EST-09` | Rechazado | Documento no aceptado por la instancia competente | No |
| `EST-10` | Archivado | Documento conservado para consulta histórica o administrativa | Sí |

### 3.5 Niveles de Confidencialidad
| Código | Nivel | Descripción |
| :--- | :--- | :--- |
| `CONF-01` | Público | Información autorizada para difusión pública. |
| `CONF-02` | Interno | Información destinada al uso institucional del personal autorizado. |
| `CONF-03` | Confidencial | Información de acceso restringido a usuarios o grupos autorizados. |
| `CONF-04` | Restringido | Información de acceso limitado a personas expresamente autorizadas por su función o responsabilidad. |

### 3.6 Categorías de Palabras Clave
- **Tipo de estudio o documento:** Prefactibilidad, factibilidad, diseño final, memoria de cálculo, informe técnico, manual de operación.
- **Especialidad:** Arquitectura, ingeniería civil, ingeniería hidráulica, geología, topografía, hidrología, ingeniería de costos.
- **Componentes técnicos:** Presa, embalse, túnel, tubería de presión, casa de máquinas, turbina, generador, subestación.
- **Temática técnica:** Caudal, geotecnia, estabilidad de taludes, sedimentación, generación de energía, costos de inversión.
- **Etapa del proyecto:** Diseño, construcción, supervisión, puesta en marcha, operación, mantenimiento, rehabilitación.
- **Ubicación o instalación:** Central Corani, Santa Isabel, San José I, San José II, Qollpana y otras instalaciones institucionales.
- **Finalidad:** Evaluación, diseño, construcción, mantenimiento, optimización, ampliación, rehabilitación.

### 3.7 Formatos de Archivo Soportados
| Categoría | Formatos y extensiones |
| :--- | :--- |
| Documentos de texto | `PDF`, `DOC`, `DOCX`, `ODT`, `TXT`, `RTF` |
| Hojas de cálculo | `XLS`, `XLSX`, `ODS`, `CSV` |
| Presentaciones | `PPT`, `PPTX`, `ODP` |
| Planos CAD | `DWG`, `DXF` |
| Documentación gráfica | `JPG`, `JPEG`, `PNG`, `TIFF`, `BMP` |
| Modelado y diseño | `RVT`, `IFC`, `SKP` y otros formatos técnicos institucionales |
| Información geográfica (GIS) | `SHP`, `GPKG` (GeoPackage), `KML`, `KMZ`, `GeoTIFF` |
| Datos y modelos técnicos | `CSV`, `XML`, `JSON` y formatos específicos de aplicaciones técnicas |
| Archivos comprimidos | `ZIP`, `7Z`, `RAR` |
| Audio y video | `MP3`, `WAV`, `MP4`, `MOV` |
| Otros | Formatos adicionales autorizados por ENDE CORANI |

> *Nota:* La inclusión de un formato en el catálogo no implica necesariamente previsualización directa en el navegador; se recomienda conservar siempre el original y, si aplica, generar una copia de consulta.

---

## 4. Requerimientos No Funcionales y Tecnológicos (RNF)

Criterios mínimos que DTIC debe evaluar y garantizar en la plataforma tecnológica:
- **RNF-01 Integración institucional:** Integración con directorio de usuarios institucionales y otros sistemas de ENDE CORANI.
- **RNF-02 Seguridad y control de acceso:** Autenticación, autorización granular por usuario/grupo/rol y protección por nivel de confidencialidad.
- **RNF-03 Integridad y preservación:** Protección contra modificación accidental de documentos oficiales y conservación permanente del historial de versiones y documentación histórica.
- **RNF-04 Trazabilidad y auditoría:** Registro completo de actividad, accesos, cambios de metadatos, estados y aprobaciones.
- **RNF-05 Almacenamiento y escalabilidad:** Capacidad suficiente para archivos técnicos pesados (planos CAD, BIM, GIS, multimedia), monitoreo de capacidad y escalabilidad para migración institucional.
- **RNF-06 Respaldo y recuperación:** Políticas y mecanismos configurados y probados de respaldo periódico (backup) y recuperación ante fallos.
- **RNF-07 Disponibilidad y compatibilidad:** Alta disponibilidad y compatibilidad con la infraestructura tecnológica existente de ENDE CORANI.
- **RNF-08 Costos y soporte:** Evaluación de costos de licenciamiento, implementación, mantenimiento y disponibilidad de soporte técnico.

**Alternativas de plataforma mencionadas para evaluación (Paso 9):** Microsoft SharePoint, Mayan EDMS, Nextcloud, Alfresco, Calibre, DSpace, AtoM.

---

## 5. Requerimientos de Implementación, Documentación y Operación (18 Pasos)

Secuencia recomendada de ejecución:
`Diagnóstico → Diseño → Plataforma → Depuración → Piloto → Validación → Ajustes → Aprobación → Implementación institucional → Migración progresiva`

| Paso | Actividad Principal | Detalle / Requerimientos Clave | Producto / Entregable | Responsable Principal |
| :---: | :--- | :--- | :--- | :--- |
| 1 | **Diagnóstico documental** | Inventario de proyectos y documentos (físicos/digitales), formatos, duplicados, versiones, obsoletos, faltantes, necesidades de digitalización, responsables y problemas de acceso. | Informe de diagnóstico e inventario documental inicial | Responsable del proyecto + Gerencias |
| 2 | **Alcance y priorización** | Definir fase inicial (GPP) y priorizar proyectos representativos según volumen, importancia, diversidad y disponibilidad. | Matriz de proyectos priorizados para el piloto | ENDE CORANI |
| 3 | **Estructura documental** | Diseñar y validar con Gerencias y Unidades la estructura normalizada de carpetas por ciclo de vida. | Estructura documental institucional aprobada | Responsable + Gerencias |
| 4 | **Sistema de codificación** | Aprobar norma y matriz maestra de codificación antes de cualquier carga masiva (GPP + DTIC). | Norma y matriz de codificación documental | Responsable + usuarios técnicos |
| 5 | **Definición de metadatos** | Definir y validar los 18 metadatos, catálogos controlados, gobernanza y automatización (GPP + DTIC). | Diccionario de metadatos | Responsable + DTIC |
| 6 | **Estados y control de versiones** | Establecer procedimiento uniforme de estados y revisiones con conservación histórica. | Procedimiento de control documental y versiones | Responsable + DTIC |
| 7 | **Usuarios, grupos y permisos** | Definir grupos por Gerencia, perfiles y matriz de permisos granulares. | Matriz de usuarios, perfiles y permisos | DTIC + Gerencias |
| 8 | **Flujo de gestión documental** | Definir flujo desde carga hasta obsolescencia/archivo y protección de aprobados. | Flujo de aprobación y publicación documental | ENDE CORANI |
| 9 | **Evaluación de plataforma** | Evaluar alternativas tecnológicas según criterios técnicos, funcionales y de costos. | Informe de evaluación y recomendación aprobado por DTIC | DTIC |
| 10 | **Diseño y configuración** | Configurar sitios/repositorios, estructura, metadatos, tipos, estados, versiones, grupos, permisos, flujos, búsqueda, auditoría y respaldos. | Plataforma configurada y funcional para pruebas | DTIC / Implementador |
| 11 | **Depuración y preparación** | Eliminar duplicados (previa validación), identificar vigentes/obsoletos, normalizar nombres, clasificar, codificar, asignar metadatos, verificar legibilidad, convertir formatos y digitalizar físicos priorizados. | Documentación depurada y preparada para migración | Gerencias |
| 12 | **Proyecto piloto** | Cargar 2 a 3 proyectos representativos de GPP (planos, memorias, especificaciones, contratos, informes, fotos, ejecución, cierre, O&M) con 4 a 5 usuarios de GPP. | Repositorio Digital piloto operativo | Implementador + usuarios |
| 13 | **Validación funcional y técnica** | Probar con representantes de Gerencias: ingreso, búsqueda, consulta, descarga, carga, metadatos, modificación, revisión, aprobación, versiones, recuperación de históricas, permisos, trazabilidad, auditoría y respaldo/recuperación. | Informe de pruebas y validación del proyecto piloto | ENDE CORANI + DTIC |
| 14 | **Procedimientos y manuales** | Elaborar **Manual de Administración** (usuarios, grupos, permisos, metadatos, configuración, versiones, flujos, respaldo, recuperación, auditoría) y **Manual de Usuario** (ingreso, búsqueda, consulta, descarga, carga, clasificación, metadatos, versiones, estados, solicitud de revisión/aprobación). | Manual de Administración y Manual de Usuario aprobados | Implementador |
| 15 | **Capacitación de usuarios** | Capacitación diferenciada por perfil: Administradores, Responsables de proyecto, Revisores técnicos, Aprobadores y Usuarios de consulta. | Registro de capacitación y usuarios habilitados | Implementador |
| 16 | **Aprobación institucional** | Presentar y aprobar formalmente estructura, codificación, metadatos, perfiles, permisos, flujos, plataforma, procedimientos, manuales y resultados del piloto. | Acta / documento de aprobación institucional | ENDE CORANI |
| 17 | **Implementación y migración progresiva** | Escalar al resto de proyectos priorizados de forma progresiva (evitar carga masiva sin control). | Repositorio Digital institucional implementado progresivamente | DTIC + Gerencias |
| 18 | **Operación, mantenimiento y mejora continua** | Definir responsables (institucional, DTIC, por Gerencia), procedimientos (nuevos proyectos, actualización, obsoletos), gestión de usuarios, revisión periódica de permisos, respaldos, monitoreo de almacenamiento, auditoría, actualización de manuales y evaluación periódica. | Modelo de administración y mantenimiento permanente | DTIC + responsable documental |

---

## 6. Criterios de Aceptación / Resultado Final Esperado
Al finalizar la implementación, el Repositorio Digital de Proyectos debe garantizar que ENDE CORANI pueda:
1. Centralizar la documentación técnica de todos los proyectos.
2. Recuperar documentos mediante búsquedas por proyecto, especialidad, tipo documental, estado, fecha y demás metadatos.
3. Mantener un historial completo de versiones.
4. Identificar claramente quién elaboró, revisó y aprobó cada documento.
5. Controlar de forma granular quién puede consultar, descargar, cargar, modificar, aprobar o eliminar información.
6. Evitar la modificación accidental de documentos oficiales.
7. Mantener trazabilidad documental completa.
8. Preservar la documentación histórica de los proyectos.
9. Facilitar la transferencia de conocimiento entre Gerencias.
10. Disponer de información técnica confiable para futuras ampliaciones, mantenimiento, operación y nuevos proyectos.

---

## 7. Observaciones e Inconsistencias Detectadas en el Documento Fuente (Puntos a Validar)

Antes de pasar a configuración técnica o desarrollo, conviene que GPP y DTIC unifiquen los siguientes puntos que presentan diferencias entre secciones de `repositorio.docx`:

1. **Especialidades (3.4.7 vs. 3.4.3.6):** En codificación se definen 12 especialidades (`ARQ`, `CIV`, `HID`, `GEO`, `TOP`, `HLG`, `COS`, `ING`, `MEC`, `ELE`, `EME`, `AMB`, más `OTR` en ejemplos), mientras que en metadatos solo aparecen 8 (`ESP-01` a `ESP-08`), faltando `ING`, `MEC`, `ELE`, `EME` y `AMB`.
2. **Tipos documentales (3.4.8 vs. 3.4.3.5):** En codificación hay 23 códigos alfabéticos (`EST`, `MEM`, `INF`, etc.) y en metadatos hay 29 códigos numéricos (`TD-01` a `TD-29`) con mayor desglose (ej. separa estudios de prefactibilidad/factibilidad/diseño final y manuales de operación/mantenimiento). Conviene definir un catálogo único con mapeo 1 a 1.
3. **Etapas (3.4.6 vs. 3.4.3.7):** En codificación existe `ET14` (*Aplicación transversal*) y sin guion (`ET01`–`ET14`), mientras que en metadatos llega hasta `ET-13` y usa guion (`ET-01`–`ET-13`).
4. **Estados (3.4.3.8 vs. 3.4.7):** En metadatos se definen 10 estados (`EST-01` a `EST-10`), mientras que en el Paso 6 se listan 7 (se omiten *Corregido*, *Sustituido* y *Rechazado*).
5. **Formato de revisión (3.4.10 / 3.4.3.9 vs. 3.4.7):** Se usa `RV00`, `RV01`, `RV02`... en codificación y metadatos, pero `R00`, `R01`, `R02`... en el Paso 6.
6. **Formato de código documental en ejemplos (3.4.2 vs. 3.4.3.3 / 3.4.3.9):** La norma propone `EC-PRY-PPP-ETEE-ESP-TD-NNN-RVXX`, pero en las secciones de metadatos aparecen ejemplos con el formato antiguo `PRO-2026-001-CIV-INF-001`.
7. **Permisos en Matriz de Usuarios (Paso 7):**
   - `RESPONSABLE DTIC` tiene perfil *Administrador Biblioteca*, pero solo tiene marcados permisos de *Consultar* y *Descargar*.
   - Los usuarios con perfil *Revisor Técnico* solo tienen marcados *Consultar* y *Descargar* (confirmar si requieren acción explícita de revisión/observación en el flujo).
   - Entre los *Usuarios Autorizados*, algunos tienen permiso de *Descargar* y otros no (validar si se modelará como dos perfiles distintos o permisos individuales por usuario).
