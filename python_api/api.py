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


# ─────────────────────────────────────────────
# Punto de entrada: corre el servidor en localhost:5000
# ─────────────────────────────────────────────
if __name__ == "__main__":
    print("API corriendo en http://localhost:5000")
    print("Endpoints disponibles:")
    print("  GET    /productos")
    print("  GET    /productos/<id>")
    print("  POST   /productos")
    print("  PUT    /productos/<id>")
    print("  DELETE /productos/<id>")
    app.run(debug=True, port=5000)
