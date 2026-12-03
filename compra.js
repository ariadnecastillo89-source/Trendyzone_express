// ============================================================
// JS/COMPRA.JS - Caso de Uso CU-01: Finalizar Compra
// Trendy Zone - E-commerce Express
// ============================================================

import { SupabaseDB } from '../supabase-crud.js';

// Utilidades para localStorage
function obtenerCarrito() {
  return JSON.parse(localStorage.getItem('trendy_carrito') || '[]');
}

function guardarCarrito(carrito) {
  localStorage.setItem('trendy_carrito', JSON.stringify(carrito));
  renderizarResumenCompra();
  if (typeof window.actualizarNavCarrito === 'function') {
    window.actualizarNavCarrito();
  }
}

// 1. Mostrar alertas visibles en pantalla
function mostrarAlerta(tipo, mensaje) {
  const contenedor = document.getElementById('status-container');
  const alertaExito = document.getElementById('alert-success');
  const alertaError = document.getElementById('alert-error');
  if (!contenedor) return;

  contenedor.style.display = 'block';

  if (tipo === 'success') {
    if (alertaExito) {
      alertaExito.style.display = 'block';
      const p = alertaExito.querySelector('p');
      if (p) p.innerHTML = `✅ ${mensaje}`;
    }
    if (alertaError) alertaError.style.display = 'none';
  } else {
    if (alertaError) {
      alertaError.style.display = 'block';
      const p = alertaError.querySelector('p');
      if (p) p.innerHTML = `⚠️ ${mensaje}`;
    }
    if (alertaExito) alertaExito.style.display = 'none';
  }

  contenedor.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// 2. Renderizar resumen del pedido y controles de cantidad
export function renderizarResumenCompra() {
  const contenedor = document.getElementById('orderSummaryItems');
  const totalElem = document.getElementById('orderTotal');
  const msgVacio = document.getElementById('cartEmptyMsg');
  const seccionForm = document.getElementById('formSection');
  const carrito = obtenerCarrito();

  if (!contenedor) return;

  if (carrito.length === 0) {
    if (msgVacio) msgVacio.style.display = 'block';
    if (seccionForm) seccionForm.style.opacity = '0.5';
    contenedor.innerHTML = '';
    if (totalElem) totalElem.textContent = '$0 COP';
    return;
  }

  if (msgVacio) msgVacio.style.display = 'none';
  if (seccionForm) seccionForm.style.opacity = '1';

  // Agrupar items por ID para evitar duplicados
  const agrupados = {};
  carrito.forEach(item => {
    if (!agrupados[item.id]) agrupados[item.id] = { ...item, cantidad: 0 };
    agrupados[item.id].cantidad += (item.cantidad || 1);
  });

  contenedor.innerHTML = Object.values(agrupados).map(item => `
    <div style="display:flex;align-items:center;gap:8px;padding:10px 0;border-bottom:1px solid #F1F5F9">
      <div style="flex:1;min-width:0">
        <p style="color:#071326;font-weight:600;margin:0;font-size:0.88rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${item.nombre}</p>
        <span style="color:#94A3B8;font-size:0.75rem">$${Number(item.precio).toLocaleString()} c/u</span>
      </div>
      <div style="display:flex;align-items:center;gap:5px;flex-shrink:0">
        <button onclick="cambiarCantidad('${item.id}', -1)" style="width:26px;height:26px;border-radius:6px;border:1px solid #E2E8F0;background:#F1F5F9;color:#071326;font-weight:700;cursor:pointer">−</button>
        <span style="color:#071326;font-weight:700;font-size:0.88rem;min-width:20px;text-align:center">${item.cantidad}</span>
        <button onclick="cambiarCantidad('${item.id}', 1)" style="width:26px;height:26px;border-radius:6px;border:1px solid #E2E8F0;background:#F1F5F9;color:#071326;font-weight:700;cursor:pointer">+</button>
        <button onclick="eliminarProducto('${item.id}')" style="width:26px;height:26px;border-radius:6px;border:1px solid #FEE2E2;background:#FEF2F2;color:#DC2626;cursor:pointer">🗑</button>
      </div>
      <span style="color:#EA580C;font-weight:700;font-size:0.9rem;min-width:60px;text-align:right">$${(Number(item.precio) * item.cantidad).toLocaleString()}</span>
    </div>`).join('');

  const precioTotal = Object.values(agrupados).reduce((s, i) => s + (Number(i.precio) * i.cantidad), 0);
  if (totalElem) totalElem.textContent = `$${precioTotal.toLocaleString()} COP`;
}
window.renderizarResumenCompra = renderizarResumenCompra;

// 3. Modificar cantidad o eliminar producto
window.cambiarCantidad = function(id, delta) {
  let carrito = obtenerCarrito();
  const index = carrito.findIndex(i => String(i.id) === String(id));
  if (index < 0) return;

  const nuevaCantidad = (carrito[index].cantidad || 1) + delta;
  if (nuevaCantidad <= 0) {
    carrito = carrito.filter(i => String(i.id) !== String(id));
  } else {
    carrito[index].cantidad = nuevaCantidad;
  }
  guardarCarrito(carrito);
};

window.eliminarProducto = function(id) {
  const carrito = obtenerCarrito().filter(i => String(i.id) !== String(id));
  guardarCarrito(carrito);
};

window.vaciarCarrito = function() {
  if (!confirm('¿Seguro que deseas vaciar el carrito?')) return;
  guardarCarrito([]);
};

// 4. Caso de Uso CU-01: Procesar la compra en Supabase
export async function procesarCompra() {
  const nombre = document.getElementById('nombre-cliente')?.value.trim() || '';
  const correo = document.getElementById('correo-cliente')?.value.trim() || '';
  const telefono = document.getElementById('telefono-cliente')?.value.trim() || '';
  const direccion = document.getElementById('direccion-cliente')?.value.trim() || '';
  const ciudad = document.getElementById('ciudad-cliente')?.value.trim() || '';
  const notas = document.getElementById('notas-cliente')?.value.trim() || '';

  // Validación de campos obligatorios
  if (!nombre || !correo || !telefono || !direccion || !ciudad) {
    mostrarAlerta('error', 'Por favor completa todos los campos obligatorios marcados con asterisco (*).');
    return;
  }

  const carrito = obtenerCarrito();
  if (carrito.length === 0) {
    mostrarAlerta('error', 'Tu carrito está vacío. Agrega productos desde el catálogo antes de confirmar.');
    return;
  }

  const btnConfirmar = document.getElementById('btnConfirmar');
  if (btnConfirmar) {
    btnConfirmar.disabled = true;
    btnConfirmar.textContent = '⏳ Procesando orden...';
  }

  try {
    // Paso 1: Guardar cliente en tabla 'usuario'
    console.log('1. Guardando usuario...');
    const resUsuario = await SupabaseDB.crear('usuario', {
      nombre,
      correo,
      telefono,
      direccion,
      ciudad,
      indicaciones_especiales: notas
    });

    if (!resUsuario || resUsuario.length === 0) {
      throw new Error('No se pudo registrar el usuario en Supabase.');
    }
    const usuarioCreado = resUsuario[0];

    // Paso 2: Generar código único de pedido (#TZ-XXXX)
    const numeroAleatorio = Math.floor(1000 + Math.random() * 9000);
    const codigoPedido = `#TZ-${numeroAleatorio}`;

    // Paso 3: Registrar orden en tabla 'compra' en estado 'PENDIENTE'
    console.log('2. Registrando compra con código:', codigoPedido);
    const resCompra = await SupabaseDB.crear('compra', {
      codigo_pedido: codigoPedido,
      id_usuario: usuarioCreado.id_usuario,
      fecha_compra: new Date().toISOString(),
      estado: 'PENDIENTE'
    });

    if (!resCompra || resCompra.length === 0) {
      throw new Error('No se pudo registrar la compra en Supabase.');
    }
    const compraCreada = resCompra[0];

    // Paso 4: Registrar en tabla 'validar' con manejo seguro de RLS
    console.log('3. Registrando validación...');
    try {
      await SupabaseDB.crear('validar', {
        id_compra: compraCreada.id_compra,
        estado_validacion: 'PENDIENTE',
        fecha_actualizacion: new Date().toISOString()
      });
    } catch (errorValidar) {
      console.warn('Aviso: Inserción en validar omitida o protegida por RLS:', errorValidar.message || errorValidar);
    }

    // Paso 5: Registrar cada producto en 'detalle_compra' y descontar stock en 'produt'
    console.log('4. Guardando detalles y actualizando inventario...');
    const agrupados = {};
    carrito.forEach(i => {
      if (!agrupados[i.id]) agrupados[i.id] = { ...i, cantidad: 0 };
      agrupados[i.id].cantidad += (i.cantidad || 1);
    });

    for (const item of Object.values(agrupados)) {
      // Insertar detalle_compra
      await SupabaseDB.crear('detalle_compra', {
        id_compra: compraCreada.id_compra,
        id_produt: item.id,
        cantidad: item.cantidad,
        precio_unitario: Number(item.precio)
      });

      // Descontar inventario en produt
      try {
        const prodActual = await SupabaseDB.obtenerPorId('produt', item.id, 'id_produt');
        if (prodActual) {
          const nuevoStock = Math.max(0, prodActual.stock - item.cantidad);
          await SupabaseDB.actualizar('produt', item.id, { stock: nuevoStock }, 'id_produt');
        }
      } catch (errStock) {
        console.warn(`Advertencia al descontar stock para el producto ID ${item.id}:`, errStock.message || errStock);
      }
    }

    // Paso 6: Vaciar carrito local y confirmar en pantalla
    localStorage.removeItem('trendy_carrito');
    renderizarResumenCompra();
    if (typeof window.actualizarNavCarrito === 'function') {
      window.actualizarNavCarrito();
    }

    mostrarAlerta('success', `¡Pedido <strong>${codigoPedido}</strong> registrado con éxito! Abriendo WhatsApp...`);

    // Paso 7: Armar resumen y abrir WhatsApp automáticamente
    const resumenItems = Object.values(agrupados).map(i => `${i.nombre} x${i.cantidad}`).join(', ');
    const totalCompra = Object.values(agrupados).reduce((s, i) => s + (Number(i.precio) * i.cantidad), 0);
    const mensajeWA = encodeURIComponent(
      `Hola Trendy Zone! Deseo confirmar mi pedido.\n\n` +
      `📌 *Código:* ${codigoPedido}\n` +
      `👤 *Cliente:* ${nombre}\n` +
      `📱 *Teléfono:* ${telefono}\n` +
      `📍 *Dirección:* ${direccion}, ${ciudad}\n` +
      `📦 *Productos:* ${resumenItems}\n` +
      `💰 *Total:* $${totalCompra.toLocaleString()} COP\n` +
      `📝 *Notas:* ${notas || 'Ninguna'}`
    );

    setTimeout(() => {
      window.open(`https://wa.me/573008146320?text=${mensajeWA}`, '_blank');
    }, 1500);

  } catch (error) {
    console.error('Error detallado procesando compra:', error);
    const detalleError = error.message || (typeof error === 'object' ? JSON.stringify(error) : String(error));
    mostrarAlerta('error', `Ocurrió un error al procesar el pedido en Supabase: <strong>${detalleError}</strong>`);
    if (btnConfirmar) {
      btnConfirmar.disabled = false;
      btnConfirmar.textContent = '💬 Confirmar y Contactar por WhatsApp';
    }
  }
}

// Alias compatibles para invocar desde HTML
window.procesarCompra = procesarCompra;
window.handleFinalizarCompra = procesarCompra;

// Inicialización en carga del DOM
document.addEventListener('DOMContentLoaded', () => {
  renderizarResumenCompra();

  const btnConfirmar = document.getElementById('btnConfirmar');
  if (btnConfirmar) {
    btnConfirmar.addEventListener('click', (e) => {
      e.preventDefault();
      procesarCompra();
    });
  }
});
