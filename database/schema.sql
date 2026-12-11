-- -----------------------------------------------------
-- Script de Creación de Base de Datos para HidroVida (PostgreSQL)
-- -----------------------------------------------------

-- 1. Tabla de Roles (Estructura independiente para evitar redundancia)
CREATE TABLE roles (
    id_rol SERIAL PRIMARY KEY,
    nombre_rol VARCHAR(50) NOT NULL UNIQUE,
    descripcion VARCHAR(255)
);

-- 2. Tabla de Zonas / Sectores (Para cumplir con la 3FN y evitar duplicidad de nombres de zonas)
CREATE TABLE zonas (
    id_zona SERIAL PRIMARY KEY,
    nombre_zona VARCHAR(100) NOT NULL UNIQUE
);

-- 3. Tabla de Usuarios (Cuentas)
-- Contiene las credenciales y la información de la cuenta
CREATE TABLE usuarios (
    id_usuario SERIAL PRIMARY KEY,
    nombre_completo VARCHAR(150) NOT NULL,
    numero_cuenta VARCHAR(50) NOT NULL UNIQUE, -- Restricción de unicidad para la cuenta
    password_hash VARCHAR(255) NOT NULL, -- Destinado al hash de la contraseña (nunca texto plano)
    id_zona INT NOT NULL,
    id_rol INT NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Claves foráneas (Relaciones)
    CONSTRAINT fk_usuario_zona 
        FOREIGN KEY (id_zona) 
        REFERENCES zonas(id_zona) 
        ON DELETE RESTRICT 
        ON UPDATE CASCADE,
        
    CONSTRAINT fk_usuario_rol 
        FOREIGN KEY (id_rol) 
        REFERENCES roles(id_rol) 
        ON DELETE RESTRICT 
        ON UPDATE CASCADE
);

-- 4. Tabla de Cuentas Autorizadas (Antiguas y Nuevas)
CREATE TABLE cuentas (
    id_cuenta SERIAL PRIMARY KEY,
    numero_cuenta VARCHAR(50) NOT NULL UNIQUE,
    tipo_formato VARCHAR(20) NOT NULL CHECK (tipo_formato IN ('antigua', 'nueva')),
    utilizada BOOLEAN DEFAULT FALSE,
    usuario_id INT NULL REFERENCES usuarios(id_usuario) ON DELETE SET NULL ON UPDATE CASCADE,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índice Único para evitar duplicidad de números de cuenta
CREATE UNIQUE INDEX idx_cuentas_numero_cuenta ON cuentas(numero_cuenta);

-- 5. Tabla de Alertas del Sistema (T-001)
CREATE TABLE IF NOT EXISTS alertas (
    id_alerta SERIAL PRIMARY KEY,
    tipo_alerta VARCHAR(50) NOT NULL,
    zona_afectada VARCHAR(100) NOT NULL,
    titulo VARCHAR(255) NOT NULL,
    fecha_evento DATE NOT NULL,
    hora_inicio VARCHAR(10) NOT NULL,
    motivo VARCHAR(255) NOT NULL,
    descripcion TEXT,
    estado VARCHAR(20) NOT NULL DEFAULT 'activa' CHECK (estado IN ('activa', 'inactiva')),
    visible_publico BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_publicacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    creado_por INT NULL,

    CONSTRAINT fk_alerta_creado_por 
        FOREIGN KEY (creado_por) 
        REFERENCES usuarios(id_usuario) 
        ON DELETE SET NULL 
        ON UPDATE CASCADE
);

-- Índices de consulta rápida para alertas
CREATE INDEX IF NOT EXISTS idx_alertas_estado ON alertas(estado);
-- 6. Tabla de Incidencias (HU-003: Recepción y priorización de incidencias T-001)
CREATE TABLE IF NOT EXISTS incidencias (
    id_incidencia SERIAL PRIMARY KEY,
    tipo VARCHAR(100) NOT NULL,
    descripcion TEXT NOT NULL,
    zona_afectada VARCHAR(120) NOT NULL,
    fecha_hora_reporte TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    usuario_id INT NULL REFERENCES usuarios(id_usuario) ON DELETE SET NULL ON UPDATE CASCADE,
    prioridad VARCHAR(20) NOT NULL CHECK (prioridad IN ('Crítica', 'Alta', 'Media', 'Baja')),
    prioridad_peso INT NOT NULL CHECK (prioridad_peso BETWEEN 1 AND 4),
    estado VARCHAR(20) NOT NULL DEFAULT 'Nueva' CHECK (estado IN ('Nueva', 'Pendiente', 'En proceso', 'Atendida', 'Resuelta', 'Cerrada')),
    factores_priorizacion JSONB NULL
);

-- Índices de consulta rápida y ordenamiento para incidencias (T-001)
CREATE INDEX IF NOT EXISTS idx_incidencias_prioridad ON incidencias(prioridad_peso, prioridad);
CREATE INDEX IF NOT EXISTS idx_incidencias_estado ON incidencias(estado);
CREATE INDEX IF NOT EXISTS idx_incidencias_usuario ON incidencias(usuario_id);
CREATE INDEX IF NOT EXISTS idx_incidencias_zona_fecha ON incidencias(zona_afectada, fecha_hora_reporte);

-- 7. Tabla de Resoluciones de Incidencias (HU-006: Backend para resolución de incidencias T-001)
CREATE TABLE IF NOT EXISTS resoluciones (
    id_resolucion SERIAL PRIMARY KEY,
    incidencia_id INT NOT NULL UNIQUE,
    solucion TEXT NOT NULL,
    fecha_resolucion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resuelto_por INT NULL,

    CONSTRAINT fk_resolucion_incidencia
        FOREIGN KEY (incidencia_id)
        REFERENCES incidencias(id_incidencia)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT fk_resolucion_resuelto_por
        FOREIGN KEY (resuelto_por)
        REFERENCES usuarios(id_usuario)
        ON DELETE SET NULL
        ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_resoluciones_incidencia ON resoluciones(incidencia_id);
CREATE INDEX IF NOT EXISTS idx_resoluciones_fecha ON resoluciones(fecha_resolucion DESC);
CREATE INDEX IF NOT EXISTS idx_resoluciones_resuelto_por ON resoluciones(resuelto_por);

-- 8. Tabla de Tarifas de Consumo (Configurable)
CREATE TABLE IF NOT EXISTS tarifas (
    id_tarifa SERIAL PRIMARY KEY,
    vigente_desde DATE NOT NULL DEFAULT CURRENT_DATE,
    cuota_base NUMERIC(10, 2) NOT NULL DEFAULT 4.50,
    precio_m3 NUMERIC(10, 4) NOT NULL DEFAULT 1.50,
    descripcion TEXT,
    activa BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tarifas_activa ON tarifas(activa, vigente_desde DESC);

-- 9. Tabla de Recibos de Facturación
CREATE TABLE IF NOT EXISTS recibos (
    id_recibo SERIAL PRIMARY KEY,
    cuenta_id INT NOT NULL REFERENCES cuentas(id_cuenta) ON DELETE RESTRICT ON UPDATE CASCADE,
    periodo VARCHAR(7) NOT NULL,
    lectura_anterior NUMERIC(12, 2) NOT NULL,
    lectura_actual NUMERIC(12, 2) NOT NULL,
    consumo NUMERIC(12, 2) NOT NULL,
    cuota_base NUMERIC(10, 2) NOT NULL,
    costo_consumo NUMERIC(12, 2) NOT NULL,
    total NUMERIC(12, 2) NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'Pendiente' CHECK (estado IN ('Pendiente', 'Pagado')),
    fecha_emision TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_tarifa INT REFERENCES tarifas(id_tarifa) ON DELETE RESTRICT,

    CONSTRAINT uq_recibo_cuenta_periodo UNIQUE (cuenta_id, periodo)
);

CREATE INDEX IF NOT EXISTS idx_recibos_cuenta_id ON recibos(cuenta_id);
CREATE INDEX IF NOT EXISTS idx_recibos_periodo ON recibos(periodo);
CREATE INDEX IF NOT EXISTS idx_recibos_estado ON recibos(estado);

-- -----------------------------------------------------
-- Registros Iniciales (Seed Data)
-- -----------------------------------------------------

-- Insertar roles iniciales requeridos
INSERT INTO roles (nombre_rol, descripcion) VALUES 
('Usuario', 'Rol por defecto para nuevos registros de clientes'),
('Administrador', 'Rol con acceso total al sistema')
ON CONFLICT (nombre_rol) DO NOTHING;

-- Insertar zonas o sectores autorizados
INSERT INTO zonas (nombre_zona) VALUES 
('Administración'),
('Centro'), 
('Norte'), 
('Sur'), 
('Oriente'), 
('Occidente'),
('Sector Norte'),
('Sector Sur'),
('Sector Este'),
('Sector Centro'),
('Sector Oriente'),
('Sector Occidente'),
('Comunidad Central')
ON CONFLICT (nombre_zona) DO NOTHING;

-- Insertar tarifa inicial base si no existe
INSERT INTO tarifas (cuota_base, precio_m3, descripcion)
SELECT 4.50, 1.50, 'Tarifa oficial del sistema HidroVida'
WHERE NOT EXISTS (SELECT 1 FROM tarifas);


