# Guía Completa de Alfresco: Funcionamiento, Administración, Permisos e Integración con Modelos de Negocio

Esta guía explica todo lo necesario para entender, administrar, gestionar permisos e integrar **Alfresco Content Services (ACS Community 26.3.0)** con tus modelos de negocio dentro del proyecto **Registro Documental** (`apps/api`, `apps/web`, PostgreSQL y Keycloak).

---

## Tabla de Contenidos

1. [¿Qué es Alfresco y cómo funciona en tu arquitectura?](#1-qué-es-alfresco-y-cómo-funciona-en-tu-arquitectura)
2. [Conceptos fundamentales del repositorio](#2-conceptos-fundamentales-del-repositorio)
3. [Administración de Alfresco: consolas, operación y mantenimiento](#3-administración-de-alfresco-consolas-operación-y-mantenimiento)
4. [Sistema de Permisos y Seguridad en Alfresco](#4-sistema-de-permisos-y-seguridad-en-alfresco)
5. [Cómo gestionar permisos paso a paso (Share UI y REST API)](#5-cómo-gestionar-permisos-paso-a-paso-share-ui-y-rest-api)
6. [Integración con tus modelos de negocio](#6-integración-con-tus-modelos-de-negocio)
7. [Modelos de Contenido Personalizados (Custom Content Models) en Alfresco](#7-modelos-de-contenido-personalizados-custom-content-models-en-alfresco)
8. [Cómo diseñar e insertar un nuevo modelo de negocio paso a paso](#8-cómo-diseñar-e-insertar-un-nuevo-modelo-de-negocio-paso-a-paso)
9. [Brechas de seguridad actuales y recomendaciones clave](#9-brechas-de-seguridad-actuales-y-recomendaciones-clave)
10. [Chuleta rápida de endpoints REST de Alfresco](#10-chuleta-rápida-de-endpoints-rest-de-alfresco)

---

## 1. ¿Qué es Alfresco y cómo funciona en tu arquitectura?

**Alfresco Content Services (ACS)** es un sistema de gestión documental empresarial (*ECM / DMS*). A diferencia de guardar archivos en una carpeta del servidor o en un bucket simple (como S3), Alfresco te da:

- **Árbol jerárquico de nodos** (sitios, carpetas y documentos).
- **Metadatos estructurados y tipados** (propiedades y aspectos).
- **Control de versiones** (`1.0`, `1.1`, `2.0`...) con historial y comentarios.
- **Control de acceso granular (ACL)** por usuario, grupo, sitio y carpeta, con herencia.
- **Indexación y búsqueda de texto completo** (incluyendo OCR sobre PDFs escaneados e imágenes).
- **Reglas de carpeta y auditoría** automática (`cm:creator`, `cm:modifier`, fechas).

### 1.1 Componentes desplegados en tu infraestructura

Según `infrastructure/alfresco/docker-compose.yml` e `infrastructure/alfresco/config/nginx.conf`, tu despliegue de Alfresco está compuesto por los siguientes servicios detrás del proxy Nginx (puerto `8080`):

```text
                        ┌──────────────────────────────────────────────┐
                        │           Nginx Proxy (:8080)                │
                        │  /           -> ACA (Content App)            │
                        │  /share/     -> Alfresco Share               │
                        │  /admin/     -> Alfresco Control Center      │
                        │  /alfresco/  -> Repository + REST API v1     │
                        │  /api-explorer/ -> Swagger de Alfresco       │
                        └──────────────────────┬───────────────────────┘
                                               │
                 ┌─────────────────────────────┼─────────────────────────────┐
                 ▼                             ▼                             ▼
      ┌────────────────────┐      ┌────────────────────────┐      ┌────────────────────┐
      │  alfresco (Repo)   │◄────►│  PostgreSQL (Alfresco) │      │  alf_data Volume   │
      │  Tomcat + Core API │      │  Metadatos, ACL, Nodos │      │  contentstore      │
      │  Search API, CMIS  │      │  Usuarios, Versiones   │      │  (Binarios reales) │
      └────┬──────────┬────┘      └───────────▲────────────┘      └────────────────────┘
           │          │                       │
           │          ▼                       │
           │   ┌──────────────┐    ┌──────────┴──────────┐        ┌────────────────────┐
           │   │   ActiveMQ   │    │    batch-indexer    │───────►│     OpenSearch     │
           │   │  Mensajería  │    │  Indexación continua│        │  Índice Full-Text  │
           │   └──────────────┘    └──────────┬──────────┘        │  (+ Dashboards     │
           │                                  │                   │     en :5601)      │
           ▼                                  ▼                   └────────────────────┘
    ┌──────────────────────┐       ┌──────────────────────┐
    │  transform-core-aio  │       │    transform-ocr     │
    │  PDF, Office, Thumbs │       │  OCR (Tesseract)     │
    └──────────────────────┘       └──────────────────────┘
```

| Servicio | Función principal | Dato clave |
| --- | --- | --- |
| **`alfresco`** | Motor del repositorio (ACS Community `26.3.0`). Expone la REST API v1, Search API, permisos, versiones y reglas. | Incluye los módulos instalados en `infrastructure/alfresco/alfresco/modules/` (`support-tools-repo` y `embed-metadata-action-1.0.0.jar`). |
| **`postgres`** | Base de datos **interna de Alfresco** (separada de la BD `registro_documental` de tu app). Guarda nodos, propiedades, permisos, grupos, versiones y relaciones. | **No guarda los archivos binarios**, solo punteros a ellos. |
| **`alf-repo-data`** (`alf_data`) | Sistema de archivos donde vive `contentstore` (los binarios reales) y `contentstore.deleted` (binarios huérfanos). | Los archivos son inmutables por versión; cada versión nueva crea otro archivo físico. |
| **`opensearch` + `batch-indexer`** | Motor de búsqueda de texto completo y metadatos (AFTS). El `batch-indexer` lee periódicamente cambios desde PostgreSQL/Alfresco y los indexa en OpenSearch. | `opensearch-dashboards` está expuesto en el puerto `5601`. |
| **`transform-core-aio`** | Convierte archivos (Word, Excel, PDF, imágenes) a texto plano para indexación y genera miniaturas/previsualizaciones. | Esencial para que puedas buscar dentro del texto de los documentos. |
| **`transform-ocr`** | Motor OCR (`alfresco-tengine-ocr`) para extraer texto de PDFs escaneados o imágenes. | Permite búsquedas sobre documentos escaneados. |
| **`activemq`** | Broker de mensajería para eventos y trabajos asíncronos internos. | Usado por el repositorio y transformaciones. |
| **`share`** | Interfaz clásica web (`/share/`). Indispensable para **administrar Sitios, Permisos de carpetas, Reglas de carpetas y el Gestor de Modelos**. | Todavía es la herramienta más completa para administración funcional en ACS Community. |
| **`content-app` (ACA)** | Interfaz moderna para usuarios finales (`/`). | Más rápida y limpia para navegar y previsualizar documentos. |
| **`control-center`** | Consola administrativa moderna (`/admin/`). | Gestión visual de usuarios, grupos y configuración. |

### 1.2 Cómo se integra con tu proyecto hoy

En tu proyecto conviven **dos bases de datos** y **dos sistemas de identidad sincronizados**:

```text
Usuario (apps/web)
   │  JWT de Keycloak
   ▼
apps/api (NestJS)
   ├──► PostgreSQL de Negocio (registro_documental)
   │       • Tabla `expedientes` (estado, código, alfresco_folder_id, alfresco_path)
   │       • Tabla `documentos`  (código, tipo_documental, area, confidencialidad,
   │                              alfresco_node_id, alfresco_path, version_label)
   │
   ├──► Keycloak (Identidad, Login OIDC, Roles de aplicación, Grupos)
   │       └── Sincronizado bidireccionalmente/controlado vía SeguridadService
   │
   └──► Alfresco Core REST API v1 (Basic Auth con cuenta de servicio)
           • Carpetas y binarios
           • Versiones e historial
           • Sitios, usuarios, grupos y verificación de permisos
```

---

## 2. Conceptos fundamentales del repositorio

Para administrar e integrar Alfresco sin errores, necesitas dominar 6 conceptos base:

### 2.1 Todo es un Nodo (`NodeRef`)
Cada carpeta, documento, sitio o categoría en Alfresco es un **nodo** identificado por un UUID único:
- **Node ID**: `8f2105b4-daaf-4874-9e8a-2152569d109b` (esto es lo que guardas en `alfresco_node_id` y `alfresco_folder_id`).
- **NodeRef completo**: `workspace://SpacesStore/8f2105b4-daaf-4874-9e8a-2152569d109b`.
- **Alias especiales en la REST API**:
  - `-root-`: raíz del repositorio (`Company Home`).
  - `-shared-`: carpeta `Shared`.
  - `-my-`: carpeta personal del usuario autenticado (`User Homes/<usuario>`).

### 2.2 Tipos (`Type`) y Aspectos (`Aspect`)
- **Tipo (`nodeType`)**: define **qué es** un nodo. Un nodo tiene **un solo tipo** (herencia simple).
  - `cm:folder`: carpeta estándar.
  - `cm:content`: archivo/documento estándar.
  - `st:site`: sitio colaborativo.
- **Aspecto (`aspectNames`)**: define **capacidades o bloques de metadatos adicionales** que se pueden agregar/quitar dinámicamente a cualquier nodo (composición múltiple).
  - `cm:titled`: agrega `cm:title` y `cm:description`.
  - `cm:auditable`: agrega `cm:creator`, `cm:created`, `cm:modifier`, `cm:modified`.
  - `cm:versionable`: habilita historial de versiones (`cm:versionLabel`, `cm:autoVersion`).
  - `cm:taggable`: permite etiquetas.
  - **Aspectos personalizados** (ej. `ende:fichaDocumental`): te permiten inyectar campos de tu negocio directamente en Alfresco.

### 2.3 Jerarquía estándar del Repositorio (`Company Home`)

```text
/Company Home  (-root-)
├── Sites/                       ← Espacios colaborativos (Gerencias, Proyectos, Áreas)
│   └── gerencia-legal/
│       └── documentLibrary/     ← Biblioteca de documentos del sitio (aquí van carpetas y archivos)
├── Shared/                      ← Archivos compartidos fuera de sitios
├── User Homes/                  ← Carpetas personales por usuario
├── Data Dictionary/             ← Configuración interna del repositorio
│   ├── Models/                  ← Modelos de contenido XML personalizados
│   ├── Scripts/                 ← Scripts JavaScript ejecutables por reglas
│   └── Space Templates/         ← Plantillas de carpetas
├── Expedientes/                 ← (Creado por tu API cuando no se envía parentFolderId)
└── Documentos/                  ← (Creado por tu API cuando no se envía parentFolderId)
```

> **Recomendación**: Para gestión empresarial ordenada con permisos por unidad, organiza tus carpetas dentro de **Sitios** (`/Company Home/Sites/<sitio>/documentLibrary/...`) en lugar de crear árboles sueltos directamente en `Company Home`.

### 2.4 Versionado
- Cuando un nodo tiene el aspecto `cm:versionable` (por defecto en archivos subidos por API/Share), cada `PUT /nodes/{nodeId}/content` crea una nueva versión:
  - `majorVersion=false` → versión menor (`1.0` → `1.1`).
  - `majorVersion=true` → versión mayor (`1.1` → `2.0`).
- El `nodeId` **nunca cambia** al subir una nueva versión; por eso tu tabla `documentos` mantiene el mismo `alfresco_node_id` y solo actualiza `version_label`.

### 2.5 Eliminación lógica (Papelera) vs Permanente
- `DELETE /nodes/{nodeId}` (`permanent=false`): mueve el nodo al almacén `archive://SpacesStore` (Papelera). Se puede restaurar desde Share/ACA o la API `/deleted-nodes`.
- `DELETE /nodes/{nodeId}?permanent=true`: borra el nodo definitivamente del repositorio (no recuperable desde la papelera; el binario queda huérfano hasta que corra el limpiador de `contentstore.deleted`).

### 2.6 Búsqueda con AFTS (Alfresco Full Text Search)
Alfresco usa el lenguaje **AFTS** sobre OpenSearch (`POST /alfresco/api/-default-/public/search/versions/1/search`):

```text
# Buscar por texto dentro del contenido o título
TEXT:'resolución administrativa'

# Filtrar por tipo y carpeta padre (subárbol completo)
TYPE:'cm:content' AND ANCESTOR:'workspace://SpacesStore/<folderId>'

# Combinar metadatos estándar o personalizados
TYPE:'cm:content' AND @cm\:name:'*contrato*' AND @cm\:created:[2026-01-01 TO MAX]
```

---

## 3. Administración de Alfresco: consolas, operación y mantenimiento

### 3.1 Consolas y URLs administrativas

| URL (puerto `8080`) | Herramienta | ¿Para qué se usa? |
| --- | --- | --- |
| `http://<host>:8080/` | **Alfresco Content App (ACA)** | Uso diario: navegar carpetas, previsualizar, buscar, subir archivos. |
| `http://<host>:8080/share/` | **Alfresco Share** | Crear/administrar **Sitios**, gestionar **Permisos de carpetas**, crear **Reglas de carpetas**, usar **Model Manager** y **Node Browser**. |
| `http://<host>:8080/admin/` | **Alfresco Control Center** | Administración visual de usuarios, grupos y configuración ECM. |
| `http://<host>:8080/alfresco/s/admin` | **Repository Admin Console + Support Tools** | Ver estado del sistema, memoria JVM, hilos, subsistemas, trabajos programados, limpiar caché, ver logs y estadísticas del repositorio. |
| `http://<host>:8080/api-explorer/` | **API Explorer (Swagger)** | Probar todos los endpoints de la REST API v1 de Alfresco interactivamente. |
| `http://<host>:8080/share/page/console/admin-console/node-browser` | **Node Browser** (en Share → Herramientas de Admin) | Inspeccionar cualquier nodo en crudo: ver sus `properties`, `aspects`, `permissions` exactos y ejecutar consultas AFTS de diagnóstico. |
| `http://<host>:5601` | **OpenSearch Dashboards** | Inspeccionar índices de búsqueda y verificar si los documentos se están indexando correctamente. |

### 3.2 Administración de Usuarios y Grupos (Regla de Oro en este proyecto)

Tu proyecto ya implementa sincronización **Keycloak ↔ Alfresco** (ver [sincronizacion-keycloak-alfresco.md](./sincronizacion-keycloak-alfresco.md)). Por ello, sigue estas reglas operativas:

1. **Administra usuarios y grupos desde `/seguridad` en tu app (`apps/web`), NO manualmente en Alfresco**:
   - Al crear/editar/deshabilitar un usuario en `/seguridad`, `SeguridadService` sincroniza automáticamente `POST/PUT /people` en Alfresco.
   - Al crear/renombrar/eliminar un grupo en `/seguridad`, Keycloak guarda el atributo `alfrescoGroupId` (ej. `GROUP_GERENCIA_LEGAL`) y sincroniza `/groups` y sus membresías en Alfresco.
   - Si renombras un grupo en `/seguridad`, en Alfresco **no cambia su ID técnico** (`GROUP_GERENCIA_LEGAL`), solo su `displayName`, por lo que **ningún permiso de carpeta se rompe**.
2. **Baja de funcionarios**:
   - Nunca borres físicamente un usuario en Alfresco si creó documentos. Tu app ya aplica baja lógica (`enabled: false`) para preservar la auditoría (`cm:creator`, `cm:modifier`).
3. **Migración inicial de usuarios que ya existían en Alfresco**:
   - Usa `/seguridad` → **Usuarios** → **Importar de Alfresco** (`POST /api/v1/seguridad/alfresco/importar-usuarios`). Eso trae los usuarios y sus grupos organizacionales a Keycloak, excluyendo cuentas/grupos internos (`admin`, `guest`, `GROUP_EVERYONE`, `GROUP_site_*`, `GROUP_ALFRESCO_*`).
4. **Cuentas de sistema que NO debes tocar ni deshabilitar**:
   - `admin`: administrador principal del repositorio.
   - `System`: usuario interno del motor.
   - `guest`: cuenta de invitado.

### 3.3 Administración de Sitios (Sites)
Los **Sitios** son la unidad principal de organización colaborativa en Alfresco:
- **Visibilidad**:
  - **`PRIVATE`** *(recomendado para áreas internas)*: solo los miembros del sitio pueden verlo y entrar.
  - **`MODERATED`**: visible en el buscador de sitios, pero requiere aprobación del `SiteManager` para ingresar.
  - **`PUBLIC`**: cualquier usuario autenticado de Alfresco puede verlo (y unirse según política).
- **Convención de nombres**:
  - Al crear un sitio, el `shortName` (`id`) es **inmutable** (ej. `gerencia-legal`, `recursos-humanos`). El `title` sí se puede cambiar después.
  - Todo sitio tiene un contenedor `documentLibrary` cuyo `nodeId` es la carpeta raíz de documentos de ese sitio.
- **Cómo se ve en tu app**:
  - `GET /api/v1/alfresco/my-spaces` consulta `/people/{username}/sites` y obtiene el `documentLibraryId` de cada sitio al que pertenece el usuario (directamente o mediante un grupo miembro del sitio).

### 3.4 Reglas de Carpeta (Folder Rules)
Desde Alfresco Share → clic en una carpeta → **Gestionar reglas**, puedes automatizar acciones cuando un archivo entra, se actualiza o sale de una carpeta:
- Aplicar un **aspecto personalizado** automáticamente al subir un archivo en esa carpeta.
- Ejecutar OCR o transformar documentos automáticamente.
- Copiar, mover o enlazar archivos según tipo MIME o nombre.
- Ejecutar acciones personalizadas desplegadas por JAR (como `embed-metadata-action-1.0.0.jar` presente en tu `infrastructure/alfresco/alfresco/modules/jars/`).

### 3.5 Respaldos (Backup) y Mantenimiento Crítico

> [!IMPORTANT]
> **Regla crítica de Backup en Alfresco**: **PostgreSQL (`postgres-data`) y el ContentStore (`alf-repo-data`) SIEMPRE deben respaldarse de forma sincronizada.**
> Si restauras una base de datos más nueva que el `contentstore`, tendrás nodos que apuntan a binarios inexistentes (error de contenido faltante).

Orden correcto de respaldo en frío o snapshot:
1. Primero respalda el `alf-repo-data` (`contentstore`) y **después** haz el `pg_dump` de la base `alfresco` (o toma snapshots simultáneos del volumen tras pausar escrituras).
2. `opensearch-data` **no es fuente de verdad**: si se corrompe o se pierde, el `batch-indexer` puede reindexar todo desde PostgreSQL y Alfresco.
3. **Limpieza de espacio en disco**:
   - Los archivos eliminados primero van a la Papelera (`archive://SpacesStore`).
   - Tras vaciar la papelera, los binarios pasan a `contentstore.deleted` y Alfresco los purga tras el periodo de retención configurado (`system.content.orphanProtectDays`, por defecto 14 días).
4. **Checklist de endurecimiento para Producción**:
   - Cambiar contraseñas por defecto de `admin` en Alfresco, `postgres` y `activemq` (actualmente visibles en `docker-compose.yml`).
   - Colocar HTTPS (TLS) delante de Nginx y habilitar protección CSRF en Alfresco/Share para el dominio real.
   - No exponer `opensearch-dashboards` (`:5601`) ni `/alfresco/s/admin` a redes no administrativas.
   - Usar una cuenta de servicio dedicada (no `admin` directo, o con credenciales rotadas en secretos) y aplicar control de permisos por usuario en `apps/api`.

---

## 4. Sistema de Permisos y Seguridad en Alfresco

Este es uno de los puntos más importantes para administrar correctamente Alfresco.

### 4.1 ¿Qué es una Autoridad (`authorityId`)?
En Alfresco, los permisos se asignan a **autoridades**, que pueden ser:
1. **Un usuario**: su `username` exacto (ej. `juan.perez`).
2. **Un grupo organizacional**: siempre comienza con `GROUP_` (ej. `GROUP_GERENCIA_LEGAL`).
3. **Un subgrupo**: un grupo dentro de otro grupo. Si `juan.perez` pertenece a `GROUP_CONTRATOS` y este es subgrupo de `GROUP_GERENCIA_LEGAL`, Juan hereda todos los permisos de `GROUP_GERENCIA_LEGAL`.
4. **Grupos especiales de sistema**:
   - `GROUP_EVERYONE`: todos los usuarios autenticados de Alfresco.
   - `GROUP_ALFRESCO_ADMINISTRATORS`: administradores totales (ignoran restricciones de permisos).
   - `GROUP_site_<siteId>_SiteManager` / `SiteCollaborator` / `SiteContributor` / `SiteConsumer`: grupos internos que Alfresco crea automáticamente por cada sitio.

### 4.2 Los dos niveles de permisos en Alfresco

Alfresco maneja **dos conjuntos de roles**: roles a nivel de **Sitio** y roles a nivel de **Carpeta / Archivo (Nodo)**.

#### A. Roles de Sitio (Site Roles)
Se asignan a usuarios o grupos cuando se agregan como miembros de un Sitio:

| Rol de Sitio | Ver / Descargar | Subir nuevos archivos / Crear carpetas | Editar archivos propios | Editar archivos de otros | Eliminar archivos de otros | Administrar miembros y permisos del Sitio |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **`SiteConsumer`** | Sí | No | No | No | No | No |
| **`SiteContributor`** | Sí | Sí | Sí | No | No | No |
| **`SiteCollaborator`** | Sí | Sí | Sí | Sí | No* | No |
| **`SiteManager`** | Sí | Sí | Sí | Sí | Sí | Sí |

*\*`SiteCollaborator` puede editar y versionar archivos ajenos, pero por defecto solo el creador (`OWNER`) o un `SiteManager` puede eliminarlos.*

#### B. Roles de Carpeta / Nodo (Repository Permissions / ACL)
Se asignan directamente sobre una carpeta o documento específico (tanto dentro como fuera de sitios):

| Rol de Nodo | Permisos efectivos | Caso de uso típico |
| --- | --- | --- |
| **`Consumer`** | Solo lectura y descarga (`Read`). | Consulta de documentos publicados o archivo histórico. |
| **`Editor`** | Leer y modificar contenido/metadatos existentes, **sin crear hijos nuevos**. | Revisor que solo actualiza fichas/documentos ya existentes. |
| **`Contributor`** | Leer + crear nuevos archivos/carpetas (`CreateChildren`). Solo edita/borra lo que él creó. | Buzón de carga / mesa de partes donde suben documentos sin alterar los de otros. |
| **`Collaborator`** | `Contributor` + `Editor`: lee, sube y edita cualquier archivo de la carpeta (no borra ajenos ni cambia permisos). | Equipo operativo trabajando en expedientes compartidos. |
| **`Coordinator`** | **Control total** sobre el nodo y sus hijos: lee, sube, edita, elimina cualquier archivo y **modifica permisos**. | Jefatura de área o responsable de expediente. |

> **Nota sobre `OWNER` (Propietario)**: Quien crea un nodo es su propietario (`cm:owner`). Por defecto el propietario tiene amplios permisos sobre su propio documento (editar/eliminar), salvo que el rol o una denegación explícita lo limite.

### 4.3 Herencia de permisos y precedencia (`ALLOWED` vs `DENIED`)

Cada carpeta y documento tiene un campo booleano: **`isInheritanceEnabled`**.

1. **Con herencia ACTIVADA (`isInheritanceEnabled: true`, valor por defecto)**:
   - El nodo recibe todos los permisos de su carpeta padre (`inherited`) **sumados** a los permisos agregados localmente (`locallySet`).
   - En un Sitio, la carpeta `documentLibrary` hereda automáticamente los 4 grupos internos del sitio (`GROUP_site_<id>_SiteManager`, etc.).
2. **Con herencia DESACTIVADA (`isInheritanceEnabled: false`, "Romper herencia")**:
   - El nodo deja de heredar permisos del padre. **Solo** aplican los permisos definidos en `locallySet` (y los administradores `GROUP_ALFRESCO_ADMINISTRATORS`).
   - **Caso de uso clásico**: dentro del sitio `gerencia-legal` (donde entra toda la gerencia), creas la subcarpeta `Confidencial - Directorio`, **rompes la herencia** y solo das `Coordinator` a `GROUP_DIRECTORIO` y `GROUP_GERENCIA_LEGAL_JEFATURA`. El resto de la gerencia ya no puede ver esa subcarpeta.
3. **Regla de precedencia**:
   - Si un usuario pertenece a dos grupos y uno tiene `Consumer` y otro `Collaborator`, en Alfresco **gana el permiso más amplio** (unión de `ALLOWED`).
   - Sin embargo, un **`DENIED` explícito** (o quitar al grupo rompiendo herencia) **siempre vence a `ALLOWED`**.
   - **Buena práctica**: en lugar de abusar de `DENIED` (difícil de depurar), diseña tu árbol de carpetas rompiendo herencia cuando una subcarpeta sea más restringida que su padre.

### 4.4 Buena práctica obligatoria: Permisos por GRUPOS, nunca por personas

```text
❌ MAL: asignar permisos directos a juan.perez, maria.lopez, carlos.ruiz en 40 carpetas.
        (Cuando Juan cambia de área, hay que buscar 40 carpetas una por una).

✅ BIEN:
   Usuario (juan.perez)
      └── pertenece a Grupo (GROUP_GERENCIA_LEGAL)   ← gestionado en /seguridad (Keycloak)
             └── tiene Rol (SiteCollaborator) en Sitio "gerencia-legal"
                 y Rol (Coordinator) en Carpeta "Contratos"
```

Cuando `juan.perez` cambia de área en `/seguridad`:
1. Lo quitas de `Gerencia Legal` y lo agregas a `Auditoría`.
2. Automáticamente pierde acceso a las carpetas de Legal y gana acceso a las de Auditoría **sin tocar una sola carpeta en Alfresco**.

### 4.5 Cómo evalúa permisos tu backend actualmente (`AlfrescoService`)

En `apps/api/src/integrations/alfresco/alfresco.service.ts` (`checkUserFolderPermissions`), tu API evalúa si un usuario puede cargar documentos en una carpeta siguiendo este orden:

1. Obtiene el nodo con `include=path,properties,permissions,allowableOperations`.
2. Verifica si es una carpeta (`isFolder === true`).
3. Obtiene los grupos del usuario (`GET /people/{username}/groups`) y su rol en el sitio (`GET /people/{username}/sites/{siteId}`).
4. Si el usuario es `admin` o pertenece a `GROUP_ALFRESCO_ADMINISTRATORS` → **Permitido**.
5. Reúne las entradas de `locallySet` y (si `isInheritanceEnabled !== false`) las de `inherited` que coincidan con `[username, 'GROUP_EVERYONE', ...userGroups]`.
6. Si existe algún `DENIED` sobre un permiso de escritura (`WRITE_PERMISSIONS`) → **Denegado**.
7. Si existe algún `ALLOWED` sobre un permiso de escritura (`Coordinator`, `Collaborator`, `Contributor`, `SiteManager`, `SiteCollaborator`, `SiteContributor`, `All`, `Write`, `CreateChildren`) → **Permitido**.
8. Si no hubo entrada directa pero tiene rol de sitio en `WRITE_SITE_ROLES` (`SiteManager`, `SiteCollaborator`, `SiteContributor`) → **Permitido**; si es `SiteConsumer` → **Denegado**.
9. En cualquier otro caso → **Denegado**.

---

## 5. Cómo gestionar permisos paso a paso (Share UI y REST API)

### 5.1 Desde Alfresco Share (Interfaz Web)

#### Escenario 1: Crear un Sitio para un área y asignar un Grupo de Keycloak
1. Entra a `http://<host>:8080/share/` con `admin` (o un administrador).
2. Menú superior **Sitios** → **Crear sitio**:
   - **Nombre**: `Gerencia Legal`
   - **Nombre de URL (ID)**: `gerencia-legal`
   - **Visibilidad**: `Privado`
3. Entra al sitio → ícono de engranaje (arriba a la derecha) → **Miembros del sitio** → pestaña **Grupos** → **Agregar grupos**.
4. Busca `GROUP_GERENCIA_LEGAL` (creado desde `/seguridad`), selecciona el rol (ej. **`Collaborator`** o **`Contributor`**) y haz clic en **Agregar**.
5. Si quieres que otra área (ej. `GROUP_AUDITORIA`) solo pueda consultar documentos del sitio, agrégala con rol **`Consumer`**.

#### Escenario 2: Dar permisos especiales o restringir una subcarpeta (Confidencialidad)
1. Dentro de la **Biblioteca de documentos** del sitio, ubica la carpeta (ej. `Contratos Reservados`).
2. Pasa el mouse sobre la carpeta → **Más** → **Gestionar permisos**.
3. Si la carpeta debe ser visible **solo** para un subconjunto de personas:
   - Haz clic en **Heredar permisos** para **desactivar la herencia** (confirmar que deseas romper herencia).
   - **Muy importante**: verifica que `GROUP_ALFRESCO_ADMINISTRATORS` o el grupo jefe (`GROUP_GERENCIA_LEGAL_JEFATURA`) quede con rol **Coordinador** (`Coordinator`).
4. Haz clic en **Agregar usuario/grupo**, busca el grupo (ej. `GROUP_CONTRATOS`), elige el rol (`Collaborator`, `Consumer`, etc.) y guarda.

---

### 5.2 Desde la REST API v1 de Alfresco (`curl` / Integración programática)

Puedes automatizar toda la asignación de permisos desde tu backend NestJS (por ejemplo, al crear un área o expediente):

```bash
export ALF_URL="http://localhost:8080/alfresco/api/-default-/public/alfresco/versions/1"
export ALF_AUTH="admin:admin"
```

#### 1. Crear un Sitio
```bash
curl -s -u "$ALF_AUTH" -X POST "$ALF_URL/sites" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "gerencia-legal",
    "title": "Gerencia Legal",
    "description": "Espacio documental de la Gerencia Legal",
    "visibility": "PRIVATE"
  }'
```

#### 2. Agregar un Grupo a un Sitio con un rol
```bash
curl -s -u "$ALF_AUTH" -X POST "$ALF_URL/sites/gerencia-legal/group-members" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "GROUP_GERENCIA_LEGAL",
    "role": "SiteCollaborator"
  }'
```

#### 3. Cambiar el rol de un Grupo en un Sitio
```bash
curl -s -u "$ALF_AUTH" -X PUT "$ALF_URL/sites/gerencia-legal/group-members/GROUP_GERENCIA_LEGAL" \
  -H "Content-Type: application/json" \
  -d '{
    "role": "SiteConsumer"
  }'
```

#### 4. Consultar los permisos actuales de una carpeta o documento
```bash
curl -s -u "$ALF_AUTH" \
  "$ALF_URL/nodes/<NODE_ID>?include=permissions,allowableOperations"
```

#### 5. Asignar permisos a una carpeta (manteniendo herencia)
```bash
curl -s -u "$ALF_AUTH" -X PUT "$ALF_URL/nodes/<FOLDER_NODE_ID>?include=permissions" \
  -H "Content-Type: application/json" \
  -d '{
    "permissions": {
      "isInheritanceEnabled": true,
      "locallySet": [
        {
          "authorityId": "GROUP_AUDITORIA",
          "name": "Consumer",
          "accessStatus": "ALLOWED"
        }
      ]
    }
  }'
```

#### 6. Restringir una carpeta confidencial (rompiendo herencia)
> [!WARNING]
> En `PUT /nodes/{nodeId}`, el arreglo `locallySet` **reemplaza** los permisos locales anteriores del nodo (no hace append). Siempre lee primero los permisos locales existentes si no quieres borrar entradas previas.

```bash
curl -s -u "$ALF_AUTH" -X PUT "$ALF_URL/nodes/<FOLDER_NODE_ID>?include=permissions" \
  -H "Content-Type: application/json" \
  -d '{
    "permissions": {
      "isInheritanceEnabled": false,
      "locallySet": [
        {
          "authorityId": "GROUP_GERENCIA_LEGAL_JEFATURA",
          "name": "Coordinator",
          "accessStatus": "ALLOWED"
        },
        {
          "authorityId": "GROUP_CONTRATOS",
          "name": "Collaborator",
          "accessStatus": "ALLOWED"
        }
      ]
    }
  }'
```

---

## 6. Integración con tus modelos de negocio

Existen **tres patrones** para integrar modelos de negocio con Alfresco. Entender las diferencias te evitará reescribir arquitectura más adelante:

| Patrón | Dónde viven los datos de negocio | Dónde viven los archivos | Cuándo usarlo |
| --- | --- | --- | --- |
| **1. Híbrido (BD de Negocio + Alfresco)** *(lo que tienes hoy)* | PostgreSQL (`registro_documental`): entidades `Expediente`, `Documento`, relaciones, flujos, reportes SQL. | Alfresco: binarios, carpetas, versiones, OCR, permisos de nodos. | **Ideal para aplicaciones de negocio complejas** con múltiples entidades, tablas relacionales, validaciones estrictas, reportes y UI propia (como `apps/web`). |
| **2. Híbrido Enriquecido (BD + Aspectos/Metadatos en Alfresco)** *(evolución recomendada)* | PostgreSQL es el maestro transaccional, **y además** replicas los metadatos clave de búsqueda en un **Aspecto personalizado** de Alfresco. | Alfresco guarda binarios + copia sincronizada de metadatos de negocio (`ende:codigo`, `ende:area`, `ende:confidencialidad`, `ende:tipoDocumental`). | Cuando necesitas **búsqueda unificada** (contenido OCR del PDF + filtros de negocio en una sola consulta AFTS) y que quien entre a Alfresco Share/ACA vea también la ficha del documento. |
| **3. Solo Alfresco (Alfresco-first)** | Todo vive en Tipos/Aspectos de Alfresco (sin BD propia). | Alfresco. | Solo para repositorios simples sin lógica transaccional compleja ni reportes relacionales avanzados. |

### Cómo funciona el patrón Híbrido en tu proyecto hoy

Observa cómo tus dos entidades principales en `apps/api` se vinculan con Alfresco:

1. **`Expediente`** (`apps/api/src/modules/expedientes/entities/expediente.entity.ts`):
   - **En PostgreSQL**: `id`, `codigo` (único), `titulo`, `descripcion`, `estado` (`BORRADOR | EN_TRAMITE | ARCHIVADO | CERRADO`), `creado_por`, `actualizado_por`.
   - **Vínculo con Alfresco**:
     - `alfresco_folder_id`: UUID de la carpeta creada en Alfresco (`cm:folder`).
     - `alfresco_path`: ruta legible (ej. `/Company Home/Expedientes/2026/EXP-2026-001`).
   - **Flujo de creación (`ExpedientesService.create`)**:
     1. Valida unicidad de `codigo` en PostgreSQL.
     2. Crea la carpeta en Alfresco (`createFolder`).
     3. Guarda el registro en PostgreSQL con `alfrescoFolderId`.
     4. **Patrón de compensación**: si falla el `save()` en PostgreSQL, llama a `cleanupAlfrescoFolder(folder.id)` para borrar la carpeta huérfana en Alfresco.

2. **`Documento`** (`apps/api/src/modules/documentos/entities/documento.entity.ts`):
   - **En PostgreSQL**: `id`, `expediente_id` (FK opcional), `codigo`, `titulo`, `descripcion`, `tipo_documental`, `area`, `confidencialidad` (`PUBLICA | INTERNA | CONFIDENCIAL | RESERVADA`), `nombre_archivo`, `mime_type`, `tamano_bytes`, `estado` (`ACTIVO | ARCHIVADO | ANULADO`).
   - **Vínculo con Alfresco**:
     - `alfresco_node_id`: UUID del archivo en Alfresco (`cm:content`).
     - `alfresco_path`: ruta completa en el repositorio.
     - `version_label`: última versión (`1.0`, `1.1`, `2.0`).
   - **Flujo de creación (`DocumentosService.create`)**:
     1. Determina carpeta destino: si viene `expedienteId` usa `expediente.alfrescoFolderId`; si viene `parentFolderId` verifica `checkUserFolderPermissions()`; si no, usa `Documentos/<año>`.
     2. Sube el archivo binario a Alfresco (`uploadDocument`).
     3. Guarda la ficha en PostgreSQL con `alfrescoNodeId`.
     4. **Compensación**: si falla PostgreSQL, elimina el nodo en Alfresco (`cleanupAlfrescoNode`).
   - **Cruces híbridos (`listByFolder`)**:
     - Lista los archivos reales de una carpeta de Alfresco (`listChildren`) y los cruza en memoria con la tabla `documentos` usando `alfrescoNodeId`, devolviendo `hasFicha: true | false`. Esto permite convivir con archivos subidos directamente desde Alfresco Share/ACA.

---

## 7. Modelos de Contenido Personalizados (Custom Content Models) en Alfresco

Si quieres que Alfresco **entienda tus modelos de negocio** (por ejemplo, para buscar por `area`, `tipoDocumental`, `confidencialidad`, `codigo`, `expedienteId` junto al texto OCR, o ver esos campos en Alfresco Share/ACA), debes crear un **Custom Content Model**.

### 7.1 ¿Tipo personalizado o Aspecto personalizado?

- **Prefiere Aspectos (`aspect`)** sobre Tipos (`type`) en el 90% de los casos:
  - Un nodo puede tener **muchos aspectos** (ej. un contrato puede tener `ende:fichaDocumental` + `ende:datosContrato` + `ende:firmadoDigitalmente`).
  - Puedes agregar el aspecto a archivos que **ya existían** en Alfresco sin recrearlos ni cambiar su `cm:content`.
- Usa un **Tipo (`type`)** (heredando de `cm:content` o `cm:folder`) solo cuando una entidad tiene un ciclo de vida o naturaleza estrictamente exclusiva (ej. `ende:expediente` heredando de `cm:folder`).

### 7.2 Ejemplo de Modelo XML adaptado a tu negocio (`endeModel.xml`)

```xml
<?xml version="1.0" encoding="UTF-8"?>
<model name="ende:modeloDocumental" xmlns="http://www.alfresco.org/model/dictionary/1.0">
  <description>Modelo de metadatos de negocio - Registro Documental</description>
  <author>Equipo de Arquitectura</author>
  <version>1.0</version>

  <imports>
    <import uri="http://www.alfresco.org/model/dictionary/1.0" prefix="d" />
    <import uri="http://www.alfresco.org/model/content/1.0" prefix="cm" />
  </imports>

  <namespaces>
    <namespace uri="http://www.endeandina.bo/model/documental/1.0" prefix="ende" />
  </namespaces>

  <constraints>
    <constraint name="ende:confidencialidadLista" type="LIST">
      <parameter name="allowedValues">
        <list>
          <value>PUBLICA</value>
          <value>INTERNA</value>
          <value>CONFIDENCIAL</value>
          <value>RESERVADA</value>
        </list>
      </parameter>
    </constraint>
    <constraint name="ende:estadoDocumentoLista" type="LIST">
      <parameter name="allowedValues">
        <list>
          <value>ACTIVO</value>
          <value>ARCHIVADO</value>
          <value>ANULADO</value>
        </list>
      </parameter>
    </constraint>
  </constraints>

  <aspects>
    <!-- Aspecto para archivos vinculados a la tabla documentos -->
    <aspect name="ende:fichaDocumental">
      <title>Ficha Documental</title>
      <properties>
        <property name="ende:documentoId">
          <title>ID Documento (App)</title>
          <type>d:text</type>
          <index enabled="true">
            <tokenised>false</tokenised>
          </index>
        </property>
        <property name="ende:expedienteId">
          <title>ID Expediente (App)</title>
          <type>d:text</type>
          <index enabled="true">
            <tokenised>false</tokenised>
          </index>
        </property>
        <property name="ende:codigo">
          <title>Código Documental</title>
          <type>d:text</type>
          <index enabled="true">
            <tokenised>false</tokenised>
          </index>
        </property>
        <property name="ende:tipoDocumental">
          <title>Tipo Documental</title>
          <type>d:text</type>
          <index enabled="true" />
        </property>
        <property name="ende:area">
          <title>Área / Gerencia</title>
          <type>d:text</type>
          <index enabled="true" />
        </property>
        <property name="ende:confidencialidad">
          <title>Confidencialidad</title>
          <type>d:text</type>
          <default>INTERNA</default>
          <constraints>
            <constraint ref="ende:confidencialidadLista" />
          </constraints>
        </property>
        <property name="ende:estado">
          <title>Estado</title>
          <type>d:text</type>
          <default>ACTIVO</default>
          <constraints>
            <constraint ref="ende:estadoDocumentoLista" />
          </constraints>
        </property>
        <property name="ende:creadoPorApp">
          <title>Registrado por (Usuario Real)</title>
          <type>d:text</type>
        </property>
      </properties>
    </aspect>

    <!-- Aspecto para carpetas vinculadas a la tabla expedientes -->
    <aspect name="ende:fichaExpediente">
      <title>Ficha de Expediente</title>
      <properties>
        <property name="ende:expId">
          <title>ID Expediente (App)</title>
          <type>d:text</type>
          <index enabled="true">
            <tokenised>false</tokenised>
          </index>
        </property>
        <property name="ende:expCodigo">
          <title>Código de Expediente</title>
          <type>d:text</type>
          <index enabled="true">
            <tokenised>false</tokenised>
          </index>
        </property>
        <property name="ende:expEstado">
          <title>Estado de Expediente</title>
          <type>d:text</type>
        </property>
      </properties>
    </aspect>
  </aspects>
</model>
```

> **Tip sobre `<tokenised>false</tokenised>`**: úsalo en códigos exactos (`EXP-2026-001`) y UUIDs para que OpenSearch permita coincidencias exactas y ordenamiento sin partir el texto por guiones.

### 7.3 Cómo desplegar un Custom Content Model en tu Alfresco

Tienes **2 formas**:

1. **Opción rápida (sin reiniciar ni compilar): Model Manager en Alfresco Share**
   - Entra a `/share/` → **Herramientas de administración** → **Gestor de modelos** (*Model Manager*).
   - Crea el modelo (`ende`), define aspectos, propiedades, listas de valores y diseño de formularios visuales para Share.
   - Haz clic en **Activar**. Al instante estará disponible en la REST API v1 y en Share.
   - También puedes **Exportar** el modelo como `.zip` para respaldarlo en Git.

2. **Opción profesional/GitOps (reproducible en CI/CD): Módulo JAR**
   - Empaquetas el XML del modelo + contexto Spring (`bootstrap-context.xml`) en un `.jar`.
   - Lo colocas en `infrastructure/alfresco/alfresco/modules/jars/`.
   - Reconstruyes la imagen (`docker compose build alfresco`) y Alfresco lo registra automáticamente al arrancar.

### 7.4 Cómo enviar y consultar propiedades del modelo desde `apps/api`

Tu `AlfrescoService.uploadDocument()` y `updateNode()` ya soportan `properties`! Solo necesitas incluir `aspectNames` (al actualizar nodo o en la creación) y pasar las propiedades con su prefijo:

```ts
// Ejemplo en DocumentosService tras subir o al actualizar metadatos:
await this.alfrescoService.updateNode(uploadedNode.id, {
  title: dto.titulo.trim(),
  description: dto.descripcion?.trim(),
  // Nota: agregar soporte a `aspectNames` en UpdateNodeParams si deseas declararlo explícitamente
  properties: {
    'ende:documentoId': savedDocumento.id,
    'ende:expedienteId': savedDocumento.expedienteId,
    'ende:codigo': savedDocumento.codigo,
    'ende:tipoDocumental': savedDocumento.tipoDocumental,
    'ende:area': savedDocumento.area,
    'ende:confidencialidad': savedDocumento.confidencialidad,
    'ende:estado': savedDocumento.estado,
    'ende:creadoPorApp': user.username,
  },
});
```

*(En Alfresco Core API v1, si asignas propiedades de un aspecto registrado, Alfresco agrega el aspecto automáticamente, o puedes enviar `"aspectNames": ["cm:titled", "ende:fichaDocumental"]` en el body de `POST /nodes/{id}/children` o `PUT /nodes/{id}`).*

Y luego puedes hacer búsquedas combinadas (metadatos + contenido OCR del archivo) con **AFTS**:

```text
ASPECT:'ende:fichaDocumental' AND @ende\:area:'Gerencia Legal' AND @ende\:confidencialidad:'CONFIDENCIAL' AND TEXT:'adenda'
```

---

## 8. Cómo diseñar e insertar un nuevo modelo de negocio paso a paso

Supongamos que quieres agregar un nuevo módulo de negocio (por ejemplo: **Contratos**, **Resoluciones**, **Actas de Directorio** o **Licitaciones**) integrado con Alfresco. Sigue este plan de 6 pasos:

### Paso 1: Define la taxonomía en Alfresco (Sitios y Carpetas)
Define dónde vivirán físicamente los archivos:
- **¿Quiénes son los dueños del proceso?** → Crea un **Sitio** por gerencia o gran dominio (ej. `gerencia-legal`, `contrataciones`).
- **¿Cuál es la unidad agrupadora?** → Crea una carpeta por entidad contenedora (ej. `Contratos/2026/CONT-2026-045/`).
- **¿Qué carpetas tienen confidencialidad especial?** → Define de antemano si alguna subcarpeta (ej. `Anexos Reservados`) debe romper herencia de permisos.

### Paso 2: Define la matriz de permisos (Keycloak + Alfresco)
Separa claramente **qué controla Keycloak** y **qué controla Alfresco**:

| Capa | Responsabilidad | Ejemplo |
| --- | --- | --- |
| **Roles de Keycloak** | **Qué pantallas y acciones de la aplicación** puede usar el usuario. | `registro_admin`, `registro_operador`, `registro_consulta`, `contratos_aprobador`. |
| **Grupos (Keycloak → Alfresco)** | **A qué área/unidad pertenece** el usuario (`GROUP_*`). | `GROUP_GERENCIA_LEGAL`, `GROUP_CONTRATACIONES`, `GROUP_AUDITORIA`. |
| **Sitios y ACL en Alfresco** | **Sobre qué carpetas y documentos específicos** puede leer, subir, editar o borrar. | `GROUP_CONTRATACIONES` = `SiteCollaborator` en sitio `contrataciones`; `GROUP_AUDITORIA` = `SiteConsumer`. |

### Paso 3: Diseña tu entidad en PostgreSQL (`apps/api`)
Toda entidad que se mapee a una **carpeta** de Alfresco debe incluir:
- `alfrescoFolderId` (`VARCHAR(128) UNIQUE NULL`)
- `alfrescoPath` (`VARCHAR(500) NULL`)

Toda entidad que se mapee a un **archivo** de Alfresco debe incluir:
- `alfrescoNodeId` (`VARCHAR(128) UNIQUE NOT NULL`)
- `alfrescoPath` (`VARCHAR(500) NULL`)
- `nombreArchivo`, `mimeType`, `tamanoBytes`, `versionLabel`
- Campos de auditoría (`creadoPor`, `actualizadoPor`, `createdAt`, `updatedAt`)

### Paso 4: Implementa el flujo transaccional con compensación
Como Alfresco y PostgreSQL son dos sistemas separados, no existe transacción ACID distribuida entre ellos. Aplica siempre:
1. **Validar primero** (unicidad en PostgreSQL + permisos del usuario en Alfresco).
2. **Escribir en Alfresco** (crear carpeta / subir binario).
3. **Guardar en PostgreSQL** dentro de un `try/catch`.
4. **Compensar si falla PostgreSQL**: borrar el nodo recién creado en Alfresco (`permanent: true`).
5. **Al eliminar**: borrar en Alfresco (o papelera) y si Alfresco responde `404`, no bloquear la limpieza en PostgreSQL (manejo idempotente).

### Paso 5: Protege TODAS las operaciones con verificación de permisos del usuario
Nunca asumas que porque el usuario tiene JWT válido puede acceder a cualquier `nodeId` o `documentoId`. Antes de leer, descargar, editar, subir versión o borrar:
- Verifica el **rol de Keycloak** (`@Roles(...)`).
- Verifica el **permiso efectivo del usuario en Alfresco** sobre la carpeta/nodo (lectura para `download`/`listByFolder`, escritura para `create`/`update`/`uploadNewVersion`, coordinación o rol admin para `remove`).
- Verifica reglas de negocio propias (ej. `estado !== 'CERRADO'` o nivel de `confidencialidad`).

### Paso 6: (Opcional recomendado) Sincroniza metadatos al Aspecto de Alfresco
Si deseas búsqueda full-text + metadatos en Alfresco y visibilidad en Share/ACA:
- Define el aspecto en Alfresco (`ende:contrato`, `ende:fichaDocumental`, etc.).
- Envía las propiedades al crear y actualizar el registro desde tu servicio NestJS.
- Recuerda guardar el usuario real (`ende:creadoPorApp`) ya que, al conectarse por cuenta de servicio (`admin`), `cm:creator` en Alfresco aparecerá como la cuenta de servicio.

---

## 9. Brechas de seguridad actuales y recomendaciones clave

Al revisar el código actual de `apps/api`, hay **4 puntos técnicos muy importantes** que debes tener presentes antes de pasar a producción con permisos estrictos:

1. **Cuenta de servicio (`admin`) vs Identidad del usuario en operaciones de Alfresco**:
   - Actualmente `AlfrescoService` usa **Basic Auth con `ALFRESCO_USERNAME`** (`admin` por defecto) para todas las llamadas a Alfresco.
   - Esto implica que **Alfresco no bloquea automáticamente** a un usuario si tu API no lo valida antes.
   - Hoy `DocumentosService.create()` sí llama a `checkUserFolderPermissions()` cuando se envía `parentFolderId`, **pero**:
     - `DocumentosService.download()`, `listByFolder()`, `update()`, `uploadNewVersion()`, `remove()`, `findAll()` y `ExpedientesService` aún no verifican permisos de lectura/escritura del usuario en Alfresco ni filtran por `confidencialidad` o pertenencia a carpeta/sitio.
     - `AlfrescoController` expone endpoints genéricos (`/alfresco/nodes/:nodeId`, `/alfresco/documents/:nodeId/content`, `/alfresco/folders`, `/alfresco/search`, `DELETE /alfresco/nodes/:nodeId`) protegidos solo por JWT (`@Protected()`), sin validar si ese usuario tiene permiso sobre el `nodeId` específico.
   - **Recomendación**:
     - Extiende `checkUserFolderPermissions()` para validar también **lectura** (`canRead`), **edición** (`canEdit`) y **eliminación** (`canDelete`) usando los grupos y ACL del nodo.
     - Restringe los endpoints administrativos/directos de `AlfrescoController` a roles administrativos o aplica la validación de permisos por `user.username` en todos ellos.
     - Aplica filtros de `area` / `confidencialidad` / sitios permitidos en `DocumentosService.findAll()` y `ExpedientesService.findAll()`.

2. **Autoría real en Alfresco (`cm:creator`)**:
   - Como el API sube documentos autenticándose como `admin`, en Alfresco `cm:creator` queda registrado como `admin`, mientras que el usuario real queda en PostgreSQL (`creado_por`).
   - **Solución**: guarda el usuario real en una propiedad personalizada de Alfresco (ej. `ende:creadoPorApp`) o en `cm:author` (`properties: { 'cm:author': user.username }`) para tener trazabilidad también dentro de Alfresco Share/ACA.

3. **Evaluación de subgrupos anidados**:
   - En Alfresco, `GET /people/{personId}/groups` devuelve los grupos a los que el usuario pertenece (incluyendo jerarquías según la versión/parámetros). Verifica siempre con `/api-explorer/` o Node Browser cuando uses grupos con 2+ niveles de profundidad.

4. **Asignación programática de permisos desde `apps/api`**:
   - Actualmente `AlfrescoService` **consulta** permisos (`checkUserFolderPermissions`), pero aún no tiene métodos para **escribir** permisos (`setNodePermissions`, `addSiteGroupMember`, `createSite`).
   - Si deseas que al crear un `Expediente` o una carpeta `CONFIDENCIAL` desde tu app se apliquen permisos automáticamente en Alfresco, el siguiente paso natural es agregar esos 3 métodos en `apps/api/src/integrations/alfresco/alfresco.service.ts` usando los endpoints documentados en la sección 5.2.

---

## 10. Chuleta rápida de endpoints REST de Alfresco

Base Core API v1: `http://<host>:8080/alfresco/api/-default-/public/alfresco/versions/1`  
Base Search API v1: `http://<host>:8080/alfresco/api/-default-/public/search/versions/1`

| Objetivo | Método y Endpoint |
| --- | --- |
| Verificar salud (Readiness) | `GET /probes/-ready-` |
| Obtener metadatos + permisos de un nodo | `GET /nodes/{nodeId}?include=path,properties,permissions,allowableOperations` |
| Listar hijos de una carpeta | `GET /nodes/{folderId}/children?include=path,properties` |
| Crear carpeta | `POST /nodes/{parentId}/children` (`nodeType: "cm:folder"`) |
| Subir documento (multipart) | `POST /nodes/{parentId}/children` (`filedata`, `nodeType: "cm:content"`) |
| Actualizar propiedades / aspectos / permisos | `PUT /nodes/{nodeId}` |
| Descargar contenido binario | `GET /nodes/{nodeId}/content?attachment=true` |
| Subir nueva versión | `PUT /nodes/{nodeId}/content?majorVersion=true&comment=...` |
| Ver historial de versiones | `GET /nodes/{nodeId}/versions` |
| Enviar a papelera / Eliminar permanente | `DELETE /nodes/{nodeId}?permanent=false\|true` |
| Listar / Crear / Editar usuarios | `GET /people`, `POST /people`, `PUT /people/{personId}` |
| Listar grupos de un usuario | `GET /people/{personId}/groups` |
| Listar / Crear / Editar / Borrar grupos | `GET /groups`, `POST /groups`, `PUT /groups/{groupId}`, `DELETE /groups/{groupId}` |
| Agregar / Quitar miembro de grupo | `POST /groups/{groupId}/members`, `DELETE /groups/{groupId}/members/{memberId}` |
| Sitios de un usuario | `GET /people/{personId}/sites` |
| Biblioteca de documentos de un sitio | `GET /sites/{siteId}/containers/documentLibrary` |
| Agregar grupo a un sitio con rol | `POST /sites/{siteId}/group-members` |
| Agregar usuario a un sitio con rol | `POST /sites/{siteId}/members` |
| Búsqueda AFTS (Full-Text + Metadatos) | `POST {SEARCH_API}/search` |
