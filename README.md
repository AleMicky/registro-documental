# ENDE Registro Documental

Plataforma institucional de gestión documental.

## Tecnologías

- React + TypeScript
- Vite
- NestJS
- Bun Workspaces
- Keycloak
- Alfresco Community
- PostgreSQL

## Estructura

- `apps/web`: aplicación frontend (React + Vite)
- `apps/api`: API institucional (NestJS)
- `packages/contracts`: contratos compartidos
- `packages/shared`: utilidades compartidas
- `infrastructure`: infraestructura (Alfresco, scripts de respaldo)
- `docs`: documentación técnica y de despliegue

## Configuración inicial

### 1. Variables de entorno (centralizadas en raíz)

Todas las aplicaciones (`apps/api`, `apps/web`) y los servicios de infraestructura (`docker-compose.yml` e `infrastructure/alfresco/docker-compose.yml`) leen las variables desde el archivo `.env` ubicado en la **raíz del repositorio**.

```bash
cp .env.example .env
```

Edita `.env` con las credenciales de tu entorno (PostgreSQL, Keycloak y Alfresco).

### 2. Instalar dependencias

```bash
bun install
```

### 3. Infraestructura y base de datos

Levantar PostgreSQL de la aplicación:

```bash
bun run infra:db:up
```

Aplicar migraciones de base de datos:

```bash
bun run db:migrate
```

Levantar stack de Alfresco (usando el `.env` de la raíz):

```bash
bun run infra:alfresco:up
```

## Desarrollo

Backend (`apps/api`):

```bash
bun run dev:api
```

Frontend (`apps/web`):

```bash
bun run dev:web
```

## Compilación y verificación

```bash
bun run build:api
bun run build:web
```
