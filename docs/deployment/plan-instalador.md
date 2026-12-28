# Plan de implementación: instalador guiado

## 1. Objetivo

Que una persona sin conocimientos de Linux ni de Docker pueda instalar el sistema ejecutando **una sola orden** y respondiendo menús en español. No edita archivos ni escribe comandos de Docker.

## 2. Supuestos (por confirmar)

- Servidor **Ubuntu Server 24.04 LTS**, con internet y acceso de administrador.
- Alguien le entrega la carpeta del sistema ya copiada en el servidor y la orden para iniciar: `sudo ./instalar.sh`.
- Keycloak ya existe y el instalador tiene un usuario administrador para configurarlo.

## 3. Lo que ve la persona

1. **Bienvenida y revisión del equipo:** memoria, disco, internet y puertos libres.
2. **Tipo de instalación:**
   - *Recomendada:* todo en este servidor, PostgreSQL propio y acceso por IP.
   - *Avanzada:* dominio, HTTPS, base de datos externa o Alfresco existente.
3. **Acceso:** el instalador detecta la IP y pide confirmarla.
4. **Keycloak:** dirección, usuario y contraseña de administrador.
5. **Resumen:** muestra lo que va a hacer y pide confirmación.
6. **Instalación:** barra de avance con pasos en lenguaje sencillo.
7. **Final:** dirección web, usuario inicial y dónde quedaron guardadas las claves.

Los menús se hacen con `whiptail`, que funciona en una consola sin escritorio gráfico.

## 4. Reglas de uso

- Cada pregunta trae un valor sugerido; con **Enter** se acepta.
- Los errores dicen qué pasó y qué hacer, sin mostrar trazas. El detalle va a un archivo de registro.
- Cada dato se valida al escribirlo y se puede volver atrás.
- Si se corta, al volver a ejecutar continúa donde quedó.
- Nunca borra datos ni reemplaza claves existentes.

## 5. Estructura

```
instalar.sh                  # punto de entrada
infrastructure/installer/
  ui.sh                      # menús y mensajes
  checks.sh                  # revisión del equipo
  docker.sh                  # instala Docker si falta
  questions.sh               # preguntas y validación
  env.sh                     # genera .env y claves
  database.sh                # las tres opciones de PostgreSQL
  nginx.sh                   # IP, dominio y HTTPS
  keycloak.sh                # realm, clientes, roles y primer usuario
  alfresco.sh                # arranque y cambio de contraseña inicial
  verify.sh                  # pruebas finales
  manage.sh                  # menú posterior
```

Cada archivo tiene como máximo 250 líneas. El despliegue reutiliza `infrastructure/scripts/deploy.sh`.

## 6. Fases

| Fase | Trabajo | Se da por terminada cuando |
|---|---|---|
| 1. Compose flexible | PostgreSQL opcional, `DATABASE_HOST` configurable, red compartida con Alfresco, `localhost` fijo de Share como variable | Las tres opciones de base de datos arrancan |
| 2. Instalación recomendada | Revisión del equipo, instalación de Docker, `.env` automático (permisos 600) y despliegue por IP | En un Ubuntu limpio termina sin editar nada |
| 3. Keycloak y Alfresco | Crear realm, clientes, roles y primer usuario; guardar secretos; cambiar la contraseña inicial de Alfresco por su API | Se puede iniciar sesión y subir un documento |
| 4. Opciones avanzadas | Dominio, HTTPS (certificado propio o Let's Encrypt), base de datos y Alfresco externos | Cada opción pasa las pruebas finales |
| 5. Menú posterior | Ver estado, reiniciar, respaldar, actualizar y generar un informe para soporte, sin contraseñas | Todo se hace desde el menú |
| 6. Pruebas y guía | Instalación desde cero, repetida, interrumpida y con datos erróneos; guía de una página con capturas | Una persona ajena al proyecto instala solo con la guía |

Las fases 1 a 3 dan una primera versión utilizable.

## 7. Riesgos

| Riesgo | Medida |
|---|---|
| Memoria insuficiente: los límites del compose de Alfresco suman unos 18 GB | Medir el mínimo real en la fase 2 y bloquear la instalación por debajo |
| Las migraciones no crean todo sobre una base vacía | Probarlo al inicio de la fase 1 |
| PostgreSQL externo que exige SSL | Añadir soporte SSL en la API y en `migrate.mjs` |
| Sin internet no se descargan las imágenes | Fuera de esta versión; requiere un paquete con las imágenes |
| La persona pierde las claves | Guardarlas en un archivo protegido y avisar al final que lo copie |

## 8. Decisiones pendientes

- Sistema operativo real del servidor.
- Si Keycloak ya está instalado o también debe instalarlo el sistema.
- Si el servidor tendrá dominio público.
