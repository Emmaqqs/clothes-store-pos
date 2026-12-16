"use client";

import Link from "next/link";
import styles from "./page.module.css";
import { getProducts, Product, SizeStock } from "../lib/api";
import { ShoppingBag, ArrowRight, MessageCircle, X, Plus, Minus, ShoppingCart, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { SystemAlert } from "./components/SystemAlert";

interface CartItem {
  producto: Product;
  talla: string;
  cantidad: number;
}

export default function LandingPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [telefonoWhatsApp] = useState(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "");
  
  const [categoryFilter, setCategoryFilter] = useState<string>("Todo");
  const [subcategoryFilter, setSubcategoryFilter] = useState<string>("Todas");
  
  const [categories, setCategories] = useState<string[]>(["Todo"]);
  const [subcategories, setSubcategories] = useState<string[]>(["Todas"]);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [currentImgIdx, setCurrentImgIdx] = useState(0);
  const [sysAlert, setSysAlert] = useState("");

  useEffect(() => {
    getProducts().then(prods => {
      setProducts(prods);
      const uniqueCats = Array.from(new Set(prods.map(p => p.categoria).filter(Boolean))) as string[];
      setCategories(["Todo", ...uniqueCats]);
    });
  }, []);

  useEffect(() => {
     if(categoryFilter === "Todo") {
        setSubcategories([]);
     } else {
        const matchingProds = products.filter(p => p.categoria === categoryFilter);
        const uniqueSub = Array.from(new Set(matchingProds.map(p => p.subcategoria).filter(Boolean))) as string[];
        setSubcategories(uniqueSub.length > 0 ? ["Todas", ...uniqueSub] : []);
     }
     setSubcategoryFilter("Todas");
  }, [categoryFilter, products]);

  const addToCart = (tallaData: SizeStock) => {
    if(!selectedProduct) return;
    if(tallaData.stock <= 0) return;

    setCart(prev => {
      const existing = prev.find(i => i.producto.id === selectedProduct.id && i.talla === tallaData.talla);
      if(existing) {
         if (existing.cantidad + 1 > tallaData.stock) {
            setSysAlert('Stock máximo alcanzado.');
            return prev;
         }
         return prev.map(i => i === existing ? {...i, cantidad: i.cantidad + 1} : i);
      }
      return [...prev, { producto: selectedProduct, talla: tallaData.talla, cantidad: 1 }];
    });
    setSelectedProduct(null);
    setCurrentImgIdx(0);
    setIsCartOpen(true);
  };

  const updateQuantity = (idx: number, delta: number) => {
    setCart(prev => {
      const arr = [...prev];
      const newCant = arr[idx].cantidad + delta;
      
      if(newCant <= 0) {
         arr.splice(idx, 1);
         return arr;
      }
      
      const tallaLimit = arr[idx].producto.tallas.find(t => t.talla === arr[idx].talla)?.stock || 0;
      if (newCant > tallaLimit) {
         setSysAlert('No hay más stock de esta talla.');
         return arr;
      }
      
      arr[idx].cantidad = newCant;
      return arr;
    });
  };

  const checkoutWhatsApp = () => {
    if(cart.length === 0) return;
    
    let mensaje = `Hola IRKESA! 👋 Quisiera realizar el siguiente pedido:\n\n`;
    let total = 0;
    
    cart.forEach(item => {
       const subtotal = item.producto.precio * item.cantidad;
       total += subtotal;
       mensaje += `🛒 ${item.cantidad}x *${item.producto.nombre}* (Talla: ${item.talla}) - $${subtotal.toFixed(2)}\n`;
    });
    
    mensaje += `\n💰 *Total Estimado: $${total.toFixed(2)}*\n\nPor favor, confírmenme existencias y métodos de pago.`;
    
    const url = `https://wa.me/${telefonoWhatsApp}?text=${encodeURIComponent(mensaje)}`;
    window.open(url, '_blank');
  };

  const filteredProducts = products.filter(p => {
     if(categoryFilter !== "Todo" && p.categoria !== categoryFilter) return false;
     if(subcategoryFilter !== "Todas" && p.subcategoria !== subcategoryFilter) return false;
     return true;
  });

  const cartItemsCount = cart.reduce((acc, item) => acc + item.cantidad, 0);
  const cartTotal = cart.reduce((acc, item) => acc + (item.producto.precio * item.cantidad), 0);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Navigation */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.25rem 5%', borderBottom: '1px solid var(--border-color)', background: 'rgba(255, 255, 255, 0.9)', backdropFilter: 'blur(10px)'}}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
           <ShoppingBag size={28} color="var(--primary)" />
           <div style={{ fontSize: '1.5rem', fontWeight: 900, background: 'linear-gradient(135deg, var(--primary), var(--secondary))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
             IRKESA
           </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
           <button onClick={() => setIsCartOpen(true)} style={{ position: 'relative', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
             <ShoppingCart size={24} color="var(--text-main)" />
             {cartItemsCount > 0 && (
               <span style={{ position: 'absolute', top: '-8px', right: '-8px', background: 'var(--primary)', color: 'white', borderRadius: '50%', width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 800 }}>
                 {cartItemsCount}
               </span>
             )}
           </button>
           <Link href="/dashboard" style={{ background: 'var(--primary)', color: 'white', padding: '0.6rem 1.25rem', borderRadius: '999px', fontWeight: 700, fontSize: '0.875rem', boxShadow: 'var(--shadow-sm)', transition: 'var(--transition)'}} className={styles.adminLoginBtn}>
             Zona Empleados
           </Link>
        </div>
      </nav>

      {/* Hero Banner Area */}
      <header style={{ 
          position: 'relative', padding: '6rem 2rem', textAlign: 'center',
          background: 'linear-gradient(rgba(76, 5, 25, 0.7), rgba(76, 5, 25, 0.7)), url("https://images.unsplash.com/photo-1445205170230-053b83016050?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=MnwxMjA3fDB8MHxzZWFyY2h8Mnx8ZmFzaGlvbnxlbnwwfHwwfHw%3D&ixlib=rb-1.2.1&q=80&w=1920") center/cover no-repeat',
          color: 'white', marginBottom: '2rem'
        }}>
        <h1 style={{ fontSize: '3.5rem', fontWeight: 900, marginBottom: '1rem', textShadow: '2px 2px 10px rgba(0,0,0,0.5)' }}>Tu estilo. Tu esencia.</h1>
        <p style={{ fontSize: "1.25rem", maxWidth: '700px', margin: '0 auto 2rem auto', opacity: 0.9, lineHeight: 1.6 }}>Descubre nuestra exclusiva colección de calzado que marca tendencia y ropa urbana para quienes quieren destacar todo el tiempo.</p>
        <button 
          onClick={() => document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' })}
          style={{ background: 'white', color: 'var(--primary)', padding: '1rem 2rem', borderRadius: '999px', fontWeight: 800, fontSize: '1.1rem', cursor: 'pointer', transition: 'var(--transition)', display: 'inline-flex', alignItems: 'center', gap: '8px'}}
        >
          Explorar Novedades <ArrowRight size={20} />
        </button>
      </header>

      {/* Catalog Grid */}
      <main id="catalogo" style={{ padding: '0 5%', flex: 1 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
           <div>
              <h2 style={{ fontSize: '1.75rem', color: 'var(--text-main)' }}>Catálogo de Temporada</h2>
              <p style={{ color: 'var(--primary)', fontWeight: 600 }}>Cientos de estilos con envíos a toda la ciudad</p>
           </div>
           
           {/* Filters */}
           <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
               <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                 {categories.map(cat => (
                   <button 
                     key={cat}
                     onClick={() => setCategoryFilter(cat)}
                     style={{ 
                        padding: '0.6rem 1.4rem', borderRadius: '999px', fontWeight: 700, fontSize: '0.9rem', transition: 'all 0.2s',
                        background: categoryFilter === cat ? 'var(--primary)' : 'var(--surface)',
                        color: categoryFilter === cat ? 'white' : 'var(--text-main)',
                        border: '2px solid', borderColor: categoryFilter === cat ? 'var(--primary)' : 'var(--border-color)'
                     }}
                   >
                     {cat}
                   </button>
                 ))}
               </div>
               
               {/* Subcategories (only show if active category has subcategories) */}
               {subcategories.length > 0 && (
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', paddingLeft: '1rem', borderLeft: '2px solid var(--border-color)' }}>
                    {subcategories.map(sub => (
                      <button 
                        key={sub}
                        onClick={() => setSubcategoryFilter(sub)}
                        style={{ 
                           padding: '0.4rem 1.1rem', borderRadius: '999px', fontWeight: 700, fontSize: '0.8rem', transition: 'all 0.2s',
                           background: subcategoryFilter === sub ? 'var(--primary)' : 'transparent',
                           color: subcategoryFilter === sub ? 'white' : 'var(--text-muted)',
                           border: '2px solid', borderColor: subcategoryFilter === sub ? 'var(--primary)' : 'var(--border-color)'
                        }}
                      >
                        {sub}
                      </button>
                    ))}
                  </div>
               )}
           </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
          {filteredProducts.map((product) => (
            <div key={product.id} className={styles.card} onClick={() => setSelectedProduct(product)} style={{ cursor: 'pointer' }}>
              <div className={styles.imageContainer}>
                <img src={product.imagen_url} alt={product.nombre} className={styles.image} />
              </div>
              <div className={styles.content}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', marginBottom: '8px' }}>
                  <span className={styles.category}>{product.categoria} {product.subcategoria && `> ${product.subcategoria}`}</span>
                  <span className={styles.price}>${product.precio.toFixed(2)}</span>
                </div>
                
                <h3 className={styles.title}>{product.nombre}</h3>
                
                <div style={{ margin: '0.5rem 0', minHeight: '35px' }}>
                   <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: 600 }}>TALLAS DISPONIBLES:</p>
                   <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                      {product.tallas && product.tallas.map(tz => (
                        <span key={tz.talla} style={{ 
                           background: tz.stock > 0 ? 'var(--background)' : '#f3f4f6', 
                           border: '1px solid', borderColor: tz.stock > 0 ? 'var(--border-color)' : '#e5e7eb',
                           borderRadius: '4px', padding: '0.1rem 0.4rem', fontSize: '0.75rem', fontWeight: 600, 
                           color: tz.stock > 0 ? 'var(--primary)' : '#9ca3af',
                           textDecoration: tz.stock > 0 ? 'none' : 'line-through'
                        }}>
                          {tz.talla}
                        </span>
                      ))}
                   </div>
                </div>

                <div className={styles.footer} style={{ marginTop: 'auto' }}>
                  <button style={{ width: '100%', background: 'var(--primary)', color: 'white', padding: '0.75rem', borderRadius: 'var(--radius-md)', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer', transition: 'var(--transition)'}}>
                    <ShoppingBag size={18} /> Añadir a mi Carrito
                  </button>
                </div>
              </div>
            </div>
          ))}
          
          {filteredProducts.length === 0 && (
             <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)'}}>
                No hay productos en esta categoría por ahora.
             </div>
          )}
        </div>
      </main>

      {/* Select Size Modal */}
      {selectedProduct && (
         <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', zIndex: 100, justifyContent: 'center', padding: '1rem'}}>
            <div className={styles.modalContent}>
               <button onClick={() => setSelectedProduct(null)} style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'rgba(255,255,255,0.8)', border: 'none', cursor: 'pointer', color: 'var(--text-main)', zIndex: 10, width: '32px', height: '32px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={20} /></button>
               
               {/* Gallery Section */}
               <div className={styles.modalGallery}>
                  <img 
                    src={selectedProduct.imagenes && selectedProduct.imagenes.length > 0 ? selectedProduct.imagenes[currentImgIdx] : selectedProduct.imagen_url} 
                    alt={selectedProduct.nombre} 
                    className={styles.modalImage}
                  />
                  
                  {selectedProduct.imagenes && selectedProduct.imagenes.length > 1 && (
                    <>
                      <button onClick={() => setCurrentImgIdx(prev => (prev - 1 + selectedProduct.imagenes.length) % selectedProduct.imagenes.length)} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', background: 'rgba(255,255,255,0.7)', border: 'none', borderRadius: '50%', width: '30px', height: '30px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'}}><ChevronLeft size={20} /></button>
                      <button onClick={() => setCurrentImgIdx(prev => (prev + 1) % selectedProduct.imagenes.length)} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'rgba(255,255,255,0.7)', border: 'none', borderRadius: '50%', width: '30px', height: '30px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'}}><ChevronRight size={20} /></button>
                      
                      <div style={{ position: 'absolute', bottom: '15px', left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: '6px' }}>
                        {selectedProduct.imagenes.map((_, i) => (
                           <div key={i} onClick={() => setCurrentImgIdx(i)} style={{ width: '8px', height: '8px', borderRadius: '50%', background: i === currentImgIdx ? 'var(--primary)' : 'rgba(255,255,255,0.5)', cursor: 'pointer', transition: 'all 0.3s' }}></div>
                        ))}
                      </div>
                    </>
                  )}
               </div>

               {/* Info Section */}
               <div className={styles.modalInfo}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>{selectedProduct.categoria}</span>
                  <h2 style={{ fontSize: '1.75rem', fontWeight: 900, marginBottom: '0.5rem', color: 'var(--text-main)' }}>{selectedProduct.nombre}</h2>
                  <div style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--primary)', marginBottom: '1.5rem' }}>${selectedProduct.precio.toFixed(2)}</div>
                  
                  <div style={{ marginBottom: '1.5rem' }}>
                    <p style={{ fontWeight: 700, fontSize: '0.875rem', marginBottom: '1rem', color: 'var(--text-main)' }}>ELIGE TU TALLA:</p>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
                        {selectedProduct.tallas.map(t => (
                          <button 
                            key={t.talla} 
                            onClick={() => addToCart(t)}
                            disabled={t.stock <= 0}
                            style={{ 
                              padding: '0.75rem 0.25rem', 
                              borderRadius: 'var(--radius-md)', 
                              border: '2px solid', 
                              borderColor: t.stock > 0 ? 'var(--border-color)' : '#f1f1f1', 
                              background: t.stock > 0 ? 'var(--surface)' : '#f9fafb', 
                              cursor: t.stock > 0 ? 'pointer' : 'not-allowed', 
                              color: t.stock > 0 ? 'var(--text-main)' : '#d1d5db', 
                              fontWeight: 700,
                              fontSize: '0.85rem',
                              transition: 'all 0.2s'
                            }}
                          >
                            {t.talla}
                          </button>
                        ))}
                    </div>
                  </div>

                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 'auto', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                    * Al seleccionar una talla, el producto se añadirá automáticamente a tu carrito.
                  </p>
               </div>
            </div>
         </div>
      )}

      {/* Shopping Cart Drawer */}
      {isCartOpen && (
         <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 110, display: 'flex' }}>
            <div style={{ flex: 1, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(2px)' }} onClick={() => setIsCartOpen(false)}></div>
            <div style={{ width: '100%', maxWidth: '400px', background: 'var(--surface)', height: '100%', display: 'flex', flexDirection: 'column', boxShadow: '-5px 0 25px rgba(0,0,0,0.1)' }}>
               <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}><ShoppingCart size={24} /> Mi Carrito</h2>
                  <button onClick={() => setIsCartOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><X size={24} /></button>
               </div>
               
               <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {cart.length === 0 ? (
                     <div style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '2rem' }}>
                        <ShoppingBag size={48} opacity={0.2} style={{ margin: '0 auto 1rem auto' }} />
                        <p>Tu carrito está vacío.</p>
                     </div>
                  ) : (
                     cart.map((item, idx) => (
                        <div key={idx} style={{ display: 'flex', gap: '1rem', borderBottom: '1px dashed var(--border-color)', paddingBottom: '1rem' }}>
                           <img src={item.producto.imagen_url} alt={item.producto.nombre} style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: 'var(--radius-md)' }} />
                           <div style={{ flex: 1 }}>
                              <h4 style={{ fontSize: '0.875rem', fontWeight: 700 }}>{item.producto.nombre}</h4>
                              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Talla: {item.talla}</p>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                 <span style={{ fontWeight: 800, color: 'var(--primary)' }}>${(item.producto.precio * item.cantidad).toFixed(2)}</span>
                                 <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--background)', borderRadius: '999px', padding: '2px', border: '1px solid var(--border-color)' }}>
                                    <button onClick={() => updateQuantity(idx, -1)} style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'white', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Minus size={14} /></button>
                                    <span style={{ fontSize: '0.875rem', fontWeight: 600, width: '16px', textAlign: 'center' }}>{item.cantidad}</span>
                                    <button onClick={() => updateQuantity(idx, 1)} style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'var(--text-main)', color: 'white', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Plus size={14} /></button>
                                 </div>
                              </div>
                           </div>
                        </div>
                     ))
                  )}
               </div>

               <div style={{ padding: '1.5rem', borderTop: '1px solid var(--border-color)', background: 'var(--background)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', fontSize: '1.25rem', fontWeight: 900 }}>
                     <span>Total Estimado</span>
                     <span>${cartTotal.toFixed(2)}</span>
                  </div>
                  <button 
                     onClick={checkoutWhatsApp}
                     disabled={cart.length === 0}
                     style={{ width: '100%', padding: '1rem', borderRadius: 'var(--radius-md)', background: cart.length > 0 ? '#25D366' : 'var(--border-color)', color: 'white', fontWeight: 800, fontSize: '1.1rem', border: 'none', cursor: cart.length > 0 ? 'pointer' : 'not-allowed', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', transition: 'all 0.2s' }}
                  >
                     <MessageCircle size={20} /> Checkout por WhatsApp
                  </button>
               </div>
            </div>
         </div>
      )}

      {/* General Floating WhatsApp Button (hidden if cart has items to avoid clutter) */}
      {cartItemsCount === 0 && (
         <a href={`https://wa.me/${telefonoWhatsApp}?text=Hola,%20me%20gustaria%20saber%20mas%20informacion%20de%20sus%20productos.`} target="_blank" rel="noreferrer" style={{ position: 'fixed', bottom: '2rem', right: '2rem', background: '#25D366', color: 'white', width: '60px', height: '60px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: 'var(--shadow-lg)', zIndex: 100, transition: 'var(--transition)' }}>
           <MessageCircle size={32} />
         </a>
      )}

      <footer style={{ marginTop: 'auto', background: 'var(--surface)', borderTop: '1px solid var(--border-color)', padding: '2rem 5%', textAlign: 'center', color: 'var(--text-muted)' }}>
         <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '1rem' }}>IRKESA</div>
         <p style={{ fontSize: '0.875rem' }}>© 2026 Todos los derechos reservados.</p>
         <p style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>Powered by Next + Supabase</p>
      </footer>
      <SystemAlert message={sysAlert} onClose={() => setSysAlert("")} />
    </div>
  );
}
