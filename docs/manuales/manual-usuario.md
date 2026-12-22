# Manual de Usuario — Repositorio Digital de Proyectos (ENDE CORANI)

> **Entregable Paso 14** · Dirigido a: Responsables de Proyecto, Revisores Técnicos, Aprobadores, Usuarios Autorizados y Consultores.

---

## 1. Ingreso al Sistema
1. Abrir el portal web institucional e ingresar con sus credenciales de **Keycloak**.
2. Sus botones y acciones visibles se ajustan automáticamente a sus roles de Keycloak (por ejemplo, usuarios con rol `doc_consultar` sin `doc_descargar` podrán ver documentos en línea sin opción de descarga).

---

## 2. Gestión de Proyectos (`/expedientes`)
1. Presionar **«Nuevo proyecto»**.
2. Dejar el campo **Código** vacío para que el sistema asigne automáticamente el siguiente correlativo permanente (`PRY-001`, `PRY-002`...).
3. Ingresar el **Nombre oficial**, **Tipo de proyecto**, **Gerencia/Unidad responsable** y seleccionar una **Plantilla de estructura documental** (ej. *Proyecto a Diseño Final* o *Estructura Base Ciclo de Vida*).
4. Al guardar, el sistema crea automáticamente toda la estructura de carpetas en Alfresco.

---

## 3. Carga de Documentos y los 18 Metadatos (`/documentos/nuevo`)
1. Arrastrar o seleccionar el archivo digital.
2. En **Clasificación**, seleccionar **Proyecto**, **Tipo documental** y **Nivel de confidencialidad** (`Público`, `Interno`, `Confidencial`, `Restringido`).
3. En **Metadatos Técnicos ENDE CORANI**, completar:
   - **Etapa del proyecto** (`ET01`–`ET14`) y **Especialidad** (`CIV`, `HID`, `ARQ`, `GEO`, `TOP`, `HLG`, `COS`, `ING`, `MEC`, `ELE`, `EME`, `AMB`, `OTR`).
   - Presionar **«Sugerir `EC-PRY-...`»** para generar la vista previa del código oficial (`EC-PRY-001-ET04-CIV-MEM-001-RV00`). Si deja el campo código vacío con esos 4 datos seleccionados, el sistema lo genera y renombra el archivo automáticamente al guardar.
   - Si es documentación histórica sin fecha o con código anterior, marcar **«Fecha no identificada»** y registrar el **Código de origen**.
   - Completar **Responsable/Custodio**, **Elaboró**, **Revisó**, **Aprobó** (solo si cuenta con aprobación formal y **Evidencia**), **Proyectos relacionados** y seleccionar entre **3 y 8 Palabras clave**.

---

## 4. Consulta, Descarga y Versiones (`RV00`, `RV01`...)
- **Consultar en línea:** Hacer clic sobre cualquier fila del listado para abrir el visor integrado.
- **Descargar:** Disponible únicamente para usuarios con rol `doc_descargar`.
- **Subir nueva revisión:** En el menú de acciones (`...`) → **Subir nueva versión**. El sistema conserva el código base, incrementa automáticamente la revisión (`RV00 → RV01 → RV02...`) y mantiene todas las versiones anteriores accesibles en el historial.

---

## 5. Flujo de Gestión Documental (`Flujo y revisiones`)
Desde el menú de acciones (`...`) → **Flujo y revisiones** en `/documentos`:
1. **Enviar a revisión:** Pasa el documento de `BORRADOR` a `EN_REVISION`.
2. **Registrar observaciones (Revisor Técnico):** Pasa a `OBSERVADO` dejando comentario obligatorio.
3. **Marcar como corregido:** Pasa a `CORREGIDO` y luego se reenvía a `EN_REVISION`.
4. **Aprobar (Aprobador):** Pasa a `APROBADO` exigiendo evidencia verificable (acta/resolución).
5. **Publicar como vigente:** Pasa a `VIGENTE` y marca automáticamente cualquier revisión previa como `SUSTITUIDO`.
6. En el mismo diálogo se pueden consultar todas las revisiones `RVXX`, descargar versiones históricas autorizadas y revisar el historial completo de observaciones.

---

## 6. Búsqueda Avanzada (`/buscar`)
1. Escribir texto libre (busca por OCR/contenido completo dentro de PDFs/Word y por código/título).
2. Combinar con filtros de **Proyecto**, **Tipo documental**, **Especialidad**, **Etapa**, **Estado**, **Confidencialidad**, **Palabra clave** (resuelve automáticamente sinónimos del catálogo, por ejemplo buscar `penstock` encuentra documentos etiquetados con `Tubería de presión`) y el interruptor **«Solo vigentes»**.
