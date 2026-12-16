"use client";

import { useEffect, useState } from "react";
import styles from "./page.module.css";
import { getProducts, Product, deleteProduct, updateProduct } from "../../../lib/api";
import { Package, Edit2, Trash2, Plus, X } from "lucide-react";
import { CldUploadWidget } from "next-cloudinary";
import { SystemAlert } from "../../../app/components/SystemAlert";
import { LoadingModal } from "../../../app/components/LoadingModal";
import { CustomSelect } from "../../../app/components/CustomSelect";
import { normalize } from "../../../lib/utils";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const uniqueCategories = Array.from(new Set(products.map(p => p.categoria).filter(Boolean)));
  const uniqueSubcategories = Array.from(new Set(products.map(p => p.subcategoria).filter(Boolean)));
  
  const [sysAlert, setSysAlert] = useState("");
  const [formData, setFormData] = useState<{
     nombre: string;
     precio: string;
     categoria: string;
     subcategoria: string;
     imagenes: string[];
     tallasList: string;
     tallasStock: Record<string, string>;
  }>({
     nombre: '',
     precio: '',
     categoria: '',
     subcategoria: '',
     imagenes: [],
     tallasList: '',
     tallasStock: {}
  });

  // Derived: parse tallas, detect duplicates (case + accent insensitive)
  const allParsedNames = formData.tallasList.split(',').map(s => s.trim()).filter(Boolean);
  const seenNorm = new Set<string>();
  const duplicateTallas = new Set<string>();
  const parsedTallaNames: string[] = [];
  allParsedNames.forEach(t => {
    const key = normalize(t);
    if (seenNorm.has(key)) { duplicateTallas.add(t); }
    else { seenNorm.add(key); parsedTallaNames.push(t); }
  });

  // Near-duplicate category/subcategory detection
  const nearDupCategoria = formData.categoria
    ? uniqueCategories.find(c => normalize(c as string) === normalize(formData.categoria) && c !== formData.categoria) as string | undefined
    : undefined;
  const nearDupSubcategoria = formData.subcategoria
    ? uniqueSubcategories.find(c => normalize(c as string) === normalize(formData.subcategoria) && c !== formData.subcategoria) as string | undefined
    : undefined;

  useEffect(() => {
    getProducts().then(setProducts);
  }, []);

  const handleEditClick = (product: Product) => {
    setEditingProductId(product.id);
    const stockMap: Record<string, string> = {};
    product.tallas.forEach(t => { stockMap[t.talla] = String(t.stock); });
    setFormData({
      nombre: product.nombre,
      precio: product.precio.toString(),
      categoria: product.categoria || '',
      subcategoria: product.subcategoria || '',
      imagenes: product.imagenes || (product.imagen_url ? [product.imagen_url] : []),
      tallasList: product.tallas.map(t => t.talla).join(", "),
      tallasStock: stockMap
    });
    setIsModalOpen(true);
  };

  const confirmDelete = async () => {
    if(!productToDelete) return;
    setIsLoading(true);
    try {
      await deleteProduct(productToDelete.id);
      setSysAlert("Producto eliminado exitosamente.");
      setProductToDelete(null);
      await getProducts().then(setProducts);
    } catch (err: any) {
      setSysAlert("Error al eliminar: " + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAction = (action: string) => {
    setSysAlert(`⚠️ Acción: ${action}\nEn desarrollo.`);
  };

  const getGlobalStock = (product: Product) => {
     return product.tallas.reduce((acc, t) => acc + t.stock, 0);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
     e.preventDefault();
     if(!formData.nombre || !formData.precio) return;
     
     setIsLoading(true);
     // Build tallas using per-talla stock values
     const names = formData.tallasList.split(',').map(s => s.trim()).filter(Boolean);
     const parsedTallas = names.map(t => ({
        talla: t,
        stock: parseInt(formData.tallasStock[t] ?? '10') || 10
     }));

     // Auto-correct categoria/subcategoria to match existing casing
     const canonicalCat = (uniqueCategories.find(c => normalize(c as string) === normalize(formData.categoria)) as string) || formData.categoria;
     const canonicalSub = (uniqueSubcategories.find(c => normalize(c as string) === normalize(formData.subcategoria)) as string) || formData.subcategoria;

     const fakeProduct = {
        nombre: formData.nombre,
        precio: parseFloat(formData.precio) || 0,
        categoria: canonicalCat || "General",
        subcategoria: canonicalSub || "",
        imagen_url: formData.imagenes.length > 0 ? formData.imagenes[0] : "https://images.unsplash.com/photo-0000000000-7eec264c27ff?w=400",
        imagenes: formData.imagenes,
        tallas: parsedTallas.length > 0 ? parsedTallas : [{ talla: "Unitalla", stock: 10 }]
     };

     const { createProduct } = await import('../../../lib/api');
     try {
       if (editingProductId) {
         await updateProduct(editingProductId, fakeProduct);
         setSysAlert('Producto actualizado correctamente.');
       } else {
         await createProduct(fakeProduct);
         setSysAlert('Producto guardado correctamente.');
       }
       setIsModalOpen(false);
       setEditingProductId(null);
       setFormData({ nombre: '', precio: '', categoria: '', subcategoria: '', imagenes: [], tallasList: '', tallasStock: {} });
       await getProducts().then(setProducts);
     } catch (err: any) {
       setSysAlert('Error: ' + err.message);
     } finally {
       setIsLoading(false);
     }
  };

  const openNewModal = () => {
     setEditingProductId(null);
     setFormData({ nombre: '', precio: '', categoria: '', subcategoria: '', imagenes: [], tallasList: '', tallasStock: {} });
     setIsModalOpen(true);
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
        <button className={styles.newBtn} onClick={openNewModal}>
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
                      src={product.imagen_url || undefined} 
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
                    <button className={styles.iconBtn} title="Editar" onClick={() => handleEditClick(product)}><Edit2 size={16} /></button>
                    <button className={styles.iconBtn} title="Eliminar" onClick={() => setProductToDelete(product)}><Trash2 size={16} /></button>
                  </div>
                </td>
              </tr>
            )})}
          </tbody>
        </table>
      </div>

      {/* Mobile-only Card View */}
      <div className={styles.mobileCardList}>
         {products.map((p) => {
            const totalStock = getGlobalStock(p);
            return (
              <div key={p.id} className={styles.productCard} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                 <div className={styles.cardTop}>
                    <img src={p.imagen_url || undefined} alt={p.nombre} className={styles.cardImg} />
                    <div className={styles.cardDetails}>
                       <div className={styles.cardName}>{p.nombre}</div>
                       <div className={styles.cardMeta}>
                          {p.categoria} {p.subcategoria ? `› ${p.subcategoria}` : ''}
                       </div>
                       <div style={{ color: 'var(--primary)', fontWeight: 900, marginTop: '4px' }}>
                          ${p.precio.toFixed(2)}
                       </div>
                    </div>
                 </div>

                 <div className={styles.cardStock}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                       <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>EXISTENCIA TOTAL</span>
                       <span className={`${styles.badge} ${totalStock > 30 ? styles.badgeStockEn : styles.badgeStockLow}`}>
                          {totalStock} unds
                       </span>
                    </div>
                    <div className={styles.stockGrid}>
                       {p.tallas.map(t => (
                          <div key={t.talla} className={styles.stockItem}>
                             <span style={{ fontWeight: 600 }}>{t.talla}</span>
                             <span style={{ color: t.stock === 0 ? '#ef4444' : 'var(--primary)', fontWeight: 800 }}>{t.stock}</span>
                          </div>
                       ))}
                    </div>
                 </div>

                 <div className={styles.cardActions}>
                    <button className={styles.actionBtnMobile} onClick={() => handleEditClick(p)}>
                       <Edit2 size={16} /> Editar
                    </button>
                    <button className={`${styles.actionBtnMobile} ${styles.deleteBtn}`} onClick={() => setProductToDelete(p)}>
                       <Trash2 size={16} /> Eliminar
                    </button>
                 </div>
              </div>
            );
         })}
      </div>

      {isModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
           <form onSubmit={handleSaveProduct} style={{ background: 'var(--surface)', padding: '2rem', borderRadius: 'var(--radius-lg)', width: '90%', maxWidth: '500px', boxShadow: 'var(--shadow-lg)', maxHeight: '90vh', overflowY: 'auto' }}>
              <h2 style={{ marginBottom: '1.5rem', fontWeight: 800 }}>{editingProductId ? "Editar Producto" : "Nuevo Producto"}</h2>
                       <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                 <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-main)' }}>Nombre</label>
                    <input autoFocus required type="text" placeholder="Ej: Playera Básica" value={formData.nombre} onChange={e => setFormData({...formData, nombre: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'var(--text-main)', fontSize: '1rem' }} />
                 </div>
                 
                 <div style={{ display: 'flex', gap: '1rem' }}>
                   <div style={{ flex: 1 }}>
                      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-main)' }}>Precio ($)</label>
                      <input required type="number" step="0.01" placeholder="Ej: 299.99" value={formData.precio} onChange={e => setFormData({...formData, precio: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'var(--text-main)', fontSize: '1rem' }} />
                   </div>
                    <div style={{ flex: 1 }}>
                       <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-main)' }}>Categoría Libre</label>
                       <input required list="categorias-list" type="text" placeholder="Ej: Calzado" value={formData.categoria} onChange={e => setFormData({...formData, categoria: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: `1px solid ${nearDupCategoria ? '#f97316' : 'var(--primary)'}`, background: 'var(--background)', color: 'var(--text-main)', fontWeight: 600, fontSize: '1rem' }} />
                       <datalist id="categorias-list">
                          {uniqueCategories.map(c => <option key={c as string} value={c as string} />)}
                       </datalist>
                       {nearDupCategoria && (
                         <p style={{ fontSize: '0.72rem', color: '#f97316', marginTop: '0.3rem', fontWeight: 600 }}>
                           ⚠️ Ya existe "{nearDupCategoria}" — <button type="button" onClick={() => setFormData({...formData, categoria: nearDupCategoria})} style={{ background: 'none', border: 'none', color: '#f97316', fontWeight: 800, cursor: 'pointer', textDecoration: 'underline', padding: 0 }}>usar esta</button>
                         </p>
                       )}
                    </div>
                 </div>

                 <div style={{ display: 'flex', gap: '1rem' }}>
                    <div style={{ flex: 1 }}>
                       <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-main)' }}>Subcategoría (Opcional)</label>
                       <input list="subcategorias-list" type="text" placeholder="Ej: Sneakers" value={formData.subcategoria} onChange={e => setFormData({...formData, subcategoria: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: `1px solid ${nearDupSubcategoria ? '#f97316' : 'var(--border-color)'}`, background: 'var(--background)', color: 'var(--text-main)', fontWeight: 600, fontSize: '1rem' }} />
                       <datalist id="subcategorias-list">
                          {uniqueSubcategories.map(c => <option key={c as string} value={c as string} />)}
                       </datalist>
                       {nearDupSubcategoria && (
                         <p style={{ fontSize: '0.72rem', color: '#f97316', marginTop: '0.3rem', fontWeight: 600 }}>
                           ⚠️ Ya existe "{nearDupSubcategoria}" — <button type="button" onClick={() => setFormData({...formData, subcategoria: nearDupSubcategoria})} style={{ background: 'none', border: 'none', color: '#f97316', fontWeight: 800, cursor: 'pointer', textDecoration: 'underline', padding: 0 }}>usar esta</button>
                         </p>
                       )}
                    </div>
                 </div>

                  <div>
                     <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-main)' }}>Tallas y Stock Individual</label>
                     <input
                       type="text"
                       placeholder="S, M, L / 26, 27, 28"
                       value={formData.tallasList}
                       onChange={e => {
                         const raw = e.target.value;
                         const names = raw.split(',').map(s => s.trim()).filter(Boolean);
                         // Preserve existing stock values, default new ones to '10'
                         const newStock = { ...formData.tallasStock };
                         names.forEach(t => { if (!newStock[t]) newStock[t] = '10'; });
                         setFormData({ ...formData, tallasList: raw, tallasStock: newStock });
                       }}
                       style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: `1px solid ${duplicateTallas.size > 0 ? '#f97316' : 'var(--border-color)'}`, background: 'var(--background)', color: 'var(--text-main)', fontSize: '1rem', transition: 'border-color 0.2s' }}
                     />

                     {duplicateTallas.size > 0 ? (
                       <p style={{ fontSize: '0.72rem', color: '#f97316', marginTop: '0.3rem', fontWeight: 600 }}>
                         ⚠️ Tallas duplicadas: {Array.from(duplicateTallas).join(', ')} — solo se guardará una vez cada una.
                       </p>
                     ) : (
                       <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>Escribe las tallas separadas por coma. El stock por talla aparece abajo.</p>
                     )}

                     {parsedTallaNames.length > 0 && (
                       <div style={{ marginTop: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                         {parsedTallaNames.map(talla => (
                           <div key={talla} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.6rem 0.85rem', background: 'var(--background)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                             <span style={{ flex: 1, fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)' }}>{talla}</span>
                             <CustomSelect
                                value={formData.tallasStock[talla] ?? '10'}
                                onChange={v => setFormData(prev => ({ ...prev, tallasStock: { ...prev.tallasStock, [talla]: String(v) } }))}
                                options={[1, 5, 10, 15, 20, 25, 30, 50, 100].map(n => ({ label: `${n} pzs`, value: String(n) }))}
                                minWidth="110px"
                             />
                           </div>
                         ))}
                       </div>
                     )}
                  </div>

                 <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-main)' }}>Fotos del Producto</label>
                    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        {formData.imagenes.map((img, idx) => (
                           <div key={idx} style={{ position: 'relative', width: '80px', height: '80px', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                              <img src={img} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              <button type="button" onClick={() => setFormData(prev => ({ ...prev, imagenes: prev.imagenes.filter((_, i) => i !== idx) }))} style={{ position: 'absolute', top: 2, right: 2, background: 'rgba(0,0,0,0.5)', color: 'white', border: 'none', borderRadius: '50%', padding: '2px', cursor: 'pointer' }}><X size={14} /></button>
                           </div>
                        ))}
                      </div>
                      
                      <CldUploadWidget 
                        signatureEndpoint="/api/cloudinary"
                        options={{
                          styles: {
                            palette: {
                              window: "#1E2235",
                              windowBorder: "#FF4D6D",
                              tabIcon: "#FF4D6D",
                              menuIcons: "#FF4D6D",
                              textDark: "#FFFFFF",
                              textLight: "#FFFFFF",
                              link: "#FF4D6D",
                              action: "#FF4D6D",
                              inactiveTabIcon: "#9BA4B5",
                              error: "#EF4444",
                              inProgress: "#FF4D6D",
                              complete: "#10B981",
                              sourceBg: "#16192B"
                            }
                          }
                        }}
                        onSuccess={(result: any) => {
                          if (result.info && result.info.secure_url) {
                            setFormData(prev => ({ ...prev, imagenes: [...prev.imagenes, result.info.secure_url] }));
                          }
                        }}
                      >
                        {({ open }) => (
                          <button type="button" onClick={() => open()} style={{ padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', background: 'var(--primary)', color: 'white', fontWeight: 600, border: 'none', cursor: 'pointer', alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Plus size={16} /> Subir nueva foto
                          </button>
                        )}
                      </CldUploadWidget>
                    </div>
                 </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                 <button type="button" onClick={() => {setIsModalOpen(false); setEditingProductId(null); setFormData({ nombre: '', precio: '', categoria: '', subcategoria: '', imagenes: [], tallasList: '', tallasStock: {} });}} style={{ flex: 1, padding: '0.75rem', borderRadius: 'var(--radius-md)', background: 'var(--background)', color: 'var(--text-main)', fontWeight: 600 }}>Cancelar</button>
                 <button type="submit" style={{ flex: 1, padding: '0.75rem', borderRadius: 'var(--radius-md)', background: 'var(--primary)', color: 'white', fontWeight: 700 }}>{editingProductId ? "Actualizar" : "Guardar"} Producto</button>
              </div>
           </form>
        </div>
      )}

      {productToDelete && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
           <div style={{ background: 'var(--surface)', padding: '2rem', borderRadius: 'var(--radius-lg)', width: '90%', maxWidth: '400px', boxShadow: 'var(--shadow-lg)', position: 'relative' }}>
              <button onClick={() => setProductToDelete(null)} style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><X size={20} /></button>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#ef4444', marginBottom: '1rem' }}>Eliminar Producto</h2>
              <p style={{ color: 'var(--text-main)', marginBottom: '1.5rem' }}>¿Estás seguro de que deseas eliminar permanentemente <b>"{productToDelete.nombre}"</b>? Esta acción no se puede deshacer.</p>
              <div style={{ display: 'flex', gap: '1rem' }}>
                 <button onClick={() => setProductToDelete(null)} style={{ flex: 1, padding: '0.75rem', borderRadius: 'var(--radius-md)', background: 'var(--background)', fontWeight: 600 }}>Cancelar</button>
                 <button onClick={confirmDelete} style={{ flex: 1, padding: '0.75rem', borderRadius: 'var(--radius-md)', background: '#ef4444', color: 'white', fontWeight: 700, border: 'none', cursor: 'pointer' }}>Sí, Eliminar</button>
              </div>
           </div>
        </div>
      )}

      <SystemAlert message={sysAlert} onClose={() => setSysAlert("")} />
      {isLoading && <LoadingModal message="Actualizando inventario..." submessage="Sincronizando productos y existencias." />}
    </div>
  );
}
