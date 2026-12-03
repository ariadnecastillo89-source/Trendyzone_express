<div align="center">
  <img src="Imagenes/logo.png" alt="Logo Trendy Zone Express" width="160" />

  # Trendy Zone Express

  **E-commerce Dropshipping con inventario en tiempo real**

  [![Demo en Vivo](https://img.shields.io/badge/Demo%20en%20Vivo-Netlify-EA580C?style=for-the-badge&logo=netlify&logoColor=white)](https://trendyzone-express.netlify.app)
  ![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
  ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
  ![JavaScript](https://img.shields.io/badge/JavaScript_ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
  ![Supabase](https://img.shields.io/badge/Supabase_PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)

  🔗 **[Ver aplicación en vivo en Netlify](https://trendyzone-express.netlify.app)**
</div>

---

## 📋 Descripción del Proyecto

**Trendy Zone Express** es una plataforma web de comercio electrónico orientada a **Dropshipping** y venta express en Colombia, diseñada para ofrecer una experiencia de compra ágil sin necesidad de registro previo de clientes, con sincronización de stock e inventario en tiempo real.

Desarrollado por **Ariadne Castillo**.

---

## ✨ Características Principales

- **Catálogo en Tiempo Real**: Carga dinámica de productos e imágenes desde Supabase PostgreSQL (`produt` + `imagen`), mostrando únicamente artículos con stock disponible.
- **Búsqueda y Filtros Combinados**: Filtrado instantáneo por categoría (*Damas*, *Caballeros*, *Accesorios*, *Tech & Tendencias*), género (*Mujer*, *Hombre*, *Unisex*) y búsqueda de texto en vivo.
- **Carrito de Compras Persistente**: Mini-carrito desplegable y barra resumen inferior sincronizados mediante `localStorage`.
- **Flujo Completo de Pedidos**: Módulos dedicados para finalizar compras, cancelar pedidos y gestionar productos desde el Portal Vendedor.
- **Atención Directa por WhatsApp**: Integración con enlace flotante y canal de contacto comercial para proveedores.

---

## 🛠️ Stack Tecnológico

- **Frontend**: HTML5, Tailwind CSS y JavaScript modular (`ES Modules`).
- **Base de Datos y Backend as a Service**: Supabase (PostgreSQL) con políticas de seguridad **RLS (Row Level Security)** y **Triggers** para integridad transaccional e inventario en tiempo real.
- **Despliegue**: Netlify ([trendyzone-express.netlify.app](https://trendyzone-express.netlify.app)).

---

## 📁 Estructura del Proyecto

```text
Trendy_Zone/
├── index.html                 # Catálogo principal, filtros y carrito
├── compra.html                # Flujo de finalización de compra
├── anulacion.html             # Cancelación de pedidos
├── registro_producto.html     # Portal Vendedor para registro de productos
├── supabase-crud.js           # Capa CRUD con cliente @supabase/supabase-js
├── js/
│   ├── inicio.js              # Lógica del catálogo, filtros y carrito
│   ├── compra.js              # Lógica de checkout
│   ├── anulacion.js           # Lógica de cancelación de pedidos
│   ├── registro_producto.js   # Lógica del portal vendedor
│   └── supabase-crud.js       # Módulo auxiliar CRUD
├── Imagenes/
│   └── logo.png               # Logotipo oficial e imágenes de catálogo
└── README.md
```

---

## 👩‍💻 Autoría

Desarrollado por **Ariadne Castillo**  
🌐 Producción: [https://trendyzone-express.netlify.app](https://trendyzone-express.netlify.app)
