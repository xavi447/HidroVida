import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

const { Pool } = pg;

// Detectar si la conexión es a una base de datos en la nube (Render, Supabase, Neon, Railway, etc.)
const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
const isCloudDB = Boolean(
  connectionString || 
  process.env.DB_SSL === 'true' || 
  process.env.NODE_ENV === 'production'
);

const poolConfig = connectionString
  ? {
      connectionString,
      // Los proveedores en la nube (Supabase, Neon, Render, Railway, AWS) exigen SSL
      ssl: isCloudDB ? { rejectUnauthorized: false } : false
    }
  : {
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      host: process.env.DB_HOST,
      port: process.env.DB_PORT ? Number.parseInt(process.env.DB_PORT, 10) : 5432,
      database: process.env.DB_NAME,
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
    };

const pool = new Pool(poolConfig);

pool.on('error', (err, client) => {
  console.error('⚠️ Error inesperado en cliente inactivo de BD:', err.message);
});

export const query = (text, params) => pool.query(text, params);
export { pool };
