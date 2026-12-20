# Guía de configuración de Keycloak (ENDE | Registro Documental)

Esta guía documenta la configuración de **Keycloak** usando **formulario de login propio** en `apps/web` sin redirección a la pantalla de Keycloak (`apps/api` actúa como puente/BFF contra Keycloak mediante **Direct Access Grants**).

## 1. Arquitectura de autenticación

```text
[apps/web (React)] ──1. POST /api/v1/auth/login (usuario/clave)──▶ [apps/api (NestJS)]
        ▲                                                                   │
        │ 3. accessToken + refreshToken + user                              │ 2. grant_type=password
        └───────────────────────────────────────────────────────────────────┤
                                                                            ▼
                                                                       [Keycloak]
```

- En cada request protegido, `apps/web` envía `Authorization: Bearer <accessToken>` vía Axios.
- `apps/api` valida la firma del JWT contra el endpoint JWKS de Keycloak (`/realms/<realm>/protocol/openid-connect/certs`).
- Si el `accessToken` expira (`401`), Axios renueva automáticamente llamando a `POST /api/v1/auth/refresh`.
- Al cerrar sesión, `apps/web` llama a `POST /api/v1/auth/logout` para revocar el `refreshToken` en Keycloak.

---

## 2. Configurar el cliente en Keycloak

En la consola de administración de Keycloak, seleccione su realm (ej. `ende-andina-dev` o `ende-andina`) y vaya a **Clients -> Create client** (o edite el cliente existente).

### Paso 1: General Settings
- **Client type**: `OpenID Connect`
- **Client ID**: `registro-documental-web` *(debe coincidir con `KEYCLOAK_CLIENT_ID` en `apps/api/.env`)*
- **Name**: `Registro Documental`

### Paso 2: Capability config
- **Client authentication**:
  - `Off` si lo usa como cliente público *(más rápido para empezar)*, o
  - `On` si prefiere cliente confidencial *(en ese caso copie el **Client secret** de la pestaña **Credentials** y agréguelo en `KEYCLOAK_CLIENT_SECRET` en `apps/api/.env`)*.
- **Authentication flow**:
  - **`Direct access grants`**: **Activado (`On`)** *(obligatorio para login desde formulario propio sin redirección)*
  - `Standard flow`: opcional (`Off` si no usará pantalla de login de Keycloak)

Guarde los cambios con **Save**.

> Como el login pasa por `apps/api` (servidor a servidor), no es necesario configurar Redirect URIs ni Web Origins para el login.

---

## 3. Roles y permisos

`apps/api` extrae automáticamente los roles tanto de `realm_access.roles` como de `resource_access.<client>.roles`.

### Roles sugeridos
- `registro_admin`: administración general y seguridad.
- `registro_operador`: creación y gestión de expedientes y documentos.
- `registro_consulta`: consulta y búsqueda.

Uso en controladores de NestJS:
```ts
@UseGuards(KeycloakJwtGuard, RolesGuard)
@Roles('registro_admin')
```

---

## 4. Configurar el Service Account para el módulo de Seguridad (Usuarios, Roles y Grupos)

El módulo **Seguridad** (`/api/v1/seguridad/*` y `/seguridad` en el frontend) utiliza la **Keycloak Admin REST API** mediante un **Service Account** (`grant_type=client_credentials`) para crear y administrar usuarios, roles y grupos sin salir de la aplicación.

### Paso 1: Crear el cliente administrativo (o reutilizar un cliente confidencial)
En la consola de Keycloak, dentro de su realm (`ende-andina` o `ende-andina-dev`), vaya a **Clients -> Create client**:
- **Client type**: `OpenID Connect`
- **Client ID**: `registro-documental-admin` *(debe coincidir con `KEYCLOAK_ADMIN_CLIENT_ID`)*
- **Name**: `Registro Documental - Administración`

### Paso 2: Capability config
- **Client authentication**: **`On`** *(obligatorio para `client_credentials`)*
- **Service accounts roles**: **`On`** *(obligatorio)*
- **Standard flow** y **Direct access grants**: `Off`

Guarde los cambios con **Save**.

### Paso 3: Copiar el Client Secret
1. Abra la pestaña **Credentials** del cliente `registro-documental-admin`.
2. Copie el **Client secret** y configúrelo en `KEYCLOAK_ADMIN_CLIENT_SECRET` dentro de `apps/api/.env`.

### Paso 4: Asignar permisos de `realm-management` al Service Account
1. Abra la pestaña **Service accounts roles** del cliente `registro-documental-admin`.
2. Haga clic en **Assign role** y cambie el filtro superior a **Filter by clients**.
3. Busque y asigne estos roles del cliente `realm-management`:
   - `manage-users` *(crear, editar, eliminar usuarios, restablecer contraseñas y gestionar grupos/miembros)*
   - `view-users` y `query-users` *(listar y buscar usuarios)*
   - `query-groups` *(listar y buscar grupos)*
   - `manage-realm` *(crear, editar y eliminar realm roles)*

### Paso 5: Asignar el rol de administrador al usuario inicial
1. En Keycloak vaya a **Realm roles -> Create role** y cree el rol `registro_admin` (o el valor definido en `SEGURIDAD_ADMIN_ROLES`).
2. Vaya a **Users**, seleccione su usuario administrador, abra **Role mapping -> Assign role** y asígnele `registro_admin`.
3. Cierre sesión e inicie sesión nuevamente en `apps/web` para refrescar el JWT con el nuevo rol.

---

## 5. Variables de entorno

### Backend (`apps/api/.env`)
```env
WEB_ORIGIN=http://localhost:5173
KEYCLOAK_URL=http://10.245.30.240
KEYCLOAK_REALM=ende-andina-dev
KEYCLOAK_CLIENT_ID=registro-documental-web
# Solo si activó "Client authentication: On" en Keycloak:
# KEYCLOAK_CLIENT_SECRET=tu-client-secret
# Opcional: si configuró Audience mapper en Keycloak:
# KEYCLOAK_AUDIENCE=registro-documental-api

# Módulo Seguridad (Keycloak Admin REST API vía Service Account):
KEYCLOAK_ADMIN_CLIENT_ID=registro-documental-admin
KEYCLOAK_ADMIN_CLIENT_SECRET=tu-admin-client-secret
KEYCLOAK_ADMIN_TIMEOUT_MS=15000
# Roles autorizados para administrar Seguridad (separados por coma):
SEGURIDAD_ADMIN_ROLES=registro_admin
```

### Frontend (`apps/web/.env`)
```env
VITE_API_URL=http://localhost:3000/api/v1
```

---

## 6. Verificación

1. Levante la API y el frontend:
   ```bash
   bun run dev:api
   bun run dev:web
   ```
2. Abra `http://localhost:5173/login`.
3. Ingrese un **usuario** (o correo) y **contraseña** válidos en Keycloak.
4. Al iniciar sesión entrará directo al panel principal sin salir de la aplicación.
5. Ingrese a `http://localhost:5173/seguridad` para verificar el estado **Keycloak conectado** y administrar **Usuarios, Roles y Grupos**.
6. Puede probar los endpoints desde Swagger en `http://localhost:3000/api/docs`:
   - `POST /api/v1/auth/login`
   - `POST /api/v1/auth/refresh`
   - `POST /api/v1/auth/logout`
   - `GET /api/v1/auth/me`
   - `GET /api/v1/seguridad/health`
   - `GET / POST / PATCH / DELETE /api/v1/seguridad/usuarios`
   - `GET / POST / PATCH / DELETE /api/v1/seguridad/roles`
   - `GET / POST / PATCH / DELETE /api/v1/seguridad/grupos`

---

## 7. Problemas comunes

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| `Client not allowed for direct access grants` | No se activó el flujo de credenciales directas | Activar **Direct access grants: On** en **Settings -> Capability config** del cliente en Keycloak. |
| `Invalid client credentials` | El cliente tiene **Client authentication: On** pero falta el secreto | Copiar el secreto desde la pestaña **Credentials** en Keycloak y configurarlo en `KEYCLOAK_CLIENT_SECRET` en `apps/api/.env` (o poner `Client authentication: Off`). |
| `Invalid user credentials` | Usuario o contraseña incorrectos, o usuario deshabilitado / con acción pendiente (*Update Password*) | Verificar en Keycloak -> **Users** que el usuario esté habilitado, con contraseña permanente (no temporal) y sin *Required Actions* pendientes. |
| `El cliente de servicio no tiene permisos suficientes en Keycloak (403)` | Al Service Account le faltan roles de `realm-management` | Asignar `manage-users`, `view-users`, `query-users`, `query-groups` y `manage-realm` en **Service accounts roles** del cliente administrativo. |
| `No se pudo conectar con el servidor de autenticación` | `apps/api` no alcanza `KEYCLOAK_URL` | Verificar conectividad de red y puerto hacia `KEYCLOAK_URL`. |
