# 🛡️ Guía de Defensa Técnica y Resumen de Tareas (T-001 a T-012)
## Proyecto HidroVida — Módulo de Autenticación y Control de Acceso

---

## 📋 1. Resumen Ejecutivo
El módulo de autenticación del proyecto **HidroVida** ha sido diseñado e implementado siguiendo las mejores prácticas de seguridad, arquitectura en capas (Frontend React y Backend Node.js/Express) y normalización de bases de datos PostgreSQL.

El sistema garantiza un inicio de sesión seguro, la emisión de tokens de acceso eficientes (**JWT**) y la redirección diferenciada basada en roles (**Administrador** y **Usuario**).

---

## 🧠 2. Decisiones de Arquitectura y Fundamentos Técnicos

### 2.1. ¿Por qué los roles se dividen con números en la Base de Datos? (`id_rol`: 1 = Usuario, 2 = Administrador)
* **Normalización (3FN - Tercera Forma Normal):** Evita la redundancia de datos. La palabra `"Administrador"` o `"Usuario"` se almacena en una sola tabla (`roles`), evitando duplicar texto en miles de filas de la tabla `usuarios`.
* **Rendimiento e Indexación:** Los números enteros (`INT`) ocupan solo **4 bytes** y permiten realizar comparaciones y consultas `JOIN` de manera ultrarrápida.
* **Integridad Referencial:** Se utiliza una **Clave Foránea (Foreign Key)** `fk_usuario_rol` que garantiza que ningún usuario pueda registrarse con un rol inválido o con errores de ortografía.
* **Escalabilidad:** Si en el futuro se renombran los roles o se agregan nuevos perfiles (ej. *Operador*, *Auditor*), solo se modifica/agrega una fila en la tabla `roles` sin alterar la estructura ni los datos de la tabla `usuarios`.

### 2.2. ¿Para qué sirve el JWT (JSON Web Token)?
* **Autenticación sin Estado (Stateless):** El token contiene la identidad del usuario (`id`, `numeroCuenta`, `rol`). El servidor no necesita consultar la base de datos en cada clic del usuario para saber quién es.
* **Seguridad y Firma Digital:** Firmado con el secreto `JWT_SECRET`. Si alguien intenta modificar su rol en el navegador de `'Usuario'` a `'Administrador'`, la firma criptográfica se rompe y el backend rechaza la petición.
* **Expiración y Sesión:** Configurado a **8 horas**, garantizando que las sesiones inactivas o antiguas caduquen automáticamente.

### 2.3. Verificación de Contraseñas con Bcrypt
* Ninguna contraseña se almacena ni se transmite en texto plano.
* Se aplica un algoritmo de hasheo seguro con `saltRounds = 10` que impide ataques de fuerza bruta y la lectura directa de credenciales desde la base de datos.

---

## 📑 3. Matriz de Cumplimiento de Tareas (T-001 a T-012)

| ID Tarea | Nombre de Tarea | Ubicación en Código | Respuesta / Código HTTP | Evidencia / Qué Mostrar en la Defensa |
| :--- | :--- | :--- | :--- | :--- |
| **T-001** | Crear endpoint para inicio de sesión | [server.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/server/server.js#L108) | `POST /api/login` | El endpoint `app.post('/api/login')` recibiendo `numeroCuenta` y `password` en JSON. |
| **T-002** | Validar datos de inicio de sesión | [server.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/server/server.js#L113) y [Login.jsx](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/pages/Login.jsx#L68) | `400 Bad Request` | Intentar enviar formulario vacío y mostrar los mensajes rojos *"Por favor, rellena este campo"*. |
| **T-003** | Buscar cuenta en la base de datos | [server.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/server/server.js#L134) | Consulta SQL Parametrizada | Mostrar la consulta `SELECT ... WHERE u.numero_cuenta = $1` protegiendo contra inyección SQL. |
| **T-004** | Respuesta para cuenta no registrada | [server.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/server/server.js#L143) y [Login.jsx](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/pages/Login.jsx#L109) | `404 Not Found` (`ACCOUNT_NOT_FOUND`) | Probar una cuenta que no exista (ej. `9999-999999-999-9`) y mostrar la alerta en pantalla. |
| **T-005** | Verificación segura de contraseña | [server.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/server/server.js#L154) | `bcrypt.compare()` | Enseñar el uso de `bcrypt.compare` y verificar que el JSON de respuesta **nunca** retorna el hash de la clave. |
| **T-006** | Respuesta para contraseña incorrecta | [server.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/server/server.js#L156) y [Login.jsx](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/pages/Login.jsx#L112) | `401 Unauthorized` (`INVALID_CREDENTIALS`) | Ingresar clave errónea y mostrar el mensaje *"La contraseña ingresada es incorrecta"*. |
| **T-007** | Obtener el rol asociado a la cuenta | [server.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/server/server.js#L135) y [server.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/server/server.js#L164) | `JOIN roles` / `403 Forbidden` | Mostrar el `JOIN` en la SQL y el filtro que verifica que el rol sea 'Usuario' o 'Administrador'. |
| **T-008** | Generar sesión o token de acceso | [server.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/server/server.js#L172) y [Login.jsx](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/pages/Login.jsx#L91) | `jwt.sign()` | Enseñar el `jwt.sign` en backend y en la consola del navegador (`Local Storage -> token`). |
| **T-009** | Respuesta de inicio de sesión exitoso | [server.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/server/server.js#L183) y [Login.jsx](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/pages/Login.jsx#L319) | `200 OK` | Hacer login correcto y mostrar la respuesta `200` junto a la tarjeta verde *"¡Inicio de sesión exitoso!"*. |
| **T-010** | Manejo de errores del servidor | [server.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/server/server.js#L194) y [Login.jsx](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/pages/Login.jsx#L196) | `500 Internal Server Error` | Enseñar el bloque `try...catch` en Node.js y la pantalla de error general en el cliente sin exponer el stack trace. |
| **T-011** | Manejo de problemas de conexión | [Login.jsx](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/pages/Login.jsx#L128) | Catch de red (`fetch`) | Detener el servidor backend e intentar iniciar sesión: muestra el banner amarillo con el icono Wi-Fi apagado. |
| **T-012** | Redirección según tipo de usuario | [Login.jsx](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/pages/Login.jsx#L96) | `useNavigate()` | Demostrar que un **Usuario** es redirigido a `/usuario/inicio` y un **Administrador** a `/admin`. |

---

## 🗣️ 4. Guion Paso a Paso para la Defensa Verbal

### 🎙️ Introducción (30 segundos)
> *"Buenas tardes. A continuación presentaré el módulo de Autenticación y Control de Acceso de HidroVida. Este sistema garantiza que solo usuarios registrados con credenciales válidas puedan acceder a la plataforma, dirigiendo a cada usuario a su interfaz correspondiente según su rol de manera segura e ininterrumpida."*

### 🧪 Demostración Práctica (3 Minutos)

1. **Demostración 1: Validación de Formulario y Errores de Cliente (T-002, T-004, T-006)**
   * *"Si intentamos iniciar sesión sin datos, la aplicación previene la solicitud y nos notifica los campos obligatorios (T-002)."*
   * *"Si colocamos un número de cuenta que no existe en el sistema, la base de datos responde que no hay coincidencias y el sistema retorna un código 404 Not Found (T-004)."*
   * *"Si colocamos la cuenta correcta pero una contraseña errónea, bcrypt detecta la discrepancia y el sistema responde 401 Unauthorized (T-006)."*

2. **Demostración 2: Login Exitoso, Hasheo y Emisión de JWT (T-001, T-003, T-005, T-007, T-008, T-009)**
   * *"Al ingresar credenciales válidas, el backend busca al usuario (T-003), verifica la clave con `bcrypt.compare` (T-005), obtiene su rol (T-007) y genera un token JWT firmado con expiración de 8 horas (T-008)."*
   * *"El servidor responde con estado 200 OK (T-009) y en el frontend mostramos la alerta de éxito."*

3. **Demostración 3: Redirección Basada en Roles (T-012)**
   * *"Dependiendo del rol obtenido en la respuesta (`data.user.rol`):*
     * *Si el usuario es **Cliente/Usuario**, se le redirige automáticamente a la pantalla de inicio de usuario `/usuario/inicio`.*
     * *Si el usuario es **Administrador**, se le redirige al panel de control de administración `/admin`."*

4. **Demostración 4: Resiliencia y Tolerancia a Fallos (T-010, T-011)**
   * *"El sistema está preparado para contingencias: si la base de datos falla, el servidor captura la excepción en un bloque `try/catch` y responde un 500 amigable sin colapsar la aplicación (T-010).*
   * *Si el cliente pierde conexión a internet o el backend no está disponible, el frontend captura el error de red y despliega una pantalla interactiva con aviso de Wi-Fi desconectado (T-011)."*

---

## ❓ 5. Preguntas Frecuentes del Evaluador (FAQ de Defensa)

**Q1: ¿Por qué usaron JWT en lugar de sesiones tradicionales con Cookies?**
* **Respuesta:** *"Porque JWT es una arquitectura Stateless (sin estado). Nos permite escalar la aplicación fácilmente sin cargar la memoria del servidor con tablas de sesiones, y es perfecto para aplicaciones SPA (Single Page Application) creadas con React."*

**Q2: ¿Por qué en la base de datos los roles son números (`1` y `2`) y no texto directo?**
* **Respuesta:** *"Para aplicar la Tercera Forma Normal (3FN). Usar IDs numéricos optimiza el almacenamiento (4 bytes por fila), acelera las búsquedas SQL con índices numéricos, garantiza la integridad referencial con claves foráneas y permite cambiar o escalar roles desde una sola tabla."*

**Q3: ¿Dónde se almacena la contraseña del usuario en la base de datos?**
* **Respuesta:** *"En la columna `password_hash`. Nunca guardamos ni procesamos contraseñas en texto plano. Usamos el algoritmo `bcrypt` con un factor de costo de 10 salt rounds."*
