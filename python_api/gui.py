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
#  Ventana principal
# ─────────────────────────────────────────────────────────────
class App(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title("Tienda — API Demo")
        self.configure(bg=BG)
        self.geometry("980x640")
        self.minsize(800, 500)

        self._build_ui()
        self._cargar_productos()

    # ── Construcción de la UI ────────────────────────────────
    def _build_ui(self):
        # Cabecera
        header = tk.Frame(self, bg=SURFACE, height=56)
        header.pack(fill="x")
        header.pack_propagate(False)

        tk.Label(header, text="🛍  Productos", bg=SURFACE, fg=TEXT,
                 font=("Segoe UI", 16, "bold")).pack(side="left", padx=20, pady=12)

        # Botones de acción (cabecera derecha)
        btn_kw = dict(relief="flat", font=("Segoe UI", 9, "bold"),
                      padx=14, pady=6, cursor="hand2", bd=0)
        tk.Button(header, text="＋ Nuevo", bg=PRIMARY, fg="white",
                  command=self._nuevo_producto, **btn_kw).pack(side="right", padx=8, pady=10)
        tk.Button(header, text="↻ Actualizar", bg=CARD, fg=TEXT,
                  command=self._cargar_productos, **btn_kw).pack(side="right", padx=4, pady=10)

        # Contenido principal: tabla + log
        main = tk.Frame(self, bg=BG)
        main.pack(fill="both", expand=True, padx=16, pady=12)
        main.columnconfigure(0, weight=3)
        main.columnconfigure(1, weight=1)
        main.rowconfigure(0, weight=1)

        # ── Tabla de productos ───────────────────────────────
        tabla_frame = tk.Frame(main, bg=CARD, bd=0,
                               highlightthickness=1, highlightbackground=BORDER)
        tabla_frame.grid(row=0, column=0, sticky="nsew", padx=(0, 8))

        cols = ("nombre", "precio", "categoria", "tallas", "id")
        self.tree = ttk.Treeview(tabla_frame, columns=cols, show="headings",
                                 selectmode="browse")

        headers = {
            "nombre":    ("Nombre",    220),
            "precio":    ("Precio",     80),
            "categoria": ("Categoría", 120),
            "tallas":    ("Tallas",    200),
            "id":        ("ID",        100),
        }
        for col, (label, width) in headers.items():
            self.tree.heading(col, text=label)
            self.tree.column(col, width=width, anchor="w")

        # Estilo de la tabla
        style = ttk.Style()
        style.theme_use("clam")
        style.configure("Treeview",
                        background=CARD, fieldbackground=CARD,
                        foreground=TEXT, rowheight=32,
                        borderwidth=0, font=("Segoe UI", 10))
        style.configure("Treeview.Heading",
                        background=SURFACE, foreground=MUTED,
                        borderwidth=0, font=("Segoe UI", 9, "bold"))
        style.map("Treeview", background=[("selected", PRIMARY)])

        scroll = ttk.Scrollbar(tabla_frame, orient="vertical",
                               command=self.tree.yview)
        self.tree.configure(yscrollcommand=scroll.set)
        scroll.pack(side="right", fill="y")
        self.tree.pack(fill="both", expand=True)

        # Botones editar/eliminar debajo de la tabla
        acciones = tk.Frame(main, bg=BG)
        acciones.grid(row=1, column=0, sticky="w", pady=(6, 0))
        tk.Button(acciones, text="✏  Editar seleccionado", bg=CARD, fg=TEXT,
                  relief="flat", font=("Segoe UI", 9), padx=12, pady=5,
                  cursor="hand2", command=self._editar_producto).pack(side="left", padx=(0, 8))
        tk.Button(acciones, text="🗑  Eliminar seleccionado", bg=DANGER, fg="white",
                  relief="flat", font=("Segoe UI", 9, "bold"), padx=12, pady=5,
                  cursor="hand2", command=self._eliminar_producto).pack(side="left")

        # ── Panel de log (HTTP log) ──────────────────────────
        log_frame = tk.Frame(main, bg=CARD, bd=0,
                             highlightthickness=1, highlightbackground=BORDER)
        log_frame.grid(row=0, column=1, rowspan=2, sticky="nsew")

        tk.Label(log_frame, text="📡  Log de peticiones HTTP",
                 bg=CARD, fg=MUTED, font=("Segoe UI", 9, "bold"),
                 anchor="w").pack(fill="x", padx=10, pady=(8, 4))

        self.log = tk.Text(log_frame, bg=BG, fg=TEXT, font=("Cascadia Code", 8),
                           relief="flat", wrap="word", state="disabled",
                           insertbackground=TEXT)
        log_scroll = ttk.Scrollbar(log_frame, orient="vertical",
                                   command=self.log.yview)
        self.log.configure(yscrollcommand=log_scroll.set)
        log_scroll.pack(side="right", fill="y")
        self.log.pack(fill="both", expand=True, padx=6, pady=(0, 8))

        # Tags de color para el log
        self.log.tag_config("method_get",    foreground="#38bdf8")
        self.log.tag_config("method_post",   foreground=SUCCESS)
        self.log.tag_config("method_put",    foreground="#f59e0b")
        self.log.tag_config("method_delete", foreground=DANGER)
        self.log.tag_config("status",        foreground=MUTED)
        self.log.tag_config("body",          foreground="#94a3b8")

    # ── Log helper ───────────────────────────────────────────
    def _log(self, metodo, url, status, body=None):
        color_tag = f"method_{metodo.lower()}"
        hora = datetime.now().strftime("%H:%M:%S")
        self.log.configure(state="normal")
        self.log.insert("end", f"\n[{hora}] ", "status")
        self.log.insert("end", f"{metodo} ", color_tag)
        self.log.insert("end", f"{url}\n", "status")
        self.log.insert("end", f"  → {status}\n", "status")
        if body:
            preview = json.dumps(body, ensure_ascii=False, indent=2)
            if len(preview) > 300:
                preview = preview[:300] + "\n  ..."
            self.log.insert("end", f"{preview}\n", "body")
        self.log.see("end")
        self.log.configure(state="disabled")

    # ── CRUD ─────────────────────────────────────────────────
    def _cargar_productos(self):
        url = f"{API}/productos"
        try:
            r = requests.get(url, timeout=5)
            self._log("GET", url, f"{r.status_code} OK")
            self._actualizar_tabla(r.json())
        except requests.ConnectionError:
            self._log("GET", url, "ERROR: No se puede conectar — ¿está corriendo api.py?")
            messagebox.showerror("Sin conexión",
                                 "No se puede conectar a la API.\n"
                                 "Asegúrate de correr:\n  python api.py")

    def _actualizar_tabla(self, productos):
        for row in self.tree.get_children():
            self.tree.delete(row)
        for p in productos:
            tallas_str = ", ".join(
                f"{t['talla']}({t['stock']})" for t in (p.get("tallas") or [])
            )
            self.tree.insert("", "end", values=(
                p["nombre"],
                f"${p['precio']:.2f}",
                p.get("categoria") or "—",
                tallas_str or "—",
                p["id"][:8] + "…",
            ), tags=(p["id"],))  # guardamos el id completo en el tag

    def _producto_seleccionado(self):
        sel = self.tree.selection()
        if not sel:
            messagebox.showinfo("Sin selección", "Selecciona un producto de la tabla.")
            return None, None
        item = self.tree.item(sel[0])
        producto_id = self.tree.item(sel[0], "tags")[0]
        return sel[0], producto_id

    def _nuevo_producto(self):
        ProductoForm(self, producto=None, on_save=self._guardar)

    def _editar_producto(self):
        _, producto_id = self._producto_seleccionado()
        if not producto_id:
            return
        # Pedimos el producto completo a la API antes de abrir el form
        url = f"{API}/productos/{producto_id}"
        r = requests.get(url, timeout=5)
        self._log("GET", url, f"{r.status_code}")
        if r.status_code != 200:
            messagebox.showerror("Error", "No se pudo obtener el producto.")
            return
        ProductoForm(self, producto=r.json(), on_save=self._guardar)

    def _guardar(self, body, producto_id):
        if producto_id:
            # PUT → actualizar
            url = f"{API}/productos/{producto_id}"
            r = requests.put(url, json=body, timeout=5)
            self._log("PUT", url, f"{r.status_code}", body)
        else:
            # POST → crear
            url = f"{API}/productos"
            r = requests.post(url, json=body, timeout=5)
            self._log("POST", url, f"{r.status_code}", body)

        if r.ok:
            self._cargar_productos()
        else:
            messagebox.showerror("Error", r.text)

    def _eliminar_producto(self):
        _, producto_id = self._producto_seleccionado()
        if not producto_id:
            return
        nombre_sel = self.tree.item(self.tree.selection()[0])["values"][0]
        if not messagebox.askyesno("Confirmar",
                                   f"¿Eliminar '{nombre_sel}'?\nEsta acción no se puede deshacer."):
            return
        url = f"{API}/productos/{producto_id}"
        r = requests.delete(url, timeout=5)
        self._log("DELETE", url, f"{r.status_code}")
        if r.ok:
            self._cargar_productos()
        else:
            messagebox.showerror("Error", r.text)


# ─────────────────────────────────────────────────────────────
if __name__ == "__main__":
    app = App()
    app.mainloop()
