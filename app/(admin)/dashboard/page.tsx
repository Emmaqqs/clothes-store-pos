"use client";

import { useState, useEffect } from "react";
import styles from "./page.module.css";
import { getSales, getSaleDetails, getProducts, getClients, Sale, SaleDetail, Product, Client } from "../../../lib/api";
import { Sun, Calendar, CalendarDays, Wallet, Trophy, Search, Users } from "lucide-react";
import { CustomSelect } from "../../components/CustomSelect";
import { shortId } from "../../../lib/utils";
import { normalize } from "../../../lib/utils";

export default function DashboardPage() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [details, setDetails] = useState<SaleDetail[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [clients, setClients] = useState<Client[]>([]);

  // Expandable breakdown state
  const [breakdownType, setBreakdownType] = useState<'hoy' | 'semana' | 'mes' | 'historico' | null>(null);
  const [dashboardSearch, setDashboardSearch] = useState("");

  // Top clients ranking count
  const [topClientsCount, setTopClientsCount] = useState(3);

  useEffect(() => {
    Promise.all([getSales(), getSaleDetails(), getProducts(), getClients()]).then(
      ([s, d, p, c]) => {
        setSales(s);
        setDetails(d);
        setProducts(p);
        setClients(c);
      }
    )
  }, []);

  const now = new Date();
  
  const isSameDay = (d1: Date, d2: Date) => 
    d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth() && d1.getDate() === d2.getDate();
  const isSameWeek = (d1: Date, d2: Date) => {
    const diff = Math.abs(d1.getTime() - d2.getTime());
    return diff <= 1000 * 60 * 60 * 24 * 7;
  };
  const isSameMonth = (d1: Date, d2: Date) => 
    d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth();

  let ventasDia = 0, ventasSemana = 0, ventasMes = 0, totalIngresos = 0;
  const listDia: Sale[] = [], listSemana: Sale[] = [], listMes: Sale[] = [];

  sales.forEach(s => {
    const d = new Date(s.fecha);
    totalIngresos += s.total;
    if (isSameDay(now, d)) { ventasDia += s.total; listDia.push(s); }
    if (isSameWeek(now, d)) { ventasSemana += s.total; listSemana.push(s); }
    if (isSameMonth(now, d)) { ventasMes += s.total; listMes.push(s); }
  });

  const getBreakdownList = () => {
    switch(breakdownType) {
      case 'hoy': return listDia;
      case 'semana': return listSemana;
      case 'mes': return listMes;
      case 'historico': return sales;
      default: return [];
    }
  };

  const getClientName = (id: string | null) => {
    if (!id) return "Público General";
    return clients.find(c => c.id === id)?.nombre || "Desconocido";
  };

  // Producto más vendido
  const productSalesCount: Record<string, number> = {};
  details.forEach(d => {
    productSalesCount[d.producto_id] = (productSalesCount[d.producto_id] || 0) + d.cantidad;
  });

  const topProductId = Object.keys(productSalesCount).sort((a, b) => productSalesCount[b] - productSalesCount[a])[0];
  const topProduct = products.find(p => p.id === topProductId);

  // Cliente más frecuente
  const clientVisits: Record<string, { count: number, total: number }> = {};
  sales.forEach(s => {
    if (!s.cliente_id) return;
    if (!clientVisits[s.cliente_id]) clientVisits[s.cliente_id] = { count: 0, total: 0 };
    clientVisits[s.cliente_id].count += 1;
    clientVisits[s.cliente_id].total += s.total;
  });

  const sortedClients = Object.keys(clientVisits)
    .sort((a, b) => clientVisits[b].total - clientVisits[a].total)
    .slice(0, topClientsCount)
    .map(cId => ({
      client: clients.find(c => c.id === cId),
      ...clientVisits[cId]
    }));

  return (
    <div>
      <h1 className="title-main" style={{ marginBottom: "2rem" }}>📊 Panel Analítico</h1>

      <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem', color: 'var(--text-main)'}}>Flujo de Ingresos (Clickeables)</h2>
      
      {/* Time KPI Grid */}
      <div className={styles.grid}>
        <div className={styles.kpiCard} style={{ cursor: 'pointer' }} onClick={() => setBreakdownType(breakdownType === 'hoy' ? null : 'hoy')}>
          <div className={styles.kpiLabel} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Sun size={18} /> Ingresos Hoy</div>
          <div className={styles.kpiValue}>${ventasDia.toFixed(2)}</div>
          <div style={{ fontSize: '0.75rem', marginTop: 'auto', color: 'var(--primary)'}}>Clic para desglosar</div>
        </div>
        <div className={styles.kpiCard} style={{ cursor: 'pointer' }} onClick={() => setBreakdownType(breakdownType === 'semana' ? null : 'semana')}>
          <div className={styles.kpiLabel} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Calendar size={18} /> Ingresos Esta Semana</div>
          <div className={styles.kpiValue}>${ventasSemana.toFixed(2)}</div>
          <div style={{ fontSize: '0.75rem', marginTop: 'auto', color: 'var(--primary)'}}>Clic para desglosar</div>
        </div>
        <div className={styles.kpiCard} style={{ cursor: 'pointer' }} onClick={() => setBreakdownType(breakdownType === 'mes' ? null : 'mes')}>
          <div className={styles.kpiLabel} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><CalendarDays size={18} /> Ingresos Este Mes</div>
          <div className={styles.kpiValue}>${ventasMes.toFixed(2)}</div>
          <div style={{ fontSize: '0.75rem', marginTop: 'auto', color: 'var(--primary)'}}>Clic para desglosar</div>
        </div>
        <div className={styles.kpiCard} style={{ cursor: 'pointer', borderLeft: '4px solid var(--primary)'}} onClick={() => setBreakdownType(breakdownType === 'historico' ? null : 'historico')}>
          <div className={styles.kpiLabel} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Wallet size={18} /> Histórico Acumulado</div>
          <div className={styles.kpiValue}>${totalIngresos.toFixed(2)}</div>
          <div style={{ fontSize: '0.75rem', marginTop: 'auto', color: 'var(--primary)'}}>Clic para ver todas</div>
        </div>
      </div>

      {breakdownType && (
         <div style={{ background: 'var(--surface)', margin: '1.5rem 0', padding: '1.5rem', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-lg)', border: '2px solid var(--primary)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
                <h3 style={{ color: 'var(--text-main)', margin: 0 }}>
                  Desglose: {breakdownType.toUpperCase()}
                </h3>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                   <div style={{ position: 'relative' }}>
                      <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                      <input 
                         type="text" 
                         placeholder="Buscar por fecha, cliente, pago..." 
                         value={dashboardSearch}
                         onChange={e => setDashboardSearch(e.target.value)}
                         style={{ padding: '0.4rem 0.4rem 0.4rem 2rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'var(--text-main)', fontSize: '0.875rem' }}
                      />
                   </div>
                   <button onClick={() => setBreakdownType(null)} style={{ background: 'var(--primary)', color: 'white', padding: '0.4rem 0.8rem', borderRadius: 'var(--radius-md)', fontWeight: 'bold' }}>✕ Cerrar</button>
                </div>
            </div>
            {getBreakdownList().length === 0 ? (
               <p style={{ color: 'var(--text-muted)' }}>No hay tickets en este periodo.</p>
            ) : (
               <div style={{ overflowX: 'auto' }}>
                 <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem', minWidth: '600px' }}>
                    <thead>
                      <tr style={{ background: 'var(--background)', color: 'var(--text-muted)' }}>
                        <th style={{ padding: '0.75rem' }}>Ticket ID</th>
                        <th style={{ padding: '0.75rem' }}>Fecha</th>
                        <th style={{ padding: '0.75rem' }}>Cliente</th>
                        <th style={{ padding: '0.75rem' }}>Tipo Pago</th>
                        <th style={{ padding: '0.75rem' }}>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {getBreakdownList().filter(s => {
                         const q = normalize(dashboardSearch);
                         const typeStr = normalize(s.tipo_pago);
                         return normalize(getClientName(s.cliente_id)).includes(q) || normalize(new Date(s.fecha).toLocaleString()).includes(q) || s.id.toLowerCase().includes(q) || typeStr.includes(q);
                      }).map(sale => (
                         <tr key={sale.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                         <td style={{ padding: '0.75rem', fontWeight: 600 }}>{shortId(sale.id)}</td>
                            <td style={{ padding: '0.75rem' }}>{new Date(sale.fecha).toLocaleString()}</td>
                            <td style={{ padding: '0.75rem' }}>{getClientName(sale.cliente_id)}</td>
                            <td style={{ padding: '0.75rem' }}>
                              <span style={{ background: sale.tipo_pago === 'plazos' ? '#fef08a' : '#dcfce7', color: sale.tipo_pago === 'plazos' ? '#854d0e' : '#166534', padding: '0.2rem 0.5rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 'bold'}}>
                                 {sale.tipo_pago.toUpperCase()}
                              </span>
                            </td>
                            <td style={{ padding: '0.75rem', fontWeight: 'bold', color: 'var(--primary)' }}>${sale.total.toFixed(2)}</td>
                         </tr>
                      ))}
                    </tbody>
                 </table>
               </div>
            )}
         </div>
      )}

      <h2 style={{ fontSize: '1.25rem', margin: '2rem 0 1rem', color: 'var(--text-main)'}}>Destacados</h2>

      {/* Other KPIs */}
      <div className={styles.grid}>
        <div className={styles.kpiCard}>
          <div className={styles.kpiLabel} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Trophy size={18} /> Producto Estrella</div>
          <div className={styles.kpiValue} style={{ fontSize: "1.25rem", marginTop: "0.5rem" }}>
            {topProduct ? topProduct.nombre : "Aún sin datos"}
          </div>
        </div>
      </div>

      {/* Top Clients Ranking */}
      <div style={{ background: 'var(--surface)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', boxShadow: 'var(--shadow-lg)', border: '1px solid var(--border-color)', marginTop: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Users size={22} color="var(--primary)" />
            <h3 style={{ margin: 0, fontWeight: 800, color: 'var(--text-main)', fontSize: '1.1rem' }}>Ranking de Mejores Clientes</h3>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)', fontWeight: 600 }}>Mostrar top:</span>
            <CustomSelect
              id="top-clients-count"
              value={topClientsCount}
              onChange={v => setTopClientsCount(Number(v))}
              options={[1, 2, 3, 5, 10, 15, 20].map(n => ({ label: String(n), value: n }))}
              minWidth="90px"
            />
          </div>
        </div>

        {sortedClients.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No hay clientes registrados aún.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {sortedClients.map(({ client, count, total }, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.85rem 1rem', borderRadius: 'var(--radius-md)', background: idx === 0 ? 'linear-gradient(135deg, rgba(255,215,0,0.1), rgba(255,165,0,0.05))' : 'var(--background)', border: idx === 0 ? '1px solid rgba(255,215,0,0.4)' : '1px solid var(--border-color)' }}>
                <div style={{ fontSize: idx === 0 ? '1.5rem' : '1.1rem', fontWeight: 900, minWidth: '2.5rem', textAlign: 'center', color: idx === 0 ? '#f59e0b' : idx === 1 ? '#9ca3af' : idx === 2 ? '#b45309' : 'var(--text-muted)' }}>
                  {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.95rem' }}>{client?.nombre ?? 'Desconocido'}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>{count} {count === 1 ? 'compra' : 'compras'}</div>
                </div>
                <div style={{ fontWeight: 800, color: 'var(--primary)', fontSize: '1rem' }}>${total.toFixed(2)}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className={styles.chartsContainer}>
        <div className={styles.chartCard}>
          <div className={styles.chartTitle}>Top 3 Productos Más Vendidos</div>
          
          {Object.entries(productSalesCount)
            .sort(([,a], [,b]) => b - a)
            .slice(0, 3)
            .map(([pId, qty]) => {
              const p = products.find(x => x.id === pId);
              const percentage = Math.min((qty / 10) * 100, 100); 
              return (
                <div key={pId} className={styles.barRow}>
                  <div className={styles.barLabel}>{p?.nombre}</div>
                  <div className={styles.barContainer}>
                    <div className={styles.barFill} style={{ width: `${percentage}%` }}></div>
                  </div>
                  <div className={styles.barValue}>{qty} u.</div>
                </div>
              );
          })}
          {Object.keys(productSalesCount).length === 0 && (
             <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No hay ventas registradas para generar el gráfico.</p>
          )}
        </div>
      </div>
    </div>
  );
}
