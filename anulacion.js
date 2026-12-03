// ============================================================
// JS/ANULACION.JS - Caso de Uso CU-03: Cancelar Pedido
// Trendy Zone - E-commerce Express
// ============================================================

import { SupabaseDB } from '../supabase-crud.js';

// 1. Mostrar alertas en pantalla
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

// 2. Mostrar ficha del pedido consultado
function mostrarDetallePedido(compra) {
  const tarjeta = document.getElementById('resultado-pedido');
  if (!tarjeta) return;

  const coloresEstado = {
    PENDIENTE: '#D97706',
    CANCELADO: '#DC2626',
    CONFIRMADO: '#16A34A'
  };
  const color = coloresEstado[compra.estado] || '#64748B';

  tarjeta.style.display = 'block';
  tarjeta.innerHTML = `
    <div style="background:#FFFFFF;border:1px solid #E2E8F0;border-radius:14px;padding:1.25rem;margin-top:1rem;box-shadow:0 2px 10px rgba(0,0,0,0.05)">
      <h3 style="color:#071326;font-weight:700;margin:0 0 12px 0;font-size:1rem">Detalles del Pedido</h3>
      <div style="display:grid;gap:8px">
        <div style="display:flex;justify-content:space-between">
          <span style="color:#64748B;font-size:0.85rem">Código:</span>
          <span style="color:#071326;font-weight:700;font-size:0.85rem">${compra.codigo_pedido}</span>
        </div>
        <div style="display:flex;justify-content:space-between">
          <span style="color:#64748B;font-size:0.85rem">Estado:</span>
          <span style="background:${color}15;color:${color};font-size:0.8rem;font-weight:700;padding:2px 10px;border-radius:999px;border:1px solid ${color}">${compra.estado}</span>
        </div>
        <div style="display:flex;justify-content:space-between">
          <span style="color:#64748B;font-size:0.85rem">Fecha:</span>
          <span style="color:#071326;font-size:0.85rem">${compra.fecha_compra ? new Date(compra.fecha_compra).toLocaleDateString('es-CO') : 'N/A'}</span>
        </div>
      </div>
    </div>`;
}

// 3. Caso de Uso CU-03: Cancelar Pedido y restituir inventario
window.cancelarPedido = async function() {
  const inputCodigo = document.getElementById('codigo-pedido');
  const codigo = inputCodigo ? inputCodigo.value.trim().toUpperCase() : '';

  if (!codigo) {
    mostrarAlerta('error', 'Por favor ingresa el código del pedido (Ej: #TZ-8492).');
    return;
  }

  const btnAnular = document.getElementById('btnAnular');
  if (btnAnular) {
    btnAnular.disabled = true;
    btnAnular.textContent = '🔍 Verificando pedido...';
  }

  try {
    // Paso 1: Buscar compra por código único
    const compras = await SupabaseDB.buscar('compra', 'codigo_pedido', codigo);
    if (!compras || compras.length === 0) {
      mostrarAlerta('error', `No se encontró ningún pedido con el código <strong>${codigo}</strong>.`);
      const r = document.getElementById('resultado-pedido');
      if (r) r.style.display = 'none';
      return;
    }

    const compra = compras[0];
    mostrarDetallePedido(compra);

    // Paso 2: Validar regla de negocio (Solo anulable si está 'PENDIENTE')
    if (compra.estado !== 'PENDIENTE') {
      mostrarAlerta('error', `El pedido <strong>${codigo}</strong> está en estado <strong>${compra.estado}</strong> y no se puede cancelar automáticamente.`);
      return;
    }

    // Paso 3: Actualizar estado de la compra a 'CANCELADO'
    await SupabaseDB.actualizar('compra', compra.id_compra, { estado: 'CANCELADO' }, 'id_compra');

    // Paso 4: Registrar auditoría en la tabla 'validar' (con manejo seguro de RLS)
    try {
      await SupabaseDB.crear('validar', {
        id_compra: compra.id_compra,
        estado_validacion: 'CANCELADO',
        fecha_actualizacion: new Date().toISOString()
      });
    } catch (errValidar) {
      console.warn('Aviso: Registro en tabla validar omitido o protegido por RLS:', errValidar.message || errValidar);
    }

    // Paso 5: Consultar detalles y restituir el stock al producto en 'produt'
    const detalles = await SupabaseDB.buscar('detalle_compra', 'id_compra', compra.id_compra);
    for (const item of detalles) {
      try {
        const prod = await SupabaseDB.obtenerPorId('produt', item.id_produt, 'id_produt');
        if (prod) {
          const stockRestituido = prod.stock + item.cantidad;
          await SupabaseDB.actualizar('produt', item.id_produt, { stock: stockRestituido }, 'id_produt');
        }
      } catch (errStock) {
        console.warn('Advertencia devolviendo stock:', item.id_produt, errStock);
      }
    }

    // Paso 6: Notificar éxito y actualizar vista
    mostrarAlerta('success', `Pedido <strong>${codigo}</strong> cancelado exitosamente. El stock fue devuelto al catálogo.`);
    mostrarDetallePedido({ ...compra, estado: 'CANCELADO' });
    if (inputCodigo) inputCodigo.value = '';

  } catch (error) {
    console.error('Error al cancelar pedido:', error);
    mostrarAlerta('error', `Error al procesar la cancelación: ${error.message}`);
  } finally {
    if (btnAnular) {
      btnAnular.disabled = false;
      btnAnular.textContent = '🔍 Buscar y Cancelar Pedido';
    }
  }
};

// Alias para compatibilidad con llamadas en HTML
window.cancelarPedido = window.cancelarPedido;
window.handleAnulacion = window.cancelarPedido;

// Permitir presionar Enter en el campo de código y asociar click al botón
document.addEventListener('DOMContentLoaded', () => {
  const inputCodigo = document.getElementById('codigo-pedido');
  if (inputCodigo) {
    inputCodigo.addEventListener('keypress', e => {
      if (e.key === 'Enter') window.cancelarPedido();
    });
  }

  const btnAnular = document.getElementById('btnAnular');
  if (btnAnular) {
    btnAnular.addEventListener('click', (e) => {
      e.preventDefault();
      window.cancelarPedido();
    });
  }
});
