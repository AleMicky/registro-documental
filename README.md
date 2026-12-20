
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

- apps/web: aplicación frontend
- apps/api: API institucional
- packages/contracts: contratos compartidos
- packages/shared: utilidades compartidas
- infrastructure: infraestructura
- docs: documentación

## Desarrollo

Instalar dependencias:

```bash
bun install
```

Frontend:

```bash
bun run dev:web
```

Backend:

```bash
bun run dev:api
```
