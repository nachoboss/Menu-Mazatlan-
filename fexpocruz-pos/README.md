# 🧀 Nachos POS — Fexpocruz

Sistema de punto de venta profesional para tu negocio de nachos en **Fexpocruz**, con inventario en tiempo real y dashboard de administración en línea.

## Características

- **Punto de Venta (POS)** — Interfaz táctil optimizada para tablets, categorías, carrito y cobro rápido
- **Inventario en Tiempo Real** — Stock se actualiza automáticamente con cada venta vía Server-Sent Events
- **Dashboard Admin** — Gráficos de ventas, top productos, métodos de pago y alertas de stock bajo
- **Gestión de Inventario** — Reponer stock, barras de progreso y alertas visuales
- **Historial de Ventas** — Todas las órdenes con detalle de productos
- **Multi-usuario** — Roles Admin y Cajero con autenticación JWT

## Inicio Rápido

```bash
cd fexpocruz-pos
npm install
npm run db:setup
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000)

## Credenciales Demo

| Rol    | Email              | Contraseña |
|--------|--------------------|------------|
| Admin  | admin@nachos.com   | admin123   |
| Cajero | caja@nachos.com    | caja123    |

## Rutas

| Ruta                | Descripción                    |
|---------------------|--------------------------------|
| `/`                 | Login                          |
| `/pos`              | Punto de venta (cajero)        |
| `/admin`            | Dashboard administrativo       |
| `/admin/inventario` | Gestión de inventario          |
| `/admin/ventas`     | Historial de ventas            |

## Stack Tecnológico

- **Next.js 16** — App Router, API Routes, SSR
- **Prisma 7** — ORM con SQLite (fácil migrar a PostgreSQL)
- **Tailwind CSS 4** — UI moderna dark theme
- **Recharts** — Gráficos del dashboard
- **SSE** — Actualizaciones en tiempo real

## Menú Pre-cargado

- Nachos Clásicos, Supremos, BBQ, Vegetarianos
- Combos Familiar, Pareja, Express
- Bebidas: Coca-Cola, Jugo Natural, Agua, Cerveza
- Extras: Queso, Guacamole, Jalapeños

## Producción

Para desplegar en producción, cambia `DATABASE_URL` a PostgreSQL y configura `JWT_SECRET`:

```env
DATABASE_URL="postgresql://..."
JWT_SECRET="tu-clave-secreta-segura"
```
