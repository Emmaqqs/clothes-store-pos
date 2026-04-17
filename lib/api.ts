import { supabase } from './supabase';

export interface SizeStock {
  talla: string;
  stock: number;
}

export interface Product {
  id: string;
  nombre: string;
  precio: number;
  tallas: SizeStock[];
  imagen_url: string;
  categoria?: string;
  subcategoria?: string;
  created_at: string;
}

export interface SaleDetail {
  id: string;
  venta_id: string;
  producto_id: string;
  talla_seleccionada?: string;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
}

export interface Client {
  id: string;
  nombre: string;
  telefono?: string;
  cumpleanos?: string; 
  total_compras: number;
  ultima_compra?: string;
}

export interface Sale {
  id: string;
  cliente_id: string | null;
  fecha: string;
  total: number;
  tipo_pago: 'contado' | 'plazos';
  pago_inicial: number;
  saldo_pendiente: number;
}

export const getProducts = async (): Promise<Product[]> => {
  const { data, error } = await supabase.from('products').select(`
    *,
    product_sizes (
      talla,
      stock
    )
  `).order('created_at', { ascending: true });
  
  if (error) {
    console.error('Error fetching products:', error);
    return [];
  }
  
  return data.map((p: any) => ({
    id: p.id,
    nombre: p.nombre,
    precio: p.precio,
    tallas: p.product_sizes || [],
    imagen_url: p.imagen_url,
    categoria: p.categoria_texto,
    subcategoria: p.subcategoria,
    created_at: p.created_at
  }));
};

export const getClients = async (): Promise<Client[]> => {
  const { data, error } = await supabase.from('clients').select('*').order('created_at', { ascending: true });
  if (error) {
    console.error('Error fetching clients:', error);
    return [];
  }
  return data;
};

export const getSales = async (): Promise<Sale[]> => {
  const { data, error } = await supabase.from('sales').select('*').order('fecha', { ascending: true });
  if (error) {
    console.error('Error fetching sales:', error);
    return [];
  }
  return data;
};

export const getSaleDetails = async (): Promise<SaleDetail[]> => {
  const { data, error } = await supabase.from('sale_details').select('*');
  if (error) {
    console.error('Error fetching sale details:', error);
    return [];
  }
  return data;
};

export const createSale = async (saleData: { cliente_id: string | null, items: {producto: Product, talla: string, cantidad: number}[], tipo_pago: 'contado' | 'plazos', pago_inicial: number }): Promise<Sale> => {
  const total = saleData.items.reduce((acc, item) => acc + (item.producto.precio * item.cantidad), 0);
  
  // 1. Crear Venta
  const { data: saleRes, error: saleError } = await supabase.from('sales').insert({
    cliente_id: saleData.cliente_id,
    total,
    tipo_pago: saleData.tipo_pago,
    pago_inicial: saleData.tipo_pago === 'contado' ? total : saleData.pago_inicial,
    saldo_pendiente: saleData.tipo_pago === 'contado' ? 0 : (total - saleData.pago_inicial)
  }).select().single();

  if (saleError) throw new Error(saleError.message);

  // Actualizar métricas del cliente (Total Gastado y Última Compra)
  if (saleData.cliente_id) {
    const { data: clientData } = await supabase.from('clients')
      .select('total_compras')
      .eq('id', saleData.cliente_id)
      .single();
      
    if (clientData) {
      await supabase.from('clients').update({
        total_compras: Number(clientData.total_compras || 0) + total,
        ultima_compra: new Date().toISOString()
      }).eq('id', saleData.cliente_id);
    }
  }

  // 2. Insertar detalles y reducir stock
  for (const item of saleData.items) {
    await supabase.from('sale_details').insert({
      venta_id: saleRes.id,
      producto_id: item.producto.id,
      talla_seleccionada: item.talla,
      cantidad: item.cantidad,
      precio_unitario: item.producto.precio,
      subtotal: item.producto.precio * item.cantidad
    });

    // Reducir stock
    const { data: sizeData } = await supabase.from('product_sizes')
      .select('stock, id')
      .eq('product_id', item.producto.id)
      .eq('talla', item.talla)
      .single();
    
    if (sizeData) {
      await supabase.from('product_sizes')
        .update({ stock: sizeData.stock - item.cantidad })
        .eq('id', sizeData.id);
    }
  }
  
  return saleRes;
};

export const createProduct = async (product: Omit<Product, 'id' | 'created_at'>): Promise<Product> => {
  const { data: pData, error: pError } = await supabase.from('products').insert({
    nombre: product.nombre,
    precio: product.precio,
    imagen_url: product.imagen_url,
    categoria_texto: product.categoria,
    subcategoria: product.subcategoria
  }).select().single();

  if (pError) throw new Error(pError.message);

  if (product.tallas && product.tallas.length > 0) {
    const sizesToInsert = product.tallas.map((t: any) => ({
      product_id: pData.id,
      talla: t.talla,
      stock: t.stock
    }));
    await supabase.from('product_sizes').insert(sizesToInsert);
  }

  pData.tallas = product.tallas || [];
  pData.categoria = pData.categoria_texto;
  return pData;
};
