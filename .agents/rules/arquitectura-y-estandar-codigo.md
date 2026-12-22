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

### 3.4 Diseño UX/UI, Layout y Prevención de Deformaciones
- **Respetar estrictamente el diseño visual existente** (tipografía compacta, espaciados, variantes de badges, headers y tarjetas). No introducir estilos ad-hoc que rompan la coherencia visual.
- **Reutilizar siempre los componentes existentes** antes de crear nuevos:
  - `@/components/common`: `PageContainer`, `PageHeader`, `FormField`, `ErrorAlert`, `SearchInput`, `ConfirmDialog`, etc.
  - `@/components/ui`: `Button`, `Badge`, `Card`, `Dialog`, `Input`, `Select`, `Table`, `Tabs`, `Skeleton`, `Switch`, etc.
  - Componentes compartidos del módulo (por ejemplo, en `catalogos`: `CompactCatalogCard`, `CatalogStatusBadge`, `StatusFilterPills`, `COMPACT_TABLE_CLASS`, `FormSection`, `SwitchCard` de `CatalogosUi.tsx`).
- Extraer componentes genéricos reutilizables cuando un patrón (ej. tabla compacta con filtro de estado y diálogo de alta) se repita en 2 o más vistas.

#### Reglas Obligatorias de UX/UI y Layout (Anti-Deformación)
1. **Prevención de desbordamiento en Grid y Flex (`min-w-0`):**
   - Toda columna de `grid` o hijo flexible (`flex-1`) que contenga texto truncable, tablas, tabs o tarjetas **debe llevar `min-w-0`** para evitar que el contenido rompa el ancho del viewport.
   - Todo texto largo (títulos, rutas, descripciones) debe usar `truncate` o `line-clamp-*` o `break-words` según corresponda.
2. **Cabeceras de Tarjeta (`Card`):**
   - `Card` en este proyecto tiene `gap-6 py-6` y `CardHeader` usa `grid` con `[.border-b]:pb-6`. **Nunca** combinar `CardHeader` con `flex` + `border-b` + `py-3` (provoca padding inferior desigual y desalineación).
   - Para tarjetas compactas con barra de título y acciones, usar `Card className="gap-0 overflow-hidden border-border/80 py-0"` con un `<div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-border/70 px-4 py-3">` y `<CardContent className="p-4">`.
3. **Controles de Formulario Alineados y Ancho Completo:**
   - En shadcn/ui, `SelectTrigger` usa `w-fit` por defecto: **siempre** agregar `w-full` en `SelectTrigger` dentro de formularios y grillas (`className="h-9 w-full text-xs"`).
   - Todos los controles de una misma fila (`Input`, `SelectTrigger`, `AuthorityAutocomplete`, `Button` de acción) deben compartir la misma altura (`h-9` en formularios, `h-8` en toolbars) y alinearse con `items-end` o `items-start` de forma consistente; **nunca** mezclar un `FormField` con controles extra arriba en una sola columna de una fila alineada.
   - Agrupar campos relacionados en bloques visuales con subtítulo (`FormSection` / separador sutil) y usar tarjetas de interruptor uniformes (`SwitchCard` o patrón equivalente con `cursor-pointer`, borde activo y estado visual atenuado cuando el control maestro está desactivado).
4. **Tablas sin Doble Borde ni Desbordamiento:**
   - El componente `Table` (`@/components/ui/table`) ya incluye su propio contenedor con `overflow-x-auto rounded-lg border` y `TableCell` aplica `whitespace-nowrap`.
   - **Nunca** colocar `<Table>` directamente dentro de `<CardContent className="p-0">` (genera doble borde pegado). Envolver siempre con padding (`p-3 sm:p-4`) y usar `whitespace-normal` en celdas con descripciones o texto multilínea.
5. **Jerarquía Visual, Espaciado y Responsive:**
   - Mantener una jerarquía clara: Breadcrumb/Header → Resumen o Barra de estado → Tabs (`overflow-x-auto`, `w-max` o `inline-flex`) → Contenido principal.
   - Usar `tabular-nums` en contadores y números, `font-mono` en códigos/rutas/IDs, y estados vacíos (`EmptyState`) o skeletons proporcionales al layout final para evitar saltos de pantalla (*layout shift*).

### 3.5 Verificación
- Verificar siempre con `bun run build:web` (0 errores de TypeScript y bundle limpio).
