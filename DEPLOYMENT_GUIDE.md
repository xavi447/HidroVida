# 🚀 Guía de Despliegue en la Nube - HidroVida

Este documento contiene la evaluación técnica de infraestructura y los pasos exactos para subir la aplicación **HidroVida** (Frontend React + Backend Express + Base de Datos PostgreSQL) a la nube.

---

## ⚖️ Evaluación y Veredicto Técnico: ¿Vercel u otra plataforma?

### 1. ¿Por qué Vercel solo no es la mejor opción completa?
* **Sin base de datos propia:** Vercel está diseñado para sitios web y funciones *serverless*; **no ofrece alojamiento nativo para bases de datos PostgreSQL**. Si usas Vercel, obligatoriamente tendrías que registrarte en otra plataforma externa (como Supabase o Neon) para hospedar la base de datos.
* **Cold Starts y Conexiones:** El backend de Express con pool de PostgreSQL y limitador de peticiones en memoria funciona mejor como un servidor persistente que como funciones serverless que se duermen.

---

### 🏆 Las Mejores Opciones Recomendadas

| Plataforma | Frontend | Backend Express | Base de Datos PostgreSQL | Facilidad | Recomendación |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Render.com** (Todo en Uno) | ✅ Incluido | ✅ Nativo 24/7 | ✅ PostgreSQL nativa 1-clic | ⭐⭐⭐⭐⭐ (Muy fácil) | **Opción #1 (Recomendada)** |
| **Railway.app** (Todo en Uno) | ✅ Incluido | ✅ Nativo 24/7 | ✅ PostgreSQL nativa 1-clic | ⭐⭐⭐⭐⭐ (Muy fácil) | **Opción #2** |
| **Vercel + Supabase / Neon** | ✅ Vercel | ⚠️ Serverless | ✅ En Supabase/Neon | ⭐⭐⭐ (Intermedio) | **Opción #3 (Si deseas Vercel)** |

El proyecto ya fue configurado y adaptado para funcionar al **100% en cualquiera de estas opciones** sin necesidad de tocar código.

---

## 🛠️ Opción 1: Despliegue en Render.com (Recomendado)

Render te permite tener la Base de Datos PostgreSQL y la Aplicación Web completa en el mismo lugar de forma gratuita.

### Paso 1: Subir tu código a GitHub
1. Abre tu terminal en la carpeta del proyecto y asegúrate de subir los cambios a un repositorio de GitHub:
   ```bash
   git add .
   git commit -m "Preparacion para despliegue en la nube"
   git push origin main
   ```

### Paso 2: Crear la Base de Datos en Render
1. Entra a [Render.com](https://render.com) e inicia sesión con tu cuenta de GitHub.
2. Haz clic en el botón **New +** y selecciona **PostgreSQL**.
3. Asigna un nombre (ej. `hidrovida-db`) y selecciona la región más cercana.
4. En el plan, selecciona **Free**.
5. Haz clic en **Create Database**.
6. Una vez creada, copia el valor de **Internal Database URL** (o *External Database URL* si te conectas externamente).

### Paso 3: Crear el Servicio Web en Render
1. En el panel de Render, haz clic en **New +** y selecciona **Web Service**.
2. Conecta tu repositorio de GitHub `HidroVida`.
3. Configura los siguientes campos:
   * **Name:** `hidrovida`
   * **Environment:** `Node`
   * **Root Directory:** (déjalo vacío o pon `web_publica_hidrovida`)
   * **Build Command:** `npm run build`
   * **Start Command:** `npm start`
   * **Instance Type:** `Free`
4. En la sección **Environment Variables**, añade:
   * `DATABASE_URL`: *(Pega la URL de la base de datos de Render del Paso 2)*
   * `JWT_SECRET`: `tu_clave_secreta_super_segura_2026`
   * `NODE_ENV`: `production`
5. Haz clic en **Create Web Service**.

¡Listo! Render compilará tu aplicación React, encenderá el servidor Express y te dará una URL pública HTTPS gratuita (ej. `https://hidrovida.onrender.com`).

---

## 🌐 Opción 2: Despliegue en Vercel + Supabase o Neon

Si prefieres usar **Vercel**, el proyecto ya incluye los archivos `vercel.json` y `api/index.js` preconfigurados.

### Paso 1: Crear la Base de Datos PostgreSQL Gratuita
1. Crea una cuenta gratuita en [Supabase](https://supabase.com) o en [Neon.tech](https://neon.tech).
2. Crea un nuevo proyecto (ej. `hidrovida`).
3. Ve a la consola SQL y copia el contenido del archivo `database/schema.sql` de este proyecto para crear las tablas y datos iniciales en 1 clic.
4. Copia la cadena de conexión (`Connection String` / `URI`), que tiene la forma:
   `postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres?sslmode=require`

### Paso 2: Desplegar en Vercel
1. Entra a [Vercel.com](https://vercel.com) e inicia sesión con GitHub.
2. Haz clic en **Add New...** > **Project** e importa el repositorio `HidroVida`.
3. En la configuración del proyecto:
   * **Framework Preset:** `Vite`
   * **Root Directory:** `web_publica_hidrovida`
4. En la sección **Environment Variables**, añade:
   * `DATABASE_URL`: *(La cadena de conexión de Supabase/Neon)*
   * `JWT_SECRET`: `tu_clave_secreta_super_segura_2026`
   * `NODE_ENV`: `production`
5. Haz clic en **Deploy**.

Vercel compilará el frontend estático y gestionará la API de Express como función serverless a través de `/api`.

---

## 👤 Credenciales Iniciales de Administrador (Seed Data)

Para ingresar por primera vez al panel administrativo tras el despliegue:

* **Número de cuenta:** `0000-000001-000-0` (o `0000-000002-000-0`, etc.)
* **Contraseña inicial:** `Admin2026#`
