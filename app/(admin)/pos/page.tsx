"use client";

import { useState, useEffect } from "react";
import styles from "./page.module.css";
import { getProducts, getClients, createSale, Product, Client } from "../../../lib/mockData";
import { ShoppingCart } from "lucide-react";

export default function POSPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [clients, setClients] = useState<Client[]>([]);

  // Cart with specific sizes
  const [cart, setCart] = useState<{producto: Product, talla: string, cantidad: number}[]>([]);
  
  const [selectedClient, setSelectedClient] = useState<string>('public');
  const [paymentType, setPaymentType] = useState<'contado' | 'plazos'>('contado');
  const [initialPaymentStr, setInitialPaymentStr] = useState<string>('');

  useEffect(() => {
    getProducts().then(setProducts);
    getClients().then(setClients);
  }, []);

  const total = cart.reduce((sum, item) => sum + (item.producto.precio * item.cantidad), 0);
  
  const initialPayment = paymentType === 'contado' ? total : (parseFloat(initialPaymentStr) || 0);

  const getGlobalStock = (product: Product) => {
     return product.tallas.reduce((acc, t) => acc + t.stock, 0);
  };

  const agregarAlCarrito = (product: Product) => {
    // Si queremos hacerlo muy avanzado, requeriría un popup seleccionando la talla
    // Para simplificar la demo, elegiremos la primer talla disponible
    const tallaDisponible = product.tallas.find(t => t.stock > 0);

    if(!tallaDisponible) {
       alert("No hay stock en ninguna talla.");
       return;
    }

    setCart(prev => {
      const exists = prev.find(i => i.producto.id === product.id && i.talla === tallaDisponible.talla);
      if (exists) {
        if(exists.cantidad + 1 > tallaDisponible.stock) {
           alert("Alcanzaste el máximo stock para esta talla.");
           return prev;
        }
        return prev.map(i => i === exists ? { ...i, cantidad: i.cantidad + 1 } : i);
      }
      return [...prev, { producto: product, talla: tallaDisponible.talla, cantidad: 1 }];
    });
  };

  const modificarCantidad = (index: number, diff: number) => {
    setCart(prev => {
      const arr = [...prev];
      const selectedTallaData = arr[index].producto.tallas.find(t => t.talla === arr[index].talla);
      
      const newCant = arr[index].cantidad + diff;
      if (newCant <= 0) {
        arr.splice(index, 1);
      } else {
        if (selectedTallaData && newCant > selectedTallaData.stock) {
           alert("No hay más stock de esta talla.");
           return prev;
        }
        arr[index].cantidad = newCant;
      }
      return arr;
    });
  };

  const procesarVenta = async () => {
    if (cart.length === 0) return alert("El carrito está vacío.");
    
    if (paymentType === 'plazos') {
       if(selectedClient === 'public') return alert("Requiere registrar cliente para abonos a plazos.");
       if(initialPayment <= 0 || initialPayment >= total) return alert("El pago inicial debe ser mayor a 0 y menor al total.");
    }

    try {
      await createSale({
        cliente_id: selectedClient === 'public' ? null : selectedClient,
        items: cart,
        tipo_pago: paymentType,
        pago_inicial: initialPayment
      });
      alert('✅ Venta registrada con éxito.');
      setCart([]);
      setInitialPaymentStr('');
      getProducts().then(setProducts); // refrescar stock global
    } catch(err) {
      alert("Error registrando.");
    }
  };

  return (
    <div className={styles.container}>
      {/* Products Section */}
      <div className={styles.productsSection}>
        <h1 className="title-main" style={{ marginBottom: "1rem", display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ShoppingCart size={32} /> Punto de Venta
        </h1>
        
        <div className={styles.grid}>
          {products.map((p) => {
             const stockGeneral = getGlobalStock(p);
             const outOfStock = stockGeneral <= 0;
             return (
            <div key={p.id} className={`${styles.card} ${outOfStock ? styles.outOfStock : ''}`} onClick={() => !outOfStock && agregarAlCarrito(p)}>
              <div className={styles.imageContainer}>
                 <img src={p.imagen_url} alt={p.nombre} className={styles.image} />
              </div>
              <div className={styles.content}>
                <div style={{ display: 'flex', justifyContent: 'space-between'}}>
                  <span style={{ fontSize: "0.875rem", fontWeight: "bold" }}>{p.nombre}</span>
                  <span style={{ color: "var(--primary)", fontWeight: "bold" }}>${p.precio.toFixed(2)}</span>
                </div>
                {outOfStock ? (
                   <div style={{ color: '#ef4444', fontSize: '0.75rem', fontWeight: 600, marginTop: '4px' }}>Agotado</div>
                ) : (
                   <div style={{ color: "var(--text-muted)", fontSize: "0.75rem", marginTop: '4px' }}>
                     Stock: {stockGeneral} | Tallas Disp: {p.tallas.filter(t=>t.stock > 0).map(t=>t.talla).join(', ')}
                   </div>
                )}
              </div>
            </div>
          )})}
        </div>
      </div>

      {/* Cart & Checkout Section */}
      <div className={styles.cartSection}>
        <h2 style={{ marginBottom: "1.5rem" }}>Ticket Actual</h2>
        
        <div className={styles.cartList}>
          {cart.length === 0 ? (
            <p style={{ color: "var(--text-muted)", textAlign: "center", marginTop: "2rem" }}>Aún no hay productos.</p>
          ) : (
            cart.map((item, idx) => (
              <div key={idx} className={styles.cartItem}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: "bold", fontSize: "0.875rem" }}>{item.producto.nombre}</div>
                  <div style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>Talla: {item.talla} | ${(item.producto.precio * item.cantidad).toFixed(2)}</div>
                </div>
                <div className={styles.qtyControls}>
                  <button onClick={() => modificarCantidad(idx, -1)}>-</button>
                  <span>{item.cantidad}</span>
                  <button onClick={() => modificarCantidad(idx, 1)}>+</button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className={styles.checkoutBox}>
          {/* Client Select */}
          <div style={{ marginBottom: "1rem" }}>
            <label style={{ display: "block", fontSize: "0.875rem", marginBottom: "0.5rem", fontWeight: "600" }}>Cliente Asignado</label>
            <select 
              value={selectedClient} 
              onChange={e => setSelectedClient(e.target.value)}
              className={styles.select}
            >
              <option value="public">Público General</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </div>

          <div style={{ marginBottom: "1rem" }}>
            <label style={{ display: "block", fontSize: "0.875rem", marginBottom: "0.5rem", fontWeight: "600" }}>Tipo Venta</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem'}}>
               <button 
                  onClick={() => setPaymentType('contado')}
                  style={{ background: paymentType === 'contado' ? 'var(--primary)' : 'var(--background)', color: paymentType === 'contado' ? 'white' : 'var(--text-muted)', border: '1px solid var(--border-color)', padding: '0.5rem', borderRadius: 'var(--radius-md)', fontWeight: 600 }}
               >Contado</button>
               <button 
                  onClick={() => setPaymentType('plazos')}
                  style={{ background: paymentType === 'plazos' ? '#fef08a' : 'var(--background)', color: paymentType === 'plazos' ? '#854d0e' : 'var(--text-muted)', border: '1px solid var(--border-color)', padding: '0.5rem', borderRadius: 'var(--radius-md)', fontWeight: 600 }}
               >A Plazos</button>
            </div>
          </div>

          {paymentType === 'plazos' && (
             <div style={{ marginBottom: "1rem" }}>
                <label style={{ display: "block", fontSize: "0.875rem", marginBottom: "0.5rem", fontWeight: "600" }}>Anticipo (Pago Inicial)</label>
                <input 
                  type="number" 
                  value={initialPaymentStr} 
                  onChange={e => setInitialPaymentStr(e.target.value)} 
                  className={styles.select}
                  placeholder="Ej: 50"
                  min="1"
                />
             </div>
          )}

          {/* Totals */}
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
            <span>Subtotal</span>
            <span>${total.toFixed(2)}</span>
          </div>
          
          {paymentType === 'plazos' && (
             <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem", color: '#854d0e', fontWeight: 600 }}>
               <span>Saldo Pendiente (Crédito)</span>
               <span>${(total - initialPayment).toFixed(2)}</span>
             </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1.5rem", fontWeight: "900", fontSize: "1.25rem", color: "var(--primary)" }}>
            <span>A Cobrar Hoy</span>
            <span>${initialPayment.toFixed(2)}</span>
          </div>

          <button className={styles.btnSubmit} onClick={procesarVenta}>
            Cobrar ${initialPayment.toFixed(2)}
          </button>

          <p style={{ fontSize: '0.75rem', textAlign: 'center', marginTop: '1rem', color: 'var(--text-muted)' }}>Ticket generado y deducción estricta de stock por tallas automática.</p>
        </div>
      </div>
    </div>
  );
}
