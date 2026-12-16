# ============================================================
#  CRUD BÁSICO CON PYTHON + FLASK + SUPABASE
#  Recursos: Productos de la tienda de ropa
# ============================================================
#
#  ¿Qué es una API REST?
#  Es un servidor web que recibe peticiones HTTP y devuelve datos en JSON.
#  Cada "endpoint" (URL) representa un recurso y una acción:
#
#    GET    → Leer / Consultar
#    POST   → Crear
#    PUT    → Actualizar
#    DELETE → Eliminar
#
#  Cómo probar esta API:
#    pip install -r requirements.txt
#    python api.py
#  Luego usa Postman, Thunder Client, o el navegador para hacer peticiones.
# ============================================================

import os
from flask import Flask, request, jsonify
from supabase import create_client
from dotenv import load_dotenv

# Cargamos las variables del archivo .env (credenciales de Supabase)
load_dotenv()

# Creamos la app de Flask
app = Flask(__name__)

# Creamos el cliente de Supabase con la URL y la API Key
supabase = create_client(
    os.getenv("SUPABASE_URL"),
    os.getenv("SUPABASE_KEY")
)


# ─────────────────────────────────────────────
# GET /productos  →  Lista todos los productos
# ─────────────────────────────────────────────
@app.route("/productos", methods=["GET"])
def listar_productos():
    response = supabase.table("products").select("*, product_sizes(talla, stock)").execute()
    productos = []
    for p in response.data:
        productos.append({
            "id": p["id"],
            "nombre": p["nombre"],
            "precio": p["precio"],
            "categoria": p.get("categoria_texto"),
            "subcategoria": p.get("subcategoria"),
            "tallas": p.get("product_sizes", []),
            "imagen": p.get("imagen_url"),
            "creado_en": p["created_at"],
        })
    return jsonify(productos), 200


# ─────────────────────────────────────────────
# GET /productos/<id>  →  Obtiene UN producto
# ─────────────────────────────────────────────
@app.route("/productos/<producto_id>", methods=["GET"])
def obtener_producto(producto_id):
    response = (
        supabase.table("products")
        .select("*, product_sizes(talla, stock)")
        .eq("id", producto_id)
        .single()
        .execute()
    )
    if not response.data:
        return jsonify({"error": "Producto no encontrado"}), 404

    p = response.data
    producto = {
        "id": p["id"],
        "nombre": p["nombre"],
        "precio": p["precio"],
        "categoria": p.get("categoria_texto"),
        "subcategoria": p.get("subcategoria"),
        "tallas": p.get("product_sizes", []),
        "imagen": p.get("imagen_url"),
        "creado_en": p["created_at"],
    }
    return jsonify(producto), 200


# ─────────────────────────────────────────────
# POST /productos  →  Crea un nuevo producto
#
# Body JSON esperado:
# {
#   "nombre": "Playera Básica",
#   "precio": 199.99,
#   "categoria": "Camisas",
#   "subcategoria": "Casual",
#   "tallas": [
#     { "talla": "S", "stock": 10 },
#     { "talla": "M", "stock": 15 }
#   ]
# }
# ─────────────────────────────────────────────
@app.route("/productos", methods=["POST"])
def crear_producto():
    body = request.get_json()

    # Validación mínima: nombre y precio son obligatorios
    if not body.get("nombre") or body.get("precio") is None:
        return jsonify({"error": "nombre y precio son obligatorios"}), 400

    # 1. Insertar el producto principal
    nuevo = supabase.table("products").insert({
        "nombre": body["nombre"],
        "precio": body["precio"],
        "categoria_texto": body.get("categoria", "General"),
        "subcategoria": body.get("subcategoria", ""),
        "imagen_url": body.get("imagen_url", ""),
        "imagenes": body.get("imagenes", []),
    }).execute()

    producto_id = nuevo.data[0]["id"]

    # 2. Insertar tallas si las mandaron
    tallas = body.get("tallas", [])
    if tallas:
        tallas_a_insertar = [
            {"product_id": producto_id, "talla": t["talla"], "stock": t.get("stock", 0)}
            for t in tallas
        ]
        supabase.table("product_sizes").insert(tallas_a_insertar).execute()

    return jsonify({"mensaje": "Producto creado", "id": producto_id}), 201


# ─────────────────────────────────────────────
# PUT /productos/<id>  →  Actualiza un producto
#
# Body JSON (solo los campos que quieres cambiar):
# {
#   "precio": 249.99,
#   "categoria": "Ropa Formal"
# }
# ─────────────────────────────────────────────
@app.route("/productos/<producto_id>", methods=["PUT"])
def actualizar_producto(producto_id):
    body = request.get_json()
    cambios = {}

    # Solo actualizamos los campos que llegaron en el body
    if "nombre" in body:
        cambios["nombre"] = body["nombre"]
    if "precio" in body:
        cambios["precio"] = body["precio"]
    if "categoria" in body:
        cambios["categoria_texto"] = body["categoria"]
    if "subcategoria" in body:
        cambios["subcategoria"] = body["subcategoria"]
    if "imagen_url" in body:
        cambios["imagen_url"] = body["imagen_url"]

    if not cambios:
        return jsonify({"error": "No enviaste ningún campo para actualizar"}), 400

    supabase.table("products").update(cambios).eq("id", producto_id).execute()
    return jsonify({"mensaje": "Producto actualizado"}), 200


# ─────────────────────────────────────────────
# DELETE /productos/<id>  →  Elimina un producto
# ─────────────────────────────────────────────
@app.route("/productos/<producto_id>", methods=["DELETE"])
def eliminar_producto(producto_id):
    # Las tallas se eliminan en cascada desde Supabase automáticamente
    supabase.table("products").delete().eq("id", producto_id).execute()
    return jsonify({"mensaje": "Producto eliminado"}), 200


# ═════════════════════════════════════════════
# CATEGORÍAS
# ═════════════════════════════════════════════

# GET /categorias  →  Lista todas las categorías
@app.route("/categorias", methods=["GET"])
def listar_categorias():
    response = supabase.table("categories").select("*").execute()
    return jsonify(response.data), 200


# GET /categorias/<id>  →  Obtiene UNA categoría
@app.route("/categorias/<categoria_id>", methods=["GET"])
def obtener_categoria(categoria_id):
    response = (
        supabase.table("categories")
        .select("*")
        .eq("id", categoria_id)
        .single()
        .execute()
    )
    if not response.data:
        return jsonify({"error": "Categoría no encontrada"}), 404
    return jsonify(response.data), 200


# POST /categorias  →  Crea una nueva categoría
@app.route("/categorias", methods=["POST"])
def crear_categoria():
    body = request.get_json()
    
    if not body.get("nombre"):
        return jsonify({"error": "nombre es obligatorio"}), 400
    
    nuevo = supabase.table("categories").insert({
        "nombre": body["nombre"],
        "descripcion": body.get("descripcion", ""),
    }).execute()
    
    return jsonify({"mensaje": "Categoría creada", "id": nuevo.data[0]["id"]}), 201


# PUT /categorias/<id>  →  Actualiza una categoría
@app.route("/categorias/<categoria_id>", methods=["PUT"])
def actualizar_categoria(categoria_id):
    body = request.get_json()
    cambios = {}
    
    if "nombre" in body:
        cambios["nombre"] = body["nombre"]
    if "descripcion" in body:
        cambios["descripcion"] = body["descripcion"]
    
    if not cambios:
        return jsonify({"error": "No enviaste ningún campo para actualizar"}), 400
    
    supabase.table("categories").update(cambios).eq("id", categoria_id).execute()
    return jsonify({"mensaje": "Categoría actualizada"}), 200


# DELETE /categorias/<id>  →  Elimina una categoría
@app.route("/categorias/<categoria_id>", methods=["DELETE"])
def eliminar_categoria(categoria_id):
    supabase.table("categories").delete().eq("id", categoria_id).execute()
    return jsonify({"mensaje": "Categoría eliminada"}), 200


# ═════════════════════════════════════════════
# TALLAS DE PRODUCTOS (Product Sizes)
# ═════════════════════════════════════════════

# GET /product-sizes  →  Lista todas las tallas
@app.route("/product-sizes", methods=["GET"])
def listar_product_sizes():
    response = supabase.table("product_sizes").select("*").execute()
    return jsonify(response.data), 200


# GET /product-sizes/<id>  →  Obtiene UNA talla
@app.route("/product-sizes/<size_id>", methods=["GET"])
def obtener_product_size(size_id):
    response = (
        supabase.table("product_sizes")
        .select("*")
        .eq("id", size_id)
        .single()
        .execute()
    )
    if not response.data:
        return jsonify({"error": "Talla no encontrada"}), 404
    return jsonify(response.data), 200


# GET /product-sizes/producto/<producto_id>  →  Obtiene tallas de un producto
@app.route("/product-sizes/producto/<producto_id>", methods=["GET"])
def obtener_tallas_producto(producto_id):
    response = (
        supabase.table("product_sizes")
        .select("*")
        .eq("product_id", producto_id)
        .execute()
    )
    return jsonify(response.data), 200


# POST /product-sizes  →  Crea una nueva talla
@app.route("/product-sizes", methods=["POST"])
def crear_product_size():
    body = request.get_json()
    
    if not body.get("product_id") or not body.get("talla"):
        return jsonify({"error": "product_id y talla son obligatorios"}), 400
    
    nuevo = supabase.table("product_sizes").insert({
        "product_id": body["product_id"],
        "talla": body["talla"],
        "stock": body.get("stock", 0),
    }).execute()
    
    return jsonify({"mensaje": "Talla creada", "id": nuevo.data[0]["id"]}), 201


# PUT /product-sizes/<id>  →  Actualiza una talla (stock, etc)
@app.route("/product-sizes/<size_id>", methods=["PUT"])
def actualizar_product_size(size_id):
    body = request.get_json()
    cambios = {}
    
    if "stock" in body:
        cambios["stock"] = body["stock"]
    if "talla" in body:
        cambios["talla"] = body["talla"]
    
    if not cambios:
        return jsonify({"error": "No enviaste ningún campo para actualizar"}), 400
    
    supabase.table("product_sizes").update(cambios).eq("id", size_id).execute()
    return jsonify({"mensaje": "Talla actualizada"}), 200


# DELETE /product-sizes/<id>  →  Elimina una talla
@app.route("/product-sizes/<size_id>", methods=["DELETE"])
def eliminar_product_size(size_id):
    supabase.table("product_sizes").delete().eq("id", size_id).execute()
    return jsonify({"mensaje": "Talla eliminada"}), 200


# ═════════════════════════════════════════════
# CLIENTES (Clients)
# ═════════════════════════════════════════════

# GET /clientes  →  Lista todos los clientes
@app.route("/clientes", methods=["GET"])
def listar_clientes():
    response = supabase.table("clients").select("*").execute()
    return jsonify(response.data), 200


# GET /clientes/<id>  →  Obtiene UN cliente
@app.route("/clientes/<cliente_id>", methods=["GET"])
def obtener_cliente(cliente_id):
    response = (
        supabase.table("clients")
        .select("*")
        .eq("id", cliente_id)
        .single()
        .execute()
    )
    if not response.data:
        return jsonify({"error": "Cliente no encontrado"}), 404
    return jsonify(response.data), 200


# POST /clientes  →  Crea un nuevo cliente
@app.route("/clientes", methods=["POST"])
def crear_cliente():
    body = request.get_json()
    
    if not body.get("nombre"):
        return jsonify({"error": "nombre es obligatorio"}), 400
    
    nuevo = supabase.table("clients").insert({
        "nombre": body["nombre"],
        "telefono": body.get("telefono", ""),
        "cumpleanos": body.get("cumpleanos", None),
    }).execute()
    
    return jsonify({"mensaje": "Cliente creado", "id": nuevo.data[0]["id"]}), 201


# PUT /clientes/<id>  →  Actualiza un cliente
@app.route("/clientes/<cliente_id>", methods=["PUT"])
def actualizar_cliente(cliente_id):
    body = request.get_json()
    cambios = {}
    
    if "nombre" in body:
        cambios["nombre"] = body["nombre"]
    if "telefono" in body:
        cambios["telefono"] = body["telefono"]
    if "cumpleanos" in body:
        cambios["cumpleanos"] = body["cumpleanos"]
    
    if not cambios:
        return jsonify({"error": "No enviaste ningún campo para actualizar"}), 400
    
    supabase.table("clients").update(cambios).eq("id", cliente_id).execute()
    return jsonify({"mensaje": "Cliente actualizado"}), 200


# DELETE /clientes/<id>  →  Elimina un cliente
@app.route("/clientes/<cliente_id>", methods=["DELETE"])
def eliminar_cliente(cliente_id):
    supabase.table("clients").delete().eq("id", cliente_id).execute()
    return jsonify({"mensaje": "Cliente eliminado"}), 200


# ═════════════════════════════════════════════
# HISTORIAL DE INVENTARIO (Inventory Logs)
# ═════════════════════════════════════════════

# GET /inventory-logs  →  Lista todos los movimientos
@app.route("/inventory-logs", methods=["GET"])
def listar_inventory_logs():
    response = supabase.table("inventory_logs").select("*").order("created_at", desc=True).execute()
    return jsonify(response.data), 200


# GET /inventory-logs/<id>  →  Obtiene UN movimiento
@app.route("/inventory-logs/<log_id>", methods=["GET"])
def obtener_inventory_log(log_id):
    response = (
        supabase.table("inventory_logs")
        .select("*")
        .eq("id", log_id)
        .single()
        .execute()
    )
    if not response.data:
        return jsonify({"error": "Movimiento no encontrado"}), 404
    return jsonify(response.data), 200


# POST /inventory-logs  →  Crea un nuevo movimiento
@app.route("/inventory-logs", methods=["POST"])
def crear_inventory_log():
    body = request.get_json()
    
    if not body.get("product_size_id") or body.get("cantidad_modificada") is None:
        return jsonify({"error": "product_size_id y cantidad_modificada son obligatorios"}), 400
    
    nuevo = supabase.table("inventory_logs").insert({
        "product_size_id": body["product_size_id"],
        "usuario_id": body.get("usuario_id", None),
        "cantidad_modificada": body["cantidad_modificada"],
        "tipo_movimiento": body.get("tipo_movimiento", "ajuste"),
        "comentarios": body.get("comentarios", ""),
    }).execute()
    
    return jsonify({"mensaje": "Movimiento registrado", "id": nuevo.data[0]["id"]}), 201


# ═════════════════════════════════════════════
# VENTAS (Sales)
# ═════════════════════════════════════════════

# GET /ventas  →  Lista todas las ventas
@app.route("/ventas", methods=["GET"])
def listar_ventas():
    response = supabase.table("sales").select("*").order("fecha", desc=True).execute()
    return jsonify(response.data), 200


# GET /ventas/<id>  →  Obtiene UNA venta
@app.route("/ventas/<venta_id>", methods=["GET"])
def obtener_venta(venta_id):
    response = (
        supabase.table("sales")
        .select("*, sale_details(*, products(nombre, precio))")
        .eq("id", venta_id)
        .single()
        .execute()
    )
    if not response.data:
        return jsonify({"error": "Venta no encontrada"}), 404
    return jsonify(response.data), 200


# POST /ventas  →  Crea una nueva venta
#
# Body JSON esperado:
# {
#   "cliente_id": "uuid-o-null",
#   "usuario_id": "uuid-del-cajero",
#   "tipo_pago": "contado",
#   "pago_inicial": 500.00,
#   "items": [
#     {
#       "producto_id": "uuid",
#       "talla_seleccionada": "M",
#       "cantidad": 2,
#       "precio_unitario": 199.99
#     }
#   ]
# }
@app.route("/ventas", methods=["POST"])
def crear_venta():
    body = request.get_json()
    
    if not body.get("usuario_id") or not body.get("items"):
        return jsonify({"error": "usuario_id e items son obligatorios"}), 400
    
    items = body["items"]
    total = sum(item["cantidad"] * item["precio_unitario"] for item in items)
    pago_inicial = body.get("pago_inicial", 0)
    saldo_pendiente = total - pago_inicial
    
    # Crear venta
    nueva_venta = supabase.table("sales").insert({
        "cliente_id": body.get("cliente_id", None),
        "usuario_id": body["usuario_id"],
        "total": total,
        "tipo_pago": body.get("tipo_pago", "contado"),
        "pago_inicial": pago_inicial,
        "saldo_pendiente": saldo_pendiente,
    }).execute()
    
    venta_id = nueva_venta.data[0]["id"]
    
    # Crear detalles de venta
    detalles = [
        {
            "venta_id": venta_id,
            "producto_id": item["producto_id"],
            "talla_seleccionada": item["talla_seleccionada"],
            "cantidad": item["cantidad"],
            "precio_unitario": item["precio_unitario"],
            "subtotal": item["cantidad"] * item["precio_unitario"],
        }
        for item in items
    ]
    supabase.table("sale_details").insert(detalles).execute()
    
    return jsonify({"mensaje": "Venta creada", "id": venta_id}), 201


# PUT /ventas/<id>  →  Actualiza una venta
@app.route("/ventas/<venta_id>", methods=["PUT"])
def actualizar_venta(venta_id):
    body = request.get_json()
    cambios = {}
    
    if "estado" in body:
        cambios["estado"] = body["estado"]
    if "pago_inicial" in body:
        cambios["pago_inicial"] = body["pago_inicial"]
    
    if not cambios:
        return jsonify({"error": "No enviaste ningún campo para actualizar"}), 400
    
    supabase.table("sales").update(cambios).eq("id", venta_id).execute()
    return jsonify({"mensaje": "Venta actualizada"}), 200


# ═════════════════════════════════════════════
# DETALLES DE VENTA (Sale Details)
# ═════════════════════════════════════════════

# GET /sale-details  →  Lista todos los detalles
@app.route("/sale-details", methods=["GET"])
def listar_sale_details():
    response = supabase.table("sale_details").select("*, products(nombre, precio)").execute()
    return jsonify(response.data), 200


# GET /sale-details/<id>  →  Obtiene UN detalle
@app.route("/sale-details/<detail_id>", methods=["GET"])
def obtener_sale_detail(detail_id):
    response = (
        supabase.table("sale_details")
        .select("*, products(nombre, precio)")
        .eq("id", detail_id)
        .single()
        .execute()
    )
    if not response.data:
        return jsonify({"error": "Detalle no encontrado"}), 404
    return jsonify(response.data), 200


# DELETE /sale-details/<id>  →  Elimina un detalle
@app.route("/sale-details/<detail_id>", methods=["DELETE"])
def eliminar_sale_detail(detail_id):
    supabase.table("sale_details").delete().eq("id", detail_id).execute()
    return jsonify({"mensaje": "Detalle eliminado"}), 200


# ═════════════════════════════════════════════
# ABONOS / PAGOS (Sale Payments)
# ═════════════════════════════════════════════

# GET /abonos  →  Lista todos los abonos
@app.route("/abonos", methods=["GET"])
def listar_abonos():
    response = supabase.table("sale_payments").select("*").order("fecha", desc=True).execute()
    return jsonify(response.data), 200


# GET /abonos/<id>  →  Obtiene UN abono
@app.route("/abonos/<abono_id>", methods=["GET"])
def obtener_abono(abono_id):
    response = (
        supabase.table("sale_payments")
        .select("*")
        .eq("id", abono_id)
        .single()
        .execute()
    )
    if not response.data:
        return jsonify({"error": "Abono no encontrado"}), 404
    return jsonify(response.data), 200


# GET /abonos/venta/<venta_id>  →  Obtiene abonos de una venta
@app.route("/abonos/venta/<venta_id>", methods=["GET"])
def obtener_abonos_venta(venta_id):
    response = (
        supabase.table("sale_payments")
        .select("*")
        .eq("venta_id", venta_id)
        .order("fecha", desc=True)
        .execute()
    )
    return jsonify(response.data), 200


# POST /abonos  →  Registra un nuevo abono
#
# Body JSON esperado:
# {
#   "venta_id": "uuid",
#   "monto": 250.50,
#   "registrado_por": "uuid-del-usuario",
#   "metodo_pago": "efectivo"
# }
@app.route("/abonos", methods=["POST"])
def crear_abono():
    body = request.get_json()
    
    if not body.get("venta_id") or not body.get("monto"):
        return jsonify({"error": "venta_id y monto son obligatorios"}), 400
    
    nuevo = supabase.table("sale_payments").insert({
        "venta_id": body["venta_id"],
        "monto": body["monto"],
        "registrado_por": body.get("registrado_por", None),
        "metodo_pago": body.get("metodo_pago", "efectivo"),
    }).execute()
    
    return jsonify({"mensaje": "Abono registrado", "id": nuevo.data[0]["id"]}), 201


# ═════════════════════════════════════════════
# CONFIGURACIÓN (Store Settings)
# ═════════════════════════════════════════════

# GET /configuracion  →  Obtiene todas las configuraciones
@app.route("/configuracion", methods=["GET"])
def obtener_configuracion():
    response = supabase.table("store_settings").select("*").execute()
    return jsonify(response.data), 200


# GET /configuracion/<key>  →  Obtiene UNA configuración
@app.route("/configuracion/<key>", methods=["GET"])
def obtener_config_key(key):
    response = (
        supabase.table("store_settings")
        .select("*")
        .eq("key", key)
        .single()
        .execute()
    )
    if not response.data:
        return jsonify({"error": "Configuración no encontrada"}), 404
    return jsonify(response.data), 200


# PUT /configuracion/<key>  →  Actualiza una configuración
@app.route("/configuracion/<key>", methods=["PUT"])
def actualizar_config(key):
    body = request.get_json()
    
    if not body.get("value"):
        return jsonify({"error": "value es obligatorio"}), 400
    
    supabase.table("store_settings").update({
        "value": body["value"],
        "description": body.get("description", ""),
    }).eq("key", key).execute()
    
    return jsonify({"mensaje": "Configuración actualizada"}), 200


# ─────────────────────────────────────────────
# Punto de entrada: corre el servidor en localhost:5000
# ─────────────────────────────────────────────
if __name__ == "__main__":
    print("API corriendo en http://localhost:5000")
    print("\n=== ENDPOINTS DISPONIBLES ===\n")
    print("PRODUCTOS:")
    print("  GET    /productos")
    print("  GET    /productos/<id>")
    print("  POST   /productos")
    print("  PUT    /productos/<id>")
    print("  DELETE /productos/<id>")
    print("\nCATEGORÍAS:")
    print("  GET    /categorias")
    print("  GET    /categorias/<id>")
    print("  POST   /categorias")
    print("  PUT    /categorias/<id>")
    print("  DELETE /categorias/<id>")
    print("\nTALLAS (Product Sizes):")
    print("  GET    /product-sizes")
    print("  GET    /product-sizes/<id>")
    print("  GET    /product-sizes/producto/<producto_id>")
    print("  POST   /product-sizes")
    print("  PUT    /product-sizes/<id>")
    print("  DELETE /product-sizes/<id>")
    print("\nCLIENTES:")
    print("  GET    /clientes")
    print("  GET    /clientes/<id>")
    print("  POST   /clientes")
    print("  PUT    /clientes/<id>")
    print("  DELETE /clientes/<id>")
    print("\nINVENTARIO (Logs):")
    print("  GET    /inventory-logs")
    print("  GET    /inventory-logs/<id>")
    print("  POST   /inventory-logs")
    print("\nVENTAS:")
    print("  GET    /ventas")
    print("  GET    /ventas/<id>")
    print("  POST   /ventas")
    print("  PUT    /ventas/<id>")
    print("\nDETALLES DE VENTA:")
    print("  GET    /sale-details")
    print("  GET    /sale-details/<id>")
    print("  DELETE /sale-details/<id>")
    print("\nABONOS/PAGOS:")
    print("  GET    /abonos")
    print("  GET    /abonos/<id>")
    print("  GET    /abonos/venta/<venta_id>")
    print("  POST   /abonos")
    print("\nCONFIGURACIÓN:")
    print("  GET    /configuracion")
    print("  GET    /configuracion/<key>")
    print("  PUT    /configuracion/<key>")
    print("\n" + "="*35 + "\n")
    app.run(debug=True, port=5000)
