"use client";

import { useState, useEffect } from "react";
import styles from "./page.module.css";
import { getSales, getClients, Sale, Client, updateSaleSaldo } from "../../../lib/api";
import { CreditCard, Search, DollarSign, X } from "lucide-react";
import { SystemAlert } from "../../../app/components/SystemAlert";
import { LoadingModal } from "../../../app/components/LoadingModal";

export default function CobranzaPage() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [sysAlert, setSysAlert] = useState("");
  const [isAbonoModalOpen, setIsAbonoModalOpen] = useState(false);
  const [selectedSaleId, setSelectedSaleId] = useState("");
  const [abonoAmount, setAbonoAmount] = useState("");
  const [cobranzaSearch, setCobranzaSearch] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    Promise.all([getSales(), getClients()]).then(([s, c]) => {
      setSales(s.filter(sale => sale.tipo_pago === 'plazos' && sale.saldo_pendiente > 0));
      setClients(c);
    });
  }, []);

  const getClientName = (id: string | null) => {
    if (!id) return "Desconocido";
    return clients.find(c => c.id === id)?.nombre || "Desconocido";
  };

  const currentTotalPending = sales.reduce((acc, sale) => acc + sale.saldo_pendiente, 0);

  const handleAbono = (saleId: string) => {
     setSelectedSaleId(saleId);
     setAbonoAmount("");
     setIsAbonoModalOpen(true);
  };

  const handleSaveAbono = async (e: React.FormEvent) => {
     e.preventDefault();
     if (!abonoAmount || isNaN(Number(abonoAmount))) return;
     setIsLoading(true);
     try {
       await updateSaleSaldo(selectedSaleId, Number(abonoAmount));
       setSysAlert("Abono registrado exitosamente.");
       setIsAbonoModalOpen(false);
       await getSales().then(s => setSales(s.filter(sale => sale.tipo_pago === 'plazos' && sale.saldo_pendiente > 0)));
     } catch (err: any) {
       setSysAlert("Error al registrar abono: " + err.message);
     } finally {
       setIsLoading(false);
     }
  };

  return (
    <div>
      <div className={styles.header}>
        <div>
          <h1 className="title-main" style={{ marginBottom: "0.5rem", display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CreditCard size={32} /> Cuentas por Cobrar
          </h1>
          <p style={{ color: "var(--text-muted)" }}>Control y seguimiento de artículos apartados o a plazos</p>
        </div>
        <div style={{ position: 'relative', width: '100%', maxWidth: '300px' }}>
            <Search size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input 
                type="text" 
                placeholder="Buscar cliente o nota..." 
                value={cobranzaSearch}
                onChange={(e) => setCobranzaSearch(e.target.value)}
                style={{ width: '100%', padding: '0.85rem 1rem 0.85rem 2.8rem', borderRadius: '999px', border: '1px solid var(--border-color)', background: 'var(--surface)', color: 'var(--text-main)', fontWeight: 600, fontSize: '0.875rem' }}
            />
        </div>
      </div>

      <div style={{ background: 'var(--primary)', color: 'white', padding: '1.5rem', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem', boxShadow: 'var(--shadow-lg)' }}>
         <div style={{ background: 'rgba(255,255,255,0.2)', padding: '1rem', borderRadius: '50%' }}>
            <DollarSign size={32} />
         </div>
         <div>
            <div style={{ fontSize: '0.875rem', fontWeight: 600, opacity: 0.9 }}>CAPITAL PENDIENTE DE COBRO</div>
            <div style={{ fontSize: '2rem', fontWeight: 900 }}>${currentTotalPending.toFixed(2)}</div>
         </div>
      </div>

      {sales.length === 0 ? (
         <div style={{ textAlign: 'center', padding: '3rem', background: 'var(--surface)', borderRadius: 'var(--radius-md)' }}>
           <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>Excelente, no tienes ninguna cuenta pendiente por cobrar.</p>
         </div>
      ) : (
        <>
          {/* Vista de Tabla (Desktop) */}
          <div className={styles.tableContainer}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
               <thead>
                 <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-muted)' }}>
                   <th style={{ padding: '1rem' }}>Ticket</th>
                   <th style={{ padding: '1rem' }}>Fecha de Emisión</th>
                   <th style={{ padding: '1rem' }}>Cliente</th>
                   <th style={{ padding: '1rem' }}>Total Ticket</th>
                   <th style={{ padding: '1rem' }}>Pagado</th>
                   <th style={{ padding: '1rem' }}>Saldo Restante</th>
                   <th style={{ padding: '1rem' }}>Acción</th>
                 </tr>
               </thead>
               <tbody>
                 {sales.filter(s => {
                    const cName = getClientName(s.cliente_id).toLowerCase();
                    const query = cobranzaSearch.toLowerCase();
                    return cName.includes(query) || s.id.toLowerCase().includes(query);
                 }).map(s => (
                    <tr key={s.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                       <td style={{ padding: '1rem', fontWeight: 600 }}>#{s.id}</td>
                       <td style={{ padding: '1rem' }}>{new Date(s.fecha).toLocaleDateString()}</td>
                       <td style={{ padding: '1rem' }}>{getClientName(s.cliente_id)}</td>
                       <td style={{ padding: '1rem' }}>${s.total.toFixed(2)}</td>
                       <td style={{ padding: '1rem', color: '#166534' }}>${(s.total - s.saldo_pendiente).toFixed(2)}</td>
                       <td style={{ padding: '1rem', fontWeight: 800, color: 'var(--primary)' }}>${s.saldo_pendiente.toFixed(2)}</td>
                       <td style={{ padding: '1rem' }}>
                          <button onClick={() => handleAbono(s.id)} style={{ background: 'var(--primary)', color: 'white', padding: '0.4rem 0.8rem', borderRadius: '999px', fontSize: '0.875rem', fontWeight: 600 }}>
                            + Abono
                          </button>
                       </td>
                    </tr>
                 ))}
               </tbody>
            </table>
          </div>

          {/* Vista de Tarjetas (Mobile) */}
          <div className={styles.mobileList}>
             {sales.filter(s => {
                const cName = getClientName(s.cliente_id).toLowerCase();
                const query = cobranzaSearch.toLowerCase();
                return cName.includes(query) || s.id.toLowerCase().includes(query);
             }).map(s => (
                <div key={s.id} className={styles.creditCard}>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, background: 'var(--background)', padding: '2px 8px', borderRadius: '4px' }}>#{s.id.slice(0,8)}...</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{new Date(s.fecha).toLocaleDateString()}</span>
                   </div>
                   <div style={{ marginBottom: '1rem' }}>
                      <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)' }}>{getClientName(s.cliente_id)}</div>
                      <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Monto pendiente</div>
                   </div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--background)', padding: '0.75rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem' }}>
                      <div style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--primary)' }}>${s.saldo_pendiente.toFixed(2)}</div>
                      <div style={{ fontSize: '0.75rem', textAlign: 'right', opacity: 0.8 }}>
                         Total: ${s.total.toFixed(2)} <br/>
                         Pagado: ${(s.total-s.saldo_pendiente).toFixed(2)}
                      </div>
                   </div>
                   <button onClick={() => handleAbono(s.id)} className={styles.mobileAbonoBtn}>
                      Registrar Abono
                   </button>
                </div>
             ))}
          </div>
        </>
      )}

      {isAbonoModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100}}>
           <div style={{ background: 'var(--surface)', padding: '2rem', borderRadius: 'var(--radius-lg)', width: '90%', maxWidth: '400px', boxShadow: 'var(--shadow-lg)', position: 'relative'}}>
              <button onClick={() => setIsAbonoModalOpen(false)} style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={20} /></button>
              <h2 style={{ marginBottom: '1.5rem', fontWeight: 800 }}>Registrar Abono</h2>
              <form onSubmit={handleSaveAbono} style={{ display: 'flex', flexDirection: 'column', gap: '1rem'}}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-main)' }}>Cantidad a abonar ($)</label>
                  <input required autoFocus type="number" step="0.01" value={abonoAmount} onChange={e => setAbonoAmount(e.target.value)} style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'var(--text-main)', fontSize: '1rem'}}/>
                </div>
                <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem'}}>
                   <button type="button" onClick={() => setIsAbonoModalOpen(false)} style={{ background: 'var(--background)', color: 'var(--text-main)', padding: '0.8rem 1.5rem', borderRadius: 'var(--radius-md)', fontWeight: 600}}>Cancelar</button>
                   <button type="submit" style={{ background: 'var(--primary)', color: 'white', padding: '0.8rem 1.5rem', borderRadius: 'var(--radius-md)', fontWeight: 800}}>Confirmar Pago</button>
                </div>
              </form>
           </div>
        </div>
      )}

      <SystemAlert message={sysAlert} onClose={() => setSysAlert("")} />
      {isLoading && <LoadingModal message="Registrando pago..." submessage="Actualizando el saldo del ticket y sincronizando historial." />}
    </div>
  );
}
