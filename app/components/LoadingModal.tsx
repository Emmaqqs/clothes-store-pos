"use client";

import { Loader2 } from "lucide-react";

interface LoadingModalProps {
  message?: string;
  submessage?: string;
}

export function LoadingModal({ 
  message = "Procesando operación...", 
  submessage = "Por favor, espera un momento mientras sincronizamos con la base de datos." 
}: LoadingModalProps) {
  return (
    <div style={{
      position: "fixed",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: "rgba(15, 23, 42, 0.7)",
      backdropFilter: "blur(8px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 9999,
      animation: "fadeIn 0.3s ease-out"
    }}>
      <div style={{
        background: "var(--surface)",
        padding: "3rem",
        borderRadius: "var(--radius-lg)",
        boxShadow: "var(--shadow-lg)",
        textAlign: "center",
        maxWidth: "400px",
        width: "90%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "1.5rem"
      }}>
        <div style={{
          width: "64px",
          height: "64px",
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center"
        }}>
           <div style={{
             position: "absolute",
             width: "100%",
             height: "100%",
             border: "4px solid var(--border-color)",
             borderRadius: "50%",
             opacity: 0.3
           }}></div>
           <Loader2 
            size={40} 
            className="animate-spin" 
            style={{ color: "var(--primary)" }} 
           />
        </div>
        
        <div>
          <h2 style={{ fontSize: "1.5rem", fontWeight: 900, color: "var(--text-main)", marginBottom: "0.5rem" }}>
            {message}
          </h2>
          <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", lineHeight: 1.6 }}>
            {submessage}
          </p>
        </div>

        <div style={{
          width: "100%",
          height: "4px",
          background: "var(--background)",
          borderRadius: "999px",
          overflow: "hidden",
          position: "relative"
        }}>
          <div style={{
            position: "absolute",
            height: "100%",
            width: "50%",
            background: "linear-gradient(90deg, transparent, var(--primary), transparent)",
            animation: "shimmer 1.5s infinite"
          }}></div>
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
        .animate-spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
