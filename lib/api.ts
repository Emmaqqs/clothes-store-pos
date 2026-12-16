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
  imagenes: string[];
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
  estado?: string;
  notas?: string;
}

export interface SalePayment {
  id: string;
  venta_id: string;
  monto: number;
  fecha: string;
  metodo_pago: string;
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
    imagen_url: p.imagenes && p.imagenes.length > 0 ? p.imagenes[0] : p.imagen_url || '',
    imagenes: p.imagenes || (p.imagen_url ? [p.imagen_url] : []),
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

export const createClient = async (clientData: Omit<Client, 'id' | 'total_compras' | 'ultima_compra'>): Promise<Client> => {
  const { data, error } = await supabase.from('clients').insert({
    nombre: clientData.nombre,
    telefono: clientData.telefono,
    cumpleanos: clientData.cumpleanos,
    total_compras: 0
  }).select().single();
  if (error) throw new Error(error.message);
  return data;
};

export const updateClient = async (id: string, updates: Partial<Client>): Promise<Client> => {
  const { data, error } = await supabase.from('clients').update(updates).eq('id', id).select().single();
  if (error) throw new Error(error.message);
  return data;
};

export const getSales = async (): Promise<Sale[]> => {
  const { data, error } = await supabase.from('sales').select('id, cliente_id, fecha, total, tipo_pago, pago_inicial, saldo_pendiente, estado, notas').order('fecha', { ascending: true });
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

export const updateSaleSaldo = async (id: string, abono: number): Promise<Sale> => {
  const { data: currentSale } = await supabase.from('sales').select('saldo_pendiente').eq('id', id).single();
  if(!currentSale) throw new Error("Venta no encontrada");
  
  const nuevoSaldo = currentSale.saldo_pendiente - abono;
  if(nuevoSaldo < 0) throw new Error("El abono excede el saldo pendiente");
  
  const { data, error } = await supabase.from('sales')
    .update({ saldo_pendiente: nuevoSaldo })
    .eq('id', id)
    .select().single();
    
  if(error) throw new Error(error.message);

  // Register payment movement in sale_payments
  await supabase.from('sale_payments').insert({
    venta_id: id,
    monto: abono,
    metodo_pago: 'efectivo'
  });

  return data;
};

export const getSalePaymentsByVentaIds = async (ventaIds: string[]): Promise<SalePayment[]> => {
  if (ventaIds.length === 0) return [];
  const { data, error } = await supabase
    .from('sale_payments')
    .select('*')
    .in('venta_id', ventaIds)
    .order('fecha', { ascending: true });
  if (error) {
    console.error('Error fetching sale payments:', error);
    return [];
  }
  return data;
};

export const addManualExpense = async (clientId: string, monto: number, descripcion: string): Promise<Sale> => {
  const { data: saleRes, error: saleError } = await supabase.from('sales').insert({
    cliente_id: clientId,
    total: monto,
    tipo_pago: 'contado',
    pago_inicial: monto,
    saldo_pendiente: 0,
    estado: 'manual',
    notas: descripcion,
  }).select().single();

  if (saleError) throw new Error(saleError.message);

  const { data: clientData } = await supabase.from('clients')
    .select('total_compras')
    .eq('id', clientId)
    .single();

  if (clientData) {
    await supabase.from('clients').update({
      total_compras: Number(clientData.total_compras || 0) + monto,
      ultima_compra: new Date().toISOString(),
    }).eq('id', clientId);
  }

  return saleRes;
};

export const createProduct = async (product: Omit<Product, 'id' | 'created_at'>): Promise<Product> => {
  const { data: pData, error: pError } = await supabase.from('products').insert({
    nombre: product.nombre,
    precio: product.precio,
    imagen_url: product.imagenes && product.imagenes.length > 0 ? product.imagenes[0] : product.imagen_url || '',
    imagenes: product.imagenes || (product.imagen_url ? [product.imagen_url] : []),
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

export const deleteProduct = async (id: string): Promise<void> => {
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw new Error(error.message);
};

export const updateProduct = async (id: string, product: Partial<Omit<Product, 'id' | 'created_at'>>): Promise<void> => {
  const updateData: any = {};
  if(product.nombre) updateData.nombre = product.nombre;
  if(product.precio !== undefined) updateData.precio = product.precio;
  if(product.imagenes) {
     updateData.imagenes = product.imagenes;
     updateData.imagen_url = product.imagenes.length > 0 ? product.imagenes[0] : '';
  }
  if(product.categoria) updateData.categoria_texto = product.categoria;
  if(product.subcategoria !== undefined) updateData.subcategoria = product.subcategoria;

  const { error } = await supabase.from('products').update(updateData).eq('id', id);
  if(error) throw new Error(error.message);
};
