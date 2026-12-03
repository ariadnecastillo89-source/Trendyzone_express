// ============================================================
// JS/INICIO.JS - Catálogo Principal y Gestión del Carrito
// Trendy Zone - E-commerce Express
// ============================================================

import { SupabaseDB } from '../supabase-crud.js';

// Estado global de productos y filtros
let catalogoCompleto = [];
let filtroCategoria = 'todos';
let filtroGenero = 'todos';
let busquedaTexto = '';

// Utilidades para localStorage del Carrito
function obtenerCarrito() {
  return JSON.parse(localStorage.getItem('trendy_carrito') || '[]');
}

function guardarCarrito(carrito) {
  localStorage.setItem('trendy_carrito', JSON.stringify(carrito));
  actualizarContadoresCarrito();
  if (typeof window.actualizarNavCarrito === 'function') {
    window.actualizarNavCarrito();
  }
}

// 1. Cargar productos desde Supabase
export async function cargarProductos() {
  const contenedor = document.getElementById('contenedorGrid');
  if (contenedor) {
    contenedor.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:4rem 1rem">
        <div class="spinner" style="margin:0 auto 1rem"></div>
        <p style="color:#64748B">Cargando catálogo en tiempo real...</p>
      </div>`;
  }

  try {
    // Consulta paralela a tablas 'produt' e 'imagen'
    const [productos, imagenes] = await Promise.all([
      SupabaseDB.listar('produt', '*'),
      SupabaseDB.listar('imagen', '*')
    ]);

    // Asociar a cada producto su foto o el logo por defecto
    catalogoCompleto = productos.map(prod => {
      const foto = imagenes.find(img => img.id_produt === prod.id_produt);
      return {
        ...prod,
        _imagen: foto ? foto.url_fotografia : 'Imagenes/logo.png'
      };
    });

    aplicarFiltros();
  } catch (error) {
    console.error('Error cargando catálogo:', error);
    if (contenedor) {
      contenedor.innerHTML = `
        <div style="grid-column:1/-1;text-align:center;padding:3rem 1rem">
          <p style="color:#DC2626;font-weight:700">Error al conectar con la base de datos.</p>
          <button onclick="cargarProductos()" class="btn-outline-neon" style="margin-top:1rem">Reintentar</button>
        </div>`;
    }
  }
}
window.cargarProductos = cargarProductos;

// 2. Renderizar tarjetas de productos en el DOM
function renderizarCatalogo(productos) {
  const contenedor = document.getElementById('contenedorGrid');
  const contador = document.getElementById('productCount');
  if (!contenedor) return;

  if (contador) {
    contador.textContent = `${productos.length} producto${productos.length !== 1 ? 's' : ''}`;
  }

  if (productos.length === 0) {
    contenedor.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:4rem 1rem">
        <span style="font-size:3rem">🔍</span>
        <p style="color:#64748B;font-weight:600;margin-top:0.5rem">No se encontraron productos con estos filtros.</p>
      </div>`;
    return;
  }

  contenedor.innerHTML = productos.map(prod => {
    const precio = Number(prod.precio || 0);
    return `
      <div class="card fade-in" style="background:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;box-shadow:0 2px 12px rgba(0,0,0,0.06);overflow:hidden;display:flex;flex-direction:column">
        <div style="position:relative;height:220px;background:#F3F4F6;border-radius:10px;display:flex;align-items:center;justify-content:center;padding:12px">
          <img src="${prod._imagen}" alt="${prod.nombre}" style="max-height:190px;max-width:100%;object-fit:contain;mix-blend-mode:multiply" onerror="this.src='Imagenes/logo.png'">
          <span style="position:absolute;top:10px;right:10px;background:rgba(255,255,255,0.9);color:#64748B;font-size:0.7rem;font-weight:700;padding:3px 9px;border-radius:999px">Stock: ${prod.stock}</span>
          ${prod.genero ? `<span style="position:absolute;top:10px;left:10px;background:rgba(255,255,255,0.9);color:#071326;font-size:0.68rem;font-weight:600;padding:3px 9px;border-radius:999px;border:1px solid #E2E8F0">${prod.genero}</span>` : ''}
        </div>
        <div style="padding:1rem;display:flex;flex-direction:column;flex-grow:1">
          <h3 style="color:#071326;font-weight:700;font-size:0.95rem;margin:0 0 4px 0">${prod.nombre}</h3>
          <p style="color:#475569;font-size:0.8rem;margin:0 0 8px 0;line-height:1.4;flex-grow:1">${prod.descripcion || 'Producto de tendencia.'}</p>
          ${prod.tallas ? `<span style="display:inline-block;margin-bottom:8px;background:#F1F5F9;border:1px solid #E2E8F0;color:#64748B;font-size:0.72rem;font-weight:600;padding:2px 8px;border-radius:6px;width:fit-content">Tallas: ${prod.tallas}</span>` : ''}
          <div style="margin-top:auto;padding-top:10px;border-top:1px solid #F1F5F9">
            <span style="color:#94A3B8;font-size:0.7rem;display:block">Precio COP</span>
            <span class="price-neon" style="color:#EA580C;font-size:1.25rem;font-weight:900">$${precio.toLocaleString()}</span>
          </div>
          <button class="btn-neon btn-agregar" data-id="${prod.id_produt}" style="width:100%;margin-top:10px;padding:9px;font-size:0.88rem;display:flex;align-items:center;justify-content:center;gap:6px">
            🛒 Agregar al Carrito
          </button>
        </div>
      </div>`;
  }).join('');

  // Asociar evento click a botones de compra
  contenedor.querySelectorAll('.btn-agregar').forEach(boton => {
    boton.addEventListener('click', () => {
      const id = boton.dataset.id;
      const producto = catalogoCompleto.find(p => String(p.id_produt) === String(id));
      if (producto) agregarAlCarrito(producto, boton);
    });
  });
}

// 3. Agregar producto al carrito (localStorage)
export function agregarAlCarrito(producto, boton = null) {
  const carrito = obtenerCarrito();
  const index = carrito.findIndex(item => String(item.id) === String(producto.id_produt));

  if (index >= 0) {
    carrito[index].cantidad = (carrito[index].cantidad || 1) + 1;
  } else {
    carrito.push({
      id: producto.id_produt,
      nombre: producto.nombre,
      precio: Number(producto.precio),
      cantidad: 1
    });
  }

  guardarCarrito(carrito);

  if (boton) {
    const textoOriginal = boton.innerHTML;
    boton.innerHTML = '✓ ¡Agregado!';
    boton.style.background = '#16A34A';
    setTimeout(() => {
      boton.innerHTML = textoOriginal;
      boton.style.background = 'linear-gradient(135deg, #FB923C 0%, #EA580C 55%, #C2410C 100%)';
    }, 1000);
  }
}
window.agregarAlCarrito = agregarAlCarrito;

// 4. Actualizar barra inferior del carrito
export function actualizarContadoresCarrito() {
  const carrito = obtenerCarrito();
  const cantidadTotal = carrito.reduce((acum, item) => acum + (item.cantidad || 1), 0);
  const precioTotal = carrito.reduce((acum, item) => acum + Number(item.precio) * (item.cantidad || 1), 0);

  const bannerCount = document.getElementById('bannerCount');
  const bannerTotal = document.getElementById('bannerTotal');
  const cartBar = document.getElementById('cartBar');

  if (bannerCount) bannerCount.textContent = `${cantidadTotal} artículo${cantidadTotal !== 1 ? 's' : ''}`;
  if (bannerTotal) bannerTotal.textContent = `$${precioTotal.toLocaleString()} COP`;
  if (cartBar) cartBar.style.display = cantidadTotal > 0 ? 'flex' : 'none';
}
window.actualizarContadoresCarrito = actualizarContadoresCarrito;

// 5. Utilidades y Predicados de Clasificación por Categoría
function normalizarTexto(texto) {
  return (texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

// 1. Tech & Tendencias: diadema, audífono, smartwatch, reloj, cargador, inalámbrico, tech
function esTecnologia(p) {
  const texto = normalizarTexto(`${p.nombre || ''} ${p.descripcion || ''}`);
  if (texto.includes('tech & tendencias') || texto.includes('(tech') || texto.includes('categoria: tech')) {
    return true;
  }
  const palabrasTech = [
    'diadema', 'audifono', 'smartwatch', 'reloj', 'cargador',
    'inalambrico', 'tech', 'auricular', 'gadget', 'bluetooth'
  ];
  return palabrasTech.some(k => texto.includes(k));
}

// 2. Accesorios: gorra, gafas, cinturón, bolso, mochila, billetera (excluyendo tecnología)
function esAccesorio(p) {
  if (esTecnologia(p)) return false;
  const texto = normalizarTexto(`${p.nombre || ''} ${p.descripcion || ''}`);
  if (texto.includes('(accesorios)') || texto.includes('categoria: accesorios')) {
    return true;
  }
  const palabrasAccesorio = [
    'gorra', 'gafas', 'lentes', 'cinturon', 'correa',
    'bolso', 'mochila', 'billetera', 'cartera', 'accesorio'
  ];
  return palabrasAccesorio.some(k => texto.includes(k));
}

// 3. Prendas de vestir: prendas que no sean accesorios ni tecnología
function esPrendaDeVestir(p) {
  return !esTecnologia(p) && !esAccesorio(p);
}

// 4. Damas: prendas de vestir para mujer (excluyendo accesorios y tecnología)
function esDamas(p) {
  if (!esPrendaDeVestir(p)) return false;
  const genero = normalizarTexto(p.genero);
  const texto = normalizarTexto(`${p.nombre || ''} ${p.descripcion || ''}`);
  if (texto.includes('(damas)') || texto.includes('categoria: damas')) return true;
  if (genero.includes('femenino') || genero.includes('mujer') || genero.includes('dama')) return true;
  const palabrasDama = ['dama', 'mujer', 'femenina', 'femenino', 'blusa', 'vestido', 'falda', 'girl'];
  return palabrasDama.some(k => texto.includes(k));
}

// 5. Caballeros: prendas de vestir para hombre (excluyendo accesorios y tecnología)
function esCaballeros(p) {
  if (!esPrendaDeVestir(p)) return false;
  const genero = normalizarTexto(p.genero);
  const texto = normalizarTexto(`${p.nombre || ''} ${p.descripcion || ''}`);
  if (texto.includes('(caballeros)') || texto.includes('categoria: caballeros')) return true;
  if (genero.includes('masculino') || genero.includes('hombre') || genero.includes('caballero')) return true;
  const palabrasCaballero = ['caballero', 'hombre', 'masculino', 'polo', 'bermuda', 'boy'];
  return palabrasCaballero.some(k => texto.includes(k));
}

// 6. Filtros dinámicos en memoria
function aplicarFiltros() {
  let resultado = catalogoCompleto.filter(p => Number(p.stock) > 0);

  // Filtro principal de categoría
  if (filtroCategoria !== 'todos') {
    const cat = filtroCategoria.toLowerCase();
    resultado = resultado.filter(p => {
      if (cat === 'tech') return esTecnologia(p);
      if (cat === 'accesorios') return esAccesorio(p);
      if (cat === 'damas') return esDamas(p);
      if (cat === 'caballeros') return esCaballeros(p);
      return true;
    });
  }

  // Filtro secundario de género trabajando en conjunto
  if (filtroGenero !== 'todos') {
    const gen = normalizarTexto(filtroGenero);
    resultado = resultado.filter(p => {
      const g = normalizarTexto(p.genero);
      if (['mujer', 'femenino', 'dama'].includes(gen)) {
        return g.includes('femenino') || g.includes('mujer') || g.includes('dama') || g.includes('unisex');
      }
      if (['hombre', 'masculino', 'caballero'].includes(gen)) {
        return g.includes('masculino') || g.includes('hombre') || g.includes('caballero') || g.includes('unisex');
      }
      if (gen === 'unisex') return g.includes('unisex');
      return g.includes(gen);
    });
  }

  // Búsqueda en tiempo real
  if (busquedaTexto) {
    const termino = normalizarTexto(busquedaTexto);
    resultado = resultado.filter(p => {
      const nombreNorm = normalizarTexto(p.nombre);
      const descNorm = normalizarTexto(p.descripcion);
      return nombreNorm.includes(termino) || descNorm.includes(termino);
    });
  }

  renderizarCatalogo(resultado);
}

// 6. Inicialización al cargar la página
document.addEventListener('DOMContentLoaded', () => {
  cargarProductos();
  actualizarContadoresCarrito();

  // Chips de Categoría
  document.querySelectorAll('[data-categoria]').forEach(chip => {
    chip.addEventListener('click', () => {
      filtroCategoria = chip.dataset.categoria;
      document.querySelectorAll('[data-categoria]').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      aplicarFiltros();
    });
  });

  // Chips de Género
  document.querySelectorAll('[data-genero]').forEach(chip => {
    chip.addEventListener('click', () => {
      filtroGenero = chip.dataset.genero;
      document.querySelectorAll('[data-genero]').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      aplicarFiltros();
    });
  });

  // Buscador en vivo
  const inputBusqueda = document.getElementById('buscador');
  if (inputBusqueda) {
    inputBusqueda.addEventListener('input', e => {
      busquedaTexto = e.target.value.trim();
      aplicarFiltros();
    });
  }

  // Botón Finalizar Compra en la barra inferior
  const btnFinalizar = document.getElementById('btnFinalizar');
  if (btnFinalizar) {
    btnFinalizar.addEventListener('click', () => {
      if (obtenerCarrito().length === 0) {
        alert('Tu carrito está vacío. Agrega al menos un producto.');
        return;
      }
      window.location.href = 'compra.html';
    });
  }
});