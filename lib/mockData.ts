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

export let MOCK_PRODUCTS: Product[] = [
  {
    id: "1",
    nombre: "Zapatillas Urbanas Neon",
    precio: 85.99,
    tallas: [
      { talla: "25", stock: 10 },
      { talla: "26", stock: 5 },
      { talla: "27.5", stock: 0 },
      { talla: "28", stock: 4 },
      { talla: "29", stock: 5 }
    ], 
    imagen_url: "https://images.unsplash.com/photo-0000000000-7eec264c27ff?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=MnwxMjA3fDB8MHxzZWFyY2h8Mnx8c25lYWtlcnN8ZW58MHx8MHx8&ixlib=rb-1.2.1&q=80&w=400",
    categoria: "Calzado",
    subcategoria: "Sneakers",
    created_at: "2024-01-01T10:00:00Z"
  },
  {
    id: "2",
    nombre: "Camiseta Básica Premium",
    precio: 25.50,
    tallas: [
      { talla: "S", stock: 25 },
      { talla: "M", stock: 40 },
      { talla: "L", stock: 35 },
      { talla: "XL", stock: 0 }
    ],
    imagen_url: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=MnwxMjA3fDB8MHxzZWFyY2h8Mnx8dCUyMHNoaXJ0fGVufDB8fDB8fA%3D%3D&ixlib=rb-1.2.1&q=80&w=400",
    categoria: "Ropa",
    subcategoria: "Camisetas",
    created_at: "2024-01-05T12:00:00Z"
  },
  {
    id: "3",
    nombre: "Pantalón Denim Clásico",
    precio: 45.00,
    tallas: [
      { talla: "28", stock: 10 },
      { talla: "30", stock: 15 },
      { talla: "32", stock: 5 },
      { talla: "34", stock: 20 },
      { talla: "36", stock: 0 }
    ],
    imagen_url: "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=MnwxMjA3fDB8MHxzZWFyY2h8MXx8amVhbnN8ZW58MHx8MHx8&ixlib=rb-1.2.1&q=80&w=400",
    categoria: "Ropa",
    subcategoria: "Pantalones",
    created_at: "2024-01-08T09:00:00Z"
  },
  {
    id: "4",
    nombre: "Sudadera Oversize Gris",
    precio: 55.99,
    tallas: [
      { talla: "Unitalla", stock: 20 },
      { talla: "XXL", stock: 10 }
    ],
    imagen_url: "https://images.unsplash.com/photo-0000000000-3a63f95609a7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixlib=rb-1.2.1&q=80&w=400",
    categoria: "Ropa",
    subcategoria: "Sudaderas",
    created_at: "2024-01-10T15:30:00Z"
  }
];

export let MOCK_CLIENTS: Client[] = [
  ...Array.from({ length: 5 }).map((_, i) => ({
    id: `C${i+1}`,
    nombre: ["Ana Gómez", "Luis Martínez", "Sofía Hernández", "Carlos López", "María Fernández"][i],
    telefono: "555-010" + i,
    cumpleanos: i % 2 === 0 ? "1994-04-16" : "1988-11-20", 
    total_compras: 120.50 * (i + 1),
    ultima_compra: "2024-02-15T" + (10+i) + ":00:00Z"
  }))
];

export let MOCK_SALES: Sale[] = [
  { id: "S101", cliente_id: "C1", fecha: "2024-04-15T10:30:00Z", total: 111.49, tipo_pago: 'contado', pago_inicial: 111.49, saldo_pendiente: 0 },
  { id: "S102", cliente_id: "C3", fecha: "2024-04-10T14:15:00Z", total: 45.00, tipo_pago: 'plazos', pago_inicial: 20.00, saldo_pendiente: 25.00 },
  { id: "S103", cliente_id: null, fecha: new Date().toISOString(), total: 85.99, tipo_pago: 'contado', pago_inicial: 85.99, saldo_pendiente: 0 }
];

export let MOCK_SALE_DETAILS: SaleDetail[] = [
  { id: "D1", venta_id: "S101", producto_id: "1", talla_seleccionada: "26", cantidad: 1, precio_unitario: 85.99, subtotal: 85.99 },
  { id: "D2", venta_id: "S101", producto_id: "2", talla_seleccionada: "M", cantidad: 1, precio_unitario: 25.50, subtotal: 25.50 },
  { id: "D3", venta_id: "S102", producto_id: "3", talla_seleccionada: "32", cantidad: 1, precio_unitario: 45.00, subtotal: 45.00 },
  { id: "D4", venta_id: "S103", producto_id: "1", talla_seleccionada: "28", cantidad: 1, precio_unitario: 85.99, subtotal: 85.99 }
];

export const getProducts = () => Promise.resolve([...MOCK_PRODUCTS]);
export const getClients = () => Promise.resolve([...MOCK_CLIENTS]);
export const getSales = () => Promise.resolve([...MOCK_SALES]);
export const getSaleDetails = () => Promise.resolve([...MOCK_SALE_DETAILS]);

export const createSale = (saleData: { cliente_id: string | null, items: {producto: Product, talla: string, cantidad: number}[], tipo_pago: 'contado' | 'plazos', pago_inicial: number }) => {
  const total = saleData.items.reduce((acc, item) => acc + (item.producto.precio * item.cantidad), 0);
  
  const newSale: Sale = {
    id: `S${Math.floor(Math.random() * 10000)}`,
    cliente_id: saleData.cliente_id,
    fecha: new Date().toISOString(),
    total,
    tipo_pago: saleData.tipo_pago,
    pago_inicial: saleData.tipo_pago === 'contado' ? total : saleData.pago_inicial,
    saldo_pendiente: saleData.tipo_pago === 'contado' ? 0 : (total - saleData.pago_inicial)
  };

  MOCK_SALES.push(newSale);

  saleData.items.forEach(item => {
    MOCK_SALE_DETAILS.push({
      id: `D${Math.floor(Math.random() * 10000)}`,
      venta_id: newSale.id,
      producto_id: item.producto.id,
      talla_seleccionada: item.talla,
      cantidad: item.cantidad,
      precio_unitario: item.producto.precio,
      subtotal: item.producto.precio * item.cantidad
    });

    const refProduct = MOCK_PRODUCTS.find(p => p.id === item.producto.id);
    if(refProduct) {
       const tallaRef = refProduct.tallas.find(t => t.talla === item.talla);
       if(tallaRef) {
          tallaRef.stock -= item.cantidad;
       }
    }
  });

  return Promise.resolve(newSale);
};

export const createProduct = (product: Omit<Product, 'id' | 'created_at'>) => {
    const newProduct: Product = {
        ...product,
        id: Math.random().toString(36).substr(2, 9),
        created_at: new Date().toISOString()
    };
    MOCK_PRODUCTS.push(newProduct);
    return Promise.resolve(newProduct);
};
