# Clothes Store · Punto de venta

**Prototipo comercial · Next.js, TypeScript y Python**

El panel reúne catálogo, clientes, caja y cobranza. La versión de demostración incluye el código web, un esquema SQL y una interfaz adicional en Python.

[Pantallas del panel](app/%28admin%29) · [Tablas](supabase_schema.sql) · [Código Python](python_api/python_api)

Esta edición reúne trabajo de varios colaboradores. El historial original se conserva por separado.

## Uso local

Copia `.env.example` como `.env.local` y completa las variables de las funciones que vas a usar. Configura una base de prueba en Supabase y revisa los scripts SQL antes de usarlos. Las imágenes requieren una cuenta propia de Cloudinary. Para la herramienta en Python consulta su archivo requirements.txt y configura SUPABASE_URL y SUPABASE_KEY por separado en el entorno de Python. NEXT_PUBLIC_WHATSAPP_NUMBER es opcional y permite definir el destinatario de las consultas.

```sh
npm ci
npm run dev
```
