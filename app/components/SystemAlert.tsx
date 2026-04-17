import { X } from "lucide-react";

interface SystemAlertProps {
  message: string;
  onClose: () => void;
}

export function SystemAlert({ message, onClose }: SystemAlertProps) {
  if (!message) return null;
  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
       <div style={{ background: 'var(--surface)', padding: '2rem', borderRadius: 'var(--radius-lg)', width: '90%', maxWidth: '400px', boxShadow: 'var(--shadow-lg)', position: 'relative' }}>
          <button onClick={onClose} style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><X size={20} /></button>
          <h3 style={{ marginTop: 0, color: 'var(--text-main)', fontSize: '1.25rem', marginBottom: '1rem' }}>Aviso del Sistema</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', whiteSpace: 'pre-line', fontSize: '0.95rem' }}>{message}</p>
          <div style={{ textAlign: 'right' }}>
            <button onClick={onClose} style={{ background: 'var(--primary)', color: 'white', padding: '0.5rem 1.5rem', borderRadius: 'var(--radius-md)', fontWeight: 700, border: 'none', cursor: 'pointer' }}>Entendido</button>
          </div>
       </div>
    </div>
  );
}
