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
- **Client ID**: `registro-documental-web` *(debe coincidir con `KEYCLOAK_CLIENT_ID` en `.env` en la raíz)*
- **Name**: `Registro Documental`

### Paso 2: Capability config
- **Client authentication**:
  - `Off` si lo usa como cliente público *(más rápido para empezar)*, o
  - `On` si prefiere cliente confidencial *(en ese caso copie el **Client secret** de la pestaña **Credentials** y agréguelo en `KEYCLOAK_CLIENT_SECRET` en `.env` en la raíz)*.
- **Authentication flow**:
  - **`Direct access grants`**: **Activado (`On`)** *(obligatorio para login desde formulario propio sin redirección)*
  - `Standard flow`: opcional (`Off` si no usará pantalla de login de Keycloak)

Guarde los cambios con **Save**.

> Como el login pasa por `apps/api` (servidor a servidor), no es necesario configurar Redirect URIs ni Web Origins para el login.

---

## 3. Roles y permisos

`apps/api` extrae los roles de `realm_access.roles` y de `resource_access.<client>.roles`, solo para `KEYCLOAK_CLIENT_ID` (y `KEYCLOAK_AUDIENCE` si está definido). Los roles de otros clientes se ignoran.

La API rechaza los tokens cuyo `azp` no sea `KEYCLOAK_CLIENT_ID` ni figure en `KEYCLOAK_ALLOWED_CLIENTS`.

### Usuarios y grupos desde Active Directory

Con federación LDAP hacia AD, defina `USUARIOS_GESTIONADOS_EN_AD=true`. La aplicación deja de crear, editar o eliminar usuarios y grupos; los roles, el 2FA y la reconciliación hacia Alfresco siguen disponibles.

En el proveedor LDAP: `Username LDAP attribute` = `sAMAccountName`, `Edit mode` = `READ_ONLY`, sincronización periódica activa, mapper `msad-user-account-control` y mapper `group-ldap-mapper`.

Active **Realm settings → Security defenses → Brute force detection** para limitar los intentos de contraseña.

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

El módulo **Seguridad** (`/api/v1/seguridad/*` y `/seguridad` en el frontend) utiliza la **Keycloak Admin REST API** mediante un **Service Account** (`grant_type=client_credentials`) para crear y administrar usuarios, roles y grupos desde la aplicación.

### Variables a configurar en `.env` (raíz del repositorio)

| Variable | Ejemplo | Para qué sirve / de dónde se obtiene |
| --- | --- | --- |
| `KEYCLOAK_ADMIN_CLIENT_ID` | `registro-documental-admin` | **Client ID** del cliente confidencial creado en el Paso 1. |
| `KEYCLOAK_ADMIN_CLIENT_SECRET` | `CAMBIAR_ADMIN_SECRET` | **Client secret** copiado desde la pestaña **Credentials** en el Paso 3. |
| `KEYCLOAK_ADMIN_TIMEOUT_MS` | `15000` | Tiempo máximo de espera (en milisegundos) para llamadas HTTP hacia Keycloak Admin API (`15000` = 15 segundos). |
| `SEGURIDAD_ADMIN_ROLES` | `registro_admin` | Rol o roles (separados por coma, ej. `registro_admin,super_admin`) que habilitan el acceso al módulo de Seguridad en el sistema. |

---

### Paso 1: Crear el cliente administrativo (`KEYCLOAK_ADMIN_CLIENT_ID`)
1. Ingrese a la consola de administración de Keycloak y seleccione su realm (ej. `ende-andina-dev` o `ende-andina`).
2. En el menú izquierdo vaya a **Clients** y haga clic en **Create client**.
3. En **General Settings**, complete:
   - **Client type**: `OpenID Connect`
   - **Client ID**: `registro-documental-admin` *(valor que irá en `KEYCLOAK_ADMIN_CLIENT_ID`)*
   - **Name**: `Registro Documental - Administración`
   - **Description**: `Service Account para gestión de usuarios, roles y grupos desde Registro Documental`
4. Haga clic en **Next**.

### Paso 2: Habilitar Client Authentication y Service Account
En la pantalla **Capability config**:
1. **Client authentication**: **`On`** *(obligatorio para obtener Client Secret y usar `client_credentials`)*.
2. **Authorization**: `Off`.
3. En **Authentication flow**:
   - **Service accounts roles**: **Activado (`On`)** *(obligatorio)*.
   - **Standard flow**: desactivado (`Off`).
   - **Direct access grants**: desactivado (`Off`).
4. Haga clic en **Next** y luego en **Save** *(no es necesario configurar Redirect URIs ni Web Origins porque es comunicación servidor a servidor)*.

### Paso 3: Obtener el secreto (`KEYCLOAK_ADMIN_CLIENT_SECRET`)
1. Dentro del cliente `registro-documental-admin`, abra la pestaña **Credentials**.
2. En **Client Authenticator**, verifique que esté en `Client Id and Secret`.
3. Copie el valor del campo **Client Secret** *(puede usar el botón de copiar)*.
4. Ese valor irá en `KEYCLOAK_ADMIN_CLIENT_SECRET` dentro de `.env` (raíz del repositorio).

### Paso 4: Asignar permisos de `realm-management` al Service Account
Sin este paso, Keycloak responderá `403 Forbidden` al intentar listar o crear usuarios, roles o grupos.

1. Dentro del cliente `registro-documental-admin`, abra la pestaña **Service accounts roles**.
2. Haga clic en **Assign role**.
3. En el menú desplegable superior de la ventana modal, cambie el filtro de **Filter by realm roles** a **Filter by clients**.
4. Busque `realm-management` y marque los siguientes roles:
   - `manage-users` *(crear, editar, eliminar usuarios, restablecer contraseñas y gestionar grupos y miembros)*
   - `view-users` *(consultar detalles de usuarios)*
   - `query-users` *(buscar y paginar usuarios)*
   - `query-groups` *(listar y buscar grupos y subgrupos)*
   - `manage-realm` *(crear, editar y eliminar realm roles)*
   - `view-realm` *(opcional/recomendado para lectura de metadatos del realm)*
5. Haga clic en **Assign**.

### Paso 5: Crear y asignar el rol de acceso (`SEGURIDAD_ADMIN_ROLES`)
1. En el menú izquierdo de Keycloak vaya a **Realm roles** -> **Create role**.
2. Cree el rol con **Role name**: `registro_admin` *(debe coincidir con `SEGURIDAD_ADMIN_ROLES`)* y haga clic en **Save**.
3. Vaya a **Users**, seleccione su usuario administrador y abra la pestaña **Role mapping**.
4. Haga clic en **Assign role** -> **Filter by realm roles** -> marque `registro_admin` -> **Assign**.
5. Si ya había iniciado sesión en `apps/web`, **cierre sesión y vuelva a iniciar sesión** para que el nuevo JWT incluya el rol `registro_admin`.

### Paso 6: Configurar `.env` (raíz) y reiniciar la API
Agregue (o actualice) el siguiente bloque en `.env` (en la raíz del repositorio):

```env
# Service Account para administración de usuarios, roles y grupos (Módulo Seguridad)
KEYCLOAK_ADMIN_CLIENT_ID=registro-documental-admin
KEYCLOAK_ADMIN_CLIENT_SECRET=PEGA_AQUI_EL_SECRET_DEL_PASO_3
KEYCLOAK_ADMIN_TIMEOUT_MS=15000
SEGURIDAD_ADMIN_ROLES=registro_admin
```

Reinicie el servidor de la API (`bun run dev:api`) para aplicar las variables.

### Paso 7: Prueba rápida con `curl` (opcional)
Puede validar que el Service Account obtiene token y tiene permisos de lectura antes de abrir el frontend:

```bash
# 1. Obtener access token del Service Account
TOKEN=$(curl -s -X POST "https://autenticacion.endeandina.bo/realms/ende-andina/protocol/openid-connect/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=client_credentials" \
  -d "client_id=registro-documental-admin" \
  -d "client_secret=PEGA_AQUI_EL_SECRET_DEL_PASO_3" | sed -n 's/.*"access_token":"\([^"]*\)".*/\1/p')

# 2. Probar acceso a Keycloak Admin REST API (debe devolver un número)
curl -s -H "Authorization: Bearer $TOKEN" \
  "https://autenticacion.endeandina.bo/admin/realms/ende-andina/users/count"
```

Si el segundo comando devuelve un número (ej. `15`), la integración del Service Account está lista. Si devuelve `403`, revise el **Paso 4**.

---

## 5. Variables de entorno

### Backend y Frontend (`.env` centralizado en raíz)
```env
WEB_ORIGIN=http://localhost:5173
KEYCLOAK_URL=https://autenticacion.endeandina.bo
KEYCLOAK_REALM=ende-andina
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

# Frontend (Vite lee el mismo `.env` raíz vía `envDir`):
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
| `Invalid client credentials` | El cliente tiene **Client authentication: On** pero falta el secreto | Copiar el secreto desde la pestaña **Credentials** en Keycloak y configurarlo en `KEYCLOAK_CLIENT_SECRET` en `.env` (raíz) (o poner `Client authentication: Off`). |
| `Invalid user credentials` | Usuario o contraseña incorrectos, o usuario deshabilitado / con acción pendiente (*Update Password*) | Verificar en Keycloak -> **Users** que el usuario esté habilitado, con contraseña permanente (no temporal) y sin *Required Actions* pendientes. |
| `El cliente de servicio no tiene permisos suficientes en Keycloak (403)` | Al Service Account le faltan roles de `realm-management` | Asignar `manage-users`, `view-users`, `query-users`, `query-groups` y `manage-realm` en **Service accounts roles** del cliente administrativo. |
| `No se pudo conectar con el servidor de autenticación` | `apps/api` no alcanza `KEYCLOAK_URL` | Verificar conectividad de red y puerto hacia `KEYCLOAK_URL`. |
