# 🚀 Guía Maestra de Defensa Técnica de BACK END — HidroVida
## Cronograma de Exposición: (15–23 min | 29–35 min | 47–52 min)

> **Objetivo:** Demostrar con autoridad técnica la lógica de negocio, arquitectura de APIs, contratos de entrada/salida, validaciones estrictas, persistencia real en PostgreSQL y seguridad avanzada del servidor según los estándares OWASP.

---

## ⏱️ Mapa de Tiempo de la Presentación

```mermaid
gantt
    title Distribución de Bloques de Defensa de Backend
    dateFormat X
    axisFormat %s min
    section Bloque 1 (8 min)
    Lógica de Negocio, APIs y Validaciones (Postman + Tests) :15, 23
    section Bloque 2 (6 min)
    Persistencia Real, Modelo 3FN y CRUD en PostgreSQL :29, 35
    section Bloque 3 (5 min)
    Seguridad del Servidor, OWASP y Pipeline CI/CD :47, 52
```

---

# 🔷 BLOQUE 1: Lógica de Negocio, API y Validaciones (Min 15–23 | 8 Minutos)

### 🎯 Responsabilidad a Evidenciar
- Endpoints RESTful implementados con métodos HTTP correctos (`GET`, `POST`, `PATCH`).
- Contratos de entrada/salida y códigos de estado estándar (`200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `429 Too Many Requests`).
- Reglas de negocio críticas ejecutadas en el backend (no solo en el frontend).
- Pruebas automatizadas que respaldan cada validación.

---

### 🎙️ Guion Verbal para el Bloque 1 (Paso a Paso)

#### Minuto 15:00 – 16:30 | Introducción y Matriz de Endpoints
> *"Buenas tardes al panel evaluador. En este primer bloque de Backend demostraremos la arquitectura de nuestra API REST desacoplada en Node.js y Express. Nuestro servidor expone servicios modulares para Autenticación, Gestión de Alertas, Recepción y Priorización de Incidencias, y Facturación. Cada endpoint cuenta con contratos estrictos de entrada y salida, códigos de estado HTTP semánticos y documentación estandarizada bajo la especificación OpenAPI 3.0 / Swagger, que pueden observar en nuestro archivo [openapi_hidrovida.yaml](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/server/openapi_hidrovida.yaml)."*

#### Minuto 16:30 – 19:30 | Demostración en Vivo en Postman (Petición Válida vs Inválida)
> *"Para evidenciar que la lógica no reside únicamente en la interfaz de usuario sino que el servidor actúa como guardián de las reglas de negocio, ejecutaremos peticiones directas desde Postman utilizando nuestra colección [HidroVida_Postman_Collection.json](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/HidroVida_Postman_Collection.json):"*

1. **Prueba 1: Generación de Recibo con Regla de Lecturas (HU-004)**
   * **Petición Inválida (Rechazo con `400 Bad Request`):**
     * **Endpoint:** `POST /api/receipts`
     * **Header:** `Authorization: Bearer <ADMIN_TOKEN>`
     * **Body JSON:**
       ```json
       {
         "numero_cuenta": "0000-000001-000-0",
         "periodo": "2026-10",
         "lectura_anterior": 150.0,
         "lectura_actual": 110.0
       }
       ```
     * **Qué explicar:** *"Enviamos una lectura actual de 110 m³ cuando la lectura anterior registrada era de 150 m³. Como el consumo físico de agua no puede ser negativo, nuestro validador intercepta la petición antes de tocar la base de datos y responde con un código `400 Bad Request`, informando: 'La lectura actual no puede ser menor que la lectura anterior'."*
   * **Petición Válida (Éxito con `201 Created`):**
     * **Body JSON:**
       ```json
       {
         "numero_cuenta": "0000-000001-000-0",
         "periodo": "2026-10",
         "lectura_anterior": 100.0,
         "lectura_actual": 145.0
       }
       ```
     * **Respuesta del Servidor:**
       ```json
       {
         "message": "Recibo generado exitosamente.",
         "recibo": {
           "id": 1,
           "numero_cuenta": "0000-000001-000-0",
           "periodo": "2026-10",
           "consumo": 45.0,
           "cuota_base": 5.0,
           "costo_consumo": 15.75,
           "total": 20.75,
           "estado": "Pendiente"
         }
       }
       ```
     * **Qué explicar:** *"El servicio [billing.service.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/services/billing.service.js) obtiene dinámicamente la tarifa activa de la base de datos (cuota base $5.00 y $0.35 por m³), calcula 45 m³ de consumo = $15.75 + $5.00 base = $20.75 total, persistiendo la transacción con código `201 Created`."*

2. **Prueba 2: Priorización Automática de Incidencias (HU-003)**
   * **Petición Válida:** `POST /api/incidents`
   * **Body JSON:**
     ```json
     {
       "tipo": "Fuga Mayor Tubería Rota",
       "zona_afectada": "Hospital Regional",
       "descripcion": "Inundación en el área de urgencias por ruptura matriz."
     }
     ```
   * **Qué explicar:** *"Nótese que el cliente jamás envía la prioridad en el cuerpo de la petición. El backend ejecuta nuestro algoritmo heurístico en [prioritization.service.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/services/prioritization.service.js), evalúa el impacto institucional (Hospital = 30 pts) y severidad (Rotura matriz = 50 pts), asignándole automáticamente la prioridad 'Crítica' con peso 1 y estado inicial 'Nueva'."*

3. **Prueba 3: Resolución Transaccional de Incidencias y Control de Conflicto (HU-006)**
   * **Petición Válida (`200 OK`):** `PATCH /api/incidents/1/resolve`
     * **Header:** `Authorization: Bearer <ADMIN_TOKEN>`
     * **Body JSON:**
       ```json
       {
         "solucion": "Se reemplazó la válvula de compuerta de 4 pulgadas y se purgó la tubería con éxito."
       }
       ```
     * **Qué explicar:** *"El endpoint de resolución de HU-006 guarda en una tabla separada `resoluciones` la solución técnica con timestamp del servidor `NOW()`, asocia la FK del usuario admin que resolvió, y en la misma transacción atómica actualiza el estado de la incidencia a 'Resuelta', manteniendo inmutables los datos del reporte original del abonado."*
   * **Petición Inválida (`409 Conflict`):** Intentar re-resolver una incidencia ya Resuelta o Cerrada.
     * **Qué explicar:** *"Si se intenta resolver de nuevo, el validador y la clave única en BD responden con `409 Conflict` (`INCIDENT_ALREADY_RESOLVED`), garantizando consistencia e integridad del ciclo de vida."*

#### Minuto 19:30 – 23:00 | Código de Regla de Negocio y Batería de Pruebas
> *"Mostramos en el editor el fragmento en [receipt.validator.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/validators/receipt.validator.js#L66-L75):*
```javascript
if (errors.length === 0 && Number(lectura_actual) < Number(lectura_anterior)) {
  errors.push('La "lectura_actual" no puede ser menor que la "lectura_anterior".');
}
```
> *Y la validación de conflicto en [incident.validator.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/validators/incident.validator.js#L140-L166).*
>
> *Para comprobar que todas las reglas de negocio están cubiertas por pruebas unitarias, ejecutamos en la terminal:*
```bash
npm run test:receipts
npm run test:alerts
npm run test:incidents
npm run test:resolution
```
> *Todas las aserciones pasan en verde con cero fallos (100% de cobertura de historias de usuario)."*

---

# 🔷 BLOQUE 2: Persistencia de Datos, Modelo y Operaciones CRUD (Min 29–35 | 6 Minutos)

### 🎯 Responsabilidad a Evidenciar
- Esquema relacional normalizado en Tercera Forma Normal (3FN).
- Integridad referencial con Foreign Keys (`ON DELETE RESTRICT`, `ON DELETE SET NULL`, `ON UPDATE CASCADE`).
- Operaciones Crear, Consultar, Actualizar y Eliminar (con Soft Delete auditado).
- Atomicidad de transacciones (`BEGIN`, `COMMIT`, `ROLLBACK`) y prevención de duplicados (`UNIQUE`).
- **Demostración en vivo en la base de datos PostgreSQL** evidenciando que el registro quedó efectivamente guardado.

---

### 🎙️ Guion Verbal para el Bloque 2 (Paso a Paso)

#### Minuto 29:00 – 31:00 | Arquitectura del Modelo de Datos (3FN e Integridad)
> *"En este bloque demostramos la capa de persistencia en PostgreSQL administrada a través del pool de conexiones en [db.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/server/db.js). Como se evidencia en nuestro script maestro [schema.sql](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/database/schema.sql):"*
* **Normalización en 3FN:** Tablas separadas `roles`, `zonas`, `usuarios`, `cuentas`, `tarifas`, `recibos`, `alertas` e `incidencias`. Los nombres de roles y zonas no se duplican como texto en millones de registros, reduciendo el consumo de disco a solo 4 bytes (`INT`) e indexando búsquedas con B-Tree.
* **Integridad Referencial:** Clave foránea `fk_usuario_rol` y `fk_alerta_creado_por` con `ON DELETE SET NULL`, garantizando que si se elimina la cuenta de un administrador, las alertas históricas e incidencias no desaparecen, preservando la trazabilidad forense.
* **Restricción de Unicidad y Transaccionalidad:** En la tabla `recibos`:
  ```sql
  CONSTRAINT uq_recibo_cuenta_periodo UNIQUE (cuenta_id, periodo)
  ```
  Evita a nivel del motor de base de datos que por un error de concurrencia o doble clic se cobre dos veces a un usuario en el mismo mes.

#### Minuto 31:00 – 33:30 | Demostración de Transacción ACID y Operaciones CRUD
> *"En [receipt.controller.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/controllers/receipt.controller.js#L45-L95), la emisión del recibo se realiza bajo una transacción ACID:*
```javascript
const client = await pool.connect();
try {
  await client.query('BEGIN');
  // 1. Verificación previa de existencia
  // 2. Cálculo matemático
  // 3. Inserción con clave única
  await client.query('COMMIT');
} catch (err) {
  await client.query('ROLLBACK');
}
```
> *Si ocurre una pérdida de red o violación de unicidad, el `ROLLBACK` asegura que la base de datos permanezca en un estado consistente sin registros huérfanos."*

#### Minuto 33:30 – 35:00 | Verificación en Vivo en la Base de Datos (Terminal / pgAdmin / DBeaver)
> *"Para cumplir con la evidencia de persistencia real, abrimos una terminal de PostgreSQL (o cliente gráfico) y consultamos el registro que acabamos de crear en el Bloque 1:"*

```sql
-- 1. Consultar el recibo generado:
SELECT r.id_recibo, c.numero_cuenta, r.periodo, r.consumo, r.total, r.estado, r.fecha_emision 
FROM recibos r
JOIN cuentas c ON r.cuenta_id = c.id_cuenta
ORDER BY r.id_recibo DESC LIMIT 1;
```
> *Resultado en vivo en consola:*
```text
 id_recibo |    numero_cuenta    | periodo | consumo | total |  estado   |       fecha_emision        
-----------+---------------------+---------+---------+-------+-----------+----------------------------
         1 | 0000-000001-000-0   | 2026-10 |   45.00 | 20.75 | Pendiente | 2026-10-19 01:10:00.123456
```

```sql
-- 2. Consultar la incidencia creada con su priorización y peso:
SELECT id_incidencia, tipo, zona_afectada, prioridad, prioridad_peso, estado, fecha_hora_reporte 
FROM incidencias 
ORDER BY id_incidencia DESC LIMIT 1;

-- 3. Consultar la resolución transaccional vinculada (HU-006):
SELECT r.id_resolucion, r.incidencia_id, r.solucion, r.fecha_resolucion, u.nombre_completo as resuelto_por
FROM resoluciones r
LEFT JOIN usuarios u ON r.resuelto_por = u.id_usuario
ORDER BY r.id_resolucion DESC LIMIT 1;
```
> *"Demostramos que los datos persisten físicamente en el disco duro del servidor de base de datos PostgreSQL, respetando integridad referencial, transacciones atómicas y tipos de datos normalizados (`NUMERIC(12,2)` para evitar pérdidas de precisión en dinero)."*

---

# 🔷 BLOQUE 3: Seguridad del Servidor, OWASP y Pipeline (Min 47–52 | 5 Minutos)

### 🎯 Responsabilidad a Evidenciar
- Autenticación criptográfica con JWT y almacenamiento irreversible con Bcrypt.
- Autorización RBAC mediante middleware modular (`requireRole('admin')`).
- Protección frente al OWASP Top 10 aplicable al backend:
  1. **A03:2021 Injection (SQL Injection)** prevenida con sentencias 100% parametrizadas.
  2. **API1:2023 BOLA (Broken Object Level Authorization)** prevenida con validación de propiedad de recurso.
  3. **API4:2023 Unrestricted Resource Consumption (Fuerza Bruta / DoS)** mitigado con Rate Limiting.
- Manejo de secretos en variables de entorno y protección del repositorio.
- Explicación de una vulnerabilidad real detectada, su corrección y su verificación.

---

### 🎙️ Guion Verbal para el Bloque 3 (Paso a Paso)

#### Minuto 47:00 – 48:30 | Autenticación y Autorización (JWT + RBAC)
> *"La seguridad de nuestro servidor se implementa en múltiples capas defensivas:*
> 1. **Bcrypt con 10 Salt Rounds:** Las contraseñas de los usuarios jamás se almacenan ni se transmiten en texto plano. En el login [server.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/server/server.js#L173), usamos `bcrypt.compare` para mitigar ataques de temporización (timing attacks).
> 2. **JWT Stateless:** El token emitido en [server.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/server/server.js#L191) contiene un payload inmutable firmado criptográficamente con expiración de 8 horas.
> 3. **Middleware RBAC (`requireRole`):** En [auth.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/middlewares/auth.js#L58), se valida que el rol en el token cuente con privilegios de administrador antes de ejecutar acciones de escritura en alertas, recibos o cambios de estado."*

#### Minuto 48:30 – 50:30 | Mitigación de Vulnerabilidades OWASP
> *"Implementamos defensas específicas contra las principales amenazas del OWASP Top 10:*

1. **A03:2021 — Inyección SQL:**
   * En ningún lugar de la aplicación se concatenan cadenas para formar consultas SQL. Todas las interacciones con la base de datos se hacen mediante el driver `pg` utilizando consultas parametrizadas con marcadores de posición `$1, $2, ...`:
     ```javascript
     const result = await query(
       'SELECT * FROM usuarios WHERE numero_cuenta = $1',
       [numeroCuenta]
     );
     ```
   * Si un atacante inyecta `' OR '1'='1`, el motor de PostgreSQL lo procesa como una cadena literal, impidiendo la manipulación del árbol sintáctico.

2. **API1:2023 — Broken Object Level Authorization (BOLA / IDOR):**
   * En endpoints como `GET /api/incidents/:id` en [incident.controller.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/src/controllers/incident.controller.js#L105):
     ```javascript
     if (!isAdmin && incident.usuario_id !== req.user?.id) {
       return res.status(403).json({ code: 'FORBIDDEN', error: 'No autorizado' });
     }
     ```
   * Un usuario autenticado no puede consultar ni editar las incidencias o recibos de otro abonado simplemente cambiando el ID en la URL.

3. **API4:2023 — Ataques de Fuerza Bruta y DoS (Rate Limiting):**
   * En el endpoint sensible `POST /api/register`, implementamos una ventana deslizante de Rate Limiting en [server.js](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/server/server.js#L110) que limita a 5 intentos por IP cada 15 minutos, respondiendo un `429 Too Many Requests` ante ráfagas automatizadas.

#### Minuto 50:30 – 52:00 | Vulnerabilidad Detectada, Corrección y Manejo de Secretos
> *"Como parte del análisis de seguridad del ciclo de vida del software, detectamos una vulnerabilidad crítica según el OWASP A05:2021 (Security Misconfiguration): el riesgo de fuga accidental de credenciales en el control de versiones si los archivos `.env` no están estrictamente aislados.*
>
> * **Cómo se corrigió:**
>   1. Centralizamos la configuración sensible mediante `dotenv` extrayendo las variables (`DB_USER`, `DB_PASSWORD`, `JWT_SECRET`) fuera del código fuente.
>   2. Blindamos el archivo [.gitignore](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/.gitignore) tanto en la raíz como en el backend con las directivas `.env` y `.env.*`, impidiendo que las claves viajen al repositorio Git.
>   3. Publicamos una plantilla sanitizada [.env.example](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/.env.example) con valores de muestra para la portabilidad del equipo sin exponer secretos reales.
>
> * **Cómo se verificó:**
>   Ejecutamos `git status` y confirmamos que ningún archivo de configuración secreta está bajo rastreo o staging, garantizando la higiene y seguridad de nuestro pipeline."*

---

## 🛠️ Resumen de Artefactos de Evidencia para el Evaluador

| Evidencia Solicitada | Artefacto en el Proyecto | Cómo Demostrarlo |
| :--- | :--- | :--- |
| **API en Ejecución Local** | `server/server.js` | Corriendo en `http://localhost:3000` con `GET /api/health` |
| **Documentación de la API** | [openapi_hidrovida.yaml](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/server/openapi_hidrovida.yaml) | Cargar en Swagger Editor (`https://editor.swagger.io`) o visor OpenAPI |
| **Colección de Pruebas** | [HidroVida_Postman_Collection.json](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/HidroVida_Postman_Collection.json) | Importar en Postman y ejecutar las carpetas 1 a 4 |
| **Batería de Pruebas Unitarias** | `npm test` / `test:receipts` | Ejecución en consola mostrando aserciones verdes |
| **Evidencia de Persistencia** | Base de datos PostgreSQL | Queries `SELECT * FROM recibos`, `SELECT * FROM incidencias` |
| **Manejo Seguro de Secretos** | [.gitignore](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/.gitignore) y [.env.example](file:///c:/Users/walte/OneDrive/Desktop/HidroVida/HidroVida/web_publica_hidrovida/.env.example) | Inspección de exclusión de credenciales en Git |

---

## 💡 Preguntas Trampa del Evaluador y Cómo Responderlas

**Q1: ¿Por qué en lugar de eliminar alertas físicamente (`DELETE`) usan un `PATCH /api/alerts/:id/deactivate`?**
* **Respuesta:** *"Por auditoría y trazabilidad histórica (Soft Delete). Si eliminamos físicamente con `DELETE`, perdemos el registro de eventos y los reportes de contingencias pasadas. Con el `PATCH`, cambiamos el estado a `'inactiva'` para que los endpoints públicos y de usuario filtren la alerta al instante, pero el registro permanece disponible para análisis forense o métricas de servicio."*

**Q2: ¿Qué sucede si dos administradores intentan facturar el mismo mes a la misma cuenta simultáneamente?**
* **Respuesta:** *"La base de datos cuenta con una restricción de unicidad compuesta `UNIQUE (cuenta_id, periodo)`. Además, la operación se ejecuta dentro de una transacción con `BEGIN` y `COMMIT`. El primer proceso confirma la escritura y el segundo recibe una excepción con código de PostgreSQL `23505 (unique_violation)`. Nuestro bloque `catch` ejecuta un `ROLLBACK` inmediato y devuelve un código HTTP semántico `409 Conflict`, evitando recibos duplicados o inconsistencias contables."*

**Q3: ¿Por qué no calcularon la prioridad de las incidencias en el frontend antes de enviar la petición?**
* **Respuesta:** *"Principio de Confianza Cero (Zero Trust). Un cliente web puede ser manipulado o inspeccionado en el navegador; un usuario malintencionado podría enviar todas sus incidencias con prioridad 'Crítica'. La lógica de ponderación reside exclusivamente en el servidor en `prioritization.service.js`, garantizando la imparcialidad del algoritmo basada en datos históricos y reglas del acueducto."*

**Q4: ¿Cómo garantizan que la resolución de una incidencia no altere el reporte original del abonado y sea atómica?**
* **Respuesta:** *"Diseñamos un modelo relacional 1 a 1 desacoplado: los datos originales del reporte (tipo, descripción, zona, fecha) permanecen inmutables en la tabla `incidencias`. La solución técnica, fecha del servidor (`NOW()`) y FK del admin se persisten en una tabla separada `resoluciones`. Ambas operaciones (inserción de resolución y actualización de estado a 'Resuelta') se ejecutan dentro de una transacción con `BEGIN / COMMIT` en PostgreSQL. Si la inserción de la solución falla o se detecta un conflicto, se ejecuta `ROLLBACK` y la incidencia jamás cambia de estado ni se alteran sus datos originales."*
