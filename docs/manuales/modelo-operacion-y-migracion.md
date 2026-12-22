# Modelo de Migración Progresiva y Operación Permanente (Pasos 17 y 18)

> **Entregable Pasos 17 y 18** · ENDE CORANI S.A. (GPP + DTIC).

---

## 1. Plan de Migración Progresiva (Paso 17)

La incorporación de documentación histórica y nuevos proyectos se realiza de forma escalonada, **evitando cargas masivas sin depuración previa**:

```text
Diagnóstico → Diseño → Plataforma → Depuración → Piloto GPP → Validación → Ajustes → Aprobación Institucional → Migración Progresiva por Gerencia
```

### Etapas de Escalamiento
1. **Ola 1 — Piloto GPP:** 2–3 proyectos representativos (hidroeléctrico, eólico, civil) depurados y validados.
2. **Ola 2 — Resto de GPP:** Incorporación progresiva del portafolio histórico de proyectos de la Gerencia de Planificación y Proyectos (usando `codigo_origen` y `fecha_no_identificada` cuando falten datos históricos).
3. **Ola 3 — Expansión Intergerencial:** Habilitación de grupos `GOM` (Operación y Mantenimiento), `GAF`, `GRS` y `GG` en Keycloak + Alfresco.

### Reglas de Depuración Obligatoria antes de Cargar (Paso 11)
- Eliminar duplicados previa validación del responsable.
- Separar versión vigente de versiones obsoletas (cargar obsoletas en estado `ARCHIVADO`/`OBSOLETO` solo si tienen valor histórico).
- Verificar legibilidad de archivos y digitalizar documentos físicos priorizados en PDF con OCR.

---

## 2. Modelo Permanente de Operación, Mantenimiento y Mejora Continua (Paso 18)

### Gobernanza y Responsables
- **Responsable Institucional del Repositorio (GPP / Biblioteca):** Aprueba cambios en catálogos, nuevas palabras clave, plantillas de carpetas y normas de codificación.
- **Responsable Técnico (DTIC):** Administra infraestructura Docker/Alfresco/PostgreSQL/Keycloak, respaldos, monitoreo de almacenamiento, disponibilidad y seguridad.
- **Responsables Documentales por Gerencia:** Velan por la calidad de metadatos, revisión periódica de accesos de su personal y depuración de nuevos proyectos.

### Rutinas Periódicas Obligatorias

| Frecuencia | Actividad | Responsable | Herramienta / Procedimiento |
| :--- | :--- | :--- | :--- |
| **Diaria** | Respaldo sincronizado automático (ContentStore + BD Alfresco + BD App) | DTIC | `infrastructure/scripts/backup-all.sh` |
| **Semanal** | Verificación de integridad de respaldos y espacio en disco | DTIC | `infrastructure/scripts/verify-backup.sh` + `/repositorio` → Sistema |
| **Mensual** | Revisión de bitácora de auditoría y alertas de retención | Admin Biblioteca + DTIC | `/auditoria` (export CSV) + `/catalogos` |
| **Trimestral** | Revisión de usuarios activos, grupos y roles en Keycloak + prueba de restore | DTIC + Gerencias | `/seguridad` (Keycloak ↔ Alfresco) |
| **Semestral** | Evaluación del sistema, depuración de palabras clave y actualización de manuales | GPP + DTIC | `docs/manuales/` + `/catalogos` |
