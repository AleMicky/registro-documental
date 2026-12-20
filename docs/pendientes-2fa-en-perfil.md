# Pendiente: Configuración de 2FA (TOTP con QR) 100% dentro de Mi Perfil

- **Estado:** Pendiente
- **Prioridad:** Media / Mejora de experiencia de usuario
- **Módulos involucrados:** `apps/api` (`auth`, `seguridad`, `database`) y `apps/web` (`perfil`, `auth`, `seguridad`)

---

## 1. Situación actual (ya implementado)

Actualmente la aplicación ya soporta autenticación de doble factor (2FA / TOTP) integrada con **Keycloak (Direct Access Grant)**:

- **Login en 2 pasos** (`apps/web/src/modules/auth/pages/LoginPage.tsx`): solicita el código OTP de 6 dígitos cuando el usuario tiene 2FA activo en Keycloak y guía al usuario si tiene `CONFIGURE_TOTP` pendiente.
- **Página independiente Mi Perfil** (`/perfil`, `apps/web/src/modules/perfil/pages/PerfilPage.tsx`): separada del módulo administrativo de Seguridad (`/seguridad`), muestra estado 2FA, dispositivos OTP registrados y permite eliminar dispositivos propios.
- **Gestión administrativa en Seguridad** (`apps/web/src/modules/seguridad/components/UsuarioTwoFactorDialog.tsx`): los administradores pueden consultar estado OTP, exigir `CONFIGURE_TOTP` o restablecer credenciales OTP.

### Limitación actual
La API REST oficial de Keycloak **no expone un endpoint para generar el secreto/QR OTP ni completar el enrolamiento inicial** desde una interfaz externa. Por esta razón, actualmente para escanear el código QR por primera vez el usuario debe abrir la consola de cuenta de Keycloak (`{KEYCLOAK_URL}/realms/{REALM}/account`).

---

## 2. Objetivo pendiente

Permitir que cualquier usuario pueda **activar, escanear el código QR, verificar el código de 6 dígitos, descargar códigos de respaldo y desactivar su 2FA completamente dentro de `/perfil`**, sin salir a la consola de Keycloak.

### Enfoque recomendado: Arquitectura híbrida (Keycloak + TOTP en PostgreSQL)
- **Keycloak** continúa siendo el proveedor de identidad principal (usuario, contraseña, roles, grupos y emisión de `accessToken` / `refreshToken`).
- **La API (`apps/api`) + PostgreSQL** gestionan el segundo factor **TOTP (RFC 6238)**, 100% compatible con **Google Authenticator**, **Microsoft Authenticator** y **FreeOTP**.

---

## 3. Tareas pendientes por capa

### 3.1 Base de datos (`apps/api/src/database`)
- [ ] Crear migración SQL `006_create_user_two_factor.sql` (y actualizar `init-schema.sql`):
  - Tabla `usuario_two_factor`:
    - `id` (UUID PK)
    - `keycloak_user_id` (VARCHAR UNIQUE NOT NULL)
    - `username` (VARCHAR NOT NULL)
    - `secret_encrypted` (TEXT NOT NULL — cifrado con AES-256-GCM)
    - `secret_iv` (VARCHAR NOT NULL)
    - `secret_tag` (VARCHAR NOT NULL)
    - `device_label` (VARCHAR DEFAULT `'Aplicación autenticadora'`)
    - `enabled` (BOOLEAN DEFAULT FALSE)
    - `verified_at` (TIMESTAMPTZ NULL)
    - `created_at` / `updated_at` (TIMESTAMPTZ)
  - Tabla `usuario_two_factor_recovery_codes`:
    - `id` (UUID PK)
    - `keycloak_user_id` (VARCHAR NOT NULL)
    - `code_hash` (VARCHAR NOT NULL — hash SHA-256 / Argon2id / scrypt)
    - `used_at` (TIMESTAMPTZ NULL)
    - `created_at` (TIMESTAMPTZ)
  - Tabla `auth_two_factor_challenges` (o almacenamiento temporal con TTL corto):
    - `id` (UUID PK)
    - `keycloak_user_id` (VARCHAR NOT NULL)
    - `payload_encrypted` (TEXT NOT NULL — tokens de Keycloak retenidos temporalmente cifrados)
    - `attempts` (INT DEFAULT 0)
    - `expires_at` (TIMESTAMPTZ NOT NULL — 5 minutos)
    - `consumed_at` (TIMESTAMPTZ NULL)

### 3.2 Configuración y variables de entorno (`apps/api`)
- [ ] Documentar en `apps/api/.env.example`:
  - `TWO_FACTOR_ENCRYPTION_KEY` (clave de 32 bytes en hex/base64 para AES-256-GCM)
  - `TWO_FACTOR_ISSUER` (ej. `ENDE Corani - Registro Documental`)
  - `TWO_FACTOR_CHALLENGE_TTL_SECONDS` (por defecto `300`)
  - `TWO_FACTOR_MAX_ATTEMPTS` (por defecto `5`)

### 3.3 Backend (`apps/api/src/modules/auth` y `seguridad`)
- [ ] Implementar servicio `TwoFactorService` con:
  - Generación de secretos Base32 + URI estándar `otpauth://totp/...`
  - Generación de QR en Data URL / SVG para enviar al frontend
  - Validación TOTP RFC 6238 con ventana de tolerancia `±1` paso de 30s y protección anti-reuso del último código aceptado
  - Cifrado y descifrado AES-256-GCM para secretos y desafíos temporales
  - Generación y verificación de 8–10 códigos de respaldo de un solo uso
- [ ] Actualizar el flujo de inicio de sesión (`AuthController` / `AuthService`):
  - `POST /api/v1/auth/login`: valida credenciales en Keycloak; si el usuario tiene 2FA local activo, retiene los tokens cifrados en un desafío temporal (5 min) y retorna `{ requiresTwoFactor: true, challengeToken }` sin exponer todavía `accessToken` ni `refreshToken`.
  - `POST /api/v1/auth/login/verify-2fa`: recibe `{ challengeToken, code }` (acepta TOTP de 6 dígitos o código de respaldo), valida intentos máximos y expiración, y entrega la sesión completa (`accessToken`, `refreshToken`, `user`).
- [ ] Endpoints de autoservicio en `/perfil` (solo para `@CurrentUser()`):
  - `POST /api/v1/auth/mi-2fa/iniciar`: genera secreto pendiente, URI `otpauth://`, clave manual y QR para mostrar en `/perfil`.
  - `POST /api/v1/auth/mi-2fa/confirmar`: valida el primer código de 6 dígitos, marca `enabled = true` y devuelve por única vez los códigos de respaldo.
  - `POST /api/v1/auth/mi-2fa/desactivar`: requiere un código TOTP válido (o código de respaldo) para desactivar 2FA.
  - `POST /api/v1/auth/mi-2fa/codigos-respaldo/regenerar`: invalida los códigos anteriores y genera un nuevo lote previa validación de código TOTP.
- [ ] Actualizar módulo de **Seguridad** (`apps/api/src/modules/seguridad`):
  - Mostrar estado de 2FA local del usuario y permitir al administrador restablecerlo en caso de pérdida del teléfono.
  - Registrar todas las acciones en `AuditoriaService` (`PERFIL_2FA_ACTIVADO`, `PERFIL_2FA_DESACTIVADO`, `PERFIL_2FA_CODIGO_RESPALDO_USADO`, `USUARIO_2FA_RESTABLECIDO`).

### 3.4 Frontend (`apps/web/src/modules/perfil`, `auth` y `seguridad`)
- [ ] En **Mi Perfil** (`apps/web/src/modules/perfil/pages/PerfilPage.tsx`):
  - Botón **"Activar 2FA"** que abre el flujo guiado en pantalla:
    1. Muestra el **código QR** renderizado + clave manual con botón copiar.
    2. Campo de verificación de **6 dígitos** para confirmar y activar en el mismo lugar.
    3. Pantalla final con **códigos de respaldo** (copiar / descargar `.txt`) y confirmación de guardado.
  - Cuando 2FA está activo: mostrar estado, fecha de activación, cantidad de códigos de respaldo restantes, botón para regenerar códigos y botón para desactivar (pidiendo código OTP actual).
- [ ] En **Login** (`apps/web/src/modules/auth/pages/LoginPage.tsx` y `auth.store.ts`):
  - Guardar `challengeToken` en memoria durante el Paso 2 del login.
  - Permitir alternar entre **código de 6 dígitos** y **código de respaldo**.
  - Mostrar contador de expiración o volver automáticamente al Paso 1 si el desafío expira.
- [ ] En **Seguridad** (`UsuarioTwoFactorDialog.tsx`):
  - Reflejar el estado de 2FA gestionado por la plataforma y mantener la acción de restablecimiento administrativo.

### 3.5 Pruebas y seguridad
- [ ] Pruebas unitarias de `TwoFactorService` (generación/validación TOTP, ventana de tiempo, códigos de respaldo de un solo uso, cifrado/descifrado AES-256-GCM, bloqueo por exceso de intentos y expiración de `challengeToken`).
- [ ] Pruebas unitarias de `AuthService` para el flujo `login -> challengeToken -> verify-2fa`.
- [ ] Verificar limpieza periódica o expiración automática de desafíos vencidos en `auth_two_factor_challenges`.

---

## 4. Criterios de aceptación

1. Un usuario sin permisos administrativos puede ingresar a `/perfil`, escanear el código QR directamente en pantalla y activar 2FA sin abrir la consola de Keycloak.
2. Al cerrar sesión y volver a ingresar en `/login`, no recibe tokens hasta completar correctamente el paso 2 con su código de 6 dígitos o código de respaldo.
3. Un código de respaldo solo puede usarse una vez.
4. Un administrador puede restablecer el 2FA de un usuario desde `/seguridad` si pierde su dispositivo móvil, quedando el evento registrado en Auditoría.
