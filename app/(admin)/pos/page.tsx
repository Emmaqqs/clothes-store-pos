"use client";

import { useState, useEffect } from "react";
import styles from "./page.module.css";
import { getProducts, getClients, createSale, createClient, createProduct, Product, Client, SizeStock } from "../../../lib/api";
import { ShoppingCart, Search, X, UserPlus } from "lucide-react";
import { LoadingModal } from "../../../app/components/LoadingModal";
import { normalize } from "../../../lib/utils";

export default function POSPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [clients, setClients] = useState<Client[]>([]);

  const [searchQuery, setSearchQuery] = useState("");

  const [cart, setCart] = useState<{producto: Product, talla: string, cantidad: number}[]>([]);
  
  const [selectedClient, setSelectedClient] = useState<string>('public');
  const [clientMode, setClientMode] = useState<'public' | 'existing' | 'new'>('public');
  const [clientSearchQuery, setClientSearchQuery] = useState("");
  const [isClientDropdownOpen, setIsClientDropdownOpen] = useState(false);
  const [paymentType, setPaymentType] = useState<'contado' | 'plazos'>('contado');
  const [initialPaymentStr, setInitialPaymentStr] = useState<string>('');

  const [sizeModalProduct, setSizeModalProduct] = useState<Product | null>(null);
  const [modalMsg, setModalMsg] = useState<{title: string, message: string} | null>(null);
  const [isMobileCartVisible, setIsMobileCartVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isQuickClientOpen, setIsQuickClientOpen] = useState(false);
  const [quickClientForm, setQuickClientForm] = useState({ nombre: '', telefono: '', cumpleanos: '' });
  const [isManualProductOpen, setIsManualProductOpen] = useState(false);
  const [manualProductForm, setManualProductForm] = useState({ nombre: '', precio: '', talla: '', cantidad: '1' });

  useEffect(() => {
    getProducts().then(setProducts);
    getClients().then(setClients);
  }, []);

  const total = cart.reduce((sum, item) => sum + (item.producto.precio * item.cantidad), 0);
  
  const initialPayment = paymentType === 'contado' ? total : (parseFloat(initialPaymentStr) || 0);

  const getGlobalStock = (product: Product) => {
     return product.tallas.reduce((acc, t) => acc + t.stock, 0);
  };

  const showAlert = (title: string, message: string) => {
      setModalMsg({ title, message });
  };

  const openSizeModal = (product: Product) => {
      setSizeModalProduct(product);
  };

  const agregarAlCarrito = (product: Product, tallaData: SizeStock) => {
    if(tallaData.stock <= 0) {
       showAlert("Agotado", "Esta talla no tiene stock disponible.");
       return;
    }

    setCart(prev => {
      const exists = prev.find(i => i.producto.id === product.id && i.talla === tallaData.talla);
      if (exists) {
        if(exists.cantidad + 1 > tallaData.stock) {
           showAlert("Límite Alcanzado", "Alcanzaste el máximo stock para esta talla específica.");
           return prev;
        }
        return prev.map(i => i === exists ? { ...i, cantidad: i.cantidad + 1 } : i);
      }
      return [...prev, { producto: product, talla: tallaData.talla, cantidad: 1 }];
    });
    setSizeModalProduct(null);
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
           showAlert("Stock Máximo", "No hay más stock de esta talla en inventario.");
           return prev;
        }
        arr[index].cantidad = newCant;
      }
      return arr;
    });
  };

  const procesarVenta = async () => {
    if (cart.length === 0) return showAlert("Carrito vacío", "Debes agregar al menos un producto para procesar la venta.");
    
    if (paymentType === 'plazos') {
       if(clientMode === 'public') return showAlert("Cliente requerido", "Se requiere seleccionar un cliente registrado para gestionar cobros a plazos o crédito.");
       if(initialPayment <= 0 || initialPayment >= total) return showAlert("Anticipo inválido", "En pagos a plazos, el anticipo inicial debe ser mayor a $0 y menor al total del ticket.");
    }

    setIsLoading(true);
    try {
      await createSale({
        cliente_id: selectedClient === 'public' ? null : selectedClient,
        items: cart,
        tipo_pago: paymentType,
        pago_inicial: initialPayment
      });
      setCart([]);
      setInitialPaymentStr('');
      setSelectedClient('public');
      setClientMode('public');
      setClientSearchQuery('');
      setIsMobileCartVisible(false);
      await getProducts().then(setProducts);
      showAlert("Venta Registrada", "La venta se guardó correctamente. El stock ha sido actualizado.");
    } catch(err) {
      showAlert("Error del Sistema", "Ocurrió un problema guardando la venta. Revisa tu conexión.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickClientSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if(!quickClientForm.nombre) return;
    setIsLoading(true);
    try {
      const newClient = await createClient({
        nombre: quickClientForm.nombre,
        telefono: quickClientForm.telefono || undefined,
        cumpleanos: quickClientForm.cumpleanos || undefined
      });
      setSelectedClient(newClient.id);
      setClientMode('existing');
      setClientSearchQuery(newClient.nombre);
      setIsQuickClientOpen(false);
      setQuickClientForm({ nombre: '', telefono: '', cumpleanos: '' });
      await getClients().then(setClients);
    } catch(err) {
      showAlert("Error", "No se pudo registrar al cliente rápidamente.");
    } finally {
      setIsLoading(false);
    }
  };

  const filteredClients = clients.filter(c =>
    normalize(c.nombre).includes(normalize(clientSearchQuery)) ||
    (c.telefono && c.telefono.includes(clientSearchQuery))
  );

  const filteredProducts = products.filter(p => {
    const q = normalize(searchQuery);
    return normalize(p.nombre).includes(q) ||
      (p.categoria && normalize(p.categoria).includes(q)) ||
      (p.subcategoria && normalize(p.subcategoria).includes(q));
  });

  return (
    <div className={`${styles.container} ${isMobileCartVisible ? styles.cartActive : ""}`}>
      {/* Products Section */}
      <div className={styles.productsSection}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: "1.5rem" }}>
            <h1 className="title-main" style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
              <ShoppingCart size={32} color="var(--primary)" /> Punto de Venta
            </h1>
            <div style={{ position: 'relative', width: '100%', maxWidth: '350px' }}>
                <Search size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input 
                    type="text" 
                    placeholder="Buscar producto o categoría..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{ width: '100%', padding: '0.85rem 1rem 0.85rem 2.8rem', borderRadius: '999px', border: '1px solid var(--border-color)', background: 'var(--surface)', outline: 'none', color: 'var(--text-main)', fontWeight: 600, fontSize: '0.875rem' }}
                />
            </div>
        </div>

        <div className={styles.grid}>
          {filteredProducts.map((p) => {
             const stockGeneral = getGlobalStock(p);
             const outOfStock = stockGeneral <= 0;
             return (
            <div key={p.id} className={`${styles.card} ${outOfStock ? styles.outOfStock : ''}`} onClick={() => !outOfStock && openSizeModal(p)}>
              <div className={styles.imageContainer}>
                 <img src={p.imagen_url} alt={p.nombre} className={styles.image} />
              </div>
              <div className={styles.content}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start'}}>
                  <span style={{ fontSize: "0.875rem", fontWeight: 800, lineHeight: 1.2 }}>{p.nombre}</span>
                  <span style={{ color: "var(--primary)", fontWeight: 900 }}>${p.precio.toFixed(2)}</span>
                </div>
                {outOfStock ? (
                   <div style={{ color: '#ef4444', fontSize: '0.75rem', fontWeight: 600, marginTop: '8px' }}>🚫 Agotado</div>
                ) : (
                   <div style={{ color: "var(--text-muted)", fontSize: "0.75rem", marginTop: '8px', fontWeight: 600 }}>
                     Stock: {stockGeneral} <br/> 
                     <span style={{ color: 'var(--text-main)' }}>Tallas: {p.tallas.filter(t=>t.stock > 0).map(t=>t.talla).join(', ')}</span>
                   </div>
                )}
              </div>
            </div>
          )})}
          
          {filteredProducts.length === 0 && (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)', gridColumn: '1 / -1', background: 'var(--surface)', borderRadius: 'var(--radius-lg)' }}>
                  <Search size={32} opacity={0.2} style={{ margin: '0 auto 1rem' }} />
                  <p style={{ fontWeight: 600 }}>No se encontraron productos para "{searchQuery}".</p>
              </div>
          )}
        </div>
      </div>

      {/* Cart & Checkout Section */}
      <div className={`${styles.cartSection} ${isMobileCartVisible ? styles.cartVisible : ""}`}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ fontWeight: 800, margin: 0 }}>Ticket Actual</h2>
          {/* Close button for mobile */}
          <button 
            className={styles.mobileCloseCart}
            onClick={() => setIsMobileCartVisible(false)}
          >
            <X size={24} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setIsManualProductOpen(true)}
          style={{ width: '100%', padding: '0.85rem', borderRadius: 'var(--radius-md)', background: 'rgba(76, 5, 25, 0.1)', color: 'var(--primary)', fontWeight: 800, border: '2px dashed var(--primary)', cursor: 'pointer', fontSize: '0.9rem', transition: 'all 0.2s', marginBottom: '1.25rem' }}
        >
          + Producto Manual
        </button>
        
        <div className={styles.cartList}>
          {cart.length === 0 ? (
            <div style={{ color: "var(--text-muted)", textAlign: "center", marginTop: "3rem", display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <ShoppingCart size={48} opacity={0.1} style={{ marginBottom: '1rem' }} />
                <p>Tu carrito está vacío.</p>
                <p style={{ fontSize: '0.75rem', marginTop: '0.5rem' }}>Selecciona productos del catálogo.</p>
            </div>
          ) : (
            cart.map((item, idx) => (
              <div key={idx} className={styles.cartItem}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: "0.875rem" }}>{item.producto.nombre}</div>
                  <div style={{ color: "var(--text-muted)", fontSize: "0.75rem", marginTop: '4px' }}>
                    Talla: <strong style={{ color: 'var(--text-main)'}}>{item.talla}</strong> | ${(item.producto.precio * item.cantidad).toFixed(2)}
                  </div>
                </div>
                <div className={styles.qtyControls}>
                  <button onClick={() => modificarCantidad(idx, -1)} style={{ cursor: 'pointer' }}>-</button>
                  <span style={{ fontWeight: 700 }}>{item.cantidad}</span>
                  <button onClick={() => modificarCantidad(idx, 1)} style={{ cursor: 'pointer' }}>+</button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className={styles.checkoutBox}>
          {/* Client Select */}
          <div style={{ marginBottom: "1.25rem" }}>
            <label style={{ fontSize: "0.875rem", fontWeight: 700, display: 'block', marginBottom: '0.5rem' }}>Cliente Asignado</label>

            {/* Mode tabs */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.4rem', marginBottom: '0.75rem' }}>
              <button
                type="button"
                onClick={() => { setClientMode('public'); setSelectedClient('public'); setClientSearchQuery(''); setIsClientDropdownOpen(false); }}
                style={{ padding: '0.5rem 0.25rem', borderRadius: 'var(--radius-md)', border: '2px solid', borderColor: clientMode === 'public' ? 'var(--primary)' : 'var(--border-color)', background: clientMode === 'public' ? 'var(--primary)' : 'var(--background)', color: clientMode === 'public' ? 'white' : 'var(--text-muted)', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer', transition: 'all 0.15s' }}
              >
                Público General
              </button>
              <button
                type="button"
                onClick={() => { setClientMode('existing'); setSelectedClient('public'); setClientSearchQuery(''); setTimeout(() => document.getElementById('client-search-input')?.focus(), 50); }}
                style={{ padding: '0.5rem 0.25rem', borderRadius: 'var(--radius-md)', border: '2px solid', borderColor: clientMode === 'existing' ? 'var(--primary)' : 'var(--border-color)', background: clientMode === 'existing' ? 'var(--primary)' : 'var(--background)', color: clientMode === 'existing' ? 'white' : 'var(--text-muted)', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer', transition: 'all 0.15s' }}
              >
                Existente
              </button>
              <button
                type="button"
                onClick={() => { setClientMode('new'); setIsQuickClientOpen(true); }}
                style={{ padding: '0.5rem 0.25rem', borderRadius: 'var(--radius-md)', border: '2px solid', borderColor: clientMode === 'new' ? 'var(--primary)' : 'var(--border-color)', background: clientMode === 'new' ? 'var(--primary)' : 'var(--background)', color: clientMode === 'new' ? 'white' : 'var(--text-muted)', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer', transition: 'all 0.15s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
              >
                <UserPlus size={12} /> Nuevo
              </button>
            </div>

            {/* Client search — only when mode is existing */}
            {clientMode === 'existing' && (
              <div style={{ position: 'relative' }}>
                <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', zIndex: 5 }} />
                <input
                  id="client-search-input"
                  type="text"
                  placeholder="Buscar por nombre o teléfono..."
                  value={clientSearchQuery}
                  onChange={e => {
                    setClientSearchQuery(e.target.value);
                    setIsClientDropdownOpen(true);
                    const match = clients.find(c => normalize(c.nombre) === normalize(e.target.value));
                    setSelectedClient(match ? match.id : 'public');
                  }}
                  onFocus={() => setIsClientDropdownOpen(true)}
                  onBlur={() => setTimeout(() => setIsClientDropdownOpen(false), 200)}
                  style={{ width: '100%', padding: '0.75rem 0.75rem 0.75rem 2.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'var(--text-main)', fontSize: '0.875rem', boxSizing: 'border-box' }}
                />
                {isClientDropdownOpen && (
                  <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--surface)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', zIndex: 20, maxHeight: '200px', overflowY: 'auto', boxShadow: 'var(--shadow-md)', marginTop: '4px' }}>
                    {filteredClients.length === 0 ? (
                      <div style={{ padding: '0.75rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>Sin resultados</div>
                    ) : filteredClients.map(c => (
                      <div
                        key={c.id}
                        style={{ padding: '0.75rem', cursor: 'pointer', borderBottom: '1px solid var(--border-color)', background: selectedClient === c.id ? 'var(--primary)' : 'transparent', color: selectedClient === c.id ? 'white' : 'var(--text-main)', fontSize: '0.875rem' }}
                        onMouseDown={() => { setSelectedClient(c.id); setClientSearchQuery(c.nombre); setIsClientDropdownOpen(false); }}
                      >
                        <span style={{ fontWeight: 700 }}>{c.nombre}</span>
                        {c.telefono && <span style={{ fontSize: '0.7rem', opacity: 0.6, marginLeft: '6px' }}>{c.telefono}</span>}
                      </div>
                    ))}
                  </div>
                )}
                {/* Selected client chip */}
                {selectedClient !== 'public' && (() => {
                  const c = clients.find(cl => cl.id === selectedClient);
                  return c ? (
                    <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,77,109,0.1)', border: '1px solid var(--primary)', borderRadius: 'var(--radius-md)', padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}>
                      <span style={{ fontWeight: 800, color: 'var(--primary)' }}>{c.nombre}</span>
                      <span style={{ color: 'var(--text-muted)' }}>— Total gastado: ${c.total_compras.toFixed(2)}</span>
                      <button type="button" onClick={() => { setSelectedClient('public'); setClientSearchQuery(''); }} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><X size={14} /></button>
                    </div>
                  ) : null;
                })()}
              </div>
            )}

            {/* PG confirmation */}
            {clientMode === 'public' && (
              <div style={{ padding: '0.5rem 0.75rem', background: 'var(--background)', borderRadius: 'var(--radius-md)', fontSize: '0.8rem', color: 'var(--text-muted)', border: '1px solid var(--border-color)' }}>
                Venta sin registro de cliente — no acumula historial.
              </div>
            )}
          </div>

          <div style={{ marginBottom: "1.25rem" }}>
            <label style={{ display: "block", fontSize: "0.875rem", marginBottom: "0.5rem", fontWeight: 700 }}>Método de Pago</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem'}}>
               <button 
                  onClick={() => setPaymentType('contado')}
                  style={{ background: paymentType === 'contado' ? 'var(--primary)' : 'var(--background)', color: paymentType === 'contado' ? 'white' : 'var(--text-muted)', border: '1px solid var(--border-color)', padding: '0.65rem', borderRadius: 'var(--radius-md)', fontWeight: 700, transition: 'all 0.2s', cursor: 'pointer' }}
               >De Contado</button>
               <button 
                  onClick={() => setPaymentType('plazos')}
                  style={{ background: paymentType === 'plazos' ? '#fef08a' : 'var(--background)', color: paymentType === 'plazos' ? '#854d0e' : 'var(--text-muted)', border: '1px solid var(--border-color)', padding: '0.65rem', borderRadius: 'var(--radius-md)', fontWeight: 700, transition: 'all 0.2s', cursor: 'pointer' }}
               >A Plazos / Crédito</button>
            </div>
          </div>

          {paymentType === 'plazos' && (
             <div style={{ marginBottom: "1.25rem" }}>
                <label style={{ display: "block", fontSize: "0.875rem", marginBottom: "0.5rem", fontWeight: 700 }}>Anticipo (Pago Inicial Hoy)</label>
                <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', fontWeight: 800, color: '#854d0e' }}>$</span>
                    <input 
                    type="number" 
                    value={initialPaymentStr} 
                    onChange={e => setInitialPaymentStr(e.target.value)} 
                    className={styles.select}
                    placeholder="0.00"
                    min="1"
                    style={{ paddingLeft: '28px', background: '#fefmce', borderColor: '#fef08a', color: '#854d0e', fontWeight: 800 }}
                    />
                </div>
             </div>
          )}

          {/* Totals */}
          <div style={{ background: 'var(--background)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px dashed var(--border-color)' }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.75rem", fontWeight: 600 }}>
                <span style={{ color: 'var(--text-muted)' }}>Monto Subtotal</span>
                <span>${total.toFixed(2)}</span>
              </div>
              
              {paymentType === 'plazos' && (
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.75rem", color: '#854d0e', fontWeight: 700 }}>
                  <span>Saldo Pendiente Futuro</span>
                  <span>${(total - initialPayment).toFixed(2)}</span>
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "space-between", margin: "1rem 0 0.5rem 0", fontWeight: 900, fontSize: "1.25rem", color: paymentType === 'plazos' ? '#166534' : 'var(--primary)', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                <span>A Cobrar Hoy</span>
                <span>${initialPayment.toFixed(2)}</span>
              </div>
          </div>

          <button className={styles.btnSubmit} onClick={procesarVenta} style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
             Cobrar ${initialPayment.toFixed(2)} <ShoppingCart size={20} />
          </button>
        </div>
      </div>

      {/* --- MODALS --- */}

      {/* 1. Modal para seleccionar Talla */}
      {sizeModalProduct && (
         <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
            <div style={{ background: 'var(--surface)', padding: '2.5rem', borderRadius: 'var(--radius-lg)', width: '90%', maxWidth: '420px', position: 'relative', boxShadow: 'var(--shadow-xl)' }}>
               <button onClick={() => setSizeModalProduct(null)} style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', background: 'var(--background)', borderRadius: '50%', width: '32px', height: '32px', border: 'none', cursor: 'pointer', color: 'var(--text-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={18} /></button>
               
               <h2 style={{ fontSize: '1.5rem', fontWeight: 900, marginBottom: '0.5rem', color: 'var(--text-main)' }}>Confirmar Talla</h2>
               <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1.5rem', background: 'var(--background)', padding: '0.75rem', borderRadius: 'var(--radius-md)' }}>
                   <img src={sizeModalProduct.imagen_url} alt="Producto" style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '8px' }} />
                   <div>
                       <p style={{ fontWeight: 800, fontSize: '0.875rem' }}>{sizeModalProduct.nombre}</p>
                       <p style={{ color: 'var(--primary)', fontWeight: 900 }}>${sizeModalProduct.precio.toFixed(2)}</p>
                   </div>
               </div>
               
               <p style={{ color: 'var(--text-muted)', marginBottom: '1rem', fontSize: '0.875rem', fontWeight: 600 }}>Tallas disponibles en inventario:</p>
               <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                  {sizeModalProduct.tallas.map(t => (
                     <button 
                       key={t.talla} 
                       onClick={() => agregarAlCarrito(sizeModalProduct, t)}
                       disabled={t.stock <= 0}
                       style={{ padding: '0.85rem 0.5rem', borderRadius: 'var(--radius-md)', border: '2px solid', borderColor: t.stock > 0 ? 'var(--primary)' : 'var(--border-color)', background: t.stock > 0 ? 'var(--surface)' : 'var(--background)', cursor: t.stock > 0 ? 'pointer' : 'not-allowed', color: t.stock > 0 ? 'var(--text-main)' : 'var(--text-muted)', fontWeight: 800, transition: 'all 0.2s', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}
                     >
                       <span style={{ fontSize: '1.1rem' }}>{t.talla}</span>
                       <span style={{ fontSize: '0.7rem', fontWeight: 700, color: t.stock > 0 ? 'var(--primary)' : 'var(--text-muted)', background: t.stock > 0 ? 'rgba(76, 5, 25, 0.1)' : 'transparent', padding: '2px 6px', borderRadius: '999px' }}>
                           {t.stock} unds
                       </span>
                     </button>
                  ))}
               </div>
            </div>
         </div>
      )}

      {/* 2. Modal Genérico de Alertas / Mensajes */}
      {modalMsg && (
         <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 110 }}>
            <div style={{ background: 'var(--surface)', padding: '2.5rem', borderRadius: 'var(--radius-lg)', width: '90%', maxWidth: '380px', boxShadow: 'var(--shadow-xl)', textAlign: 'center' }}>
               
               <div style={{ width: '60px', height: '60px', background: modalMsg.title.includes('Error') || modalMsg.title.includes('inválido') ? '#fee2e2' : 'var(--background)', color: modalMsg.title.includes('Error') ? '#ef4444' : 'var(--primary)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
                  <ShoppingCart size={28} />
               </div>

               <h2 style={{ fontSize: '1.35rem', fontWeight: 900, marginBottom: '1rem', color: 'var(--text-main)' }}>{modalMsg.title}</h2>
               <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', lineHeight: 1.6, fontSize: '0.95rem' }}>{modalMsg.message}</p>
               
               <button onClick={() => setModalMsg(null)} style={{ width: '100%', background: 'var(--primary)', color: 'white', padding: '0.85rem', borderRadius: 'var(--radius-md)', fontWeight: 800, fontSize: '1rem', cursor: 'pointer', transition: 'all 0.2s' }}>
                   Entendido
               </button>
            </div>
         </div>
      )}

      {/* Floating cart button for mobile */}
      {cart.length > 0 && !isMobileCartVisible && (
        <button 
          className={styles.floatingCartBtn}
          onClick={() => setIsMobileCartVisible(true)}
        >
          <div className={styles.cartBadge}>{cart.length}</div>
          Ver Ticket y Cobrar
          <ShoppingCart size={20} />
        </button>
      )}

      {/* Floating new sale button for mobile */}
      {!isMobileCartVisible && (
        <button
          className={styles.floatingNewSaleBtn}
          onClick={() => {
            setCart([]);
            setClientMode('public');
            setSelectedClient('public');
            setClientSearchQuery('');
            setPaymentType('contado');
            setInitialPaymentStr('');
            setIsMobileCartVisible(true);
          }}
          title="Nueva venta"
        >
          +
        </button>
      )}

      {/* Loading Modal */}
      {isLoading && <LoadingModal message="Procesando..." submessage="Sincronizando datos con el servidor seguro." />}

      {/* Manual Product Modal */}
      {isManualProductOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000}}>
           <div style={{ background: 'var(--surface)', padding: '2rem', borderRadius: 'var(--radius-lg)', width: '90%', maxWidth: '500px', boxShadow: 'var(--shadow-lg)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h2 style={{ fontWeight: 800, margin: 0 }}>Agregar Producto Manual</h2>
                <button onClick={() => setIsManualProductOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><X size={24} /></button>
              </div>
              <form onSubmit={async (e) => {
                e.preventDefault();
                if(!manualProductForm.nombre || !manualProductForm.precio) return;
                setIsLoading(true);
                try {
                  const talla = manualProductForm.talla && manualProductForm.talla.trim() !== '' ? manualProductForm.talla : 'Única';
                  const cantidadNum = Math.max(1, parseInt(manualProductForm.cantidad || '1', 10));
                  const precioNum = parseFloat(manualProductForm.precio);
                  const newProd = await createProduct({
                    nombre: manualProductForm.nombre,
                    precio: precioNum,
                    imagenes: [],
                    categoria: 'Manual',
                    subcategoria: undefined,
                    tallas: [{ talla, stock: 99999 }]
                  } as any);
                  setCart(prev => [...prev, { producto: newProd, talla, cantidad: cantidadNum }]);
                  await getProducts().then(setProducts);
                  setIsManualProductOpen(false);
                  setManualProductForm({ nombre: '', precio: '', talla: '', cantidad: '1' });
                } catch (err) {
                  showAlert('Error', 'No se pudo crear el producto manual.');
                } finally {
                  setIsLoading(false);
                }
              }} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.875rem', fontWeight: 700 }}>Nombre del Producto</label>
                  <input autoFocus required type="text" placeholder="Ej: Reparación, Encargo, etc." value={manualProductForm.nombre} onChange={e => setManualProductForm({...manualProductForm, nombre: e.target.value})} style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'var(--text-main)' }} />
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.875rem', fontWeight: 700 }}>Precio ($)</label>
                    <input required type="number" step="0.01" min="0" placeholder="0.00" value={manualProductForm.precio} onChange={e => setManualProductForm({...manualProductForm, precio: e.target.value})} style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'var(--text-main)' }} />
                  </div>
                  <div style={{ width: '120px', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.875rem', fontWeight: 700 }}>Cantidad</label>
                    <input required type="number" min="1" placeholder="1" value={manualProductForm.cantidad} onChange={e => setManualProductForm({...manualProductForm, cantidad: e.target.value})} style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'var(--text-main)' }} />
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.875rem', fontWeight: 700 }}>Talla / Descripción (Opcional)</label>
                  <input type="text" placeholder="Ej: Única, 38, M, etc." value={manualProductForm.talla} onChange={e => setManualProductForm({...manualProductForm, talla: e.target.value})} style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'var(--text-main)' }} />
                </div>
                <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                  <button type="button" onClick={() => setIsManualProductOpen(false)} style={{ flex: 1, padding: '0.85rem', borderRadius: 'var(--radius-md)', background: 'var(--background)', color: 'var(--text-main)', fontWeight: 700, border: '1px solid var(--border-color)' }}>Cancelar</button>
                  <button type="submit" style={{ flex: 1, padding: '0.85rem', borderRadius: 'var(--radius-md)', background: 'var(--primary)', color: 'white', fontWeight: 800, border: 'none', cursor: 'pointer' }}>Agregar al Carrito</button>
                </div>
              </form>
           </div>
        </div>
      )}

      {/* Quick Client Modal */}
      {isQuickClientOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000}}>
           <div style={{ background: 'var(--surface)', padding: '2rem', borderRadius: 'var(--radius-lg)', width: '90%', maxWidth: '400px', boxShadow: 'var(--shadow-lg)' }}>
              <h2 style={{ marginBottom: '1.5rem', fontWeight: 800 }}>Alta rápida de cliente</h2>
              <form onSubmit={handleQuickClientSave} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Nombre Completo</label>
                    <input autoFocus required type="text" value={quickClientForm.nombre} onChange={e => setQuickClientForm({...quickClientForm, nombre: e.target.value})} style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'white' }} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Teléfono</label>
                    <input type="text" placeholder="Ej: 0000000000 (Opcional)" value={quickClientForm.telefono} onChange={e => setQuickClientForm({...quickClientForm, telefono: e.target.value})} style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'white' }} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Cumpleaños (Opcional)</label>
                    <input type="date" value={quickClientForm.cumpleanos} onChange={e => setQuickClientForm({...quickClientForm, cumpleanos: e.target.value})} style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'white' }} />
                  </div>
                  <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem' }}>
                    <button type="button" onClick={() => { setIsQuickClientOpen(false); setClientMode('public'); }} style={{ flex: 1, padding: '0.75rem', borderRadius: 'var(--radius-md)', background: 'var(--background)', color: 'var(--text-main)', fontWeight: 600 }}>Cancelar</button>
                    <button type="submit" style={{ flex: 1, padding: '0.75rem', borderRadius: 'var(--radius-md)', background: 'var(--primary)', color: 'white', fontWeight: 800 }}>Registrar</button>
                  </div>
              </form>
           </div>
        </div>
      )}

    </div>
  );
}
