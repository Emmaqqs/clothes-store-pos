# ============================================================
#  INTERFAZ GRÁFICA  →  Consume la API en localhost:5000
#
#  Requiere que api.py esté corriendo primero:
#    python api.py
#  Luego en otra terminal:
#    python gui.py
# ============================================================

import tkinter as tk
from tkinter import ttk, messagebox
import requests
import json
from datetime import datetime

API = "http://localhost:5000"

# ── Paleta de colores ─────────────────────────────────────
BG       = "#0f1117"
SURFACE  = "#1a1d2e"
CARD     = "#20243a"
PRIMARY  = "#ff4d6d"
TEXT     = "#e2e8f0"
MUTED    = "#64748b"
SUCCESS  = "#10b981"
DANGER   = "#ef4444"
BORDER   = "#2d3348"


# ─────────────────────────────────────────────────────────────
#  Ventana de formulario (Crear / Editar producto)
# ─────────────────────────────────────────────────────────────
class ProductoForm(tk.Toplevel):
    def __init__(self, parent, producto=None, on_save=None):
        super().__init__(parent)
        self.on_save = on_save
        self.producto = producto
        self.title("Editar Producto" if producto else "Nuevo Producto")
        self.configure(bg=SURFACE)
        self.resizable(False, False)
        self.grab_set()  # bloquea la ventana principal mientras este modal está abierto

        pad = dict(padx=16, pady=6)

        # ── Campos ──────────────────────────────────────────
        campos = [
            ("Nombre",      "nombre",      producto["nombre"]      if producto else ""),
            ("Precio ($)",  "precio",      producto["precio"]      if producto else ""),
            ("Categoría",   "categoria",   producto["categoria"]   if producto else ""),
            ("Subcategoría","subcategoria",producto["subcategoria"] if producto else ""),
            ("Imagen URL",  "imagen_url",  producto["imagen"]      if producto else ""),
        ]

        self.vars = {}
        for label_txt, key, valor in campos:
            tk.Label(self, text=label_txt, bg=SURFACE, fg=MUTED,
                     font=("Segoe UI", 9, "bold")).pack(anchor="w", **pad)
            var = tk.StringVar(value=str(valor) if valor else "")
            entry = tk.Entry(self, textvariable=var, bg=CARD, fg=TEXT,
                             insertbackground=TEXT, relief="flat",
                             font=("Segoe UI", 10), width=40,
                             highlightthickness=1, highlightbackground=BORDER,
                             highlightcolor=PRIMARY)
            entry.pack(fill="x", **pad)
            self.vars[key] = var

        # Tallas (campo de texto libre, igual que en la app Next.js)
        tk.Label(self, text="Tallas y Stock  (formato: S:10, M:15, L:5)",
                 bg=SURFACE, fg=MUTED, font=("Segoe UI", 9, "bold")).pack(anchor="w", **pad)
        tallas_default = ""
        if producto and producto.get("tallas"):
            tallas_default = ", ".join(
                f"{t['talla']}:{t['stock']}" for t in producto["tallas"]
            )
        self.tallas_var = tk.StringVar(value=tallas_default)
        tk.Entry(self, textvariable=self.tallas_var, bg=CARD, fg=TEXT,
                 insertbackground=TEXT, relief="flat", font=("Segoe UI", 10),
                 width=40, highlightthickness=1, highlightbackground=BORDER,
                 highlightcolor=PRIMARY).pack(fill="x", **pad)

        # ── Botones ─────────────────────────────────────────
        btn_frame = tk.Frame(self, bg=SURFACE)
        btn_frame.pack(fill="x", padx=16, pady=16)

        tk.Button(btn_frame, text="Cancelar", command=self.destroy,
                  bg=CARD, fg=TEXT, relief="flat", font=("Segoe UI", 10),
                  padx=20, pady=8, cursor="hand2").pack(side="left")

        tk.Button(btn_frame, text="Guardar", command=self._guardar,
                  bg=PRIMARY, fg="white", relief="flat",
                  font=("Segoe UI", 10, "bold"), padx=20, pady=8,
                  cursor="hand2").pack(side="right")

    def _guardar(self):
        nombre = self.vars["nombre"].get().strip()
        precio_str = self.vars["precio"].get().strip()

        if not nombre or not precio_str:
            messagebox.showwarning("Campos vacíos", "Nombre y precio son obligatorios.", parent=self)
            return
        try:
            precio = float(precio_str)
        except ValueError:
            messagebox.showwarning("Precio inválido", "El precio debe ser un número.", parent=self)
            return

        # Parsear tallas desde "S:10, M:15"
        tallas = []
        for parte in self.tallas_var.get().split(","):
            parte = parte.strip()
            if ":" in parte:
                t, s = parte.split(":", 1)
                try:
                    tallas.append({"talla": t.strip(), "stock": int(s.strip())})
                except ValueError:
                    pass

        body = {
            "nombre": nombre,
            "precio": precio,
            "categoria": self.vars["categoria"].get().strip() or "General",
            "subcategoria": self.vars["subcategoria"].get().strip(),
            "imagen_url": self.vars["imagen_url"].get().strip(),
            "tallas": tallas,
        }

        if self.on_save:
            self.on_save(body, self.producto["id"] if self.producto else None)
        self.destroy()


# ─────────────────────────────────────────────────────────────
#  Clase base para módulos CRUD
# ─────────────────────────────────────────────────────────────
class CRUDModule(tk.Frame):
    def __init__(self, parent, app, endpoint, columns_config, title=""):
        super().__init__(parent, bg=BG)
        self.app = app
        self.endpoint = endpoint
        self.columns_config = columns_config  # {col_name: (label, width)}
        self.title = title
        
        self._build_ui()
    
    def _build_ui(self):
        # Header con botones
        header = tk.Frame(self, bg=SURFACE, height=48)
        header.pack(fill="x")
        header.pack_propagate(False)
        
        tk.Label(header, text=self.title, bg=SURFACE, fg=TEXT,
                 font=("Segoe UI", 14, "bold")).pack(side="left", padx=16, pady=10)
        
        btn_kw = dict(relief="flat", font=("Segoe UI", 9, "bold"),
                      padx=12, pady=5, cursor="hand2", bd=0)
        tk.Button(header, text="＋ Nuevo", bg=PRIMARY, fg="white",
                  command=self._nuevo, **btn_kw).pack(side="right", padx=6, pady=8)
        tk.Button(header, text="↻", bg=CARD, fg=TEXT,
                  command=self._cargar, **btn_kw).pack(side="right", padx=2, pady=8)
        
        # Tabla
        tabla_frame = tk.Frame(self, bg=CARD, bd=0,
                               highlightthickness=1, highlightbackground=BORDER)
        tabla_frame.pack(fill="both", expand=True, padx=10, pady=(0, 8))
        
        cols = list(self.columns_config.keys())
        self.tree = ttk.Treeview(tabla_frame, columns=cols, show="headings",
                                 selectmode="browse")
        
        for col, (label, width) in self.columns_config.items():
            self.tree.heading(col, text=label)
            self.tree.column(col, width=width, anchor="w")
        
        style = ttk.Style()
        style.theme_use("clam")
        style.configure("Treeview",
                        background=CARD, fieldbackground=CARD,
                        foreground=TEXT, rowheight=28,
                        borderwidth=0, font=("Segoe UI", 9))
        style.configure("Treeview.Heading",
                        background=SURFACE, foreground=MUTED,
                        borderwidth=0, font=("Segoe UI", 8, "bold"))
        style.map("Treeview", background=[("selected", PRIMARY)])
        
        scroll = ttk.Scrollbar(tabla_frame, orient="vertical",
                               command=self.tree.yview)
        self.tree.configure(yscrollcommand=scroll.set)
        scroll.pack(side="right", fill="y")
        self.tree.pack(fill="both", expand=True)
        
        # Botones de acción
        acciones = tk.Frame(self, bg=BG)
        acciones.pack(fill="x", padx=10, pady=(0, 8))
        tk.Button(acciones, text="✏  Editar", bg=CARD, fg=TEXT,
                  relief="flat", font=("Segoe UI", 8), padx=10, pady=4,
                  cursor="hand2", command=self._editar).pack(side="left", padx=(0, 6))
        tk.Button(acciones, text="🗑  Eliminar", bg=DANGER, fg="white",
                  relief="flat", font=("Segoe UI", 8, "bold"), padx=10, pady=4,
                  cursor="hand2", command=self._eliminar).pack(side="left")
    
    def _get_selected_id(self):
        sel = self.tree.selection()
        if not sel:
            messagebox.showinfo("Sin selección", "Selecciona un item de la tabla.")
            return None
        return self.tree.item(sel[0], "tags")[0]
    
    def _log(self, metodo, url, status, body=None):
        self.app._log(metodo, url, status, body)
    
    def _cargar(self):
        raise NotImplementedError
    
    def _nuevo(self):
        raise NotImplementedError
    
    def _editar(self):
        raise NotImplementedError
    
    def _eliminar(self):
        raise NotImplementedError
    
    def _actualizar_tabla(self, items):
        raise NotImplementedError


# ─────────────────────────────────────────────────────────────
#  Módulo Productos
# ─────────────────────────────────────────────────────────────
class ProductosModule(CRUDModule):
    def __init__(self, parent, app):
        columns = {
            "nombre": ("Nombre", 200),
            "precio": ("Precio", 80),
            "categoria": ("Categoría", 100),
            "tallas": ("Tallas", 200),
        }
        super().__init__(parent, app, "productos", columns, "🛍  Productos")
        self._cargar()
    
    def _cargar(self):
        url = f"{API}/productos"
        try:
            r = requests.get(url, timeout=5)
            self._log("GET", url, f"{r.status_code} OK")
            self._actualizar_tabla(r.json())
        except requests.ConnectionError:
            self._log("GET", url, "ERROR: Conexión rechazada")
            messagebox.showerror("Error", "No se puede conectar a la API.")
    
    def _actualizar_tabla(self, productos):
        for row in self.tree.get_children():
            self.tree.delete(row)
        for p in productos:
            tallas_str = ", ".join(
                f"{t['talla']}({t['stock']})" for t in (p.get("tallas") or [])
            )
            self.tree.insert("", "end", values=(
                p["nombre"], f"${p['precio']:.2f}",
                p.get("categoria") or "—", tallas_str or "—"
            ), tags=(p["id"],))
    
    def _nuevo(self):
        ProductoForm(self, producto=None, on_save=self._guardar)
    
    def _editar(self):
        producto_id = self._get_selected_id()
        if not producto_id:
            return
        url = f"{API}/productos/{producto_id}"
        try:
            r = requests.get(url, timeout=5)
            self._log("GET", url, f"{r.status_code}")
            ProductoForm(self, producto=r.json(), on_save=self._guardar)
        except:
            messagebox.showerror("Error", "No se pudo obtener el producto.")
    
    def _guardar(self, body, producto_id):
        if producto_id:
            url = f"{API}/productos/{producto_id}"
            r = requests.put(url, json=body, timeout=5)
            self._log("PUT", url, f"{r.status_code}", body)
        else:
            url = f"{API}/productos"
            r = requests.post(url, json=body, timeout=5)
            self._log("POST", url, f"{r.status_code}", body)
        if r.ok:
            self._cargar()
        else:
            messagebox.showerror("Error", r.text)
    
    def _eliminar(self):
        producto_id = self._get_selected_id()
        if not producto_id:
            return
        if not messagebox.askyesno("Confirmar", "¿Eliminar este producto?"):
            return
        url = f"{API}/productos/{producto_id}"
        r = requests.delete(url, timeout=5)
        self._log("DELETE", url, f"{r.status_code}")
        if r.ok:
            self._cargar()
        else:
            messagebox.showerror("Error", r.text)


# ─────────────────────────────────────────────────────────────
#  Módulo Categorías
# ─────────────────────────────────────────────────────────────
class CategoriasModule(CRUDModule):
    def __init__(self, parent, app):
        columns = {
            "nombre": ("Nombre", 300),
            "descripcion": ("Descripción", 400),
        }
        super().__init__(parent, app, "categorias", columns, "📂  Categorías")
        self._cargar()
    
    def _cargar(self):
        url = f"{API}/categorias"
        try:
            r = requests.get(url, timeout=5)
            self._log("GET", url, f"{r.status_code} OK")
            self._actualizar_tabla(r.json())
        except:
            self._log("GET", url, "ERROR: Conexión rechazada")
    
    def _actualizar_tabla(self, categorias):
        for row in self.tree.get_children():
            self.tree.delete(row)
        for c in categorias:
            self.tree.insert("", "end", values=(
                c["nombre"], c.get("descripcion") or "—"
            ), tags=(c["id"],))
    
    def _nuevo(self):
        self._abrir_form(None)
    
    def _editar(self):
        cat_id = self._get_selected_id()
        if not cat_id:
            return
        url = f"{API}/categorias/{cat_id}"
        try:
            r = requests.get(url, timeout=5)
            self._log("GET", url, f"{r.status_code}")
            self._abrir_form(r.json())
        except:
            messagebox.showerror("Error", "No se pudo obtener la categoría.")
    
    def _abrir_form(self, categoria):
        class CategoriaForm(tk.Toplevel):
            def __init__(f_self, parent, cat, on_save):
                super().__init__(parent)
                f_self.on_save = on_save
                f_self.categoria = cat
                f_self.title("Editar" if cat else "Nueva Categoría")
                f_self.configure(bg=SURFACE)
                f_self.resizable(False, False)
                f_self.grab_set()
                
                pad = dict(padx=16, pady=6)
                tk.Label(f_self, text="Nombre", bg=SURFACE, fg=MUTED,
                         font=("Segoe UI", 9, "bold")).pack(anchor="w", **pad)
                f_self.nombre_var = tk.StringVar(value=cat["nombre"] if cat else "")
                tk.Entry(f_self, textvariable=f_self.nombre_var, bg=CARD, fg=TEXT,
                         relief="flat", font=("Segoe UI", 10), width=40,
                         highlightthickness=1, highlightbackground=BORDER,
                         highlightcolor=PRIMARY).pack(fill="x", **pad)
                
                tk.Label(f_self, text="Descripción", bg=SURFACE, fg=MUTED,
                         font=("Segoe UI", 9, "bold")).pack(anchor="w", **pad)
                f_self.desc_var = tk.StringVar(value=cat.get("descripcion", "") if cat else "")
                tk.Entry(f_self, textvariable=f_self.desc_var, bg=CARD, fg=TEXT,
                         relief="flat", font=("Segoe UI", 10), width=40,
                         highlightthickness=1, highlightbackground=BORDER,
                         highlightcolor=PRIMARY).pack(fill="x", **pad)
                
                btn_frame = tk.Frame(f_self, bg=SURFACE)
                btn_frame.pack(fill="x", padx=16, pady=16)
                tk.Button(btn_frame, text="Cancelar", command=f_self.destroy,
                          bg=CARD, fg=TEXT, relief="flat", padx=14, pady=6).pack(side="left")
                tk.Button(btn_frame, text="Guardar", command=f_self._guardar,
                          bg=PRIMARY, fg="white", relief="flat", padx=14, pady=6).pack(side="right")
            
            def _guardar(f_self):
                nombre = f_self.nombre_var.get().strip()
                if not nombre:
                    messagebox.showwarning("Error", "El nombre es obligatorio.", parent=f_self)
                    return
                f_self.on_save({
                    "nombre": nombre,
                    "descripcion": f_self.desc_var.get().strip()
                }, f_self.categoria["id"] if f_self.categoria else None)
                f_self.destroy()
        
        CategoriaForm(self, categoria, self._guardar)
    
    def _guardar(self, body, cat_id):
        if cat_id:
            url = f"{API}/categorias/{cat_id}"
            r = requests.put(url, json=body, timeout=5)
            self._log("PUT", url, f"{r.status_code}", body)
        else:
            url = f"{API}/categorias"
            r = requests.post(url, json=body, timeout=5)
            self._log("POST", url, f"{r.status_code}", body)
        if r.ok:
            self._cargar()
        else:
            messagebox.showerror("Error", r.text)
    
    def _eliminar(self):
        cat_id = self._get_selected_id()
        if not cat_id:
            return
        if not messagebox.askyesno("Confirmar", "¿Eliminar esta categoría?"):
            return
        url = f"{API}/categorias/{cat_id}"
        r = requests.delete(url, timeout=5)
        self._log("DELETE", url, f"{r.status_code}")
        if r.ok:
            self._cargar()
        else:
            messagebox.showerror("Error", r.text)


# ─────────────────────────────────────────────────────────────
#  Módulo Clientes
# ─────────────────────────────────────────────────────────────
class ClientesModule(CRUDModule):
    def __init__(self, parent, app):
        columns = {
            "nombre": ("Nombre", 250),
            "telefono": ("Teléfono", 150),
            "cumpleanos": ("Cumpleaños", 120),
        }
        super().__init__(parent, app, "clientes", columns, "👥  Clientes")
        self._cargar()
    
    def _cargar(self):
        url = f"{API}/clientes"
        try:
            r = requests.get(url, timeout=5)
            self._log("GET", url, f"{r.status_code} OK")
            self._actualizar_tabla(r.json())
        except:
            self._log("GET", url, "ERROR: Conexión rechazada")
    
    def _actualizar_tabla(self, clientes):
        for row in self.tree.get_children():
            self.tree.delete(row)
        for c in clientes:
            self.tree.insert("", "end", values=(
                c["nombre"], c.get("telefono") or "—",
                c.get("cumpleanos") or "—"
            ), tags=(c["id"],))
    
    def _nuevo(self):
        self._abrir_form(None)
    
    def _editar(self):
        cliente_id = self._get_selected_id()
        if not cliente_id:
            return
        url = f"{API}/clientes/{cliente_id}"
        try:
            r = requests.get(url, timeout=5)
            self._log("GET", url, f"{r.status_code}")
            self._abrir_form(r.json())
        except:
            messagebox.showerror("Error", "No se pudo obtener el cliente.")
    
    def _abrir_form(self, cliente):
        class ClienteForm(tk.Toplevel):
            def __init__(f_self, parent, cli, on_save):
                super().__init__(parent)
                f_self.on_save = on_save
                f_self.cliente = cli
                f_self.title("Editar Cliente" if cli else "Nuevo Cliente")
                f_self.configure(bg=SURFACE)
                f_self.resizable(False, False)
                f_self.grab_set()
                
                pad = dict(padx=16, pady=6)
                for lbl, key in [("Nombre", "nombre"), ("Teléfono", "telefono"), ("Cumpleaños", "cumpleanos")]:
                    tk.Label(f_self, text=lbl, bg=SURFACE, fg=MUTED,
                             font=("Segoe UI", 9, "bold")).pack(anchor="w", **pad)
                    var = tk.StringVar(value=str(cli.get(key) or "") if cli else "")
                    tk.Entry(f_self, textvariable=var, bg=CARD, fg=TEXT,
                             relief="flat", font=("Segoe UI", 10), width=40,
                             highlightthickness=1, highlightbackground=BORDER,
                             highlightcolor=PRIMARY).pack(fill="x", **pad)
                    if not hasattr(f_self, f"{key}_var"):
                        setattr(f_self, f"{key}_var", var)
                
                btn_frame = tk.Frame(f_self, bg=SURFACE)
                btn_frame.pack(fill="x", padx=16, pady=16)
                tk.Button(btn_frame, text="Cancelar", command=f_self.destroy,
                          bg=CARD, fg=TEXT, relief="flat", padx=14, pady=6).pack(side="left")
                tk.Button(btn_frame, text="Guardar", command=f_self._guardar,
                          bg=PRIMARY, fg="white", relief="flat", padx=14, pady=6).pack(side="right")
            
            def _guardar(f_self):
                nombre = f_self.nombre_var.get().strip()
                if not nombre:
                    messagebox.showwarning("Error", "El nombre es obligatorio.", parent=f_self)
                    return
                f_self.on_save({
                    "nombre": nombre,
                    "telefono": f_self.telefono_var.get().strip(),
                    "cumpleanos": f_self.cumpleanos_var.get().strip() or None,
                }, f_self.cliente["id"] if f_self.cliente else None)
                f_self.destroy()
        
        ClienteForm(self, cliente, self._guardar)
    
    def _guardar(self, body, cliente_id):
        if cliente_id:
            url = f"{API}/clientes/{cliente_id}"
            r = requests.put(url, json=body, timeout=5)
            self._log("PUT", url, f"{r.status_code}", body)
        else:
            url = f"{API}/clientes"
            r = requests.post(url, json=body, timeout=5)
            self._log("POST", url, f"{r.status_code}", body)
        if r.ok:
            self._cargar()
        else:
            messagebox.showerror("Error", r.text)
    
    def _eliminar(self):
        cliente_id = self._get_selected_id()
        if not cliente_id:
            return
        if not messagebox.askyesno("Confirmar", "¿Eliminar este cliente?"):
            return
        url = f"{API}/clientes/{cliente_id}"
        r = requests.delete(url, timeout=5)
        self._log("DELETE", url, f"{r.status_code}")
        if r.ok:
            self._cargar()
        else:
            messagebox.showerror("Error", r.text)


# ─────────────────────────────────────────────────────────────
#  Módulo Ventas
# ─────────────────────────────────────────────────────────────
class VentasModule(CRUDModule):
    def __init__(self, parent, app):
        columns = {
            "fecha": ("Fecha", 150),
            "total": ("Total", 100),
            "tipo_pago": ("Tipo Pago", 100),
            "estado": ("Estado", 100),
        }
        super().__init__(parent, app, "ventas", columns, "💳  Ventas")
        self._cargar()
    
    def _cargar(self):
        url = f"{API}/ventas"
        try:
            r = requests.get(url, timeout=5)
            self._log("GET", url, f"{r.status_code} OK")
            self._actualizar_tabla(r.json())
        except:
            self._log("GET", url, "ERROR: Conexión rechazada")
    
    def _actualizar_tabla(self, ventas):
        for row in self.tree.get_children():
            self.tree.delete(row)
        for v in ventas:
            self.tree.insert("", "end", values=(
                v.get("fecha", "—")[:10], f"${v['total']:.2f}",
                v.get("tipo_pago", "—"),
                v.get("estado", "—")
            ), tags=(v["id"],))
    
    def _nuevo(self):
        messagebox.showinfo("Info", "Crea ventas desde el POS de la app Next.js")
    
    def _editar(self):
        venta_id = self._get_selected_id()
        if not venta_id:
            return
        url = f"{API}/ventas/{venta_id}"
        try:
            r = requests.get(url, timeout=5)
            self._log("GET", url, f"{r.status_code}")
            venta = r.json()
            messagebox.showinfo("Detalles", f"ID: {venta['id']}\nTotal: ${venta['total']}\nTipo: {venta.get('tipo_pago')}")
        except:
            messagebox.showerror("Error", "No se pudo obtener la venta.")
    
    def _eliminar(self):
        messagebox.showinfo("Info", "Las ventas no se pueden eliminar (auditoría)")


# ─────────────────────────────────────────────────────────────
#  Módulo Abonos
# ─────────────────────────────────────────────────────────────
class AbonosModule(CRUDModule):
    def __init__(self, parent, app):
        columns = {
            "fecha": ("Fecha", 150),
            "monto": ("Monto", 100),
            "metodo_pago": ("Método", 100),
        }
        super().__init__(parent, app, "abonos", columns, "💰  Abonos")
        self._cargar()
    
    def _cargar(self):
        url = f"{API}/abonos"
        try:
            r = requests.get(url, timeout=5)
            self._log("GET", url, f"{r.status_code} OK")
            self._actualizar_tabla(r.json())
        except:
            self._log("GET", url, "ERROR: Conexión rechazada")
    
    def _actualizar_tabla(self, abonos):
        for row in self.tree.get_children():
            self.tree.delete(row)
        for a in abonos:
            self.tree.insert("", "end", values=(
                a.get("fecha", "—")[:10], f"${a['monto']:.2f}",
                a.get("metodo_pago", "—")
            ), tags=(a["id"],))
    
    def _nuevo(self):
        messagebox.showinfo("Info", "Los abonos se registran desde Cobranza")
    
    def _editar(self):
        messagebox.showinfo("Info", "Ver detalles en la tabla")
    
    def _eliminar(self):
        messagebox.showinfo("Info", "Los abonos no se pueden eliminar (auditoría)")


# ─────────────────────────────────────────────────────────────
#  Ventana principal
# ─────────────────────────────────────────────────────────────
class App(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title("Tienda API Dashboard — localhost:5000")
        self.configure(bg=BG)
        self.geometry("1200x700")
        self.minsize(1000, 600)

        self._build_ui()

    def _build_ui(self):
        # Cabecera
        header = tk.Frame(self, bg=SURFACE, height=56)
        header.pack(fill="x")
        header.pack_propagate(False)

        tk.Label(header, text="🏪  Dashboard API Tienda", bg=SURFACE, fg=TEXT,
                 font=("Segoe UI", 16, "bold")).pack(side="left", padx=20, pady=12)

        # Contenido: Pestañas + Log
        main = tk.Frame(self, bg=BG)
        main.pack(fill="both", expand=True, padx=10, pady=10)
        main.columnconfigure(0, weight=1)
        main.columnconfigure(1, weight=0)
        main.rowconfigure(0, weight=1)

        # ── Crear el log PRIMERO (antes de las pestañas) ─────
        log_frame = tk.Frame(main, bg=CARD, bd=0,
                             highlightthickness=1, highlightbackground=BORDER)
        log_frame.grid(row=0, column=1, sticky="nsew", padx=(0, 0))
        log_frame.columnconfigure(0, weight=1)
        log_frame.rowconfigure(1, weight=1)

        tk.Label(log_frame, text="📡  HTTP Log", bg=CARD, fg=MUTED,
                 font=("Segoe UI", 9, "bold"), anchor="w").grid(row=0, column=0,
                                                                   sticky="ew", padx=8, pady=(6, 4))

        self.log = tk.Text(log_frame, bg=BG, fg=TEXT, font=("Cascadia Code", 7),
                           relief="flat", wrap="word", state="disabled",
                           insertbackground=TEXT, width=35)
        log_scroll = ttk.Scrollbar(log_frame, orient="vertical",
                                   command=self.log.yview)
        self.log.configure(yscrollcommand=log_scroll.set)
        self.log.grid(row=1, column=0, sticky="nsew", padx=6, pady=(0, 6))
        log_scroll.grid(row=1, column=1, sticky="ns", pady=(0, 6))

        self.log.tag_config("method_get",    foreground="#38bdf8")
        self.log.tag_config("method_post",   foreground=SUCCESS)
        self.log.tag_config("method_put",    foreground="#f59e0b")
        self.log.tag_config("method_delete", foreground=DANGER)
        self.log.tag_config("status",        foreground=MUTED)
        self.log.tag_config("body",          foreground="#94a3b8")

        # ── Pestañas (después del log) ───────────────────────
        notebook = ttk.Notebook(main)
        notebook.grid(row=0, column=0, sticky="nsew", padx=(0, 8))

        style = ttk.Style()
        style.theme_use("clam")
        style.configure("TNotebook", background=SURFACE, borderwidth=0)
        style.configure("TNotebook.Tab", padding=[15, 10], font=("Segoe UI", 9))
        style.map("TNotebook.Tab", background=[("selected", CARD)])

        self.productos_tab = ProductosModule(notebook, self)
        notebook.add(self.productos_tab, text="Productos")

        self.categorias_tab = CategoriasModule(notebook, self)
        notebook.add(self.categorias_tab, text="Categorías")

        self.clientes_tab = ClientesModule(notebook, self)
        notebook.add(self.clientes_tab, text="Clientes")

        self.ventas_tab = VentasModule(notebook, self)
        notebook.add(self.ventas_tab, text="Ventas")

        self.abonos_tab = AbonosModule(notebook, self)
        notebook.add(self.abonos_tab, text="Abonos")

    def _log(self, metodo, url, status, body=None):
        color_tag = f"method_{metodo.lower()}"
        hora = datetime.now().strftime("%H:%M:%S")
        self.log.configure(state="normal")
        self.log.insert("end", f"[{hora}] ", "status")
        self.log.insert("end", f"{metodo} ", color_tag)
        self.log.insert("end", f"{url.split('/')[3] if '/' in url else url}\n", "status")
        self.log.insert("end", f"  {status}\n", "status")
        if body:
            preview = json.dumps(body, ensure_ascii=False)[:100]
            self.log.insert("end", f"  {preview}\n", "body")
        self.log.see("end")
        self.log.configure(state="disabled")


# ─────────────────────────────────────────────────────────────
if __name__ == "__main__":
    app = App()
    app.mainloop()
