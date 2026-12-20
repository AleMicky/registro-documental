# Plan de Implementación — Suite de Administración (Repositorio, Seguridad y Auditoría)

Este plan detalla la arquitectura, fases de implementación, configuración, despliegue y verificación de los módulos administrativos de **ENDE | Registro Documental** integrados con **Keycloak**, **PostgreSQL** y **Alfresco Content Services** en modo repositorio.

---

## 1. Alcance y Arquitectura General

La suite de **Administración** está restringida a cuentas con rol administrador (`SEGURIDAD_ADMIN_ROLES`, por defecto `registro_admin`) tanto en el backend (`KeycloakJwtGuard` + `SeguridadAdminGuard`) como en el frontend (`canManageSecurity` en `AppSidebar`, `DashboardPage` y páginas administrativas).

```text
                       ┌─────────────────────────────────────────────┐
                       │         apps/web (Menú Administración)      │
                       │  /repositorio  ·  /seguridad  ·  /auditoria │
                       └──────────────────────┬──────────────────────┘
                                              │ JWT Bearer (Keycloak)
                                              ▼
                       ┌─────────────────────────────────────────────┐
                       │         apps/api (NestJS + Guards)          │
                       │  RepositorioModule · SeguridadModule        │
                       │  AuditoriaModule   · DashboardModule        │
                       │  DocumentosModule  · ExpedientesModule      │
                       └───────┬──────────────────────┬──────────────┘
                               │                      │
         ┌─────────────────────┤                      ├─────────────────────┐
         ▼                     ▼                      ▼                     ▼
┌─────────────────┐   ┌─────────────────┐   ┌──────────────────┐   ┌──────────────────┐
│    Keycloak     │   │    Alfresco     │   │  PostgreSQL App  │   │   OpenSearch     │
│ Usuarios, Roles │   │ Sitios, Carpetas│   │ Expedientes,     │   │ Búsqueda Global  │
│ y Grupos        │   │ ACL, Papelera   │   │ Documentos,      │   │ Full-Text / OCR  │
│                 │   │ y Binarios      │   │ auditoria_logs   │   │                  │
└─────────────────┘   └─────────────────┘   └──────────────────┘   └──────────────────┘
```

### Componentes incluidos en el alcance
1. **Repositorio (`/repositorio`)**: Sitios y Miembros, Carpetas y Permisos ACL, Papelera de Alfresco.
2. **Seguridad (`/seguridad`)**: Usuarios, Importación desde Alfresco, Roles y Grupos sincronizados Keycloak ↔ Alfresco.
3. **Auditoría (`/auditoria`)**: Bitácora institucional filtrable de eventos críticos.
4. **Privilegios del Administrador en toda la app**: visibilidad global (incluyendo `RESERVADA`), métricas completas y excepciones sobre estados cerrados/archivados/anulados.

---

## 2. Fase 0 — Prerrequisitos de Infraestructura y Base de Datos

| Paso | Actividad | Comando / Referencia | Responsable |
| --- | --- | --- | --- |
| 0.1 | Levantar PostgreSQL de la aplicación (`:5434`) | `docker compose up -d` | Infra / DevOps |
| 0.2 | Levantar stack de Alfresco (`:8080`) con variables seguras (`.env` basado en `.env.example`) | `cd infrastructure/alfresco && docker compose up -d` | Infra / DevOps |
| 0.3 | Verificar Keycloak y cuenta de servicio Admin API | Ver [keycloak.md](../deployment/keycloak.md) | Seguridad / TI |
| 0.4 | Configurar variables en `apps/api/.env` (`ALFRESCO_*`, `KEYCLOAK_*`, `DATABASE_*`, `SEGURIDAD_ADMIN_ROLES`, `CONFIDENCIALIDAD_RESERVADA_ROLES`) | Archivo `apps/api/.env` | Backend |
| 0.5 | Ejecutar migraciones de base de datos (esquema base + `001` + `002_create_auditoria_logs.sql`) | `bun run db:migrate` y verificar con `bun run db:migrate:status` | Backend / DBA |

**Criterio de salida Fase 0**:
- `GET /api/v1/alfresco/health` responde `status: "up"`.
- `GET /api/v1/seguridad/health` responde `status: "up"`.
- `bun run db:migrate:status` muestra todas las migraciones como `APLICADA`.

---

## 3. Fase 1 — Módulo Seguridad (`/seguridad`: Keycloak ↔ Alfresco)

### 3.1 Capacidades a desplegar y configurar
1. **Roles de aplicación**:
   - Crear/verificar roles base en Keycloak: `registro_admin`, `registro_operador`, `registro_consulta`, `registro_reservado`.
   - Editar descripciones, consultar usuarios asignados a cada rol y depurar roles obsoletos.
2. **Grupos organizacionales (con vínculo `alfrescoGroupId`)**:
   - Crear grupos raíz por gerencia y subgrupos por unidad (ej. `Gerencia Legal` → `GROUP_GERENCIA_LEGAL`, subgrupo `Contratos` → `GROUP_CONTRATOS`).
   - Asignar roles heredados por grupo.
   - Validar que renombrar un grupo actualiza `displayName` en Alfresco sin cambiar su ID técnico ni romper permisos de carpetas.
3. **Importación inicial desde Alfresco**:
   - Abrir **Seguridad → Usuarios → Importar de Alfresco**.
   - Revisar vista previa (*Total Alfresco*, *Pendientes*, *Ya en Keycloak*, *Sistema*).
   - Importar cuentas activas con contraseña temporal obligatoria, rol inicial (`registro_consulta`) y sincronización de grupos organizacionales (excluyendo `GROUP_EVERYONE`, `GROUP_site_*`, `GROUP_ALFRESCO_*`).
4. **Ciclo de vida diario de usuarios**:
   - Alta de usuario (Keycloak + aprovisionamiento automático en Alfresco + membresías de grupos).
   - Edición de datos, habilitación/deshabilitación y restablecimiento de contraseña sincronizados en ambos sistemas.
   - Baja de usuario: elimina cuenta en Keycloak y deshabilita (`enabled: false`) en Alfresco preservando trazabilidad documental (`cm:creator`).

### 3.2 Artefactos técnicos
- **Backend**: `apps/api/src/modules/seguridad/` (`seguridad.controller.ts`, `seguridad.service.ts`, `seguridad-admin.guard.ts`) + `apps/api/src/integrations/keycloak/`.
- **Frontend**: `apps/web/src/modules/seguridad/` (`SeguridadPage.tsx`, `UsuariosTab.tsx`, `RolesTab.tsx`, `GruposTab.tsx`, `ImportAlfrescoUsersDialog.tsx`).
- **Endpoints clave**:
  - `GET/POST/PATCH/DELETE /api/v1/seguridad/usuarios`
  - `PATCH /api/v1/seguridad/usuarios/:id/password` · `PUT /usuarios/:id/roles` · `PUT /usuarios/:id/grupos`
  - `GET/POST/PATCH/DELETE /api/v1/seguridad/roles`
  - `GET/POST/PATCH/DELETE /api/v1/seguridad/grupos` · `POST/DELETE /grupos/:id/miembros`
  - `GET /api/v1/seguridad/alfresco/usuarios` · `POST /api/v1/seguridad/alfresco/importar-usuarios`

---

## 4. Fase 2 — Módulo Repositorio (`/repositorio`: Gestión de Alfresco)

### 4.1 Sitios y Miembros (`SitiosTab.tsx` + `SitioMiembrosPanel.tsx`)
- **Sitios**: crear sitios por área/gerencia con slug corto inmutable y visibilidad (`Privado` recomendado, `Moderado` o `Público`), editar metadatos y enviar sitios obsoletos a la papelera.
- **Miembros del sitio**:
  - Priorizar asignación de **Grupos organizacionales** (creados en `/seguridad`) sobre usuarios individuales.
  - Roles de sitio disponibles:
    - **Administrador (`SiteManager`)**: control total del sitio, miembros, carpetas y borrado.
    - **Colaborador (`SiteCollaborator`)**: lee, sube y edita cualquier documento.
    - **Contribuidor (`SiteContributor`)**: lee y sube documentos nuevos (solo edita los propios).
    - **Lector (`SiteConsumer`)**: solo lectura y descarga.
  - Cambio de rol en línea y remoción inmediata de grupos o usuarios.

### 4.2 Carpetas y Permisos ACL (`CarpetasPermisosTab.tsx`)
- **Exploración y estructura**: navegar las bibliotecas de documentos de todos los sitios y `Company Home`, crear subcarpetas por año/proceso, renombrar y eliminar carpetas.
- **Control de herencia**:
  - Mantener herencia activa en carpetas estándar para aprovechar permisos del sitio.
  - Desactivar herencia (*Acceso restringido*) en carpetas confidenciales o de directorio y asignar explícitamente los grupos autorizados.
- **Reglas locales (ACL)**:
  - Agregar/quitar reglas por **Grupo** o **Usuario** con rol (`Coordinador`, `Colaborador`, `Contribuidor`, `Editor`, `Lector`) y acción (`Permitir` / `Denegar`).
  - Validar siempre con la barra de **Cambios sin guardar** (`Descartar` / `Guardar cambios`).
- **Permisos heredados**: visualizar las reglas heredadas del padre/sitio con nombres legibles (ej. `Sitio "gerencia-legal" · Colaborador de sitio`).

### 4.3 Papelera del Repositorio (`PapeleraTab.tsx`)
- Listar nodos archivados en `archive://SpacesStore` (archivos, carpetas y sitios).
- **Restaurar** elementos eliminados por error a su ubicación original.
- **Purgar permanentemente** elementos que ya no deben recuperarse (con confirmación explícita).

### 4.4 Artefactos técnicos
- **Backend**: `apps/api/src/modules/repositorio/` (`repositorio.controller.ts`, `repositorio.service.ts`, `repositorio.dto.ts`) + métodos administrativos de `apps/api/src/integrations/alfresco/alfresco.service.ts`.
- **Frontend**: `apps/web/src/modules/repositorio/` (`RepositorioPage.tsx`, `SitiosTab.tsx`, `SitioMiembrosPanel.tsx`, `SitioFormDialog.tsx`, `CarpetasPermisosTab.tsx`, `FolderFormDialog.tsx`, `PapeleraTab.tsx`, `repositorio.schema.ts` con validación **Zod** en todos los formularios).
- **Endpoints clave**:
  - `GET/POST/PATCH/DELETE /api/v1/repositorio/sitios`
  - `POST/PATCH/DELETE /api/v1/repositorio/sitios/:siteId/grupos` y `/usuarios`
  - `GET /api/v1/repositorio/nodos/:nodeId/hijos` · `POST/PATCH/DELETE /api/v1/repositorio/carpetas`
  - `GET/PUT /api/v1/repositorio/nodos/:nodeId/permisos`
  - `GET /api/v1/repositorio/autoridades`
  - `GET /api/v1/repositorio/papelera` · `POST /papelera/:nodeId/restaurar` · `DELETE /papelera/:nodeId`

---

## 5. Fase 3 — Módulo Auditoría (`/auditoria`: Bitácora Institucional)

### 5.1 Eventos auditados automáticamente
El servicio `AuditoriaService.registrar()` persiste de forma no bloqueante en `auditoria_logs`:

| Recurso (`recurso_tipo`) | Acciones registradas (`accion`) |
| --- | --- |
| **`DOCUMENTO`** | `DOCUMENTO_CREADO`, `DOCUMENTO_CATALOGADO`, `DOCUMENTO_ACTUALIZADO`, `DOCUMENTO_VERSIONADO`, `DOCUMENTO_MOVIDO`, `DOCUMENTO_DESCARGADO`, `DOCUMENTO_VISUALIZADO`, `DOCUMENTO_ELIMINADO` |
| **`EXPEDIENTE`** | `EXPEDIENTE_CREADO`, `EXPEDIENTE_ACTUALIZADO`, `EXPEDIENTE_ELIMINADO` |
| **`SITIO`** | `SITIO_CREADO`, `SITIO_ACTUALIZADO`, `SITIO_ELIMINADO` |
| **`ACL`** | `ACL_ACTUALIZADA` (incluye estado de herencia y cantidad de reglas locales) |
| **`PAPELERA`** | `PAPELERA_RESTAURADA`, `PAPELERA_PURGADA` |

### 5.2 Consulta y artefactos técnicos
- **Migración**: `apps/api/src/database/migrations/002_create_auditoria_logs.sql`.
- **Backend**: `apps/api/src/modules/auditoria/` (`GET /api/v1/auditoria` paginado y filtrable por `usuario`, `recursoTipo`, `accion`, `desde`, `hasta`).
- **Frontend**: `apps/web/src/modules/auditoria/` (`AuditoriaPage.tsx` con filtros validados por Zod).

---

## 6. Fase 4 — Privilegios del Administrador y Cumplimiento en Toda la App

### 6.1 Matriz de permisos efectivos

| Capacidad | Administrador (`registro_admin`) | Operador (`registro_operador`) | Consulta (`registro_consulta`) |
| --- | :---: | :---: | :---: |
| Ver menú **Administración** (`/repositorio`, `/seguridad`, `/auditoria`) | Sí | No | No |
| Acceso a sitios, carpetas y documentos | **Global (todos)** | Según membresía de sitio y ACL en Alfresco | Solo lectura en sitios/carpetas donde tenga permiso |
| Ver documentos `RESERVADA` ajenos | **Sí** | Solo con rol `registro_reservado` o si es creador | Solo con rol `registro_reservado` |
| Panel principal (`/`) y métricas | **KPIs globales + auditoría reciente** | KPIs de sus espacios y documentos propios | KPIs de sus espacios accesibles |
| Búsqueda global (`/buscar` — OCR + Metadatos) | **Global (todo el repositorio)** | Acotada a sus sitios accesibles y confidencialidad | Acotada a sus sitios accesibles y confidencialidad |
| Editar/reactivar documentos `ARCHIVADO` o `ANULADO` | **Sí (excepción admin)** | No (bloqueado `403`) | No |
| Editar/eliminar o cargar en expedientes `CERRADO` | **Sí (excepción admin)** | No (bloqueado `403`) | No |

### 6.2 Verificación en código
- **Validación en API**: `AlfrescoService.assertUserNodePermission()` en `DocumentosController/Service`, `ExpedientesController/Service` y `AlfrescoController`.
- **Resumen global**: `GET /api/v1/dashboard/resumen` en `apps/api/src/modules/dashboard/`.
- **Búsqueda global**: `GET /api/v1/documentos/buscar` y `apps/web/src/modules/busqueda/BusquedaPage.tsx`.

---

## 7. Plan de Pruebas y Criterios de Aceptación (QA)

### 7.1 Verificación técnica automatizada
```bash
# 1. Migraciones al día
bun run db:migrate:status

# 2. Pruebas unitarias de API (7 suites / 72 tests)
bun --cwd apps/api test

# 3. Análisis estático sin errores ni advertencias
bun run --cwd apps/api lint
bun run --cwd apps/web lint

# 4. Compilación de producción
bun run build:api
bun run build:web
```

### 7.2 Casos de prueba funcionales (End-to-End)

| # | Escenario | Pasos de prueba | Resultado esperado |
| --- | --- | --- | --- |
| **QA-01** | Seguridad: Grupo y Usuario sincronizados | En `/seguridad`, crear grupo `Gerencia Legal` y usuario `ana.legal` asignado al grupo. | Existe `GROUP_GERENCIA_LEGAL` y usuario `ana.legal` en Keycloak y Alfresco. |
| **QA-02** | Seguridad: Renombrar grupo sin perder permisos | Renombrar `Gerencia Legal` a `Gerencia Legal y Normativa`. | En Alfresco conserva `GROUP_GERENCIA_LEGAL` y sus permisos en sitios/carpetas siguen intactos. |
| **QA-03** | Repositorio: Sitio y Miembro Grupo | En `/repositorio` → **Sitios y Miembros**, crear sitio privado `gerencia-legal` y agregar `GROUP_GERENCIA_LEGAL` como `Colaborador`. | Al iniciar sesión como `ana.legal`, ve el sitio en `/documentos` y puede subir/editar archivos. |
| **QA-04** | Repositorio: Carpeta con herencia rota | En `/repositorio` → **Carpetas y Permisos**, crear subcarpeta `Directorio`, desactivar herencia y agregar solo a `GROUP_DIRECTORIO`. | `ana.legal` recibe `403 Forbidden` al intentar listar/cargar/ver archivos de `Directorio`; el admin conserva acceso total. |
| **QA-05** | Repositorio: Papelera | Eliminar una carpeta/archivo de prueba y abrir **Papelera**. | Aparece en el listado; al pulsar **Restaurar**, vuelve a su ruta original; al **Purgar**, desaparece definitivamente. |
| **QA-06** | Auditoría: Trazabilidad completa | Abrir `/auditoria` y filtrar por usuario y recurso (`ACL`, `SITIO`, `DOCUMENTO`). | Se registran fecha, usuario, acción y detalle JSON de cada operación realizada en QA-03 a QA-05. |
| **QA-07** | Privilegios Admin vs Usuario normal | Iniciar sesión con cuenta `registro_consulta` y luego con `registro_admin`. | `registro_consulta` no ve el bloque **Administración** en el sidebar ni documentos `RESERVADA` ajenos; `registro_admin` ve todo y puede reactivar documentos `ARCHIVADO`/`ANULADO` y editar expedientes `CERRADO`. |

---

## 8. Checklist de Salida a Producción (Go-Live)

- [ ] Credenciales de desarrollo reemplazadas en `infrastructure/alfresco/.env` y `apps/api/.env`.
- [ ] Puerto `5601` (OpenSearch Dashboards) limitado a `127.0.0.1` (`BIND_IP_OPENSEARCH_DASHBOARDS=127.0.0.1`).
- [ ] HTTPS/TLS y cabeceras CSRF configurados en el proxy de producción.
- [ ] Migraciones aplicadas con `bun run db:migrate` y validadas con `bun run db:migrate:status`.
- [ ] Respaldo automático programado con [backup-all.sh](../../infrastructure/scripts/backup-all.sh) siguiendo [backup-y-produccion.md](../deployment/backup-y-produccion.md).
- [ ] Validación completa de QA-01 a QA-07 firmada con usuarios piloto.
