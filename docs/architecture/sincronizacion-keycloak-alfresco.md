# Sincronización de Usuarios y Grupos: Keycloak ↔ Alfresco

Este documento detalla la integración implementada en **ENDE | Registro Documental** para sincronizar el ciclo de vida de **usuarios y grupos** entre **Keycloak** y **Alfresco Community** a través del módulo de Seguridad (`apps/api` y `apps/web`), incluyendo la **importación de usuarios existentes desde Alfresco hacia Keycloak**.

---

## 1. Arquitectura general

La API (`apps/api`) actúa como orquestador entre **Keycloak Admin REST API** (autenticado vía *Service Account* `client_credentials`) y **Alfresco Core REST API v1** (`/alfresco/api/-default-/public/alfresco/versions/1`, autenticado mediante cuenta de servicio `Basic Auth`).

```text
                    ┌──────────────────────────────────────────┐
                    │       apps/web (Módulo Seguridad)        │
                    │  UsuariosTab · GruposTab · ImportDialog  │
                    └────────────────────┬─────────────────────┘
                                         │ REST (/api/v1/seguridad/*)
                                         ▼
                    ┌──────────────────────────────────────────┐
                    │      apps/api (SeguridadService)         │
                    └───────────┬──────────────────┬───────────┘
                                │                  │
          Keycloak Admin API    │                  │   Alfresco Core API v1
       (client_credentials)     ▼                  ▼   (Basic Auth servicio)
                    ┌──────────────────┐  ┌────────────────────┐
                    │     Keycloak     │  │      Alfresco      │
                    │ Usuarios / Roles │  │  People / Groups   │
                    │     Grupos       │  │  Membresías        │
                    └──────────────────┘  └────────────────────┘
```

### Principios de diseño
- **Sincronización no bloqueante (Keycloak → Alfresco)**: si Alfresco no está disponible temporalmente durante una operación en Seguridad, la operación en Keycloak **no falla**; se registra una advertencia en el log del servidor y la respuesta incluye `alfrescoSynced: false` para informar al administrador en la interfaz.
- **Baja no destructiva en Alfresco**: al eliminar un usuario en Keycloak, en Alfresco se deshabilita la cuenta (`enabled: false`) en lugar de eliminarla físicamente, respetando la API Core v1 y preservando el historial de auditoría documental (`cm:creator`, `cm:modifier`).
- **Vínculo estable de grupos**: cada grupo de Keycloak almacena el atributo `attributes.alfrescoGroupId = ["GROUP_..."]`. Esto permite renombrar un grupo en Keycloak actualizando solo su `displayName` en Alfresco sin perder la referencia al `id` inmutable de Alfresco.

---

## 2. Sincronización Keycloak → Alfresco

### 2.1 Ciclo de vida de usuarios

| Operación en Seguridad | Acción en Keycloak | Acción sincronizada en Alfresco | Respuesta / Notas |
| --- | --- | --- | --- |
| **Crear usuario** (`POST /seguridad/usuarios`) | Crea el usuario, asigna roles y grupos iniciales | Si `syncAlfresco !== false`, crea el usuario (`POST /people`) con nombre, apellido, correo, estado y contraseña, y lo agrega a los grupos iniciales | Retorna `alfrescoSynced: true \| false` |
| **Editar / Habilitar / Deshabilitar** (`PATCH /seguridad/usuarios/:id`) | Actualiza `firstName`, `lastName`, `email`, `enabled` | Ejecuta `PUT /people/:username` con los datos actualizados. Si no existía en Alfresco y el usuario está habilitado, lo aprovisiona automáticamente | Retorna `alfrescoSynced: true \| false` |
| **Restablecer contraseña** (`PATCH /seguridad/usuarios/:id/password`) | Actualiza la credencial en Keycloak | Actualiza la contraseña en Alfresco (`PUT /people/:username`, sin crear si no existe) | Retorna `{ ok: true, alfrescoSynced }` |
| **Eliminar / Baja** (`DELETE /seguridad/usuarios/:id`) | Obtiene `username` y elimina el usuario en Keycloak | Deshabilita la cuenta en Alfresco (`PUT /people/:username` con `enabled: false`). Si no existía en Alfresco (404), se ignora limpiamente | HTTP `204 No Content` |

### 2.2 Ciclo de vida de grupos y membresías

Los nombres de grupos se normalizan al formato de Alfresco mediante `AlfrescoService.toAlfrescoGroupId()`:
- Remueve tildes/diacríticos, reemplaza espacios y caracteres no soportados por `_` y agrega el prefijo `GROUP_` en mayúsculas (ej. `"Dirección Técnica"` → `GROUP_DIRECCION_TECNICA`).
- Si el identificador ya inicia con `GROUP_`, se respeta su formato.

| Operación en Seguridad | Acción en Keycloak | Acción sincronizada en Alfresco |
| --- | --- | --- |
| **Crear grupo / subgrupo** (`POST /seguridad/grupos`) | Crea el grupo guardando `attributes.alfrescoGroupId` | Crea el grupo (`POST /groups`) y, si tiene grupo padre, lo vincula como subgrupo (`POST /groups/:parentId/members` con `memberType: "GROUP"`) |
| **Renombrar grupo** (`PATCH /seguridad/grupos/:id`) | Actualiza el nombre preservando `attributes.alfrescoGroupId` | Actualiza `displayName` vía `PUT /groups/:alfrescoGroupId` |
| **Eliminar grupo** (`DELETE /seguridad/grupos/:id`) | Obtiene `alfrescoGroupId` y elimina el grupo en Keycloak | Elimina el grupo y sus subgrupos (`DELETE /groups/:alfrescoGroupId?cascade=true`) |
| **Sincronizar grupos de un usuario** (`PUT /seguridad/usuarios/:id/grupos`) | Aplica altas y bajas de grupos en Keycloak | Asegura usuario y grupos en Alfresco, agrega membresías nuevas (`POST /groups/:id/members`) y quita las removidas (`DELETE /groups/:id/members/:username`) |
| **Agregar miembros a un grupo** (`POST /seguridad/grupos/:id/miembros`) | Agrega los usuarios al grupo en Keycloak | Asegura grupo y usuarios en Alfresco y los incorpora como miembros (`memberType: "PERSON"`) |
| **Quitar miembro de un grupo** (`DELETE /seguridad/grupos/:id/miembros/:userId`) | Remueve al usuario del grupo en Keycloak | Remueve al usuario del grupo en Alfresco (`DELETE /groups/:id/members/:username`) |

---

## 3. Importación de usuarios existentes: Alfresco → Keycloak

Permite incorporar cuentas que ya existían en Alfresco hacia Keycloak sin duplicar usuarios ni sobrescribir cuentas existentes.

### 3.1 Vista previa de cuentas (`GET /api/v1/seguridad/alfresco/usuarios`)
- Consulta todos los usuarios de Alfresco paginando `GET /people` (`listAllPeople`) y todos los usuarios de Keycloak (`listAllUsers`).
- Cruza ambas listas por `username` (insensible a mayúsculas/minúsculas) y clasifica cada cuenta:
  - **Pendiente**: existe en Alfresco y no existe en Keycloak.
  - **Ya en Keycloak**: ya tiene cuenta registrada en Keycloak (incluye `keycloakUserId`).
  - **Sistema**: cuentas internas excluidas por defecto (`admin`, `guest`, `System`).

Ejemplo de respuesta:
```json
{
  "summary": {
    "totalAlfresco": 14,
    "pendingImport": 6,
    "alreadyInKeycloak": 5,
    "systemExcluded": 3
  },
  "users": [
    {
      "username": "juan.perez",
      "firstName": "Juan",
      "lastName": "Pérez",
      "fullName": "Juan Pérez",
      "email": "juan.perez@endeandina.bo",
      "enabled": true,
      "existsInKeycloak": false,
      "keycloakUserId": null,
      "isSystem": false
    }
  ]
}
```

### 3.2 Ejecución de importación (`POST /api/v1/seguridad/alfresco/importar-usuarios`)

Ejemplo de payload:
```json
{
  "usernames": ["juan.perez", "maria.lopez"],
  "defaultPassword": "Temporal2026!",
  "temporaryPassword": true,
  "roles": ["registro_consulta"],
  "syncGroups": true,
  "includeDisabled": false
}
```

| Campo | Requerido | Por defecto | Descripción |
| --- | --- | --- | --- |
| `usernames` | No | Todos los pendientes | Lista específica de usuarios de Alfresco a importar. Si se omite, importa todos los usuarios pendientes no de sistema. |
| `defaultPassword` | Sí | — | Contraseña inicial en Keycloak (mínimo 8 caracteres). |
| `temporaryPassword` | No | `true` | Exige cambiar la contraseña en el primer inicio de sesión en Keycloak. |
| `roles` | No | `[]` | Roles de realm de Keycloak a asignar a cada cuenta importada. |
| `syncGroups` | No | `true` | Importa los grupos organizacionales de Alfresco de cada usuario hacia Keycloak (guardando `alfrescoGroupId`) y los asigna. |
| `includeDisabled` | No | `false` | Incluye usuarios deshabilitados de Alfresco (se crean deshabilitados en Keycloak). |

#### Filtrado de grupos internos de Alfresco
Al importar con `syncGroups: true`, se omiten automáticamente los grupos internos/técnicos de Alfresco:
- `GROUP_EVERYONE`
- `GROUP_EMAIL_CONTRIBUTORS`
- `GROUP_site_*` (roles internos de sitios de Alfresco)
- `GROUP_ALFRESCO_*` (grupos internos de administración del repositorio)

Los grupos organizacionales personalizados (ej. `GROUP_GERENCIA_LEGAL`) se reutilizan si ya existen en Keycloak o se crean automáticamente guardando su `alfrescoGroupId`.

#### Reporte de resultado
La importación procesa usuario por usuario de forma tolerante a fallos (un error en un usuario no cancela el lote) y devuelve:
```json
{
  "totalEvaluated": 2,
  "importedCount": 1,
  "skippedCount": 1,
  "failedCount": 0,
  "groupsCreatedCount": 1,
  "items": [
    {
      "username": "maria.lopez",
      "status": "skipped",
      "keycloakUserId": "kc-uuid-1",
      "reason": "Ya existe en Keycloak."
    },
    {
      "username": "juan.perez",
      "status": "imported",
      "keycloakUserId": "kc-uuid-2",
      "groupsAssigned": ["Gerencia Legal"]
    }
  ]
}
```

---

## 4. Ejemplos prácticos de uso (API REST y `curl`)

### 4.1 Obtener token de administrador

Primero obtenga un `accessToken` con una cuenta que tenga el rol configurado en `SEGURIDAD_ADMIN_ROLES` (por defecto `registro_admin`):

```bash
export API_URL="http://localhost:3000/api/v1"

export TOKEN=$(curl -s -X POST "$API_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin.ende",
    "password": "TuPasswordAdmin"
  }' | sed -n 's/.*"accessToken":"\([^"]*\)".*/\1/p')
```

### 4.2 Crear un usuario y aprovisionarlo en Alfresco con grupos iniciales

```bash
curl -s -X POST "$API_URL/seguridad/usuarios" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "carlos.ruiz",
    "firstName": "Carlos",
    "lastName": "Ruiz",
    "email": "carlos.ruiz@endeandina.bo",
    "password": "Password2026!",
    "temporaryPassword": false,
    "enabled": true,
    "syncAlfresco": true,
    "roles": ["registro_operador"],
    "groupIds": ["<uuid-grupo-gerencia-legal>"]
  }'
```

Respuesta esperada (resumida):
```json
{
  "id": "kc-user-uuid-1",
  "username": "carlos.ruiz",
  "fullName": "Carlos Ruiz",
  "email": "carlos.ruiz@endeandina.bo",
  "enabled": true,
  "alfrescoSynced": true,
  "roles": [{ "id": "r-1", "name": "registro_operador" }],
  "groups": [
    {
      "id": "<uuid-grupo-gerencia-legal>",
      "name": "Gerencia Legal",
      "path": "/Gerencia Legal",
      "alfrescoGroupId": "GROUP_GERENCIA_LEGAL"
    }
  ]
}
```

### 4.3 Editar datos o deshabilitar un usuario (sincronizado con Alfresco)

```bash
curl -s -X PATCH "$API_URL/seguridad/usuarios/kc-user-uuid-1" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Carlos Alberto",
    "email": "carlos.alberto.ruiz@endeandina.bo",
    "enabled": false
  }'
```

Respuesta:
```json
{
  "id": "kc-user-uuid-1",
  "username": "carlos.ruiz",
  "firstName": "Carlos Alberto",
  "lastName": "Ruiz",
  "fullName": "Carlos Alberto Ruiz",
  "email": "carlos.alberto.ruiz@endeandina.bo",
  "enabled": false,
  "alfrescoSynced": true
}
```

> En Alfresco se ejecuta `PUT /people/carlos.ruiz` actualizando `firstName`, `email` y marcando `enabled: false`.

### 4.4 Restablecer contraseña en ambos sistemas

```bash
curl -s -X PATCH "$API_URL/seguridad/usuarios/kc-user-uuid-1/password" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "password": "NuevaPassword2026!",
    "temporary": true
  }'
```

Respuesta:
```json
{
  "ok": true,
  "alfrescoSynced": true
}
```

### 4.5 Eliminar un usuario en Keycloak y darlo de baja en Alfresco

```bash
curl -i -X DELETE "$API_URL/seguridad/usuarios/kc-user-uuid-1" \
  -H "Authorization: Bearer $TOKEN"
```

Resultado:
- HTTP `204 No Content`.
- En Keycloak la cuenta queda eliminada.
- En Alfresco la cuenta `carlos.ruiz` pasa a `enabled: false` (conservando sus documentos y autoría `cm:creator`).

### 4.6 Crear grupo, subgrupo, renombrar y asignar miembros

**Crear grupo raíz:**
```bash
curl -s -X POST "$API_URL/seguridad/grupos" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Gerencia Legal",
    "roles": ["registro_operador"]
  }'
```
→ Crea `/Gerencia Legal` en Keycloak (con `alfrescoGroupId: "GROUP_GERENCIA_LEGAL"`) y `GROUP_GERENCIA_LEGAL` en Alfresco.

**Crear subgrupo:**
```bash
curl -s -X POST "$API_URL/seguridad/grupos" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Contratos",
    "parentId": "<uuid-grupo-gerencia-legal>"
  }'
```
→ Crea `/Gerencia Legal/Contratos` en Keycloak, crea `GROUP_CONTRATOS` en Alfresco y lo vincula como subgrupo dentro de `GROUP_GERENCIA_LEGAL`.

**Renombrar grupo sin romper el vínculo en Alfresco:**
```bash
curl -s -X PATCH "$API_URL/seguridad/grupos/<uuid-grupo-gerencia-legal>" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Gerencia Legal y Normativa"
  }'
```
→ Actualiza el nombre en Keycloak preservando `alfrescoGroupId: "GROUP_GERENCIA_LEGAL"`, y en Alfresco actualiza el `displayName` de `GROUP_GERENCIA_LEGAL` a `"Gerencia Legal y Normativa"`.

**Sincronizar grupos de un usuario (altas y bajas en un solo paso):**
```bash
curl -s -X PUT "$API_URL/seguridad/usuarios/kc-user-uuid-1/grupos" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "groupIds": ["<uuid-grupo-contratos>"]
  }'
```
→ Agrega `carlos.ruiz` a `GROUP_CONTRATOS` en Alfresco y lo quita de los grupos anteriores que ya no estén en `groupIds`.

### 4.7 Vista previa e importación de usuarios existentes desde Alfresco

**1. Consultar usuarios existentes en Alfresco y detectar pendientes:**
```bash
curl -s -X GET "$API_URL/seguridad/alfresco/usuarios" \
  -H "Authorization: Bearer $TOKEN"
```

**2. Importar únicamente usuarios seleccionados:**
```bash
curl -s -X POST "$API_URL/seguridad/alfresco/importar-usuarios" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "usernames": ["juan.perez", "maria.lopez"],
    "defaultPassword": "Temporal2026!",
    "temporaryPassword": true,
    "roles": ["registro_consulta"],
    "syncGroups": true
  }'
```

**3. Importación masiva de todos los usuarios activos pendientes de Alfresco:**
```bash
curl -s -X POST "$API_URL/seguridad/alfresco/importar-usuarios" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "defaultPassword": "Temporal2026!",
    "temporaryPassword": true,
    "roles": ["registro_consulta"],
    "syncGroups": true,
    "includeDisabled": false
  }'
```

---

## 5. Ejemplos de escenarios reales

### Escenario A: Migración inicial de usuarios existentes de Alfresco
1. Un administrador ingresa a `/seguridad` → pestaña **Usuarios** → botón **Importar de Alfresco**.
2. El sistema detecta 30 cuentas en Alfresco: 2 cuentas de sistema (`admin`, `guest`), 3 ya existentes en Keycloak y 25 pendientes.
3. El administrador deja seleccionados los 25 pendientes, define una contraseña temporal (`Temporal2026!`), activa **Exigir cambio de contraseña al ingresar**, marca el rol `registro_consulta` y mantiene activo **Importar grupos organizacionales de Alfresco**.
4. Al ejecutar **Importar (25)**:
   - Se crean los 25 usuarios en Keycloak.
   - Se importan sus grupos organizacionales (ej. `GROUP_GERENCIA_LEGAL` → grupo `Gerencia Legal`) ignorando grupos internos (`GROUP_EVERYONE`, `GROUP_site_*`).
   - Cada usuario puede iniciar sesión en el sistema usando su contraseña temporal y Keycloak le pedirá cambiarla en el primer acceso.

### Escenario B: Cambio de unidad o gerencia de un funcionario
1. La funcionaria `ana.silva` pasa de `Archivo` a `Gerencia Legal`.
2. Desde **Usuarios** → ícono de escudo (*Gestionar roles y grupos*) → pestaña **Grupos**, se desmarca `Archivo`, se marca `Gerencia Legal` y se guarda.
3. En Keycloak se actualizan sus grupos y roles heredados; en Alfresco se remueve `ana.silva` de `GROUP_ARCHIVO` y se agrega a `GROUP_GERENCIA_LEGAL`.

### Escenario C: Baja de un funcionario con documentos históricos
1. El funcionario `pedro.soto` deja la institución habiendo cargado expedientes y resoluciones en Alfresco.
2. El administrador lo elimina desde `/seguridad` → **Usuarios** → botón eliminar.
3. Su cuenta se elimina en Keycloak (pierde inmediatamente acceso a la aplicación) y en Alfresco pasa a estado `enabled: false`, evitando que sus documentos pierdan el registro de autoría (`cm:creator`).

### Escenario D: Renombrado de una gerencia sin perder permisos en Alfresco
1. El grupo `Gerencia Legal` (`GROUP_GERENCIA_LEGAL`) tiene permisos asignados sobre carpetas en Alfresco.
2. En `/seguridad` → **Grupos**, se renombra a `Gerencia Legal y Normativa`.
3. Gracias al atributo `alfrescoGroupId`, Alfresco mantiene el ID `GROUP_GERENCIA_LEGAL` y solo actualiza el `displayName`, por lo que **no se pierde ningún permiso** configurado en las carpetas del repositorio.

### Escenario E: Alfresco temporalmente fuera de línea
1. Si Alfresco está reiniciando o inalcanzable cuando se edita un usuario o se crea un grupo en `/seguridad`:
2. El cambio se guarda normalmente en Keycloak y la respuesta devuelve `alfrescoSynced: false`.
3. La interfaz muestra un aviso indicando que la operación se completó en Keycloak pero que Alfresco no estuvo disponible para sincronización automática.

---

## 6. Cambios en la interfaz de usuario (`apps/web`)

En el módulo **Seguridad** (`/seguridad`):
- **Pestaña Usuarios**:
  - Se agregó el botón **Importar de Alfresco** junto a **Nuevo usuario**.
  - Al abrirlo, `ImportAlfrescoUsersDialog` consulta `/seguridad/alfresco/usuarios`, muestra el resumen (*Total Alfresco*, *Pendientes*, *Ya en Keycloak*, *Sistema*), permite filtrar y seleccionar cuentas, definir contraseña inicial, activar cambio obligatorio de contraseña, elegir roles iniciales, habilitar la importación de grupos y visualizar el reporte final detallado.
  - Los avisos tras editar, cambiar contraseña o eliminar un usuario indican explícitamente el resultado de la sincronización/baja en Alfresco.
- **Pestaña Grupos y diálogos de acceso**:
  - Los avisos al crear, renombrar, eliminar grupos o modificar membresías muestran si la sincronización con Alfresco se completó o si Alfresco no estaba disponible.

---

## 7. Archivos creados y modificados

### Backend (`apps/api`)
- `apps/api/src/integrations/alfresco/types/alfresco.types.ts` — Tipos de personas, actualización de usuarios y grupos de Alfresco.
- `apps/api/src/integrations/alfresco/alfresco.service.ts` — Métodos `listPeople`, `listAllPeople`, `getPerson`, `updateUser`, `deactivateUser`, `listUserGroups`, `toAlfrescoGroupId`, `listGroups`, `ensureGroupExists`, `updateGroup`, `deleteGroup`, `addGroupMember`, `removeGroupMember`.
- `apps/api/src/integrations/keycloak/types/keycloak-admin.types.ts` — Soporte de `attributes` en grupos de Keycloak.
- `apps/api/src/integrations/keycloak/keycloak-admin.service.ts` — `listAllUsers`, soporte de `attributes` en `createGroup` y preservación de `attributes` en `updateGroup`.
- `apps/api/src/modules/seguridad/dto/alfresco-sync.dto.ts` *(nuevo)* — DTO `ImportAlfrescoUsersDto` con validaciones `class-validator` y Swagger.
- `apps/api/src/modules/seguridad/types/seguridad.types.ts` — Campos `alfrescoSynced` / `alfrescoGroupId` y tipos de vista previa/resultado de importación.
- `apps/api/src/modules/seguridad/seguridad.service.ts` — Sincronización de edición, contraseña, baja, grupos y membresías; lógica de `listAlfrescoUsuariosParaImportar` e `importarUsuariosAlfresco`.
- `apps/api/src/modules/seguridad/seguridad.controller.ts` — Endpoints `GET /seguridad/alfresco/usuarios` y `POST /seguridad/alfresco/importar-usuarios`.

### Frontend (`apps/web`)
- `apps/web/src/modules/seguridad/types/seguridad.types.ts` — Contratos TypeScript de sincronización e importación.
- `apps/web/src/modules/seguridad/schemas/seguridad.schema.ts` — Esquema Zod `importAlfrescoUsersSchema`.
- `apps/web/src/modules/seguridad/services/seguridad.service.ts` — Clientes HTTP `listAlfrescoUsuariosParaImportar` e `importarUsuariosAlfresco`.
- `apps/web/src/modules/seguridad/hooks/useSeguridad.ts` — Hooks `useAlfrescoImportPreviewQuery` y `useImportarUsuariosAlfrescoMutation`.
- `apps/web/src/modules/seguridad/components/ImportAlfrescoUsersDialog.tsx` *(nuevo)* — Modal completo de vista previa, selección, importación y reporte.
- `apps/web/src/modules/seguridad/components/UsuariosTab.tsx` — Botón de importación y mensajes de estado de sincronización con Alfresco.
- `apps/web/src/modules/seguridad/components/GruposTab.tsx` — Mensajes de estado de sincronización de grupos con Alfresco.
- `apps/web/src/modules/seguridad/components/UsuarioAccessDialog.tsx` — Aviso de sincronización de membresías en Alfresco.
- `apps/web/src/modules/seguridad/components/GrupoDetailDialog.tsx` — Aviso de sincronización al agregar miembros a un grupo.

### Pruebas unitarias (`apps/api`)
- `apps/api/src/integrations/alfresco/alfresco.service.spec.ts` — Pruebas de paginación de usuarios, `updateUser`, `deactivateUser`, normalización `GROUP_`, creación/vinculación de subgrupos y manejo idempotente de `404`.
- `apps/api/src/integrations/keycloak/keycloak-admin.service.spec.ts` — Prueba de preservación de `attributes` en `updateGroup`.
- `apps/api/src/modules/seguridad/seguridad.service.spec.ts` — Pruebas de sincronización de edición, baja, grupos, membresías, vista previa e importación de usuarios + grupos organizacionales.

---

## 8. Verificación

Comandos ejecutados para validar la implementación:

```bash
# Pruebas unitarias de API (5 archivos / 57 tests aprobados)
bun --cwd apps/api test

# Linter sin errores ni advertencias
bun run --cwd apps/api lint
bun run --cwd apps/web lint

# Compilación y chequeo de tipos (backend y frontend)
bun run build:api
bun run build:web
```

---

## 9. Alcance y notas operativas

- **Requisitos de red y credenciales**: la sincronización usa las variables `ALFRESCO_URL`, `ALFRESCO_USERNAME` y `ALFRESCO_PASSWORD` en el archivo `.env` de la raíz, y los permisos del *Service Account* de Keycloak documentados en [keycloak.md](../deployment/keycloak.md).
- **Autenticación en Alfresco Share / ACA**: esta integración sincroniza cuentas, contraseñas y grupos a través de la API. No configura SSO/OIDC nativo (*Alfresco Identity Service*) en el contenedor de Alfresco Share; si en el futuro se requiere inicio de sesión único directo en Alfresco Share, se deberá habilitar el subsistema `identity-service` en la infraestructura de Alfresco.
