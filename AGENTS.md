# AGENTS.md — Reglas del Proyecto ENDE Registro Documental

Este repositorio sigue reglas estrictas de arquitectura y modularización detalladas en [.agents/rules/arquitectura-y-estandar-codigo.md](./.agents/rules/arquitectura-y-estandar-codigo.md).

## Resumen Obligatorio

1. **Separación estricta y archivos pequeños (<= 250–300 líneas):**
   - Nunca mezclar múltiples recursos/dominios en un mismo archivo.
   - En `apps/api`: un archivo por recurso en `entities/`, `dto/`, `services/`, `controllers/`, `types/` y `*.spec.ts`.
   - En `apps/web`: un componente por archivo; respetar `modules/<modulo>/{types,schemas,services,hooks,components,pages}`.
2. **Auditoría en `apps/api`:** Toda entidad nueva debe heredar de `AuditableEntity` (`apps/api/src/common/entities/auditable.entity.ts`) y usar `buildCreateAudit` / `buildUpdateAudit`.
3. **Usuarios, roles y grupos SOLO en Keycloak:** Prohibido crear tablas extra en PostgreSQL para usuarios, perfiles, roles o grupos; todo se gestiona en **Keycloak** (`KeycloakAdminService` / JWT `user.roles`) y se sincroniza con Alfresco.
4. **Cero valores quemados (hardcoded) y sincronización con Alfresco:** Nunca quemar prefijos (`EC`, `PRY`, `RV`), listas cerradas de estados, niveles de confidencialidad ni catálogos en código; todo debe ser parametrizable desde PostgreSQL (`cat_parametros_repositorio`, `cat_estados_documentales`, `cat_niveles_confidencialidad`, etc.) y sincronizado con Alfresco (`AlfrescoMetadatosSyncService` / `ende:fichaDocumental`).
5. **Formularios en `apps/web`:** Usar siempre **Zod + `react-hook-form` (`zodResolver`)** y el componente `FormField`.
6. **Arquitectura Frontend:** Usar siempre **Services** (`@/lib/api`), **React Query** (con query keys centralizadas), **Zustand** (`@/store`) para estado global de UI y **componentes reutilizables** (`@/components/common`, `@/components/ui`, `CatalogosUi`, etc.) respetando el diseño existente sin romperlo.
7. **Verificación obligatoria:** Ejecutar `bun run build:api`, `bun run build:web` y `bun run --cwd apps/api test` al cerrar cada bloque de cambios.
