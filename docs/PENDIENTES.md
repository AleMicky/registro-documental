# Pendientes de Implementación — ENDE Registro Documental

Este documento registra las funcionalidades planificadas para fases posteriores.

---

## 1. Módulo de Expedientes integrado con Flowable (BPMN 2.0)

**Estado:** Pendiente (se retiró temporalmente la interfaz básica de Expedientes y sus endpoints REST hasta integrarlo con Flowable).

### Alcance planificado
- **Motor BPMN 2.0 (`Flowable`):**
  - Levantar contenedor `flowable/flowable-rest` en `docker-compose.prod.yml` conectado a PostgreSQL.
  - Crear cliente/servicio de integración en `apps/api/src/integrations/flowable/`.
- **Expedientes dirigidos por procesos BPMN:**
  - Re-habilitar la interfaz de **Expedientes** (`apps/web/src/modules/expedientes/`) y sus endpoints REST (`apps/api/src/modules/expedientes/`).
  - Permitir asociar a cada **Sitio** (`/repositorio/sitios/:siteId`) el/los procesos BPMN de Flowable aplicables a sus expedientes y trámites.
  - Sincronizar estados del expediente (`BORRADOR → EN_TRAMITE → ARCHIVADO / CERRADO`) y metadatos de Alfresco automáticamente al completar tareas en Flowable.
- **Bandeja de Tareas y Seguimiento:**
  - Vista de **Mis Tareas** filtrada por usuario y grupos de **Keycloak** (`candidateGroups`).
  - Acciones de aprobar, observar, derivar y rechazar con comentarios, historial de pasos y alertas de vencimiento (SLA).

> **Nota técnica:** La tabla `expedientes` y la relación `documentos.expediente_id` se mantienen intactas en PostgreSQL para facilitar la reactivación sin migraciones destructivas.
