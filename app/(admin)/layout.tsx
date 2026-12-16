"use client";

import styles from "./layout.module.css";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, ShoppingCart, Users, Package, Globe, UserCircle, CreditCard, Menu, X } from "lucide-react";
import { useState, useEffect } from "react";

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const getNavItemClass = (path: string) => {
    return `${styles.navItem} ${pathname === path ? styles.activeNavItem : ""}`;
  };

  // Close sidebar on navigation (mobile)
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [pathname]);

  return (
    <div className={styles.container}>
      {/* Mobile Header */}
      <header className={styles.mobileHeader}>
          <div className={styles.mobileLogo}>IRKESA</div>
          <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className={styles.menuBtn}>
             {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
      </header>

      {/* Overlay for mobile */}
      {isSidebarOpen && <div className={styles.overlay} onClick={() => setIsSidebarOpen(false)}></div>}

      <aside className={`${styles.sidebar} ${isSidebarOpen ? styles.sidebarOpen : ""}`}>
        <div className={styles.logo}>
          IRKESA
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginTop: '0.25rem' }}>
             Zapatos & Ropa
          </div>
        </div>

        {/* User Card */}
        <div className={styles.userCard}>
           <div className={styles.userAvatar}>
             <UserCircle size={24} />
           </div>
           <div>
             <div style={{ fontSize: '0.875rem', fontWeight: 800, color: 'var(--text-main)' }}>Administrador</div>
             <div style={{ fontSize: '0.75rem', color: 'var(--primary)' }}>En línea</div>
           </div>
        </div>

        <nav className={styles.nav}>
          <Link href="/dashboard" className={getNavItemClass("/dashboard")}>
            <BarChart3 size={18} style={{marginRight: '8px'}} /> Análisis
          </Link>
          <Link href="/pos" className={getNavItemClass("/pos")}>
            <ShoppingCart size={18} style={{marginRight: '8px'}} /> POS
          </Link>
          <Link href="/cobranza" className={getNavItemClass("/cobranza")}>
            <CreditCard size={18} style={{marginRight: '8px'}} /> Cobranza / Créditos
          </Link>
          <Link href="/clientes" className={getNavItemClass("/clientes")}>
            <Users size={18} style={{marginRight: '8px'}} /> CRM
          </Link>
          <Link href="/productos" className={getNavItemClass("/productos")}>
            <Package size={18} style={{marginRight: '8px'}} /> Inventario
          </Link>
          
          <Link href="/" className={styles.navItem} style={{ marginTop: "auto", borderTop: "1px solid var(--border-color)", borderRadius: 0 }}>
             <Globe size={18} style={{marginRight: '8px'}} /> Público
          </Link>
        </nav>
      </aside>
      <main className={styles.main}>
        {children}
      </main>
    </div>
  );
}
