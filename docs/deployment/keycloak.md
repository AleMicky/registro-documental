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

## 4. Variables de entorno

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
```

### Frontend (`apps/web/.env`)
```env
VITE_API_URL=http://localhost:3000/api/v1
```

---

## 5. Verificación

1. Levante la API y el frontend:
   ```bash
   bun run dev:api
   bun run dev:web
   ```
2. Abra `http://localhost:5173/login`.
3. Ingrese un **usuario** (o correo) y **contraseña** válidos en Keycloak.
4. Al iniciar sesión entrará directo al panel principal sin salir de la aplicación.
5. Puede probar los endpoints desde Swagger en `http://localhost:3000/api/docs`:
   - `POST /api/v1/auth/login`
   - `POST /api/v1/auth/refresh`
   - `POST /api/v1/auth/logout`
   - `GET /api/v1/auth/me`

---

## 6. Problemas comunes

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| `Client not allowed for direct access grants` | No se activó el flujo de credenciales directas | Activar **Direct access grants: On** en **Settings -> Capability config** del cliente en Keycloak. |
| `Invalid client credentials` | El cliente tiene **Client authentication: On** pero falta el secreto | Copiar el secreto desde la pestaña **Credentials** en Keycloak y configurarlo en `KEYCLOAK_CLIENT_SECRET` en `apps/api/.env` (o poner `Client authentication: Off`). |
| `Invalid user credentials` | Usuario o contraseña incorrectos, o usuario deshabilitado / con acción pendiente (*Update Password*) | Verificar en Keycloak -> **Users** que el usuario esté habilitado, con contraseña permanente (no temporal) y sin *Required Actions* pendientes. |
| `No se pudo conectar con el servidor de autenticación` | `apps/api` no alcanza `KEYCLOAK_URL` | Verificar conectividad de red y puerto hacia `KEYCLOAK_URL`. |
