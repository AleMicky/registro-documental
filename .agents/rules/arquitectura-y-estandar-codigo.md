---
trigger: always_on
description: Reglas obligatorias de arquitectura, modularización, diseño y calidad de código para apps/api (NestJS) y apps/web (React + Vite).
---

# Reglas de Arquitectura y Estándar de Código — ENDE Registro Documental

Estas reglas son **obligatorias** en toda implementación nueva o refactorización realizada en el repositorio.

---

## 1. Reglas Generales de Modularización y Tamaño de Archivo

- **Un archivo = una responsabilidad / un dominio.** Nunca agrupar múltiples entidades, múltiples servicios, múltiples controladores o múltiples pantallas/tabs en un solo archivo.
- **Límite de líneas por archivo:** Mantener los archivos concisos (objetivo **<= 250 líneas**; máximo estricto **300 líneas**). Si un archivo crece más allá de eso, dividir en subcomponentes, helpers, servicios o DTOs dedicados.
- **Respetar estrictamente la estructura existente del monorepo** y no romper convenciones ni diseños ya implementados.

---

## 2. Reglas de Backend (`apps/api` — NestJS + TypeORM + PostgreSQL)

### 2.1 Separación por Capas y por Recurso/Dominio
Dentro de cada módulo (`apps/api/src/modules/<modulo>/`), separar siempre por carpeta y por recurso individual:
- `entities/<recurso>.entity.ts` — Una entidad por archivo.
- `dto/<recurso>.dto.ts` — DTOs propios de ese recurso (con `class-validator` y `@nestjs/swagger`).
- `services/<recurso>.service.ts` — Un servicio enfocado por recurso o subdominio.
- `services/<recurso>.service.spec.ts` — Tests unitarios en Vitest (`vi.fn()`) junto al servicio.
- `controllers/<recurso>.controller.ts` — Un controlador enfocado por recurso.
- `types/<recurso>.types.ts` — Interfaces y tipos de respuesta separados.
- `guards/` / `utils/` — Guards y funciones puras reutilizables.
- `index.ts` — Barrel exports limpios en cada carpeta.

**Prohibido:** Crear archivos monolíticos como `catalogos-maestros.service.ts` o `catalogos-maestros.controller.ts` que mezclen 4–5 recursos distintos. Cada recurso (`especialidades`, `etapas`, `palabras-clave`, `formatos`, `matriz-codificacion`, etc.) debe tener su propio DTO, Service, Controller y Spec.

### 2.2 Auditoría Obligatoria (`AuditableEntity`)
- **Toda entidad nueva** en TypeORM **debe heredar de `AuditableEntity`** (`apps/api/src/common/entities/auditable.entity.ts`).
- Toda tabla nueva en SQL debe incluir las columnas estándar:
  - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
  - `creado_por VARCHAR(120) NOT NULL`
  - `actualizado_por VARCHAR(120) NULL`
  - `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
  - `updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
- Al crear o actualizar registros, poblar siempre con `buildCreateAudit(user)` y `buildUpdateAudit(user)` (`apps/api/src/common/utils/audit.util.ts`) y registrar el evento relevante en `AuditoriaService`.

### 2.3 Seguridad, Parametrización, Alfresco y Migraciones
- **Usuarios, roles y grupos EXCLUSIVAMENTE en Keycloak (y sincronizados con Alfresco):** **Prohibido** crear tablas extra en PostgreSQL para almacenar usuarios, perfiles, roles o grupos. Toda autenticación, autorización y gestión de identidad se resuelve contra **Keycloak** (`KeycloakAdminService` y roles del JWT `user.roles`) y se sincroniza con Alfresco mediante `SeguridadService`.
- **Cero valores quemados (hardcoded):** Nunca quemar prefijos de codificación (`EC`, `PRY`, `RV`), listas cerradas de estados, niveles de confidencialidad, especialidades, etapas o tipos documentales en código rígido. Todo debe ser parametrizable mediante catálogos en PostgreSQL (`cat_parametros_repositorio`, `cat_estados_documentales`, `cat_niveles_confidencialidad`, etc.) y **sincronizado dinámicamente con las propiedades de Alfresco** (`ende:fichaDocumental` / `ende:fichaExpediente`).
- Toda migración SQL en `apps/api/src/database/migrations/` debe ser idempotente (`IF NOT EXISTS`, `ON CONFLICT DO NOTHING`) y compatible hacia atrás.
- Verificar siempre con `bun run build:api` y `bun run --cwd apps/api test`.

---

## 3. Reglas de Frontend (`apps/web` — React + TypeScript + Vite)

### 3.1 Estructura Obligatoria por Módulo
Respetar la estructura estándar de cada módulo en `apps/web/src/modules/<modulo>/`:
- `types/<recurso>.types.ts` — Tipos TypeScript del dominio.
- `schemas/<recurso>.schema.ts` — **Esquemas Zod** obligatorios para validación de formularios.
- `services/<recurso>.service.ts` — Llamadas HTTP aisladas usando `@/lib/api` (nunca llamar `api.get/post` directamente desde componentes).
- `hooks/<modulo>.keys.ts` y `hooks/use<Recurso>.ts` — **React Query** (`useQuery`, `useMutation`, invalidaciones por keys).
- `components/<Componente>.tsx` — Un componente por archivo, pequeño y enfocado.
- `pages/<Modulo>Page.tsx` — Composición limpia de tabs/vistas sin lógica pesada inline.

### 3.2 Formularios: Siempre Zod + React Hook Form
- **Todo formulario (crear, editar, filtrar complejo)** debe usar **`zod` + `react-hook-form` + `@hookform/resolvers/zod` (`zodResolver`)**.
- **Prohibido:** Formularios con múltiples `useState` sueltos sin validación Zod.
- Mostrar siempre los errores de campo mediante el componente reutilizable `FormField` (`@/components/common`).

### 3.3 Estado y Datos
- **Estado de servidor:** Siempre con **TanStack React Query** (hooks dedicados + query keys centralizadas).
- **Estado global de cliente / UI:** Usar **Zustand** (`apps/web/src/store/`) cuando se requiera estado compartido entre vistas o layout.
- **Llamadas HTTP:** Siempre encapsuladas en `services/*.service.ts`.

### 3.4 Diseño y Componentes Reutilizables
- **Respetar estrictamente el diseño visual existente** (tipografía compacta, espaciados, variantes de badges, headers y tarjetas). No introducir estilos ad-hoc que rompan la coherencia visual.
- **Reutilizar siempre los componentes existentes** antes de crear nuevos:
  - `@/components/common`: `PageContainer`, `PageHeader`, `FormField`, `ErrorAlert`, `SearchInput`, `ConfirmDialog`, etc.
  - `@/components/ui`: `Button`, `Badge`, `Card`, `Dialog`, `Input`, `Select`, `Table`, `Tabs`, `Skeleton`, `Switch`, etc.
  - Componentes compartidos del módulo (por ejemplo, en `catalogos`: `CompactCatalogCard`, `CatalogStatusBadge`, `StatusFilterPills`, `COMPACT_TABLE_CLASS`, `FormSection`, `SwitchCard` de `CatalogosUi.tsx`).
- Extraer componentes genéricos reutilizables cuando un patrón (ej. tabla compacta con filtro de estado y diálogo de alta) se repita en 2 o más vistas.

### 3.5 Verificación
- Verificar siempre con `bun run build:web` (0 errores de TypeScript y bundle limpio).
