# 🛡️ Guía de Defensa Técnica y Resumen de Tareas (T-001 a T-005)
## Proyecto HidroVida — Módulo de Gestión y Publicación de Alertas

---

## 📋 1. Resumen Ejecutivo
El módulo de alertas del proyecto **HidroVida** implementa un ciclo de vida completo para la emisión, validación, consulta diferenciada y desactivación de contingencias en el suministro de agua potable.

La solución cumple con una arquitectura desacoplada en Node.js/Express y React, control de acceso basado en roles (**RBAC**) mediante **JWT**, validación rigurosa de entradas (fechas ISO 8601 y horas HH:mm), integridad referencial en PostgreSQL con respaldo resiliente, y consumo unificado de datos para pantalla de usuario y portal público.

---

## 🧠 2. Decisiones de Arquitectura y Fundamentos Técnicos

### 2.1. Modelo de Datos y Catálogos (`src/models/Alert.js`)
* **Integridad Referencial (Clave Foránea):** La columna `creado_por` enlaza directamente a la tabla `usuarios(id_usuario)`. Con la regla `ON DELETE SET NULL`, garantizamos la trazabilidad administrativa sin perder el historial de alertas emitidas si una cuenta de usuario es eliminada.
* **Catálogos Normalizados:**
  * **Niveles de Alerta:** Enum/lista oficial (`ALTA`, `MEDIA`, `BAJA`, `INFO`, `red`, `yellow`, `blue`, `green`) que permite correlación visual inmediata en el frontend.
  * **Zonas Autorizadas:** Validadas contra los sectores oficiales del acueducto (`Centro`, `Norte`, `Sur`, `Oriente`, `Occidente`, etc.) para evitar inconsistencias ortográficas o sectores inexistentes.
* **Optimización de Consultas (Indexación):** Se crean índices B-Tree en PostgreSQL para `estado`, `visible_publico` y `fecha_evento`, acelerando las consultas frecuentes sin escaneos completos de tabla.

### 2.2. Validación Estricta (`src/validators/alert.validator.js`)
* **Fecha en formato ISO 8601:** Valida tanto la estructura `YYYY-MM-DD` como la existencia real del día en el calendario gregoriano (rechaza fechas inválidas como 31 de febrero).
* **Hora en formato HH:mm:** Expresión regular `^([01]\d|2[0-3]):([0-5]\d)$` que restringe el valor al rango de 24 horas (00:00 a 23:59).
* **Campos Obligatorios:** Impide que peticiones incompletas lleguen a la capa de persistencia, retornando un `400 Bad Request` con lista detallada de errores.

### 2.3. Seguridad y Autorización (`src/middlewares/auth.js`)
* **Autenticación JWT:** Valida el token firmado criptográficamente en el header `Authorization: Bearer <token>`. Si no existe o caducó, devuelve inmediatamente `401 Unauthorized`.
* **Control Basado en Roles `requireRole('admin')`:** Verifica que el rol en el token sea de Administrador. Si un usuario estándar intenta publicar o desactivar una alerta, el sistema responde `403 Forbidden`.

### 2.4. Pantalla de Usuario vs. Pantalla Pública (`src/controllers/alert.controller.js`)
* **Fuente Única de Verdad:** Ambas pantallas consultan la misma tabla de persistencia `alertas`. Cualquier creación o desactivación actualiza la misma fuente e invalida la caché de respuesta.
* **DTO Reducido (Data Transfer Object):** La consulta pública `/api/public/alerts` no expone información sensible ni administrativa como el ID del creador (`creado_por`), mitigando fugas de información.
* **Manejo de Lista Vacía:** Si no existen alertas activas, `/api/alerts/active` y `/api/public/alerts` retornan `[]` con código HTTP `200`, permitiendo que el cliente renderice el estado *"No hay alertas vigentes / Servicio normal"*.

### 2.5. Desactivación mediante Soft Delete
* En lugar de borrar físicamente el registro con `DELETE`, el endpoint `PATCH /api/alerts/:id/deactivate` actualiza la columna `estado = 'inactiva'`.
* Esto preserva la auditoría histórica de eventos pasados mientras excluye la alerta de inmediato de las consultas activas.

---

## 📑 3. Matriz de Cumplimiento de Tareas (T-001 a T-005)

| ID Tarea | Nombre de Tarea | Ubicación en Código | Respuesta / Código HTTP | Evidencia / Qué Mostrar en la Defensa |
| :--- | :--- | :--- | :--- | :--- |
| **T-001** | Crear modelo, catálogos y validaciones de alertas | [Alert.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/models/Alert.js) y [alert.validator.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/validators/alert.validator.js) | Modelo DB & `400 Bad Request` en fallas | Modelo con campos requeridos, catálogos `ALERT_LEVELS`, `CATALOGO_ZONAS`, validadores ISO 8601 y HH:mm. |
| **T-002** | Crear endpoint de publicación de alertas | [alert.controller.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/controllers/alert.controller.js#L20) y [alert.routes.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/routes/alert.routes.js#L36) | `201 Created` (`POST /api/alerts`) | Petición POST con token de admin; guarda en BD y devuelve JSON con la alerta creada. |
| **T-003** | Implementar seguridad y permisos de administración | [auth.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/middlewares/auth.js#L18) | `401 Unauthorized` / `403 Forbidden` | Intentar crear alerta sin token (401), con token de usuario (403) y con token de admin (éxito). |
| **T-004** | Endpoints de consulta para usuario y pantalla pública | [alert.controller.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/controllers/alert.controller.js#L72) y [alert.routes.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/routes/alert.routes.js#L26) | `200 OK` (`GET /api/alerts/active` y `GET /api/public/alerts`) | `GET /api/alerts/active` ordenado por fecha/nivel, `GET /api/public/alerts` sin auth con DTO reducido, y `[]` si no hay alertas. |
| **T-005** | Implementar desactivación de alertas | [alert.controller.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/controllers/alert.controller.js#L173) y [alert.routes.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/routes/alert.routes.js#L46) | `200 OK` (`PATCH /api/alerts/:id/deactivate`) | Desactivar alerta con PATCH; comprobar que desaparece inmediatamente de `/api/alerts/active` y `/api/public/alerts`. |

---

## 🗣️ 4. Guion Paso a Paso para la Defensa Verbal

### 🎙️ Introducción (30 segundos)
> *"Buenas tardes. A continuación presentaré la implementación del Módulo de Gestión y Publicación de Alertas de HidroVida. Este sistema permite a la administración notificar contingencias de agua de manera clasificada y segura, garantizando que los usuarios y la comunidad general reciban avisos verificados en tiempo real mientras se resguarda la información interna mediante control de roles y DTOs seguros."*

### 🧪 Demostración Práctica

1. **Demostración 1: Creación del Modelo y Validación Rigurosa (T-001)**
   * *"Mostramos el modelo en `src/models/Alert.js` con las columnas requeridas: `tipo_alerta`, `zona_afectada`, `titulo`, `fecha_evento`, `hora_inicio`, `motivo`, `descripcion`, `estado`, `visible_publico`, `fecha_publicacion` y la clave foránea `creado_por`."*
   * *"Si intentamos publicar una alerta con una fecha que no cumpla ISO 8601 o una hora fuera del formato HH:mm, nuestro middleware `validateAlert` rechaza la solicitud con un código 400 Bad Request y describe el campo defectuoso."*

2. **Demostración 2: Seguridad, Permisos y Publicación (T-002, T-003)**
   * *"Demostramos el middleware de seguridad en `src/middlewares/auth.js`. Si un cliente sin sesión llama a `POST /api/alerts`, el servidor responde 401 Unauthorized."*
   * *"Si un usuario registrado con rol 'Usuario' intenta publicar, `requireRole('admin')` bloquea el acceso con un 403 Forbidden."*
   * *"Solo cuando un Administrador autenticado envía la alerta, el sistema valida, persiste el registro y responde 201 Created."*

3. **Demostración 3: Consultas de Usuario y Pantalla Pública (T-004)**
   * *"En `GET /api/alerts/active`, un usuario con sesión recibe las alertas activas ordenadas por nivel de severidad y fecha del evento."*
   * *"En `GET /api/public/alerts`, cualquier visitante sin iniciar sesión puede consultar las alertas visibles al público. El DTO de respuesta excluye los datos administrativos como el autor interno."*
   * *"Ambas pantallas consumen la misma fuente de datos con invalidación atómica de caché."*

4. **Demostración 4: Desactivación por Soft Delete (T-005)**
   * *"Al resolver una incidencia, el administrador ejecuta `PATCH /api/alerts/:id/deactivate`."*
   * *"El estado cambia a 'inactiva' y la alerta desaparece inmediatamente tanto de la vista de usuario como de la pública."*
   * *"Si no quedan alertas activas, los endpoints retornan una lista vacía `[]`, mostrando la tarjeta de tranquilidad en el frontend: 'No hay alertas vigentes'."*
