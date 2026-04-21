"use client";

import { useState, useEffect } from "react";
import styles from "./page.module.css";
import { getSales, getClients, Sale, Client, SalePayment, updateSaleSaldo, getSalePaymentsByVentaIds } from "../../../lib/api";
import { CreditCard, Search, DollarSign, X, ChevronDown, ChevronUp, Receipt, History } from "lucide-react";
import { SystemAlert } from "../../../app/components/SystemAlert";
import { LoadingModal } from "../../../app/components/LoadingModal";
import { shortId, normalize } from "../../../lib/utils";

interface ClientDebt {
  clientId: string;
  clientName: string;
  totalDeuda: number;
  tickets: Sale[];
}

export default function CobranzaPage() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [payments, setPayments] = useState<SalePayment[]>([]);
  const [sysAlert, setSysAlert] = useState("");
  const [isAbonoModalOpen, setIsAbonoModalOpen] = useState(false);
  const [selectedSaleId, setSelectedSaleId] = useState("");
  const [selectedSaleInfo, setSelectedSaleInfo] = useState<{ clientName: string; saldo: number } | null>(null);
  const [abonoAmount, setAbonoAmount] = useState("");
  const [cobranzaSearch, setCobranzaSearch] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedTickets, setExpandedTickets] = useState<Set<string>>(new Set());

  const loadData = async () => {
    const [s, c] = await Promise.all([getSales(), getClients()]);
    const pendingSales = s.filter(sale => sale.tipo_pago === 'plazos' && sale.saldo_pendiente > 0);
    setSales(pendingSales);
    setClients(c);
    // Load all payments for all pending tickets at once
    const p = await getSalePaymentsByVentaIds(pendingSales.map(s => s.id));
    setPayments(p);
  };

  useEffect(() => { loadData(); }, []);

  const getClientName = (id: string | null) => {
    if (!id) return "Desconocido";
    return clients.find(c => c.id === id)?.nombre || "Desconocido";
  };

  // Group by client
  const clientDebts: ClientDebt[] = Object.values(
    sales.reduce((acc, sale) => {
      const key = sale.cliente_id || "__unknown__";
      if (!acc[key]) {
        acc[key] = { clientId: key, clientName: getClientName(sale.cliente_id), totalDeuda: 0, tickets: [] };
      }
      acc[key].totalDeuda += sale.saldo_pendiente;
      acc[key].tickets.push(sale);
      return acc;
    }, {} as Record<string, ClientDebt>)
  ).sort((a, b) => b.totalDeuda - a.totalDeuda);

  const filteredDebts = clientDebts.filter(cd =>
    normalize(cd.clientName).includes(normalize(cobranzaSearch))
  );

  const currentTotalPending = sales.reduce((acc, sale) => acc + sale.saldo_pendiente, 0);

  const toggleClient = (clientId: string) => {
    setExpandedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientId)) next.delete(clientId);
      else next.add(clientId);
      return next;
    });
  };

  const toggleTicket = (ticketId: string) => {
    setExpandedTickets(prev => {
      const next = new Set(prev);
      if (next.has(ticketId)) next.delete(ticketId);
      else next.add(ticketId);
      return next;
    });
  };

  const handleAbono = (sale: Sale) => {
    setSelectedSaleId(sale.id);
    setSelectedSaleInfo({ clientName: getClientName(sale.cliente_id), saldo: sale.saldo_pendiente });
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
      await loadData();
    } catch (err: any) {
      setSysAlert("Error al registrar abono: " + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const getTicketPayments = (ticketId: string) =>
    payments.filter(p => p.venta_id === ticketId);

  return (
    <div>
      <div className={styles.header}>
        <div>
          <h1 className="title-main" style={{ marginBottom: "0.5rem", display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CreditCard size={32} /> Cuentas por Cobrar
          </h1>
          <p style={{ color: "var(--text-muted)" }}>
            Deudas consolidadas — {clientDebts.length} {clientDebts.length === 1 ? 'cliente' : 'clientes'} con saldo pendiente
          </p>
        </div>
        <div style={{ position: 'relative', width: '100%', maxWidth: '300px' }}>
          <Search size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Buscar cliente..."
            value={cobranzaSearch}
            onChange={(e) => setCobranzaSearch(e.target.value)}
            style={{ width: '100%', padding: '0.85rem 1rem 0.85rem 2.8rem', borderRadius: '999px', border: '1px solid var(--border-color)', background: 'var(--surface)', color: 'var(--text-main)', fontWeight: 600, fontSize: '0.875rem' }}
          />
        </div>
      </div>

      {/* KPI Banner */}
      <div style={{ background: 'var(--primary)', color: 'white', padding: '1.5rem', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem', boxShadow: 'var(--shadow-lg)' }}>
        <div style={{ background: 'rgba(255,255,255,0.2)', padding: '1rem', borderRadius: '50%' }}>
          <DollarSign size={32} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '0.875rem', fontWeight: 600, opacity: 0.9 }}>CAPITAL TOTAL PENDIENTE</div>
          <div style={{ fontSize: '2rem', fontWeight: 900 }}>${currentTotalPending.toFixed(2)}</div>
        </div>
        <div style={{ textAlign: 'right', opacity: 0.85 }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>Tickets activos</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 900 }}>{sales.length}</div>
        </div>
      </div>

      {/* Client Debt List */}
      {filteredDebts.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', background: 'var(--surface)', borderRadius: 'var(--radius-md)' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>
            {cobranzaSearch ? `No se encontró ningún cliente con "${cobranzaSearch}".` : 'Excelente, no hay cuentas pendientes por cobrar.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {filteredDebts.map((cd) => {
            const isClientExpanded = expandedClients.has(cd.clientId);
            return (
              <div key={cd.clientId} className={styles.clientGroup} style={{ background: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)', overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>

                {/* ── Client Header ── */}
                <button
                  onClick={() => toggleClient(cd.clientId)}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.1rem 1.5rem', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--background)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <div style={{ width: '42px', height: '42px', borderRadius: '50%', flexShrink: 0, background: 'linear-gradient(135deg, var(--primary), #ec4899)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 900, fontSize: '0.9rem' }}>
                    {cd.clientName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-main)' }}>{cd.clientName}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {cd.tickets.length} {cd.tickets.length === 1 ? 'ticket pendiente' : 'tickets pendientes'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', marginRight: '0.5rem' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '2px' }}>DEUDA TOTAL</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--primary)' }}>${cd.totalDeuda.toFixed(2)}</div>
                  </div>
                  {isClientExpanded ? <ChevronUp size={20} color="var(--text-muted)" /> : <ChevronDown size={20} color="var(--text-muted)" />}
                </button>

                {/* ── Ticket List ── */}
                {isClientExpanded && (
                  <div style={{ borderTop: '1px solid var(--border-color)' }}>

                    {/* Sub-header (Desktop only in module CSS would be better, but we keep the grid logic) */}
                    <div className={styles.ticketGridHeader} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr auto auto', gap: '0.5rem', padding: '0.55rem 1.5rem', background: 'var(--background)', borderBottom: '1px solid var(--border-color)', fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      <span>Ticket</span>
                      <span>Fecha</span>
                      <span>Total</span>
                      <span>Pagado</span>
                      <span>Pendiente</span>
                      <span></span>
                      <span></span>
                    </div>

                    {cd.tickets.map(ticket => {
                      const pagado = ticket.total - ticket.saldo_pendiente;
                      const ticketPayments = getTicketPayments(ticket.id);
                      const isTicketExpanded = expandedTickets.has(ticket.id);

                      return (
                        <div key={ticket.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                          {/* Ticket row */}
                          <div className={styles.ticketGridRow} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr auto auto', gap: '0.5rem', padding: '0.85rem 1.5rem', alignItems: 'center', fontSize: '0.875rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <Receipt size={14} color="var(--primary)" />
                              <span style={{ fontWeight: 700, fontFamily: 'monospace', letterSpacing: '0.05em', color: 'var(--text-main)' }}>{shortId(ticket.id)}</span>
                            </div>
                            <span style={{ color: 'var(--text-muted)' }}>{new Date(ticket.fecha).toLocaleDateString()}</span>
                            <span style={{ fontWeight: 600 }}>${ticket.total.toFixed(2)}</span>
                            <span style={{ color: '#16a34a', fontWeight: 600 }}>${pagado.toFixed(2)}</span>
                            <span style={{ fontWeight: 800, color: 'var(--primary)' }}>${ticket.saldo_pendiente.toFixed(2)}</span>

                            {/* History toggle */}
                            <button
                              onClick={() => toggleTicket(ticket.id)}
                              title={isTicketExpanded ? "Ocultar movimientos" : "Ver movimientos"}
                              style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '0.3rem 0.6rem', borderRadius: 'var(--radius-md)', background: isTicketExpanded ? 'var(--primary)' : 'var(--background)', color: isTicketExpanded ? 'white' : 'var(--text-muted)', border: '1px solid var(--border-color)', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600, transition: 'all 0.15s', whiteSpace: 'nowrap' }}
                            >
                              <History size={13} />
                              {ticketPayments.length > 0 ? ticketPayments.length : ''}
                            </button>

                            {/* Abono button */}
                            <button
                              onClick={() => handleAbono(ticket)}
                              style={{ background: 'var(--primary)', color: 'white', padding: '0.35rem 0.85rem', borderRadius: '999px', fontSize: '0.8rem', fontWeight: 700, whiteSpace: 'nowrap', cursor: 'pointer', border: 'none', transition: 'opacity 0.2s' }}
                              onMouseEnter={e => (e.currentTarget.style.opacity = '0.85')}
                              onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
                            >
                              + Abono
                            </button>
                          </div>

                          {/* ── Payment History ── */}
                          {isTicketExpanded && (
                            <div style={{ margin: '0 1.5rem 1rem', background: 'var(--background)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
                              {/* Initial payment row */}
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', padding: '0.5rem 1rem', background: 'rgba(22,163,74,0.08)', borderBottom: '1px solid var(--border-color)', fontSize: '0.8rem' }}>
                                <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Anticipo inicial</span>
                                <span style={{ color: 'var(--text-muted)' }}>{new Date(ticket.fecha).toLocaleDateString()}</span>
                                <span style={{ color: '#16a34a', fontWeight: 700 }}>+${ticket.pago_inicial.toFixed(2)}</span>
                              </div>

                              {ticketPayments.length === 0 ? (
                                <div style={{ padding: '0.75rem 1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                  Sin abonos registrados aún.
                                </div>
                              ) : (
                                ticketPayments.map((pmt, i) => (
                                  <div key={pmt.id} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', padding: '0.5rem 1rem', borderBottom: i < ticketPayments.length - 1 ? '1px solid var(--border-color)' : 'none', fontSize: '0.8rem', background: i % 2 === 0 ? 'transparent' : 'rgba(0,0,0,0.02)' }}>
                                    <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
                                      Abono #{i + 1} <span style={{ fontSize: '0.7rem', background: 'var(--surface)', padding: '1px 5px', borderRadius: '4px', marginLeft: '4px' }}>{pmt.metodo_pago}</span>
                                    </span>
                                    <span style={{ color: 'var(--text-muted)' }}>{new Date(pmt.fecha).toLocaleDateString()}</span>
                                    <span style={{ color: '#16a34a', fontWeight: 700 }}>+${pmt.monto.toFixed(2)}</span>
                                  </div>
                                ))
                              )}

                              {/* Total row */}
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', padding: '0.5rem 1rem', borderTop: '1px solid var(--border-color)', fontSize: '0.8rem', fontWeight: 700, background: 'rgba(0,0,0,0.03)' }}>
                                <span style={{ color: 'var(--text-main)' }}>Total abonado</span>
                                <span></span>
                                <span style={{ color: '#16a34a' }}>${pagado.toFixed(2)}</span>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Client sub-total */}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '1rem', padding: '0.75rem 1.5rem', fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-main)', background: 'var(--background)' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Subtotal pendiente:</span>
                      <span style={{ color: 'var(--primary)', fontSize: '1rem', fontWeight: 900 }}>${cd.totalDeuda.toFixed(2)}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Abono Modal */}
      {isAbonoModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div style={{ background: 'var(--surface)', padding: '2rem', borderRadius: 'var(--radius-lg)', width: '90%', maxWidth: '420px', boxShadow: 'var(--shadow-lg)', position: 'relative' }}>
            <button onClick={() => setIsAbonoModalOpen(false)} style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={20} /></button>

            <h2 style={{ marginBottom: '0.5rem', fontWeight: 800 }}>Registrar Abono</h2>
            {selectedSaleInfo && (
              <div style={{ marginBottom: '1.5rem', padding: '0.75rem 1rem', background: 'var(--background)', borderRadius: 'var(--radius-md)', fontSize: '0.875rem' }}>
                <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{selectedSaleInfo.clientName}</div>
                <div style={{ color: 'var(--text-muted)', marginTop: '2px' }}>
                  Ticket {shortId(selectedSaleId)} · Saldo: <strong style={{ color: 'var(--primary)' }}>${selectedSaleInfo.saldo.toFixed(2)}</strong>
                </div>
              </div>
            )}

            <form onSubmit={handleSaveAbono} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-main)' }}>Cantidad a abonar ($)</label>
                <input
                  required autoFocus type="number" step="0.01" min="0.01"
                  max={selectedSaleInfo?.saldo}
                  value={abonoAmount}
                  onChange={e => setAbonoAmount(e.target.value)}
                  style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'var(--text-main)', fontSize: '1rem' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setIsAbonoModalOpen(false)} style={{ flex: 1, background: 'var(--background)', color: 'var(--text-main)', padding: '0.8rem', borderRadius: 'var(--radius-md)', fontWeight: 600, border: 'none', cursor: 'pointer' }}>Cancelar</button>
                <button type="submit" style={{ flex: 1, background: 'var(--primary)', color: 'white', padding: '0.8rem', borderRadius: 'var(--radius-md)', fontWeight: 800, border: 'none', cursor: 'pointer' }}>Confirmar Abono</button>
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
