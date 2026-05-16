"use client";

import { useState, useEffect } from "react";
import styles from "./page.module.css";
import { getClients, getSales, getSaleDetails, getProducts, Client, Sale, SaleDetail, Product, createClient, updateClient, addManualExpense } from "../../../lib/api";
import { Users, Plus, Cake, Gift, CalendarDays, Edit2, History, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, X, Search, PlusCircle } from "lucide-react";
import { SystemAlert } from "../../../app/components/SystemAlert";
import { LoadingModal } from "../../../app/components/LoadingModal";
import { shortId, normalize } from "../../../lib/utils";

export default function ClientesPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [modalType, setModalType] = useState<'historial' | 'editar' | 'gasto' | null>(null);
  const [clientSales, setClientSales] = useState<Sale[]>([]);
  const [clientSaleDetails, setClientSaleDetails] = useState<SaleDetail[]>([]);
  const [productsCache, setProductsCache] = useState<Product[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [sysAlert, setSysAlert] = useState("");
  const [isNewClientModalOpen, setIsNewClientModalOpen] = useState(false);
  const [newClientForm, setNewClientForm] = useState({ nombre: '', telefono: '', cumpleanos: '' });
  const [editClientForm, setEditClientForm] = useState({ id: '', nombre: '', telefono: '', cumpleanos: '' });
  const [historySearch, setHistorySearch] = useState("");
  const [gastoForm, setGastoForm] = useState({ monto: '', descripcion: '' });


  // Calendar State
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());

  useEffect(() => {
    getClients().then(setClients);
  }, []);

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  const isBirthdaySoon = (cumple: string | null | undefined) => {
    if(!cumple) return false;
    const bDate = new Date(cumple);
    const [, bMonth] = cumple.split('-');
    return (today.getMonth() + 1) === parseInt(bMonth, 10);
  };

  const openModal = async (client: Client, type: 'historial' | 'editar' | 'gasto') => {
    setSelectedClient(client);
    setModalType(type);
    if (type === 'editar') {
       setEditClientForm({ id: client.id, nombre: client.nombre, telefono: client.telefono || '', cumpleanos: client.cumpleanos || '' });
    }
    if (type === 'gasto') {
       setGastoForm({ monto: '', descripcion: '' });
    }
    if (type === 'historial') {
       setHistorySearch("");
       setIsLoadingHistory(true);
       try {
         const [allSales, allDetails, allProducts] = await Promise.all([getSales(), getSaleDetails(), getProducts()]);
         const filteredSales = allSales.filter(s => s.cliente_id === client.id).sort((a,b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
         setClientSales(filteredSales);
         
         const saleIds = filteredSales.map(s => s.id);
         setClientSaleDetails(allDetails.filter(d => saleIds.includes(d.venta_id)));
         setProductsCache(allProducts);
       } catch (err) {
         console.error(err);
       } finally {
         setIsLoadingHistory(false);
       }
    }
  };

  const closeModal = () => {
    setSelectedClient(null);
    setModalType(null);
  };

  const handleSaveNewClient = async (e: React.FormEvent) => {
     e.preventDefault();
     if(!newClientForm.nombre) return;
     setIsLoading(true);
     try {
       await createClient({ nombre: newClientForm.nombre, telefono: newClientForm.telefono, cumpleanos: newClientForm.cumpleanos || undefined });
       setSysAlert("Cliente registrado exitosamente.");
       setIsNewClientModalOpen(false);
       setNewClientForm({ nombre: '', telefono: '', cumpleanos: '' });
       await getClients().then(setClients);
     } catch(err: any) {
       setSysAlert("Error al registrar cliente: " + err.message);
     } finally {
       setIsLoading(false);
     }
  };

  const handleUpdateClient = async (e: React.FormEvent) => {
     e.preventDefault();
     if(!editClientForm.nombre) return;
     setIsLoading(true);
     try {
       await updateClient(editClientForm.id, { nombre: editClientForm.nombre, telefono: editClientForm.telefono, cumpleanos: editClientForm.cumpleanos || undefined });
       setSysAlert("Cliente actualizado exitosamente.");
       closeModal();
       await getClients().then(setClients);
     } catch(err: any) {
       setSysAlert("Error al actualizar cliente: " + err.message);
     } finally {
       setIsLoading(false);
     }
  };

  const handleAddGasto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !gastoForm.monto) return;
    const monto = parseFloat(gastoForm.monto);
    if (isNaN(monto) || monto <= 0) return;
    setIsLoading(true);
    try {
      await addManualExpense(selectedClient.id, monto, gastoForm.descripcion);
      setSysAlert("Gasto registrado exitosamente.");
      closeModal();
      setGastoForm({ monto: '', descripcion: '' });
      await getClients().then(setClients);
    } catch (err: any) {
      setSysAlert("Error al registrar gasto: " + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
  
  const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

  function getBirthdaysForDay(day: number) {
    return clients.filter(c => {
      if(!c.cumpleanos) return false;
      const [, bM, bD] = c.cumpleanos.split('-');
      return parseInt(bM, 10) === currentMonth + 1 && parseInt(bD, 10) === day;
    });
  }

  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  // Reset selected day when month/year changes
  useEffect(() => { setSelectedDay(null); }, [currentMonth, currentYear]);

  return (
    <div>
      <div className={styles.header}>
        <div>
          <h1 className="title-main" style={{ marginBottom: "0.5rem", display: 'flex', alignItems: 'center', gap: '8px' }}>
             <Users size={32} /> CRM & Calendario
          </h1>
          <p style={{ color: "var(--text-muted)" }}>Gestiona tu cartera de clientes, fidelidad y fechas clave</p>
        </div>
        <button className={styles.newBtn} onClick={() => setIsNewClientModalOpen(true)}>
          <Plus size={18} /> Nuevo Cliente
        </button>
      </div>

      <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'flex-end' }}>
         <button onClick={() => setIsCalendarOpen(!isCalendarOpen)} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: isCalendarOpen ? 'var(--primary)' : 'var(--surface)', color: isCalendarOpen ? 'white' : 'var(--text-main)', border: '2px solid', borderColor: isCalendarOpen ? 'var(--primary)' : 'var(--border-color)', padding: '0.6rem 1.2rem', borderRadius: '999px', fontWeight: 700, boxShadow: 'var(--shadow-sm)', transition: 'all 0.2s'}}>
           {isCalendarOpen ? <><ChevronUp size={18} /> Ocultar Calendario</> : <><ChevronDown size={18} /> Desplegar Cumpleaños</>}
         </button>
      </div>

      {isCalendarOpen && (
      <div className={styles.calendarContainer}>
        <div className={styles.calendarHeader}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CalendarDays size={24} color="var(--primary)" /> Calendario de Cumpleaños
          </h2>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
             <button style={{ padding: '0.25rem 0.5rem', background: 'var(--background)', borderRadius: 'var(--radius-md)' }} onClick={() => setCurrentMonth(prev => prev === 0 ? 11 : prev - 1)}><ChevronLeft size={16} /></button>
             <span style={{ fontWeight: 700, minWidth: '120px', textAlign: 'center' }}>{monthNames[currentMonth]} {currentYear}</span>
             <button style={{ padding: '0.25rem 0.5rem', background: 'var(--background)', borderRadius: 'var(--radius-md)' }} onClick={() => setCurrentMonth(prev => prev === 11 ? 0 : prev + 1)}><ChevronRight size={16} /></button>
          </div>
        </div>

        <div className={styles.weekdayGrid}>
          <div>Dom</div><div>Lun</div><div>Mar</div><div>Mié</div><div>Jue</div><div>Vie</div><div>Sáb</div>
        </div>
        
        <div className={styles.dayGrid}>
          {Array.from({ length: firstDayOfMonth }).map((_, i) => (
            <div key={`empty-${i}`} className={styles.emptyCell}></div>
          ))}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const bdays = getBirthdaysForDay(day);
            const isToday = currentMonth === today.getMonth() && currentYear === today.getFullYear() && day === today.getDate();
            const isSelected = selectedDay === day;

            return (
              <div 
                key={`day-${day}`} 
                className={styles.dayCell} 
                onClick={() => setSelectedDay(day)}
                style={{ 
                  background: isSelected ? 'rgba(255, 77, 109, 0.3)' : (isToday ? 'var(--primary)' : (bdays.length > 0 ? 'rgba(255, 77, 109, 0.15)' : 'var(--background)')), 
                  color: isToday ? 'white' : (bdays.length > 0 ? 'var(--primary)' : 'var(--text-main)'),
                  border: isSelected ? '2px solid var(--primary)' : (bdays.length > 0 && !isToday ? '1px solid var(--primary)' : 'none'),
                  cursor: 'pointer'
                }}
              >
                <span style={{ fontWeight: 700, alignSelf: 'flex-end', fontSize: '0.875rem' }}>{day}</span>
                {bdays.map(c => (
                   <div key={c.id} className={styles.birthdayLabel} style={{ 
                     background: isToday ? 'rgba(0,0,0,0.2)' : 'var(--primary)', 
                     color: 'white'
                   }} title={c.nombre}>
                     <Gift size={12} /> {c.nombre}
                   </div>
                ))}
              </div>
            )
          })}
        </div>

        {selectedDay && (
          <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'var(--background)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', animation: 'fadeIn 0.2s ease-out' }}>
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-main)' }}>Cumpleaños el {selectedDay} de {monthNames[currentMonth]}</h3>
                <button onClick={() => setSelectedDay(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><X size={16} /></button>
             </div>
             <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {getBirthdaysForDay(selectedDay).length === 0 ? (
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>No hay cumpleaños registrados para este día.</p>
                ) : (
                  getBirthdaysForDay(selectedDay).map(c => (
                    <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--surface)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                       <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{c.nombre}</div>
                       <button onClick={() => openModal(c, 'editar')} style={{ fontSize: '0.75rem', color: 'var(--primary)', fontWeight: 600, background: 'none', border: 'none', textDecoration: 'underline', cursor: 'pointer' }}>Ver Perfil</button>
                    </div>
                  ))
                )}
             </div>
          </div>
        )}
      </div>
      )}

      <div className={styles.grid}>
        {clients.map((client) => (
          <div key={client.id} className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.avatar}>
                {getInitials(client.nombre)}
              </div>
              <div className={styles.info}>
                <h3 style={{ display: 'flex', alignItems: 'center', gap: '6px'}}>{client.nombre} {isBirthdaySoon(client.cumpleanos) && <Cake size={16} color="var(--primary)" />}</h3>
                <p>{client.telefono}</p>
                {client.cumpleanos && (
                   <p style={{ fontSize: '0.75rem', marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '4px'}}>
                     <CalendarDays size={12} /> {client.cumpleanos}
                   </p>
                )}
              </div>
            </div>

            <div className={styles.stats}>
              <div className={styles.statItem}>
                <span className={styles.statLabel}>Total Gastado</span>
                <span className={`${styles.statValue} ${styles.highlight}`}>
                  ${client.total_compras.toFixed(2)}
                </span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statLabel}>Última Compra</span>
                <span className={styles.statValue} style={{ fontSize: "0.875rem" }}>
                  {client.ultima_compra ? new Date(client.ultima_compra).toLocaleDateString() : 'N/A'}
                </span>
              </div>
            </div>

            <div className={styles.actions}>
              <button className={styles.actionBtn} onClick={() => openModal(client, 'historial')}>
                 <History size={14} style={{ marginRight: '4px' }}/> Historial
              </button>
              <button className={styles.actionBtn} onClick={() => openModal(client, 'editar')}>
                 <Edit2 size={14} style={{ marginRight: '4px' }}/> Editar
              </button>
              <button className={styles.actionBtn} onClick={() => openModal(client, 'gasto')} style={{ color: 'var(--primary)', borderColor: 'var(--primary)' }}>
                 <PlusCircle size={14} style={{ marginRight: '4px' }}/> Gasto
              </button>
            </div>
          </div>
        ))}
      </div>

      {modalType && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100}}>
           <div style={{ background: 'var(--surface)', padding: '2rem', borderRadius: 'var(--radius-lg)', width: '90%', maxWidth: '500px', boxShadow: 'var(--shadow-lg)'}}>
              <h2 style={{ marginBottom: '1.5rem', fontWeight: 800 }}>
                {modalType === 'historial' ? `Historial de ${selectedClient?.nombre}` : modalType === 'gasto' ? `Registrar Gasto — ${selectedClient?.nombre}` : `Editar Cliente`}
              </h2>
              
              {modalType === 'historial' && (
                 <div>
                    {isLoadingHistory ? (
                       <p style={{ color: 'var(--text-muted)' }}>Cargando historial...</p>
                    ) : clientSales.length === 0 ? (
                       <p style={{ color: 'var(--text-muted)' }}>No hay ventas registradas para este cliente aún.</p>
                    ) : (
                       <>
                         <div style={{ marginBottom: '1rem', position: 'relative' }}>
                            <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                            <input 
                              type="text" 
                              placeholder="Buscar por fecha, tipo o Ticket..." 
                              value={historySearch} 
                              onChange={e => setHistorySearch(e.target.value)} 
                              style={{ width: '100%', padding: '0.6rem 0.6rem 0.6rem 2.2rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'var(--text-main)', fontSize: '0.875rem' }}
                            />
                         </div>
                         <div style={{ maxHeight: '350px', overflowY: 'auto', paddingRight: '0.5rem' }}>
                          {clientSales.filter(sale => {
                             const dateStr = new Date(sale.fecha).toLocaleDateString();
                             const q = normalize(historySearch);
                             return normalize(shortId(sale.id)).includes(q) || sale.id.toLowerCase().includes(q) || normalize(dateStr).includes(q) || normalize(sale.tipo_pago).includes(q);
                          }).map(sale => {
                             const details = clientSaleDetails.filter(d => d.venta_id === sale.id);
                             return (
                             <div key={sale.id} style={{ display: 'flex', flexDirection: 'column', borderBottom: '1px solid var(--border-color)', padding: '1.25rem 0' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                                   <div>
                                      <div style={{ fontWeight: 800, color: 'var(--text-main)', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                         Ticket {shortId(sale.id)}
                                      </div>
                                      <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '2px' }}>{new Date(sale.fecha).toLocaleDateString()} - {sale.estado === 'manual' ? <span style={{ color: 'var(--primary)', fontWeight: 700 }}>GASTO EXT.</span> : sale.tipo_pago.toUpperCase()}</div>
                                   </div>
                                   <div style={{ textAlign: 'right' }}>
                                      <div style={{ fontWeight: 900, color: 'var(--primary)', fontSize: '1.1rem' }}>${sale.total.toFixed(2)}</div>
                                      {sale.saldo_pendiente > 0 && <div style={{ color: '#854d0e', fontSize: '0.8rem', fontWeight: 700 }}>Pendiente: ${sale.saldo_pendiente.toFixed(2)}</div>}
                                   </div>
                                </div>
                                
                                <div style={{ background: 'var(--background)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', fontSize: '0.85rem' }}>
                                   {sale.estado === 'manual' ? (
                                     <>
                                       <div style={{ fontWeight: 800, marginBottom: '0.5rem', color: 'var(--primary)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Gasto externo</div>
                                       <div style={{ color: 'var(--text-muted)' }}>{sale.notas || 'Sin descripción'}</div>
                                     </>
                                   ) : (
                                     <>
                                       <div style={{ fontWeight: 800, marginBottom: '0.5rem', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Artículos comprados:</div>
                                       {details.length === 0 ? <div style={{ color: 'var(--text-muted)' }}>Sin detalles disponibles.</div> : null}
                                       {details.map(d => {
                                          const prod = productsCache.find(p => p.id === d.producto_id);
                                          return (
                                            <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', alignItems: 'center' }}>
                                              <span style={{ fontWeight: 600 }}>{d.cantidad}x <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>{prod?.nombre || 'Desconocido'}</span> (Talla: {d.talla_seleccionada})</span>
                                              <span style={{ fontWeight: 700 }}>${d.subtotal.toFixed(2)}</span>
                                            </div>
                                          );
                                       })}
                                     </>
                                   )}
                                </div>
                             </div>
                             );
                          })}
                       </div>
                       </>
                    )}
                 </div>
              )}

              {modalType === 'editar' && (
                 <form onSubmit={handleUpdateClient} style={{ display: 'flex', flexDirection: 'column', gap: '1rem'}}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <label style={{ fontSize: '0.875rem', fontWeight: 600}}>Nombre</label>
                      <input required type="text" value={editClientForm.nombre} onChange={e => setEditClientForm({...editClientForm, nombre: e.target.value})} style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'var(--text-main)'}}/>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <label style={{ fontSize: '0.875rem', fontWeight: 600}}>Teléfono</label>
                      <input type="text" value={editClientForm.telefono} onChange={e => setEditClientForm({...editClientForm, telefono: e.target.value})} style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'var(--text-main)'}}/>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <label style={{ fontSize: '0.875rem', fontWeight: 600}}>Cumpleaños</label>
                      <input type="date" value={editClientForm.cumpleanos} onChange={e => setEditClientForm({...editClientForm, cumpleanos: e.target.value})} style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'var(--text-main)'}}/>
                    </div>
                    <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem'}}>
                       <button type="button" onClick={closeModal} style={{ background: 'var(--background)', color: 'var(--text-main)', padding: '0.5rem 1rem', borderRadius: 'var(--radius-md)', fontWeight: 600}}>Cancelar</button>
                       <button type="submit" style={{ background: 'var(--primary)', color: 'white', padding: '0.5rem 1rem', borderRadius: 'var(--radius-md)', fontWeight: 600}}>Guardar Cambios</button>
                    </div>
                 </form>
              )}

              {modalType === 'gasto' && (
                <form onSubmit={handleAddGasto} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '-0.5rem' }}>
                    Registra un gasto o compra que no esté vinculado a un producto del inventario.
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>Monto ($)</label>
                    <input
                      required
                      autoFocus
                      type="number"
                      min="0.01"
                      step="0.01"
                      placeholder="0.00"
                      value={gastoForm.monto}
                      onChange={e => setGastoForm({ ...gastoForm, monto: e.target.value })}
                      style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'var(--text-main)', fontSize: '1rem' }}
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>Descripción</label>
                    <input
                      type="text"
                      placeholder="Ej: Zapatos por encargo, servicio, etc."
                      value={gastoForm.descripcion}
                      onChange={e => setGastoForm({ ...gastoForm, descripcion: e.target.value })}
                      style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'var(--text-main)', fontSize: '1rem' }}
                    />
                  </div>
                  <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                    <button type="button" onClick={closeModal} style={{ background: 'var(--background)', color: 'var(--text-main)', padding: '0.5rem 1rem', borderRadius: 'var(--radius-md)', fontWeight: 600 }}>Cancelar</button>
                    <button type="submit" style={{ background: 'var(--primary)', color: 'white', padding: '0.5rem 1rem', borderRadius: 'var(--radius-md)', fontWeight: 600 }}>Registrar Gasto</button>
                  </div>
                </form>
              )}

              {modalType === 'historial' && (
                <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end'}}>
                   <button onClick={closeModal} style={{ background: 'var(--primary)', color: 'white', padding: '0.5rem 1rem', borderRadius: 'var(--radius-md)', fontWeight: 600}}>Cerrar</button>
                </div>
              )}
           </div>
        </div>
      )}

      {isNewClientModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100}}>
           <div style={{ background: 'var(--surface)', padding: '2rem', borderRadius: 'var(--radius-lg)', width: '90%', maxWidth: '500px', boxShadow: 'var(--shadow-lg)', position: 'relative'}}>
              <button onClick={() => setIsNewClientModalOpen(false)} style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={20} /></button>
              <h2 style={{ marginBottom: '1.5rem', fontWeight: 800 }}>Nuevo Cliente</h2>
              <form onSubmit={handleSaveNewClient} style={{ display: 'flex', flexDirection: 'column', gap: '1rem'}}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-main)' }}>Nombre de Cliente</label>
                  <input required autoFocus type="text" value={newClientForm.nombre} onChange={e => setNewClientForm({...newClientForm, nombre: e.target.value})} style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'var(--text-main)', fontSize: '1rem'}}/>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-main)' }}>Teléfono</label>
                  <input type="text" placeholder="(Opcional)" value={newClientForm.telefono} onChange={e => setNewClientForm({...newClientForm, telefono: e.target.value})} style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'var(--text-main)', fontSize: '1rem'}}/>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-main)' }}>Cumpleaños</label>
                  <input type="date" value={newClientForm.cumpleanos} onChange={e => setNewClientForm({...newClientForm, cumpleanos: e.target.value})} style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'var(--text-main)', fontSize: '1rem'}}/>
                </div>
                <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem'}}>
                   <button type="button" onClick={() => setIsNewClientModalOpen(false)} style={{ background: 'var(--background)', color: 'var(--text-main)', padding: '0.8rem 1.5rem', borderRadius: 'var(--radius-md)', fontWeight: 600}}>Cancelar</button>
                   <button type="submit" style={{ background: 'var(--primary)', color: 'white', padding: '0.8rem 1.5rem', borderRadius: 'var(--radius-md)', fontWeight: 800}}>Registrar</button>
                </div>
              </form>
           </div>
        </div>
      )}

      <SystemAlert message={sysAlert} onClose={() => setSysAlert("")} />
      {isLoading && <LoadingModal message="Gestionando cliente..." submessage="Actualizando información en el servidor seguro." />}
    </div>
  );
}
