"use client";

import { useState, useEffect } from "react";
import styles from "./page.module.css";
import { getSales, getClients, Sale, Client } from "../../../lib/mockData";
import { CreditCard, Search, DollarSign } from "lucide-react";

export default function CobranzaPage() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [clients, setClients] = useState<Client[]>([]);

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
     alert(`⚠️ Registrar Abono para el Ticket #${saleId}\nEsta ventana mostrará un campo para restar el ingreso del saldo pendiente al conectar Supabase.`);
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
         <div style={{ overflowX: 'auto', background: 'var(--surface)', borderRadius: 'var(--radius-lg)', padding: '1rem', boxShadow: 'var(--shadow-sm)' }}>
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
                {sales.map(s => (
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
      )}
    </div>
  );
}
