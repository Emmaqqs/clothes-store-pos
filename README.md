# Clothes Store · Punto de venta

En una tienda de ropa, saber que quedan cinco camisas sirve de poco si alguien pide una mediana. Este prototipo lleva las existencias por talla y permite registrar tanto ventas de contado como compras a plazos.

## Una venta de principio a fin

Supón que una clienta elige dos prendas de $300 y deja $200 de anticipo. Desde [caja](app/%28admin%29/pos/page.tsx) se elige la talla de cada prenda y se asigna la venta a la clienta. El ticket suma $600 y la cuenta queda con $400 pendientes. Cuando vuelve y abona $150, el saldo baja a $250.

Ese recorrido conecta tres partes del sistema.

- [Productos](app/%28admin%29/productos/page.tsx) mantiene el catálogo y las variantes de cada prenda. El [esquema SQL](supabase_schema.sql) separa el producto de sus existencias por talla.
- [Caja](app/%28admin%29/pos/page.tsx) comprueba que una compra a plazos tenga cliente y un anticipo válido. Cada detalle conserva la talla, la cantidad y el precio de la venta.
- [Cobranza](app/%28admin%29/cobranza/page.tsx) consulta saldos y abonos. En [lib/api.ts](lib/api.ts) se puede seguir cómo se actualiza una cuenta y cómo se registra el pago.

## Dos interfaces para la misma base

El panel web usa **Next.js, TypeScript y Supabase**. También hay una [interfaz de escritorio en Tkinter](python_api/python_api/gui.py) que consulta una [API local de Flask](python_api/python_api/api.py). Ambas permiten estudiar el modelo de la tienda desde clientes distintos.

Para la web, usa una instancia de prueba de Supabase y revisa el [esquema](supabase_schema.sql) y la [migración de imágenes](supabase_migration_images.sql). Copia [.env.example](.env.example) a `.env.local`. Configura la URL y la clave pública de Supabase. Las imágenes usan Cloudinary y el número de WhatsApp es opcional.

```sh
npm ci
npm run dev
```

Para explorar la herramienta de escritorio entra en `python_api/python_api`, usa un entorno de Python con Tkinter y configura `SUPABASE_URL` y `SUPABASE_KEY` para ese proceso. Instala las dependencias con `python -m pip install -r requirements.txt`. Inicia `python api.py` y, en otra terminal en la misma carpeta, `python gui.py`.

## Alcance del prototipo

Usa datos ficticios. Las políticas SQL están preparadas para desarrollo. La venta, sus detalles y el descuento de existencias se escriben por separado. Si falla un paso, la pantalla puede mostrar éxito con el inventario incompleto. Para usarlo en una caja real habría que agrupar esas operaciones en una transacción, comprobar los errores y restringir el acceso por rol.

<details>
<summary>English overview</summary>

A retail prototype for size-level stock, checkout and installment payments. Explore the same data model through a Next.js dashboard or a Tkinter client backed by Flask. Use sample data. The development permissions and separate sale and inventory writes require changes before real transactions.

</details>
