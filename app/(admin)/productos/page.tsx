"use client";

import { useEffect, useState } from "react";
import styles from "./page.module.css";
import { getProducts, Product } from "../../../lib/mockData";
import { Package, Edit2, Trash2, Plus } from "lucide-react";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const [formData, setFormData] = useState({
     nombre: '',
     precio: '',
     categoria: '',
     subcategoria: '',
     imagen_url: '',
     tallasList: ''
  });

  useEffect(() => {
    getProducts().then(setProducts);
  }, []);

  const handleAction = (action: string) => {
    alert(`⚠️ Acción: ${action}\nLa edición y eliminación profunda se activarán al conectar con Supabase.`);
  };

  const getGlobalStock = (product: Product) => {
     return product.tallas.reduce((acc, t) => acc + t.stock, 0);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
     e.preventDefault();
     if(!formData.nombre || !formData.precio) return;
     
     // Parse comma or space separated sizes, giving each an arbitrary mock stock of 10
     const parsedTallas = formData.tallasList.split(',').map(s => s.trim()).filter(Boolean).map(t => ({
        talla: t, stock: 10
     }));

     const fakeProduct = {
        nombre: formData.nombre,
        precio: parseFloat(formData.precio) || 0,
        categoria: formData.categoria || "General",
        subcategoria: formData.subcategoria || "",
        imagen_url: formData.imagen_url || "https://images.unsplash.com/photo-0000000000-7eec264c27ff?w=400",
        tallas: parsedTallas.length > 0 ? parsedTallas : [{ talla: "Unitalla", stock: 10 }]
     };

     // Note: we need to import createProduct from mockData
     const { createProduct } = await import('../../../lib/mockData');
     await createProduct(fakeProduct);
     
     alert('Producto creado en memoria con subcategoría.');
     setIsModalOpen(false);
     setFormData({ nombre: '', precio: '', categoria: '', subcategoria: '', imagen_url: '', tallasList: '' });
     getProducts().then(setProducts); // refresh list
  };

  return (
    <div>
      <div className={styles.header}>
        <div>
          <h1 className="title-main" style={{ marginBottom: "0.5rem", display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Package size={32} /> Inventario
          </h1>
          <p style={{ color: "var(--text-muted)" }}>Gestiona tus productos y crea categorías personalizadas</p>
        </div>
        <button className={styles.newBtn} onClick={() => setIsModalOpen(true)}>
          <Plus size={18} /> Nuevo Producto
        </button>
      </div>

      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Producto</th>
              <th>Precio</th>
              <th>Stock General</th>
              <th>Desglose de Tallas</th>
              <th>Registro</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => {
              const totalStock = getGlobalStock(product);
              return (
              <tr key={product.id}>
                <td>
                  <div className={styles.productCell}>
                    <img 
                      src={product.imagen_url} 
                      alt={product.nombre} 
                      className={styles.productImg}
                    />
                    <div>
                      <div className={styles.productName}>{product.nombre}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                        {product.categoria} <span style={{ color: 'var(--primary)' }}>{product.subcategoria ? `› ${product.subcategoria}` : ''}</span>
                      </div>
                    </div>
                  </div>
                </td>
                <td style={{ fontWeight: 600 }}>${product.precio.toFixed(2)}</td>
                <td>
                  <span className={`${styles.badge} ${totalStock > 30 ? styles.badgeStockEn : styles.badgeStockLow}`}>
                    {totalStock} unds
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                    {product.tallas.map(t => (
                      <span key={t.talla} style={{ background: 'var(--background)', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600 }}>
                        {t.talla}: <span style={{ color: t.stock === 0 ? '#ef4444' : 'var(--primary)'}}>{t.stock}</span>
                      </span>
                    ))}
                  </div>
                </td>
                <td style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>
                  {new Date(product.created_at).toLocaleDateString()}
                </td>
                <td>
                  <div className={styles.actions}>
                    <button className={styles.iconBtn} title="Editar" onClick={() => handleAction(`Editar Producto: ${product.nombre}`)}><Edit2 size={16} /></button>
                    <button className={styles.iconBtn} title="Eliminar" onClick={() => handleAction(`Eliminar Producto: ${product.nombre}`)}><Trash2 size={16} /></button>
                  </div>
                </td>
              </tr>
            )})}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
           <form onSubmit={handleSaveProduct} style={{ background: 'var(--surface)', padding: '2rem', borderRadius: 'var(--radius-lg)', width: '90%', maxWidth: '500px', boxShadow: 'var(--shadow-lg)' }}>
              <h2 style={{ marginBottom: '1.5rem', fontWeight: 800 }}>Nuevo Producto</h2>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                 <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem' }}>Nombre</label>
                    <input autoFocus required type="text" value={formData.nombre} onChange={e => setFormData({...formData, nombre: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)' }} />
                 </div>
                 
                 <div style={{ display: 'flex', gap: '1rem' }}>
                   <div style={{ flex: 1 }}>
                      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem' }}>Precio ($)</label>
                      <input required type="number" step="0.01" value={formData.precio} onChange={e => setFormData({...formData, precio: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)' }} />
                   </div>
                   <div style={{ flex: 1 }}>
                      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem' }}>Categoría Libre</label>
                      <input required type="text" placeholder="Ej: Calzado" value={formData.categoria} onChange={e => setFormData({...formData, categoria: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--primary)', background: 'var(--background)', color: 'var(--primary)', fontWeight: 600 }} />
                   </div>
                 </div>

                 <div style={{ display: 'flex', gap: '1rem' }}>
                   <div style={{ flex: 1 }}>
                      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem' }}>Subcategoría (Opcional)</label>
                      <input type="text" placeholder="Ej: Sneakers" value={formData.subcategoria} onChange={e => setFormData({...formData, subcategoria: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'var(--text-main)', fontWeight: 600 }} />
                   </div>
                 </div>

                 <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem' }}>Tallas Disponibles (Separadas por coma)</label>
                    <input type="text" placeholder="S, M, L / 26, 27, 28" value={formData.tallasList} onChange={e => setFormData({...formData, tallasList: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)' }} />
                 </div>

                 <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem' }}>URL de Imagen</label>
                    <input type="url" placeholder="https://..." value={formData.imagen_url} onChange={e => setFormData({...formData, imagen_url: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)' }} />
                 </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                 <button type="button" onClick={() => setIsModalOpen(false)} style={{ flex: 1, padding: '0.75rem', borderRadius: 'var(--radius-md)', background: 'var(--background)', fontWeight: 600 }}>Cancelar</button>
                 <button type="submit" style={{ flex: 1, padding: '0.75rem', borderRadius: 'var(--radius-md)', background: 'var(--primary)', color: 'white', fontWeight: 700 }}>Guardar Producto</button>
              </div>
           </form>
        </div>
      )}
    </div>
  );
}
