# Guía de Backup, Restauración y Endurecimiento en Producción

## 1. Variables de entorno críticas

Copia `.env.example` a `.env` en la raíz del repositorio y reemplaza todas las credenciales:

- `ALFRESCO_DB_PASSWORD`: contraseña de PostgreSQL interno de Alfresco.
- `ALFRESCO_SHARED_SECRET`: secreto compartido entre Alfresco y `batch-indexer`.
- `ACTIVEMQ_ADMIN_PASSWORD`: contraseña del broker ActiveMQ.
- `BIND_IP_OPENSEARCH_DASHBOARDS=127.0.0.1`: evita exponer el panel de OpenSearch (`:5601`) fuera del servidor.
- Variables de la API (en el mismo `.env` raíz):
  - `SEGURIDAD_ADMIN_ROLES=registro_admin`
  - `CONFIDENCIALIDAD_RESERVADA_ROLES=registro_admin,registro_reservado`

## 2. Migraciones de base de datos (`registro_documental`)

Aplicar en orden sobre PostgreSQL de la aplicación:

```bash
psql -h localhost -p 5434 -U registro_app -d registro_documental \
  -f apps/api/src/database/migrations/001_add_area_confidencialidad.sql

psql -h localhost -p 5434 -U registro_app -d registro_documental \
  -f apps/api/src/database/migrations/002_create_auditoria_logs.sql
```

## 3. Respaldo sincronizado

El script `infrastructure/scripts/backup-all.sh` garantiza el orden consistente obligatorio para Alfresco (**ContentStore antes de PostgreSQL**):

```bash
chmod +x infrastructure/scripts/backup-all.sh
BACKUP_ROOT=/var/backups/registro-documental RETENTION_DAYS=30 \
  ./infrastructure/scripts/backup-all.sh
```

Genera en cada corrida:
- `alfresco-contentstore.tar.gz` (binarios físicos de Alfresco)
- `alfresco-db.dump` (metadatos, nodos, ACL y versiones de Alfresco)
- `registro-documental-db.dump` (expedientes, fichas documentales y auditoría)
- `SHA256SUMS` (verificación de integridad)

## 4. Restauración ante desastres

1. Detener `alfresco`, `batch-indexer` y `apps/api`.
2. Verificar integridad con `sha256sum -c SHA256SUMS`.
3. Restaurar `alfresco-contentstore.tar.gz` sobre el volumen `alf-repo-data`.
4. Restaurar `alfresco-db.dump` con `pg_restore --clean --if-exists`.
5. Restaurar `registro-documental-db.dump` con `pg_restore --clean --if-exists`.
6. Iniciar los servicios; `batch-indexer` reindexará automáticamente OpenSearch si el índice se recreó limpio.

## 5. Activación opcional del Modelo XML personalizado

El archivo `infrastructure/alfresco/model/ende-documental-model.xml` define los aspectos `ende:fichaDocumental` y `ende:fichaExpediente`. Puedes activarlo desde **Alfresco Share → Herramientas de administración → Gestor de modelos (Model Manager)** o empaquetarlo como JAR en `infrastructure/alfresco/alfresco/modules/jars/`.
