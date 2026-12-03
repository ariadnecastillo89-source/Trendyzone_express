// ============================================================
// JS/REGISTRO_PRODUCTO.JS - Caso de Uso CU-02: Portal Vendedor
// Trendy Zone - E-commerce Express
// ============================================================

import { SupabaseDB } from '../supabase-crud.js';

// 1. Mostrar alertas visuales en el panel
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

// 2. Control de Paneles (Login vs Dashboard del Vendedor)
function mostrarPanelDashboard(vendedor) {
  const loginPanel = document.getElementById('loginPanel');
  const dashPanel = document.getElementById('dashboardPanel');
  const nombreElem = document.getElementById('vendedor-nombre');

  if (loginPanel) loginPanel.style.display = 'none';
  if (dashPanel) dashPanel.style.display = 'block';
  if (nombreElem) nombreElem.textContent = vendedor.nombre || vendedor.correo;
}

function mostrarPanelLogin() {
  const loginPanel = document.getElementById('loginPanel');
  const dashPanel = document.getElementById('dashboardPanel');
  if (loginPanel) loginPanel.style.display = 'flex';
  if (dashPanel) dashPanel.style.display = 'none';
}

// 3. Vista previa interactiva de la imagen del producto
export function actualizarVistaPrevia(url) {
  const rutaFinal = url && url.trim() ? url.trim() : 'Imagenes/oversize_blanca.jpg';
  const imgElem = document.getElementById('preview-imagen-img');
  const txtElem = document.getElementById('preview-imagen-texto');
  const inputElem = document.getElementById('product-imagen');

  if (imgElem) imgElem.src = rutaFinal;
  if (txtElem) txtElem.textContent = rutaFinal;
  if (inputElem && inputElem.value !== rutaFinal) inputElem.value = rutaFinal;
}

// 4. Caso de Uso: Login del Vendedor contra tabla 'vendedor'
export async function iniciarSesion(e) {
  if (e && typeof e.preventDefault === 'function') e.preventDefault();

  const correo = document.getElementById('vendedor-email')?.value.trim() || '';
  const contrasena = document.getElementById('vendedor-password')?.value.trim() || '';
  const errorElem = document.getElementById('login-error');
  const btnLogin = document.getElementById('btnLogin');

  if (errorElem) errorElem.style.display = 'none';

  if (!correo || !contrasena) {
    if (errorElem) {
      errorElem.textContent = 'Por favor ingresa tanto el correo como la contraseña.';
      errorElem.style.display = 'block';
    }
    return;
  }

  if (btnLogin) {
    btnLogin.disabled = true;
    btnLogin.textContent = '⏳ Verificando credenciales...';
  }

  try {
    // Buscar en la tabla 'vendedor' por correo
    console.log('Consultando proveedor en Supabase:', correo);
    const vendedores = await SupabaseDB.buscar('vendedor', 'correo', correo);

    if (!vendedores || vendedores.length === 0) {
      if (errorElem) {
        errorElem.textContent = 'El correo electrónico no corresponde a ningún proveedor registrado.';
        errorElem.style.display = 'block';
      }
      return;
    }

    const vendedor = vendedores[0];

    // Validar contraseña
    if (vendedor.contrasena !== contrasena) {
      if (errorElem) {
        errorElem.textContent = 'Contraseña incorrecta. Por favor verifica tus datos.';
        errorElem.style.display = 'block';
      }
      return;
    }

    // Guardar sesión activa en sessionStorage (id_vendedor, nombre y objeto completo)
    sessionStorage.setItem('id_vendedor', vendedor.id_vendedor);
    sessionStorage.setItem('nombre_vendedor', vendedor.nombre);
    sessionStorage.setItem('tz_vendedor', JSON.stringify(vendedor));

    if (errorElem) errorElem.style.display = 'none';
    mostrarPanelDashboard(vendedor);

  } catch (error) {
    console.error('Error durante autenticación:', error);
    if (errorElem) {
      errorElem.textContent = `Error al conectar con Supabase: ${error.message || error}`;
      errorElem.style.display = 'block';
    }
  } finally {
    if (btnLogin) {
      btnLogin.disabled = false;
      btnLogin.textContent = 'Iniciar Sesión';
    }
  }
}

// 5. Cerrar Sesión del Vendedor
export function cerrarSesion() {
  sessionStorage.removeItem('id_vendedor');
  sessionStorage.removeItem('nombre_vendedor');
  sessionStorage.removeItem('tz_vendedor');
  mostrarPanelLogin();
}

// 6. Caso de Uso CU-02: Registrar Producto en Supabase ('produt' + 'imagen')
export async function registrarProducto(e) {
  if (e && typeof e.preventDefault === 'function') e.preventDefault();

  const idVendedor = sessionStorage.getItem('id_vendedor');
  if (!idVendedor) {
    mostrarAlerta('error', 'Sesión expirada o no iniciada. Por favor vuelve a iniciar sesión.');
    mostrarPanelLogin();
    return;
  }

  const nombre = document.getElementById('product-name')?.value.trim() || '';
  const descripcion = document.getElementById('product-desc')?.value.trim() || '';
  const precioRaw = document.getElementById('product-price')?.value || '';
  const stockRaw = document.getElementById('product-stock')?.value || '';
  const categoria = document.getElementById('product-categoria')?.value || '';
  const genero = document.getElementById('product-gender')?.value || '';
  const tallas = document.getElementById('product-tallas')?.value.trim() || 'Única';
  const imagenUrl = document.getElementById('product-imagen')?.value.trim() || 'Imagenes/oversize_blanca.jpg';

  // Validaciones obligatorias
  if (!nombre || !precioRaw || stockRaw === '' || !categoria || !genero) {
    mostrarAlerta('error', 'Por favor completa todos los campos requeridos (*): Nombre, Precio, Stock, Categoría y Género.');
    return;
  }

  const precio = parseFloat(precioRaw);
  const stock = parseInt(stockRaw, 10);

  if (isNaN(precio) || precio <= 0) {
    mostrarAlerta('error', 'El precio debe ser un número mayor a 0 COP.');
    return;
  }
  if (isNaN(stock) || stock < 0) {
    mostrarAlerta('error', 'El stock no puede ser un número negativo.');
    return;
  }

  const btnRegistrar = document.getElementById('btnRegistrar');
  if (btnRegistrar) {
    btnRegistrar.disabled = true;
    btnRegistrar.textContent = '⏳ Guardando producto en Supabase...';
  }

  try {
    // Paso 1: Insertar en la tabla 'produt'
    // Nota: La categoría se integra en la descripción para habilitar los filtros del catálogo
    const descripcionFinal = descripcion ? `${descripcion} (${categoria})` : `Categoría: ${categoria}`;

    const datosProducto = {
      id_vendedor: Number(idVendedor),
      nombre,
      descripcion: descripcionFinal,
      precio,
      stock,
      genero,
      tallas: tallas || 'Única'
    };

    console.log('Insertando producto en produt:', datosProducto);
    const [nuevoProducto] = await SupabaseDB.crear('produt', datosProducto);

    if (!nuevoProducto || !nuevoProducto.id_produt) {
      throw new Error('No se recibió la confirmación del nuevo producto en la tabla produt.');
    }

    // Paso 2: Insertar la ruta de fotografía en la tabla 'imagen'
    console.log('Asociando imagen en tabla imagen para id_produt:', nuevoProducto.id_produt);
    await SupabaseDB.crear('imagen', {
      id_produt: nuevoProducto.id_produt,
      url_fotografia: imagenUrl
    });

    // Paso 3: Notificar éxito y limpiar formulario
    mostrarAlerta('success', `¡Producto "<strong>${nombre}</strong>" registrado con éxito con su fotografía en el catálogo!`);
    
    // Limpiar campos
    document.getElementById('product-form')?.reset();
    actualizarVistaPrevia('Imagenes/oversize_blanca.jpg');

  } catch (error) {
    console.error('Error registrando producto:', error);
    mostrarAlerta('error', `Error al guardar en Supabase: ${error.message || error}`);
  } finally {
    if (btnRegistrar) {
      btnRegistrar.disabled = false;
      btnRegistrar.textContent = '+ Guardar Producto en Catálogo';
    }
  }
}

// 7. Inicialización y Event Listeners al cargar la página
document.addEventListener('DOMContentLoaded', () => {
  // Verificar si ya existe una sesión activa
  const idVendedor = sessionStorage.getItem('id_vendedor');
  const nombreVendedor = sessionStorage.getItem('nombre_vendedor');
  const vendedorGuardado = sessionStorage.getItem('tz_vendedor');

  if (idVendedor && (nombreVendedor || vendedorGuardado)) {
    try {
      const vendedor = vendedorGuardado ? JSON.parse(vendedorGuardado) : { id_vendedor: idVendedor, nombre: nombreVendedor };
      mostrarPanelDashboard(vendedor);
    } catch (e) {
      mostrarPanelLogin();
    }
  } else {
    mostrarPanelLogin();
  }

  // Selector rápido de imágenes
  const selectRapido = document.getElementById('select-imagen-rapida');
  if (selectRapido) {
    selectRapido.addEventListener('change', (e) => {
      if (e.target.value) {
        actualizarVistaPrevia(e.target.value);
      }
    });
  }

  // Input de imagen para vista previa en vivo
  const inputImagen = document.getElementById('product-imagen');
  if (inputImagen) {
    inputImagen.addEventListener('input', (e) => {
      actualizarVistaPrevia(e.target.value);
    });
  }

  // Vincular submit de formularios
  document.getElementById('loginForm')?.addEventListener('submit', iniciarSesion);
  document.getElementById('btnLogin')?.addEventListener('click', iniciarSesion);
  document.getElementById('btnLogout')?.addEventListener('click', cerrarSesion);
  document.getElementById('product-form')?.addEventListener('submit', registrarProducto);
  document.getElementById('btnRegistrar')?.addEventListener('click', registrarProducto);
});

// Alias globales para llamadas directas desde atributos onclick en HTML
window.iniciarSesion = iniciarSesion;
window.handleLogin = iniciarSesion;
window.cerrarSesion = cerrarSesion;
window.handleLogout = cerrarSesion;
window.registrarProducto = registrarProducto;
window.handleSubmit = registrarProducto;
window.actualizarVistaPrevia = actualizarVistaPrevia;
