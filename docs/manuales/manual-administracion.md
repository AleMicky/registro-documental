# Manual de Administración — Repositorio Digital de Proyectos (ENDE CORANI)

> **Entregable Paso 14** · Dirigido a: Administrador DTIC y Administrador de Repositorio / Biblioteca.

---

## 1. Arquitectura de la Plataforma
- **Identidad y Control de Acceso:** **Keycloak** (usuarios, roles granulares, grupos organizacionales `GG`, `GAF`, `GPP`, `GOM`, `GRS`, 2FA) sincronizado con Alfresco.
- **Gestor de Contenidos y Búsqueda OCR/Full-Text:** **Alfresco Community** + OpenSearch + modelo personalizado `infrastructure/alfresco/model/ende-documental-model.xml` (`ende:fichaDocumental` y `ende:fichaExpediente`).
- **Base de Datos de Negocio y Catálogos:** **PostgreSQL 17** (migraciones idempotentes `001`–`011` en `apps/api/src/database/migrations/`).
- **Aplicación Institucional:** API NestJS (`apps/api`) + Portal Web React/Vite (`apps/web`).

---

## 2. Administración de Usuarios, Roles y Grupos (`/seguridad` — Solo Keycloak)

> **Regla institucional:** Todos los usuarios, roles y grupos se administran exclusivamente en **Keycloak** desde `/seguridad` y se sincronizan hacia Alfresco.

1. **Grupos:** se toman de Active Directory o se crean en **Seguridad → Grupos** (`GG`, `GAF`, `GPP`, `GOM`, `GRS`).
2. **Permisos sobre documentos:** los controla **Alfresco**. Asigne a cada grupo un rol en el sitio o carpeta (`Consumer`, `Contributor`, `Collaborator`, `Manager`).
3. **Flujo documental:** para cambiar el estado de un documento (revisar, observar, aprobar) se requiere permiso de edición en Alfresco.
4. **Reconciliación Keycloak ↔ Alfresco:**
   - Ir a **Seguridad → Sincronización** para previsualizar y reconciliar usuarios y grupos entre Keycloak y Alfresco.

---

## 3. Administración de Catálogos, Parámetros y Plantillas (`/catalogos`)

Todos los valores del sistema son parametrizables sin tocar código:
- **Tipos y Retención:** Tipos documentales (28 códigos oficiales ENDE CORANI), plazos de retención y disposición final.
- **Especialidades:** 13 códigos oficiales (`ARQ`, `CIV`, `HID`, `GEO`, `TOP`, `HLG`, `COS`, `ING`, `MEC`, `ELE`, `EME`, `AMB`, `OTR`).
- **Etapas:** 14 etapas del ciclo de vida (`ET01`–`ET14`).
- **Palabras Clave:** Catálogo controlado con categoría, **sinónimos** (usados automáticamente en búsqueda) y aprobación de nuevos términos.
- **Formatos:** Extensiones autorizadas (PDF, DOCX, XLSX, DWG, DXF, RVT, IFC, SHP, GPKG, KML, JPG, MP4, etc.).
- **Matriz Codificación:** Reglas oficiales de cada segmento de `EC-PRY-PPP-ETEE-ESP-TD-NNN-RVXX`.
- **Parámetros:** Prefijos (`INSTITUCION_PREFIJO=EC`, `PROYECTO_PREFIJO=PRY`, `REVISION_PREFIJO=RV`), dígitos correlativos y aspectos de Alfresco (`ALFRESCO_ASPECT_DOCUMENTO=ende:fichaDocumental`).
- **Plantillas ACL:** Plantillas jerárquicas de carpetas (**Estructura Base Ciclo de Vida — 10 Áreas** y **Proyecto a Diseño Final — ENDE Corani**).

---

## 4. Despliegue de Migraciones y Modelo Alfresco

```bash
# 1. Aplicar migraciones pendientes en PostgreSQL
bun run db:migrate
bun run db:migrate:status

# 2. Verificar compilación y pruebas
bun run build:api
bun run build:web
bun run --cwd apps/api test
```

Para actualizar el modelo XML de Alfresco (`infrastructure/alfresco/model/ende-documental-model.xml`), reiniciar el contenedor de Alfresco y confirmar la indexación en OpenSearch.

---

## 5. Respaldo, Verificación y Recuperación (DTIC)

1. **Ejecutar respaldo sincronizado (ContentStore → BD Alfresco → BD App):**
   ```bash
   ./infrastructure/scripts/backup-all.sh
   ```
2. **Verificar integridad del respaldo (SHA-256 + tar + dumps):**
   ```bash
   ./infrastructure/scripts/verify-backup.sh ./backups/<TIMESTAMP>
   ```
3. **Política recomendada:** Respaldo diario automatizado con retención mínima de 14 días (`RETENTION_DAYS=14`) y prueba trimestral de restauración en entorno de contingencia.

---

## 6. Auditoría y Trazabilidad (`/auditoria`)
- Todas las acciones críticas (consultas, descargas, cargas, ediciones, versionados, transiciones de flujo, aprobaciones, cambios de catálogos y seguridad) quedan registradas en `auditoria_logs`.
- Filtrar por usuario, acción, recurso o rango de fechas y exportar a **CSV** compatible con Excel para revisiones periódicas.
