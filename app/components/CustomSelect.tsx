"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronDown } from "lucide-react";

export interface SelectOption {
  label: string;
  value: string | number;
}

interface CustomSelectProps {
  options: SelectOption[];
  value: string | number;
  onChange: (value: string | number) => void;
  label?: string;
  id?: string;
  minWidth?: string;
}

export function CustomSelect({ options, value, onChange, label, id, minWidth = "80px" }: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const selected = options.find(o => o.value === value);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div ref={ref} style={{ position: "relative", minWidth, display: "inline-block" }}>
      {label && (
        <label
          htmlFor={id}
          style={{ display: "block", fontSize: "0.875rem", fontWeight: 600, marginBottom: "0.4rem", color: "var(--text-muted)" }}
        >
          {label}
        </label>
      )}
      <button
        id={id}
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.5rem",
          padding: "0.45rem 0.75rem",
          borderRadius: "var(--radius-md)",
          border: `1.5px solid ${open ? "var(--primary)" : "var(--border-color)"}`,
          background: "var(--surface)",
          color: "var(--text-main)",
          fontWeight: 700,
          fontSize: "0.875rem",
          cursor: "pointer",
          boxShadow: open ? "0 0 0 3px rgba(244,63,94,0.15)" : "var(--shadow-sm)",
          transition: "var(--transition)",
        }}
      >
        <span>{selected?.label ?? value}</span>
        <ChevronDown
          size={15}
          style={{
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.2s ease",
            color: "var(--primary)",
            flexShrink: 0,
          }}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          style={{
            position: "absolute",
            top: "calc(100% + 6px)",
            left: 0,
            right: 0,
            zIndex: 999,
            background: "var(--surface)",
            border: "1.5px solid var(--border-color)",
            borderRadius: "var(--radius-md)",
            boxShadow: "var(--shadow-lg)",
            padding: "0.35rem",
            margin: 0,
            listStyle: "none",
            overflow: "hidden",
            animation: "dropdownIn 0.15s ease",
          }}
        >
          {options.map(opt => {
            const isActive = opt.value === value;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isActive}
                onClick={() => { onChange(opt.value); setOpen(false); }}
                style={{
                  padding: "0.5rem 0.75rem",
                  borderRadius: "calc(var(--radius-md) - 4px)",
                  cursor: "pointer",
                  fontWeight: isActive ? 700 : 500,
                  fontSize: "0.875rem",
                  color: isActive ? "white" : "var(--text-main)",
                  background: isActive ? "var(--primary)" : "transparent",
                  transition: "background 0.15s ease, color 0.15s ease",
                }}
                onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLElement).style.background = "var(--background)"; }}
                onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLElement).style.background = "transparent"; }}
              >
                {opt.label}
              </li>
            );
          })}
        </ul>
      )}

      <style>{`
        @keyframes dropdownIn {
          from { opacity: 0; transform: translateY(-6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
