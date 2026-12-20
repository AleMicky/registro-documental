# Cómo Funciona Alfresco (Guía Técnica y Funcional Completa)

Este documento explica **exclusivamente cómo funciona Alfresco Content Services (ACS)** por dentro y por fuera: su arquitectura, cómo guarda archivos y metadatos, su modelo de datos, el ciclo de vida de un documento, su motor de permisos, automatización, APIs y administración.

---

## Tabla de Contenidos

1. [¿Qué es Alfresco?](#1-qué-es-alfresco)
2. [Arquitectura Interna de Alfresco](#2-arquitectura-interna-de-alfresco)
3. [El Modelo de Datos del Repositorio](#3-el-modelo-de-datos-del-repositorio)
4. [Ciclo de Vida de un Documento (Qué pasa por dentro)](#4-ciclo-de-vida-de-un-documento-qué-pasa-por-dentro)
5. [Seguridad, Autenticación y Motor de Permisos (ACL)](#5-seguridad-autenticación-y-motor-de-permisos-acl)
6. [Sitios (Sites) y Colaboración](#6-sitios-sites-y-colaboración)
7. [Modelos de Contenido (Content Models)](#7-modelos-de-contenido-content-models)
8. [Automatización: Reglas, Acciones, Políticas y Scripts](#8-automatización-reglas-acciones-políticas-y-scripts)
9. [Búsqueda e Indexación (AFTS)](#9-búsqueda-e-indexación-afts)
10. [APIs y Protocolos de Conexión](#10-apis-y-protocolos-de-conexión)
11. [Administración, Consola y Buenas Prácticas Operativas](#11-administración-consola-y-buenas-prácticas-operativas)

---

## 1. ¿Qué es Alfresco?

**Alfresco Content Services (ACS)** es una plataforma de **Gestión de Contenido Empresarial (ECM / DMS)**.

A diferencia de un disco compartido o un almacenamiento de objetos (como S3/MinIO), Alfresco no guarda simplemente "archivos en carpetas": administra **nodos inteligentes** que combinan:

- **Contenido binario** (PDF, DOCX, XLSX, imágenes, videos, etc.).
- **Metadatos estructurados y validados** (propiedades estándar y personalizadas).
- **Relaciones** (jerarquías de carpetas y vínculos entre documentos).
- **Historial de versiones** inmutable.
- **Seguridad granular (ACL)** con herencia y control por usuario, grupo y sitio.
- **Indexación y búsqueda de texto completo** (incluso dentro del contenido de PDFs, Office e imágenes vía OCR).
- **Automatización** (reglas de carpeta, transformaciones y auditoría).

---

## 2. Arquitectura Interna de Alfresco

Alfresco no es un solo proceso monolítico: está compuesto por varios servicios especializados que trabajan en conjunto.

```text
                        ┌────────────────────────────────────────────┐
                        │         Interfaces y Clientes              │
                        │  ACA · Share · Control Center · REST/CMIS  │
                        └─────────────────────┬──────────────────────┘
                                              │ HTTP / Proxy
                                              ▼
┌────────────────────────────────────────────────────────────────────────────────┐
│                      ALFRESCO REPOSITORY (ACS Core - Java/Spring)              │
│  ┌──────────────┐ ┌────────────────┐ ┌───────────────────┐ ┌────────────────┐  │
│  │ NodeService  │ │ ContentService │ │ PermissionService │ │ VersionService │  │
│  └──────────────┘ └────────────────┘ └───────────────────┘ └────────────────┘  │
│  ┌──────────────┐ ┌────────────────┐ ┌───────────────────┐ ┌────────────────┐  │
│  │ SearchService│ │  RuleService   │ │   AuditService    │ │ Policy/Events  │  │
│  └──────────────┘ └────────────────┘ └───────────────────┘ └────────────────┘  │
└───┬──────────────────────┬───────────────────────┬─────────────────────────┬───┘
    │                      │                       │                         │
    ▼                      ▼                       ▼                         ▼
┌────────────────┐  ┌──────────────────┐  ┌───────────────────┐  ┌──────────────────┐
│ Base de Datos  │  │   ContentStore   │  │ Transform Service │  │     ActiveMQ     │
│ (PostgreSQL/   │  │ (Disco / S3)     │  │ • LibreOffice     │  │ Cola de mensajes │
│  MariaDB/etc.) │  │                  │  │ • PDF / Imágenes  │  │ y eventos        │
│                │  │ Binarios reales  │  │ • Tika (texto)    │  └────────┬─────────┘
│ Metadatos,     │  │ inmutables       │  │ • OCR (opcional)  │           │
│ Nodos, ACLs,   │  │ (.bin)           │  └─────────▲─────────┘           │
│ Versiones,     │  └──────────────────┘            │                     │
│ Usuarios/Grupos│                                  │                     ▼
└───────▲────────┘                       ┌──────────┴──────────┐  ┌──────────────────┐
        │                                │  Motor de Búsqueda  │  │   Extensiones    │
        └──────── Indexación ───────────►│ (OpenSearch /       │  │ Out-of-Process   │
                (Batch Indexer /         │  Elasticsearch /    │  └──────────────────┘
                 Search Services)        │  Solr)              │
                                         └─────────────────────┘
```

### 2.1 Repositorio (`Alfresco Repository`)
Es el cerebro del sistema (una aplicación Java basada en Spring ejecutándose en Tomcat). Toda lectura, escritura, validación de permisos, versionado o búsqueda pasa por sus servicios internos (`NodeService`, `ContentService`, `PermissionService`, etc.).

### 2.2 Base de Datos Relacional
Guarda **toda la estructura y metadatos**, pero **nunca los archivos binarios**:
- **Nodos** (`alf_node`): cada carpeta, documento o categoría con su UUID y tipo.
- **Propiedades** (`alf_node_properties`): título, descripción, autor, tamaño, propiedades personalizadas y el puntero (`contentUrl`) al binario real.
- **Asociaciones** (`alf_child_assoc`, `alf_node_assoc`): qué nodo está dentro de qué carpeta y cómo se relacionan entre sí.
- **Seguridad** (`alf_access_control_list`, `alf_access_control_entry`, `alf_authority`): permisos y grupos.
- **Transacciones** (`alf_transaction`): registro secuencial de cada cambio atómico, usado por el indexador para saber qué cambió.

### 2.3 ContentStore (Almacenamiento de Binarios)
Los archivos físicos se guardan en el sistema de archivos (`alf_data/contentstore`) o en almacenamiento de objetos (en ediciones con conector S3/Azure).
- **Estructura física**: los archivos **no** se guardan con su nombre ni en carpetas iguales a las que ve el usuario. Se almacenan por fecha y UUID:
  ```text
  alf_data/contentstore/2026/12/20/12/45/8a9f4b21-3c1e-4d5a-9b11-0f42e8a1b9c2.bin
  ```
- **Inmutabilidad (*Write-Once*)**: Alfresco nunca sobrescribe un `.bin` existente. Cuando editas un documento o subes una nueva versión, crea un `.bin` nuevo y actualiza el puntero en la base de datos. Esto garantiza integridad de versiones y permite backups consistentes sin corrupción parcial.
- **`contentstore.deleted`**: cuando un documento se borra definitivamente y ningún nodo ni versión apunta ya a su `.bin`, un trabajo programado mueve ese archivo huérfano a `contentstore.deleted` antes de eliminarlo físicamente.

### 2.4 Transform Service (Motores de Transformación)
Son microservicios dedicados (`transform-core-aio` y motores adicionales como OCR) que convierten archivos de un formato a otro sin bloquear el repositorio principal:
- **Extracción de texto** (Apache Tika / PDFBox): extrae texto plano de PDF, Word, Excel, PowerPoint para que el buscador pueda indexarlo.
- **Miniaturas y previsualizaciones**: convierte documentos Office a PDF y genera imágenes en miniatura (thumbnails) para ver documentos en el navegador sin descargarlos.
- **OCR** (si está instalado un T-Engine OCR): lee texto de imágenes y PDFs escaneados.

### 2.5 Motor de Búsqueda e Indexación
Alfresco delega la búsqueda de texto completo y consultas complejas a un motor externo (**OpenSearch / Elasticsearch** con *Search Enterprise / Batch Indexer*, o **Solr** en despliegues clásicos):
- **Indexación asíncrona**: el repositorio guarda rápido en PostgreSQL y disco, y el indexador procesa los cambios pocos segundos después (*consistencia eventual*).
- **Qué indexa**: texto completo extraído del archivo, todas las propiedades indexables del nodo, su ruta jerárquica y sus **ACLs** (para que los resultados respeten los permisos del usuario que busca).
- **No es fuente de verdad**: si el índice se corrompe o borra, se puede reconstruir completamente a partir de la base de datos y el `contentstore`.

### 2.6 ActiveMQ (Broker de Mensajería)
Canal asíncrono que conecta el Repositorio con transformadores asíncronos y publica eventos del repositorio (creación, actualización, borrado de nodos) para integraciones reactivas externas.

### 2.7 Interfaces Web Oficiales
- **Alfresco Content App (ACA)**: interfaz web moderna y ligera (Angular/ADF) para usuarios finales (navegar, subir, previsualizar, versionar, buscar).
- **Alfresco Share**: interfaz clásica orientada a colaboración por **Sitios**. Sigue siendo esencial para tareas administrativas como gestionar **Reglas de carpeta**, **Sitios**, **Permisos detallados** y el **Model Manager**.
- **Alfresco Control Center (ACC)**: consola administrativa moderna para gestión de usuarios, grupos, permisos y configuración.
- **API Explorer**: interfaz Swagger/OpenAPI para explorar y probar la REST API v1 en vivo.

---

## 3. El Modelo de Datos del Repositorio

Todo en Alfresco obedece a un modelo de datos uniforme y extensible.

### 3.1 Stores (Almacenes lógicos)
Un repositorio Alfresco se divide internamente en varios almacenes (*stores*), cada uno con su propio árbol de nodos:

| Store | Propósito |
| --- | --- |
| **`workspace://SpacesStore`** | Almacén principal donde viven todas las carpetas, sitios y documentos activos. |
| **`archive://SpacesStore`** | La **Papelera de Reciclaje**. Cuando borras un nodo normalmente, se mueve aquí. |
| **`workspace://version2Store`** | Almacén interno donde se congelan las copias históricas de cada versión de un documento. |
| **`user://alfrescoUserStore`** | Almacén de credenciales/cuentas internas de usuarios de Alfresco. |
| **`system://system`** | Metadatos internos de configuración del sistema. |

### 3.2 Nodos (`NodeRef`)
Cada objeto (carpeta, archivo, sitio, comentario, usuario, versión) es un **Nodo** identificado unívocamente por su `NodeRef`:

```text
workspace://SpacesStore/8f2105b4-daaf-4874-9e8a-2152569d109b
└───────┬─────────────┘ └────────────────┬─────────────────┘
      Store                         UUID (nodeId)
```

- El `nodeId` (UUID) es **permanente**: si renombras el archivo, lo mueves de carpeta o subes 20 versiones nuevas, su `nodeId` nunca cambia.

### 3.3 QNames (Nombres Cualificados)
Para evitar colisiones entre modelos, todo tipo, aspecto y propiedad tiene un **QName** compuesto por un **Namespace (prefijo)** y un **nombre local**:
- `cm:content` → prefijo `cm` (*Content Model* estándar de Alfresco), nombre local `content`.
- `cm:folder`, `cm:name`, `cm:title`, `cm:creator`, `cm:versionLabel`.
- `st:site` → prefijo `st` (*Site Model*).
- `sys:base` → prefijo `sys` (*System Model*).

### 3.4 Tipos (`Type`) vs Aspectos (`Aspect`)
Esta es la distinción más importante del modelado en Alfresco:

1. **Tipo (`Type`) — "Qué ES el nodo"**
   - Herencia simple (como clases en Java). Cada nodo tiene **exactamente un tipo**.
   - Jerarquía base:
     ```text
     sys:base
      └── cm:cmobject
           ├── cm:folder     (carpetas)
           │    └── st:site  (sitios)
           └── cm:content    (documentos/archivos)
     ```
2. **Aspecto (`Aspect`) — "Qué CAPACIDADES o METADATOS EXTRA tiene el nodo"**
   - Composición múltiple: un mismo nodo puede tener **0, 1 o muchos aspectos**, y se pueden agregar o quitar en cualquier momento sin recrear el nodo.
   - Aspectos nativos más importantes:
     - `cm:auditable`: agrega `cm:created`, `cm:creator`, `cm:modified`, `cm:modifier`.
     - `cm:titled`: agrega `cm:title` y `cm:description`.
     - `cm:versionable`: activa el historial de versiones (`cm:versionLabel`, `cm:autoVersion`).
     - `cm:lockable`: permite bloquear un documento para edición exclusiva.
     - `cm:taggable`: permite asignar etiquetas.
     - `cm:classifiable`: permite asociar categorías taxonómicas.
     - `cm:author`: agrega el campo `cm:author`.
     - `exif:exif`: extrae automáticamente metadatos de fotografías (cámara, resolución, fecha).

### 3.5 Asociaciones (Relaciones entre Nodos)
1. **Asociación Padre-Hijo Primaria (`Primary Child Association`)**:
   - Define la ubicación real del nodo en el árbol. Todo nodo (excepto la raíz) tiene exactamente **un** padre primario.
   - Si borras el padre primario, se borran sus hijos primarios en cascada.
2. **Asociación Padre-Hijo Secundaria (`Secondary Child Association`)**:
   - Permite que un mismo documento aparezca en una segunda carpeta **sin duplicar el archivo**. Si borras el enlace secundario, el documento original sigue intacto.
3. **Asociación entre Pares (`Peer Association`)**:
   - Enlaza dos nodos que no tienen relación padre-hijo (por ejemplo: un documento "Anexo A" vinculado a un documento "Contrato Principal").

### 3.6 Árbol Estándar del Repositorio (`Company Home`)

```text
/Company Home  (alias API: -root-)
├── Sites/                ← Sitios colaborativos; cada sitio tiene su `documentLibrary`
├── Shared/               ← Espacio compartido general (alias API: -shared-)
├── User Homes/           ← Carpetas privadas por usuario (alias API: -my-)
├── Guest Home/           ← Espacio público para invitados (si está habilitado)
└── Data Dictionary/      ← Configuración dinámica del repositorio
    ├── Models/           ← Definiciones XML de modelos de contenido
    ├── Scripts/          ← Scripts JavaScript ejecutables por reglas
    ├── Space Templates/  ← Plantillas de estructura de carpetas
    ├── Email Templates/  ← Plantillas Freemarker de correos
    └── Node Templates/   ← Plantillas de documentos
```

---

## 4. Ciclo de Vida de un Documento (Qué pasa por dentro)

Entender estos 4 flujos internos explica casi cualquier comportamiento de Alfresco.

### 4.1 Subir un documento (Creación)
1. El cliente envía el binario y metadatos al Repositorio (`POST /nodes/{parentId}/children`).
2. `PermissionService` verifica que el usuario tenga permiso `CreateChildren` en la carpeta padre.
3. `ContentService` escribe el archivo físico en `alf_data/contentstore/YYYY/M/D/H/m/<uuid>.bin`.
4. `NodeService` crea el registro en PostgreSQL (`alf_node`, `alf_child_assoc`, `alf_node_properties`), asigna `cm:auditable` y `cm:versionable` (versión `1.0`).
5. Se ejecutan **Policies/Behaviours** síncronos y **Reglas de carpeta** configuradas en el padre.
6. Se confirma (`COMMIT`) la transacción en PostgreSQL y se responde al cliente con el `nodeId`.
7. **En segundo plano (asíncrono)**:
   - El Transform Service extrae el texto plano y genera la miniatura/previsualización.
   - El indexador detecta la nueva transacción e indexa metadatos + texto + ACL en el motor de búsqueda.

### 4.2 Versionar un documento (Actualización de contenido)
1. El cliente sube un nuevo binario sobre el mismo `nodeId` (`PUT /nodes/{nodeId}/content`).
2. `PermissionService` verifica permiso `Write`.
3. `VersionService` toma una "fotografía" de las propiedades actuales y la referencia al `.bin` anterior, guardándola como un nodo histórico en `workspace://version2Store`.
4. `ContentService` escribe el **nuevo** `.bin` en `contentstore` (sin tocar el anterior).
5. El nodo en `workspace://SpacesStore` actualiza su puntero `cm:content` al nuevo `.bin` e incrementa `cm:versionLabel`:
   - `majorVersion=false` → versión menor (`1.0` → `1.1`).
   - `majorVersion=true` → versión mayor (`1.1` → `2.0`).
6. **Bloqueo opcional (Check-Out / Check-In)**:
   - Un usuario puede hacer *Check-Out* (crea una *Working Copy* y bloquea el original para que nadie más lo sobrescriba) y al terminar hacer *Check-In* (genera la nueva versión y desbloquea).

### 4.3 Buscar un documento
1. El usuario envía una consulta (por palabra clave, metadato, fecha, tipo o carpeta) usando **AFTS**.
2. `SearchService` traduce la consulta y la envía al motor de búsqueda (OpenSearch/Solr), incluyendo las autoridades del usuario (su `username` y todos sus `GROUP_*`).
3. El motor filtra documentos que coincidan con la consulta **y** cuya ACL permita lectura al usuario.
4. Devuelve una lista paginada de `NodeRef` ordenados por relevancia o campo.
5. El Repositorio verifica/hidrata los metadatos frescos desde caché/PostgreSQL y responde al cliente.

### 4.4 Eliminar y Purgar un documento
1. **Eliminación normal (`permanent=false`)**:
   - El nodo sale de `workspace://SpacesStore` y se mueve a `archive://SpacesStore` (Papelera), conservando su ruta original para poder restaurarlo.
   - El `.bin` en disco **no se borra**.
2. **Eliminación permanente (`permanent=true`) o vaciar papelera**:
   - El nodo se elimina de la base de datos (junto con su historial en `version2Store`).
   - El `.bin` queda registrado como **huérfano** (ningún nodo apunta a él).
3. **Limpieza física (Job `contentStoreCleaner`)**:
   - Tras cumplirse el tiempo de protección (`system.content.orphanProtectDays`, por defecto **14 días**), el limpiador mueve el `.bin` a `contentstore.deleted` (o lo borra si no hay respaldo de borrados).

---

## 5. Seguridad, Autenticación y Motor de Permisos (ACL)

Alfresco separa estrictamente **Autenticación** (quién eres) de **Autorización** (qué puedes hacer).

### 5.1 Autenticación (Authentication Chain)
Alfresco soporta una **cadena de subsistemas de autenticación** evaluados en orden:
- **`alfrescoNtlm`**: usuarios almacenados en la base de datos interna de Alfresco.
- **`ldap` / `ldap-ad`**: autenticación y sincronización contra LDAP o Active Directory.
- **`identity-service` (OIDC / OAuth2)**: autenticación delegada mediante tokens JWT (ej. Keycloak, Okta, Azure AD).
- **`external`**: confía en cabeceras HTTP inyectadas por un proxy reverso autenticado.

### 5.2 Autoridades (`Authorities`)
Los permisos se asignan a **autoridades**:
- **Usuario**: nombre de usuario exacto (ej. `ana.gomez`).
- **Grupo**: identificador técnico con prefijo obligatorio `GROUP_` (ej. `GROUP_FINANZAS`).
- **Subgrupos (Jerarquía)**: un grupo puede contener a otros grupos. La pertenencia es **transitiva**: si `ana.gomez` ∈ `GROUP_TESORERIA` y `GROUP_TESORERIA` ∈ `GROUP_FINANZAS`, Ana recibe los permisos de ambos grupos.
- **Autoridades especiales de sistema**:
  - `GROUP_EVERYONE`: cualquier usuario autenticado.
  - `GROUP_ALFRESCO_ADMINISTRATORS`: superadministradores con acceso total al repositorio.
  - `ROLE_OWNER`: rol dinámico que aplica automáticamente al propietario (`cm:owner`) de un nodo.

### 5.3 Permisos Atómicos y Roles de Repositorio
Internamente Alfresco define permisos atómicos de bajo nivel (`ReadProperties`, `ReadContent`, `ReadChildren`, `WriteProperties`, `WriteContent`, `CreateChildren`, `DeleteNode`, `DeleteChildren`, `ReadPermissions`, `ChangePermissions`, `Lock`, `Unlock`, etc.).

Para hacerlos manejables, Alfresco los agrupa en **5 Roles de Nodo (Permission Groups)** predefinidos:

| Rol de Nodo | Leer / Ver | Crear nuevos hijos | Modificar propios | Modificar ajenos | Eliminar ajenos | Cambiar permisos |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **`Consumer`** | Sí | No | No | No | No | No |
| **`Editor`** | Sí | No | Sí | Sí | No | No |
| **`Contributor`** | Sí | Sí | Sí | No | No | No |
| **`Collaborator`** | Sí | Sí | Sí | Sí | No | No |
| **`Coordinator`** | Sí | Sí | Sí | Sí | Sí | Sí |

*(Adicionalmente existe `All`, que otorga control absoluto equivalente a administrador sobre ese nodo).*

### 5.4 Herencia de Permisos y Resolución de Conflictos
Cada nodo tiene una **Lista de Control de Acceso (ACL)** con dos propiedades clave:

1. **`isInheritanceEnabled` (`true` por defecto)**:
   - Si es `true`: los permisos efectivos del nodo son la unión de los permisos **heredados** de su carpeta padre (`inherited`) + los permisos **locales** del nodo (`locallySet`).
   - Si es `false` (*romper herencia*): el nodo ignora por completo los permisos de su padre y **solo** aplica sus permisos `locallySet` (más `GROUP_ALFRESCO_ADMINISTRATORS`).
2. **Reglas de precedencia al evaluar si un usuario tiene acceso**:
   - **Regla 1 (Administradores)**: `admin` y `GROUP_ALFRESCO_ADMINISTRATORS` siempre tienen acceso.
   - **Regla 2 (Unión de `ALLOWED`)**: si un usuario pertenece a dos grupos (uno con `Consumer` y otro con `Collaborator`), recibe la suma de ambos (gana el permiso más amplio).
   - **Regla 3 (`DENIED` vence a `ALLOWED`)**: una denegación explícita (`DENIED`) sobre el mismo permiso tiene prioridad sobre un `ALLOWED`.
   - **Regla 4 (Permiso por defecto)**: si ninguna entrada coincide con las autoridades del usuario, el acceso es **denegado** (*deny by default*).

> **Optimización interna (Shared ACLs)**: Si una carpeta tiene 100.000 documentos con herencia activada y sin permisos locales propios, Alfresco **no** crea 100.000 ACLs en la base de datos: todos esos documentos apuntan al **mismo `acl_id` compartido**. Romper herencia innecesariamente en miles de archivos individuales degrada el rendimiento de búsqueda y BD.

---

## 6. Sitios (Sites) y Colaboración

Un **Sitio (`st:site`)** es un espacio de trabajo encapsulado dentro de `/Company Home/Sites/<siteId>`. Es la forma recomendada por Alfresco para estructurar áreas, departamentos o proyectos.

### 6.1 Estructura de un Sitio
Cada sitio contiene contenedores especializados; el principal es **`documentLibrary`** (la biblioteca de documentos donde se crean carpetas y suben archivos).

### 6.2 Visibilidad de un Sitio
- **`PRIVATE`**: invisible en búsquedas y listados para no miembros. Solo un `SiteManager` puede agregar usuarios o grupos.
- **`MODERATED`**: visible para todos, pero los usuarios deben solicitar acceso y un `SiteManager` debe aprobarlo.
- **`PUBLIC`**: visible y accesible para cualquier usuario del repositorio.

### 6.3 Roles de Sitio y cómo se conectan con las ACL
Cuando creas un sitio llamado `legal`, Alfresco crea automáticamente **4 grupos de sistema** y los asigna en la ACL del sitio y su `documentLibrary`:

| Rol de Sitio | Grupo interno creado por Alfresco | Equivalencia funcional |
| --- | --- | --- |
| **`SiteManager`** | `GROUP_site_legal_SiteManager` | Control total del sitio, miembros, carpetas, borrado y permisos (`Coordinator`). |
| **`SiteCollaborator`** | `GROUP_site_legal_SiteCollaborator` | Ver, subir y editar cualquier documento del sitio (`Collaborator`). |
| **`SiteContributor`** | `GROUP_site_legal_SiteContributor` | Ver, subir nuevos documentos y editar/borrar solo los propios (`Contributor`). |
| **`SiteConsumer`** | `GROUP_site_legal_SiteConsumer` | Solo lectura y descarga (`Consumer`). |

Cuando agregas un grupo organizacional (ej. `GROUP_ABOGADOS`) al sitio `legal` con rol `SiteCollaborator`, Alfresco simplemente hace a `GROUP_ABOGADOS` **subgrupo** de `GROUP_site_legal_SiteCollaborator`. Gracias a la herencia de grupos, todos los miembros de `GROUP_ABOGADOS` heredan el acceso instantáneamente.

---

## 7. Modelos de Contenido (Content Models)

El **Diccionario de Datos (Data Dictionary)** de Alfresco es completamente extensible. Puedes definir tus propios modelos XML para que el repositorio valide, almacene e indexe metadatos específicos de tu organización.

### 7.1 Anatomía de un Content Model
Un archivo de modelo XML contiene:
1. **`namespaces`**: URI única y prefijo corto (ej. `mi:`).
2. **`imports`**: referencias a modelos base (`d:` para tipos de datos, `cm:` para contenido/carpetas).
3. **`constraints`**: reglas de validación de campos:
   - `LIST`: lista cerrada de valores permitidos.
   - `REGEX`: validación por expresión regular (ej. formato de código).
   - `MINMAX`: rango numérico mínimo/máximo.
   - `LENGTH`: longitud mínima/máxima de texto.
4. **`types`**: nuevos tipos de nodos (heredando de `cm:content` o `cm:folder`).
5. **`aspects`**: conjuntos reutilizables de propiedades que se pueden adjuntar a cualquier nodo.
6. **`properties`**: definición de cada campo:
   - Tipo de dato (`d:text`, `d:mltext`, `d:int`, `d:long`, `d:float`, `d:double`, `d:date`, `d:datetime`, `d:boolean`, `d:noderef`).
   - `mandatory` (`true`/`false`), `multiple` (`true`/`false`), `default`.
   - Configuración de indexación (`<index enabled="true"><tokenised>true|false|both</tokenised></index>`).

### 7.2 Formas de desplegar un Modelo
1. **Modelos Dinámicos (Model Manager en Share o Data Dictionary/Models)**:
   - Se crean, activan y editan en caliente sin reiniciar Alfresco.
   - Se almacenan como nodos dentro del propio repositorio (`/Company Home/Data Dictionary/Models`).
2. **Modelos Estáticos (Bootstrap en JAR/AMP)**:
   - Empaquetados en un módulo Java desplegado en el servidor Tomcat.
   - Ideales para entornos productivos versionados en Git y CI/CD.

> **Regla importante de evolución de modelos**: en Alfresco puedes **agregar** nuevos tipos, aspectos o propiedades a un modelo activo sin problemas, pero **no debes borrar ni cambiar el tipo de dato** de una propiedad que ya esté siendo usada por nodos existentes en la base de datos.

---

## 8. Automatización: Reglas, Acciones, Políticas y Scripts

Alfresco puede reaccionar automáticamente ante eventos sobre documentos y carpetas en 3 niveles de complejidad:

### 8.1 Reglas de Carpeta (Folder Rules) — *Sin código*
Se configuran sobre cualquier carpeta (y opcionalmente se aplican a todas sus subcarpetas):
- **Cuándo se disparan (*Trigger*)**:
  - *Inbound*: cuando entra un archivo (subido o movido a la carpeta).
  - *Update*: cuando se modifica su contenido o metadatos.
  - *Outbound*: cuando sale o se borra de la carpeta.
- **Condiciones (*Criteria*)**: filtrar por tipo MIME (ej. solo `application/pdf`), extensión, nombre, tamaño, tipo o aspecto.
- **Acciones (*Actions*)**:
  - Especializar tipo o agregar aspecto automáticamente.
  - Copiar, mover o enlazar el archivo a otra carpeta.
  - Transformar formato (ej. convertir DOCX a PDF automáticamente).
  - Enviar notificación por correo.
  - Ejecutar un script JavaScript o una acción Java personalizada.
- **Ejecución**: puede ser síncrona (inmediata) o en segundo plano (*Run in background*) para procesos pesados como OCR o conversiones.

### 8.2 Scripts de Repositorio (JavaScript) — *Código ligero*
Alfresco incluye un motor JavaScript del lado del servidor (Rhino) con objetos globales (`document`, `space`, `person`, `search`, `people`, `actions`). Los scripts se guardan en `/Company Home/Data Dictionary/Scripts` y pueden ejecutarse desde Reglas de Carpeta.

### 8.3 Políticas/Comportamientos (Policies / Behaviours) y Eventos — *Nivel desarrollador*
- **In-process (Java JAR/AMP)**: listeners conectados directamente a eventos internos del repositorio (`onCreateNode`, `onUpdateProperties`, `onContentUpdate`, `beforeDeleteNode`) dentro de la misma transacción.
- **Out-of-process (Event API + ActiveMQ)**: microservicios externos (en cualquier lenguaje) escuchan eventos en las colas de ActiveMQ y actúan llamando a la REST API v1 sin acoplar código Java dentro del servidor de Alfresco.

---

## 9. Búsqueda e Indexación (AFTS)

El lenguaje principal de consultas de Alfresco es **AFTS (*Alfresco Full Text Search*)**.

### 9.1 Operadores y ejemplos clave de AFTS

| Qué buscas | Ejemplo de consulta AFTS |
| --- | --- |
| Texto en contenido o metadatos | `TEXT:'contrato de suministro'` |
| Por nombre de archivo (con comodín) | `@cm\:name:'*resolucion*2026*'` |
| Solo archivos (excluir carpetas) | `TYPE:'cm:content'` |
| Solo carpetas | `TYPE:'cm:folder'` |
| Nodos que tengan un aspecto | `ASPECT:'cm:versionable'` |
| Dentro de una carpeta directa | `PARENT:'workspace://SpacesStore/<folderId>'` |
| Dentro de una carpeta y todas sus subcarpetas | `ANCESTOR:'workspace://SpacesStore/<folderId>'` |
| Por ruta (path) | `PATH:'/app:company_home/st:sites/cm:legal/cm:documentLibrary//*'` |
| Por autor / creador | `@cm\:creator:'juan.perez'` |
| Por rango de fechas | `@cm\:created:[2026-01-01 TO 2026-12-31]` |
| Por propiedad personalizada exacta | `=@mi\:codigo:'DOC-001'` *(el `=` fuerza coincidencia exacta sin tokenizar)* |
| Combinación booleana | `TYPE:'cm:content' AND @cm\:mimetype:'application/pdf' AND NOT @cm\:name:'*borrador*'` |

### 9.2 Consistencia Eventual
Debido a que la indexación ocurre fuera de la transacción de escritura en PostgreSQL:
- **Listar hijos de una carpeta (`GET /nodes/{id}/children`)** consulta directamente PostgreSQL → **inmediato (tiempo real)**.
- **Buscar con AFTS (`POST /search`)** consulta OpenSearch/Solr → puede tener un ligero retardo de **unos segundos** mientras el indexador procesa el lote.

---

## 10. APIs y Protocolos de Conexión

Alfresco ofrece múltiples formas estándar de interactuar con el repositorio:

| Protocolo / API | Ruta / Estándar | Uso principal |
| --- | --- | --- |
| **Alfresco Core REST API v1** | `/alfresco/api/-default-/public/alfresco/versions/1/*` | API principal y recomendada: nodos, contenido, versiones, permisos, sitios, usuarios, grupos, papelera, etiquetas, comentarios. |
| **Alfresco Search REST API v1** | `/alfresco/api/-default-/public/search/versions/1/search` | Consultas AFTS, facetas, resaltado (*highlighting*), paginación y ordenamiento. |
| **Alfresco Auth API v1** | `/alfresco/api/-default-/public/authentication/versions/1/tickets` | Obtención y validación de tickets de sesión (`alf_ticket`). |
| **CMIS 1.1** | `/alfresco/api/-default-/public/cmis/versions/1.1/browser` | Estándar internacional OASIS para interoperabilidad entre gestores documentales. |
| **WebDAV / AOS** | `/alfresco/webdav` · `/alfresco/aos` | Montar carpetas de Alfresco como unidad de red o editar documentos Office directamente sobre el repositorio. |
| **Web Scripts** | `/alfresco/service/...` | Endpoints REST personalizados creados dentro del repositorio (Java/JS + plantillas Freemarker). |

---

## 11. Administración, Consola y Buenas Prácticas Operativas

### 11.1 Herramientas de Administración

| Herramienta | Qué permite hacer |
| --- | --- |
| **Repository Admin Console** (`/alfresco/s/admin`) | Ver resumen del sistema, memoria JVM, usuarios activos, configuración de subsistemas (Search, Auth, Email, Audit), estado de licencias/repositorio y ejecutar herramientas de soporte. |
| **Node Browser** (en Share Admin Tools) | Herramienta de diagnóstico más útil para administradores: navegar cualquier Store (`workspace`, `archive`, `version2Store`), inspeccionar propiedades crudas, aspectos, asociaciones y ACL exactas de cualquier nodo, y probar consultas AFTS. |
| **Support Tools** (si está instalado) | Ver logs en tiempo real, estadísticas de caché, hilos activos, trabajos programados (*Scheduled Jobs*), métricas de base de datos y ContentStore. |
| **Alfresco Share Admin Tools** | Gestionar Sitios, Categorías, Etiquetas, Papelera del sistema, Usuarios, Grupos y el Gestor de Modelos (*Model Manager*). |
| **Alfresco Control Center** (`/admin/`) | Interfaz moderna para administrar usuarios, grupos y configuración administrativa. |

### 11.2 Subsistemas (*Subsystems*)
Alfresco divide su configuración interna en subsistemas modulares (`Authentication`, `Search`, `Audit`, `fileServers`, `email`, `Synchronization`, `Transformers`). Muchos subsistemas pueden reconfigurarse o monitorearse desde la Admin Console sin alterar el resto del repositorio.

### 11.3 Auditoría Nativa (`Audit Service`)
Alfresco incluye un framework de auditoría configurable (`alfresco-access`) que puede registrar quién creó, leyó, descargó, actualizó o eliminó cada nodo, así como inicios de sesión exitosos y fallidos.

### 11.4 Backup y Recuperación ante Desastres

> [!IMPORTANT]
> **Regla fundamental de backup en Alfresco**: La **Base de Datos** y el **ContentStore (`alf_data`)** forman una unidad lógica indivisible.

- **Por qué**: la base de datos contiene punteros (`contentUrl`) hacia archivos `.bin` en disco.
- **Orden correcto de respaldo en caliente**:
  1. Primero copia el **ContentStore** (`alf_data/contentstore`).
  2. Inmediatamente después toma el dump de la **Base de Datos** (o toma snapshots de disco simultáneos en el mismo instante).
  - *Nunca al revés*: si haces backup de la BD antes que el ContentStore está bien que haya algún `.bin` extra sin referenciar, pero si la BD es más nueva que el ContentStore, existirán documentos que arrojarán error de contenido faltante al intentar descargarlos.
- **Índice de búsqueda (OpenSearch/Solr)**: respaldarlo acelera la recuperación, pero no es crítico porque siempre se puede reindexar desde la BD + ContentStore.

### 11.5 Reglas de Oro para un Alfresco Saludable (Evita estos errores)

1. **No pongas decenas de miles de archivos en una sola carpeta plana**:
   - Divide las carpetas por jerarquía lógica (ej. `/Área/Año/Mes/` o `/Año/Expediente/`). Una carpeta con 50.000 hijos directos vuelve lentos los listados, la UI y las verificaciones de nombres duplicados.
2. **Asigna permisos a GRUPOS, nunca a usuarios individuales**:
   - Facilita auditorías, cambios de puesto y mantiene las ACL limpias.
3. **No rompas herencia innecesariamente en archivos individuales**:
   - Controla permisos a nivel de **Sitios** y **Carpetas clave** para aprovechar las *Shared ACLs*.
4. **Prefiere Aspectos sobre Tipos rígidos** al diseñar metadatos personalizados:
   - Te da flexibilidad para evolucionar y aplicar metadatos a archivos ya existentes.
5. **Monitorea el espacio de `alf_data` y la Papelera**:
   - Los archivos borrados siguen ocupando espacio hasta que se vacía la papelera y se ejecuta el limpiador de huérfanos (`contentstore.deleted`).
6. **Planifica la RAM de la JVM, Transformadores y OpenSearch**:
   - Alfresco (Tomcat) + Transform Service (LibreOffice/OCR) + OpenSearch consumen memoria significativa; dimensionar bien los límites evita errores `OutOfMemoryError` o timeouts al transformar PDFs grandes.
