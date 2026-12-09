# Guía de configuración de Keycloak (ENDE | Registro Documental)

Esta guía documenta la configuración del servidor **Keycloak** para autenticar `apps/web` (React + `keycloak-js`) y validar tokens JWT en `apps/api` (NestJS + `jose`).

## 1. Arquitectura de autenticación

```text
[apps/web (React)] ──1. OIDC Authorization Code + PKCE──▶ [Keycloak]
        │                                                     │
        │ 2. Authorization: Bearer <JWT>                      │ 3. Valida firma (JWKS)
        ▼                                                     ▼
[apps/api (NestJS)] ──────────────────────────────────────────┘
        │
        │ 4. REST API (cuenta técnica / gateway)
        ▼
[Alfresco CE]
```

- **Servidor Keycloak**: `https://autenticacion.endeandina.bo`
- **Realm**: `ende-andina`
- **JWKS Endpoint (usado por `apps/api`)**:
  `https://autenticacion.endeandina.bo/realms/ende-andina/protocol/openid-connect/certs`
- **Issuer esperado**:
  `https://autenticacion.endeandina.bo/realms/ende-andina`

---

## 2. Crear el cliente en Keycloak

En la consola de administración de Keycloak, seleccione el realm **`ende-andina`** y vaya a **Clients -> Create client**.

### Paso 1: General Settings
- **Client type**: `OpenID Connect`
- **Client ID**: `registro-documental-web` *(si usa otro nombre, actualice `VITE_KEYCLOAK_CLIENT_ID` en `apps/web/.env`)*
- **Name**: `Registro Documental Web`

### Paso 2: Capability config
- **Client authentication**: `Off` *(cliente público para SPA)*
- **Authorization**: `Off`
- **Authentication flow**:
  - `Standard flow`: **Activado**
  - `Direct access grants`: **Desactivado** *(recomendado en producción)*
  - `Implicit flow`: **Desactivado**

### Paso 3: Login settings (URLs)

#### Desarrollo local
- **Root URL**: `http://localhost:5173`
- **Home URL**: `http://localhost:5173`
- **Valid redirect URIs**:
  - `http://localhost:5173/*`
- **Valid post logout redirect URIs**:
  - `http://localhost:5173/*`
- **Web origins**:
  - `http://localhost:5173`

#### Producción *(agregar al desplegar)*
- **Valid redirect URIs**: `https://registro-documental.endeandina.bo/*`
- **Valid post logout redirect URIs**: `https://registro-documental.endeandina.bo/*`
- **Web origins**: `https://registro-documental.endeandina.bo`

### Paso 4: Configuración avanzada (PKCE)
Dentro del cliente recién creado, vaya a la pestaña **Advanced -> Advanced settings**:
- **Proof Key for Code Exchange Code Challenge Method**: `S256`

Guarde los cambios con **Save**.

---

## 3. Roles y permisos

La API (`apps/api/src/auth/keycloak-jwt.guard.ts`) extrae automáticamente los roles tanto de `realm_access.roles` como de `resource_access.<client>.roles`.

### Roles sugeridos (Realm roles o Client roles)
En **Realm roles -> Create role** (o en la pestaña **Roles** del cliente):
- `registro_admin`: administración general, seguridad y configuración.
- `registro_operador`: creación y gestión de expedientes y documentos.
- `registro_consulta`: acceso de solo lectura y búsqueda.

Para asignarlos a un usuario:
1. Vaya a **Users** y seleccione el usuario.
2. Abra la pestaña **Role mapping -> Assign role**.
3. Asigne el rol correspondiente.

En NestJS se protegen endpoints así:
```ts
@UseGuards(KeycloakJwtGuard, RolesGuard)
@Roles('registro_admin')
```

---

## 4. Variables de entorno del proyecto

### Frontend (`apps/web/.env`)
```env
VITE_API_URL=http://localhost:3000/api/v1
VITE_KEYCLOAK_URL=https://autenticacion.endeandina.bo
VITE_KEYCLOAK_REALM=ende-andina
VITE_KEYCLOAK_CLIENT_ID=registro-documental-web
```

### Backend (`apps/api/.env`)
```env
WEB_ORIGIN=http://localhost:5173
KEYCLOAK_URL=https://autenticacion.endeandina.bo
KEYCLOAK_REALM=ende-andina
# Opcional: descomentar solo si se configura un Audience mapper en Keycloak
# KEYCLOAK_AUDIENCE=registro-documental-api
```

> **Nota sobre `KEYCLOAK_AUDIENCE`**: Por defecto, Keycloak no incluye el `clientId` de la API en el claim `aud` del token salvo que agregue un **Audience Protocol Mapper** en el cliente. Si no define `KEYCLOAK_AUDIENCE`, la API valida firma criptográfica (JWKS), `issuer` y expiración sin exigir `aud`.

---

## 5. Verificación paso a paso

1. Levante los servicios locales:
   ```bash
   bun run dev:api
   bun run dev:web
   ```
2. Abra `http://localhost:5173`:
   - Si no hay sesión activa, será redirigido a `/login`.
   - Pulse **Iniciar sesión con ENDE (Keycloak)**.
   - Inicie sesión en Keycloak y verifique que retorna al panel principal con el nombre y correo en el pie del sidebar.
3. Pruebe el endpoint protegido en Swagger (`http://localhost:3000/api/docs`) o con `curl`:
   ```bash
   curl -H "Authorization: Bearer <ACCESS_TOKEN>" http://localhost:3000/api/v1/auth/me
   ```
   Debe responder `200 OK` con `{ sub, username, email, name, roles }`.

---

## 6. Problemas comunes

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| `Invalid parameter: redirect_uri` en Keycloak | La URL de retorno no está registrada | Agregar `http://localhost:5173/*` en **Valid redirect URIs** del cliente. |
| Error de CORS al refrescar token | Falta origen web permitido | Agregar `http://localhost:5173` en **Web origins** del cliente. |
| `401 Token inválido o expirado` en `apps/api` | `KEYCLOAK_URL` o `KEYCLOAK_REALM` no coinciden con el `iss` del JWT, o la API no tiene salida a internet/red hacia Keycloak | Verificar `iss` decodificando el JWT en jwt.io y comprobar acceso a `/realms/ende-andina/protocol/openid-connect/certs` desde el servidor de la API. |
| Loop de redirección en desarrollo | Cookies de terceros bloqueadas en iframe | Ya mitigado en `apps/web/src/lib/keycloak.ts` con `checkLoginIframe: false`. |
