-- Esquema de Base de Datos COMPLETÍSIMO para IRKESA (Supabase / PostgreSQL)
-- Incluye tablas deducidas a partir de la revisión de todas las páginas (POS, Dashboard, CRM, Settings).

-- 1. Tabla de Usuarios / Empleados (Para Supabase Auth)
-- En el layout (layout.tsx) aparece predeterminado el rol "Administrador". 
-- Esta tabla se relaciona con auth.users de Supabase para manejar roles (vendedor, administrador).
CREATE TABLE public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    nombre TEXT NOT NULL,
    rol TEXT CHECK (rol IN ('admin', 'cajero', 'vendedor')) DEFAULT 'cajero',
    activo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabla de Clientes (CRM - App: clientes/page.tsx)
-- Almacena los datos requeridos para el calendario de cumpleaños y el historial.
CREATE TABLE public.clients (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    nombre TEXT NOT NULL,
    telefono TEXT,
    cumpleanos DATE, -- Usado en clientes/page.tsx para el "Calendario de Cumpleaños"
    total_compras NUMERIC(10, 2) DEFAULT 0.00, -- Se calculará automáticamente o por trigger
    ultima_compra TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Tabla de Categorías (De 'productos/page.tsx' y 'page.tsx')
-- Aunque actualmente lo manejas como texto libre en el Mock, 
-- para un filtrado escalable en Landing Page es mejor referenciar una tabla.
CREATE TABLE public.categories (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    nombre TEXT UNIQUE NOT NULL,
    descripcion TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Tabla de Productos (Catálogo)
CREATE TABLE public.products (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    nombre TEXT NOT NULL,
    precio NUMERIC(10, 2) NOT NULL,
    imagen_url TEXT,
    categoria_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
    categoria_texto TEXT, -- Para compatibilidad con tu código actual (fallback)
    subcategoria TEXT,
    activo BOOLEAN DEFAULT true, -- Para no borrar productos y dañar el historial (soft delete)
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Tabla de Stock por Tallas (Manejo de Variantes Crítico para el POS)
-- En el POS (pos/page.tsx) haces la "deducción estricta de stock". 
CREATE TABLE public.product_sizes (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
    talla TEXT NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    UNIQUE(product_id, talla)
);

-- 6. Historial de Movimientos de Inventario (Sugerido para auditorías)
-- Cuando en 'productos/page.tsx' un admin cambie el stock (ej. reabastecimiento),
-- es recomendado registrar por qué cambió el stock (ingreso, merma, corrección).
CREATE TABLE public.inventory_logs (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    product_size_id UUID REFERENCES public.product_sizes(id) ON DELETE CASCADE,
    usuario_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    cantidad_modificada INTEGER NOT NULL, -- Positivo (ingreso) o Negativo (merma)
    tipo_movimiento TEXT CHECK (tipo_movimiento IN ('ingreso', 'merma', 'venta', 'ajuste')),
    comentarios TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Tabla de Ventas (Tickets de POS)
CREATE TABLE public.sales (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    cliente_id UUID REFERENCES public.clients(id) ON DELETE SET NULL, -- Puede ser null para "Público General"
    usuario_id UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- Quién cobró (Layout.tsx)
    fecha TIMESTAMPTZ DEFAULT NOW(),
    total NUMERIC(10, 2) NOT NULL,
    tipo_pago TEXT CHECK (tipo_pago IN ('contado', 'plazos')),
    pago_inicial NUMERIC(10, 2) DEFAULT 0.00,
    saldo_pendiente NUMERIC(10, 2) DEFAULT 0.00,
    estado TEXT DEFAULT 'completada' CHECK (estado IN ('completada', 'cancelada')),
    notas TEXT
);

-- 8. Detalles de Venta (Productos por ticket)
CREATE TABLE public.sale_details (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    venta_id UUID REFERENCES public.sales(id) ON DELETE CASCADE,
    producto_id UUID REFERENCES public.products(id) ON DELETE RESTRICT,
    talla_seleccionada TEXT NOT NULL,
    cantidad INTEGER NOT NULL CHECK (cantidad > 0),
    precio_unitario NUMERIC(10, 2) NOT NULL,
    subtotal NUMERIC(10, 2) NOT NULL
);

-- 9. Tabla de Abonos (De 'cobranza/page.tsx')
-- Esencial para los "+ Abono" de ventas a plazos.
CREATE TABLE public.sale_payments (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    venta_id UUID REFERENCES public.sales(id) ON DELETE CASCADE,
    monto NUMERIC(10, 2) NOT NULL CHECK (monto > 0),
    fecha TIMESTAMPTZ DEFAULT NOW(),
    registrado_por UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    metodo_pago TEXT DEFAULT 'efectivo'
);

-- 10. Configuración Global (De 'page.tsx')
-- Tienes constante el número de WhatsApp `0000000000`
CREATE TABLE public.store_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    description TEXT
);

-- Insertar configuración por defecto
INSERT INTO public.store_settings (key, value, description) 
VALUES ('whatsapp_number', '0000000000', 'Número usado para el carrito de compras en Landing Page');

-- ==========================================
-- Configuración de Seguridad (RLS)
-- ==========================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_sizes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

-- Políticas de lectura/escritura integrales para desarrollo rápido
CREATE POLICY "Acceso total para desarrollo" ON public.profiles FOR ALL USING (true);
CREATE POLICY "Acceso total para desarrollo" ON public.clients FOR ALL USING (true);
CREATE POLICY "Acceso total para desarrollo" ON public.categories FOR ALL USING (true);
CREATE POLICY "Acceso total para desarrollo" ON public.products FOR ALL USING (true);
CREATE POLICY "Acceso total para desarrollo" ON public.product_sizes FOR ALL USING (true);
CREATE POLICY "Acceso total para desarrollo" ON public.inventory_logs FOR ALL USING (true);
CREATE POLICY "Acceso total para desarrollo" ON public.sales FOR ALL USING (true);
CREATE POLICY "Acceso total para desarrollo" ON public.sale_details FOR ALL USING (true);
CREATE POLICY "Acceso total para desarrollo" ON public.sale_payments FOR ALL USING (true);
CREATE POLICY "Acceso total para desarrollo" ON public.store_settings FOR ALL USING (true);
