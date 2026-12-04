let modoActual = 'cero';
let partidas = [];
let calculoPartida = { unitario: 0, total: 0, costoBase: 0, ganancia: 0 };
let resumenFinal = { subtotal: 0, descuento: 0, iva: 0, total: 0, ivaActivo: false, ivaPct: 16 };
let logoDataUrl = null;
let logoFormato = 'PNG';
let supabaseClient = null;

function inicializarAuth() {
  const tieneSupabase = APP_CONFIG.supabaseUrl && APP_CONFIG.supabaseAnonKey && window.supabase;
  if (tieneSupabase) {
    supabaseClient = window.supabase.createClient(APP_CONFIG.supabaseUrl, APP_CONFIG.supabaseAnonKey);
    supabaseClient.auth.getSession().then(({ data }) => {
      if (data && data.session) {
        mostrarApp(data.session.user.email);
      }
    });
  } else {
    const sesionDemo = sessionStorage.getItem('tcp_demo_user');
    if (sesionDemo) {
      mostrarApp(sesionDemo);
    }
  }
}

function mostrarApp(emailUsuario) {
  document.getElementById('loginView').classList.add('hidden');
  document.getElementById('appView').classList.remove('hidden');
  document.getElementById('lblUsuarioActivo').textContent = emailUsuario;
}

function mostrarLogin() {
  document.getElementById('appView').classList.add('hidden');
  document.getElementById('loginView').classList.remove('hidden');
}

async function manejarLogin(event) {
  event.preventDefault();
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errorBox = document.getElementById('loginError');
  const btn = document.getElementById('btnLoginSubmit');

  errorBox.classList.add('hidden');
  btn.disabled = true;
  btn.textContent = 'Verificando...';

  try {
    if (supabaseClient) {
      const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
      if (error) {
        errorBox.textContent = 'Usuario o contraseña incorrectos. Pide tu acceso en los comentarios de YouTube.';
        errorBox.classList.remove('hidden');
      } else if (data && data.user) {
        mostrarApp(data.user.email);
      }
    } else {
      if (email.toLowerCase() === APP_CONFIG.demoEmail.toLowerCase() && password === APP_CONFIG.demoPassword) {
        sessionStorage.setItem('tcp_demo_user', email);
        mostrarApp(email);
      } else {
        errorBox.textContent = 'Credenciales inválidas. Comenta en @TecnoChinPedro para obtener tu acceso.';
        errorBox.classList.remove('hidden');
      }
    }
  } catch (err) {
    errorBox.textContent = 'Error de conexión al verificar el acceso.';
    errorBox.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Entrar al Cotizador';
  }
}

async function cerrarSesion() {
  if (supabaseClient) {
    await supabaseClient.auth.signOut();
  }
  sessionStorage.removeItem('tcp_demo_user');
  mostrarLogin();
}

function configurarDonaciones() {
  const { paypalUrl, mercadoPagoUrl } = APP_CONFIG.donaciones;
  const linkPaypal = document.getElementById('linkPaypal');
  const linkMp = document.getElementById('linkMercadoPago');

  if (paypalUrl) { linkPaypal.href = paypalUrl; } else { linkPaypal.classList.add('hidden'); }
  if (mercadoPagoUrl) { linkMp.href = mercadoPagoUrl; } else { linkMp.classList.add('hidden'); }
}

function abrirModalCafe() {
  document.getElementById('coffeeModal').classList.remove('hidden');
}

function cerrarModalCafe() {
  document.getElementById('coffeeModal').classList.add('hidden');
}

function getMoneda() {
  const sel = document.getElementById('currencySelect');
  const opt = sel.options[sel.selectedIndex];
  return { code: sel.value, symbol: opt.getAttribute('data-symbol') };
}

function formatMoney(amount) {
  const m = getMoneda();
  return `${m.symbol}${amount.toFixed(2)}`;
}

function cargarLogo(event) {
  const file = event.target.files[0];
  if (!file) return;
  logoFormato = file.type.includes('jpeg') || file.type.includes('jpg') ? 'JPEG' : 'PNG';
  const reader = new FileReader();
  reader.onload = function (e) {
    logoDataUrl = e.target.result;
    const img = document.getElementById('logoPreview');
    img.src = logoDataUrl;
    img.classList.remove('hidden');
  };
  reader.readAsDataURL(file);
}

function cambiarModo(modo) {
  modoActual = modo;
  document.getElementById('tabCero').classList.toggle('active', modo === 'cero');
  document.getElementById('tabPromo').classList.toggle('active', modo === 'promo');
  document.getElementById('seccionCero').classList.toggle('hidden', modo !== 'cero');
  document.getElementById('seccionPromo').classList.toggle('hidden', modo !== 'promo');

  if (modo === 'promo') {
    document.getElementById('minutosLaser').value = 2;
    document.getElementById('pintura').value = 0;
    document.getElementById('manoObra').value = 0;
  } else {
    document.getElementById('minutosLaser').value = 15;
    document.getElementById('pintura').value = 5;
    document.getElementById('manoObra').value = 35;
  }
  actualizarTodo();
}

function aplicarMaterialCero() {
  document.getElementById('costoMaterial').value = parseFloat(document.getElementById('materialCero').value) || 0;
  actualizarTodo();
}

function aplicarInsumoPromo() {
  const sel = document.getElementById('insumoPromo');
  const opt = sel.options[sel.selectedIndex];
  document.getElementById('costoUnitarioPromo').value = parseFloat(sel.value) || 0;
  document.getElementById('herrajePromo').value = parseFloat(opt.getAttribute('data-herraje')) || 0;
  actualizarTodo();
}

function calcularPartidaActual() {
  const cantidad = Math.max(1, parseInt(document.getElementById('cantidad').value, 10) || 1);
  const minutos = Math.max(0, parseFloat(document.getElementById('minutosLaser').value) || 0);
  const tarifaMin = Math.max(0, parseFloat(document.getElementById('tarifaMinuto').value) || 0);
  const pintura = Math.max(0, parseFloat(document.getElementById('pintura').value) || 0);
  const manoObra = Math.max(0, parseFloat(document.getElementById('manoObra').value) || 0);
  const otros = Math.max(0, parseFloat(document.getElementById('otrosCostos').value) || 0);
  const utilidadPct = Math.max(0, parseFloat(document.getElementById('margen').value) || 0);

  const minMayoreo = Math.max(2, parseInt(document.getElementById('mayoreoMinPzas').value, 10) || 10);
  const descMayoreoPct = Math.min(90, Math.max(0, parseFloat(document.getElementById('mayoreoDescPct').value) || 0));
  const aplicaMayoreo = cantidad >= minMayoreo;

  const badge = document.getElementById('badgeMayoreo');
  badge.textContent = aplicaMayoreo ? `Mayoreo (-${descMayoreoPct}%)` : 'Menudeo';
  badge.classList.toggle('activo', aplicaMayoreo);

  const costoLaserTotal = minutos * tarifaMin * cantidad;
  let costoBase = 0;

  if (modoActual === 'cero') {
    const matTotal = Math.max(0, parseFloat(document.getElementById('costoMaterial').value) || 0);
    costoBase = matTotal + costoLaserTotal + pintura + manoObra + otros;
  } else {
    const unitInsumo = Math.max(0, parseFloat(document.getElementById('costoUnitarioPromo').value) || 0);
    const herraje = Math.max(0, parseFloat(document.getElementById('herrajePromo').value) || 0);
    const segundoDiseno = Math.max(0, parseFloat(document.getElementById('segundoDiseno').value) || 0);
    const costoUnitarioTotal = unitInsumo + herraje + segundoDiseno + (minutos * tarifaMin);
    costoBase = (costoUnitarioTotal * cantidad) + pintura + manoObra + otros;
  }

  let precioVentaTotal = costoBase * (1 + (utilidadPct / 100));
  if (aplicaMayoreo) {
    precioVentaTotal = precioVentaTotal * (1 - (descMayoreoPct / 100));
  }

  const ganancia = precioVentaTotal - costoBase;
  const precioUnitario = precioVentaTotal / cantidad;

  calculoPartida = {
    unitario: precioUnitario,
    total: precioVentaTotal,
    costoBase,
    ganancia
  };

  document.getElementById('lblCostoInterno').textContent = formatMoney(costoBase);
  document.getElementById('lblGanancia').textContent = `${ganancia >= 0 ? '+' : ''}${formatMoney(ganancia)}`;
  document.getElementById('lblPrecioUnitario').textContent = formatMoney(precioUnitario);
  document.getElementById('lblTotalPartida').textContent = formatMoney(precioVentaTotal);
}

function agregarPartida() {
  let nombre = document.getElementById('concepto').value.trim();
  if (!nombre) {
    nombre = modoActual === 'cero'
      ? document.getElementById('materialCero').selectedOptions[0].text.split('(')[0].trim()
      : document.getElementById('insumoPromo').selectedOptions[0].text.split('(')[0].trim();
  }
  const cantidad = Math.max(1, parseInt(document.getElementById('cantidad').value, 10) || 1);
  const minMayoreo = Math.max(2, parseInt(document.getElementById('mayoreoMinPzas').value, 10) || 10);
  const etiqueta = cantidad >= minMayoreo ? `${nombre} (Mayoreo)` : nombre;

  partidas.push({
    concepto: etiqueta,
    cantidad,
    unitario: calculoPartida.unitario,
    total: calculoPartida.total
  });

  document.getElementById('concepto').value = '';
  actualizarTodo();
}

function eliminarPartida(idx) {
  partidas.splice(idx, 1);
  actualizarTodo();
}

function actualizarTodo() {
  const m = getMoneda();
  document.querySelectorAll('.curr-label').forEach(el => {
    el.textContent = m.code;
  });

  calcularPartidaActual();

  const tbody = document.getElementById('tablaPartidas');
  let subtotal = 0;

  if (partidas.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-row">Agrega partidas desde la izquierda</td></tr>';
  } else {
    tbody.innerHTML = partidas.map((p, i) => {
      subtotal += p.total;
      return `
        <tr>
          <td>${p.concepto}</td>
          <td>${p.cantidad}</td>
          <td>${formatMoney(p.unitario)}</td>
          <td><strong>${formatMoney(p.total)}</strong></td>
          <td><button type="button" class="del-btn" data-index="${i}">✕</button></td>
        </tr>
      `;
    }).join('');
  }

  const tipoDesc = document.getElementById('tipoDescuento').value;
  const valorDesc = Math.max(0, parseFloat(document.getElementById('valorDescuento').value) || 0);
  const descuento = tipoDesc === 'pct'
    ? subtotal * (Math.min(100, valorDesc) / 100)
    : Math.min(subtotal, valorDesc);

  const baseGravable = Math.max(0, subtotal - descuento);
  const ivaActivo = document.getElementById('ivaSwitch').checked;
  const ivaPct = Math.max(0, parseFloat(document.getElementById('ivaPorcentaje').value) || 0);
  const iva = ivaActivo ? baseGravable * (ivaPct / 100) : 0;
  const granTotal = baseGravable + iva;

  resumenFinal = { subtotal, descuento, iva, total: granTotal, ivaActivo, ivaPct };

  document.getElementById('lblSubtotal').textContent = formatMoney(subtotal);
  document.getElementById('lblDescuento').textContent = `-${formatMoney(descuento)}`;
  document.getElementById('lblEtiquetaIvaPct').textContent = ivaActivo ? ivaPct : 0;
  document.getElementById('lblIva').textContent = formatMoney(iva);
  document.getElementById('lblGranTotal').textContent = `${formatMoney(granTotal)} ${m.code}`;
}

function limpiarTodo() {
  partidas = [];
  document.getElementById('nombreCliente').value = '';
  document.getElementById('concepto').value = '';
  document.getElementById('valorDescuento').value = 0;
  actualizarTodo();
}

function generarPDF() {
  if (partidas.length === 0) {
    alert('Agrega al menos una partida antes de descargar el PDF.');
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const m = getMoneda();
  const taller = document.getElementById('nombreTaller').value || 'Taller CNC Láser';
  const cliente = document.getElementById('nombreCliente').value || 'Cliente General';
  const vigencia = document.getElementById('vigenciaDias').value || '15';
  const notas = document.getElementById('notasPdf').value;
  const fecha = new Date().toLocaleDateString('es-MX');

  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, logoFormato, 162, 12, 34, 22);
    } catch (e) {
      console.warn('No se pudo insertar el logo:', e);
    }
  }

  doc.setFontSize(18);
  doc.setTextColor(30, 41, 59);
  doc.text(taller, 14, 22);

  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Fecha: ${fecha}   |   Vigencia: ${vigencia} días   |   Moneda: ${m.code}`, 14, 30);
  doc.setFontSize(11);
  doc.setTextColor(30);
  doc.text(`Cotización para: ${cliente}`, 14, 38);

  const rows = partidas.map(p => [
    p.concepto,
    p.cantidad.toString(),
    `${m.symbol}${p.unitario.toFixed(2)}`,
    `${m.symbol}${p.total.toFixed(2)}`
  ]);

  doc.autoTable({
    startY: 46,
    head: [['Concepto', 'Cantidad', 'Precio Unitario', 'Total']],
    body: rows,
    theme: 'striped',
    headStyles: { fillColor: [30, 41, 59] },
   columnStyles: {
  0: { cellWidth: 'auto' },
  1: { cellWidth: 24, halign: 'center' },
  2: { cellWidth: 36, halign: 'right' },
  3: { cellWidth: 36, halign: 'right' }
}
  });

  let y = doc.lastAutoTable.finalY + 10;
  doc.setFontSize(10.5);
  doc.setTextColor(51, 65, 85);

  doc.text(`Subtotal: ${m.symbol}${resumenFinal.subtotal.toFixed(2)}`, 196, y, { align: 'right' });
  if (resumenFinal.descuento > 0) {
    y += 6;
    doc.text(`Descuento: -${m.symbol}${resumenFinal.descuento.toFixed(2)}`, 196, y, { align: 'right' });
  }
  if (resumenFinal.ivaActivo) {
    y += 6;
    doc.text(`IVA (${resumenFinal.ivaPct}%): ${m.symbol}${resumenFinal.iva.toFixed(2)}`, 196, y, { align: 'right' });
  }

  y += 9;
  doc.setFontSize(13);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text(`TOTAL: ${m.symbol}${resumenFinal.total.toFixed(2)} ${m.code}`, 196, y, { align: 'right' });

  if (notas.trim()) {
    doc.setFontSize(9);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(90);
    const splitNotas = doc.splitTextToSize(notas, 180);
    doc.text(splitNotas, 14, y + 12);
  }

  doc.save(`Cotizacion_${cliente.replace(/\s+/g, '_')}.pdf`);
}

function vincularEventos() {
  document.getElementById('loginForm').addEventListener('submit', manejarLogin);
  document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesion);

  document.getElementById('btnAbrirCafe').addEventListener('click', abrirModalCafe);
  document.getElementById('btnFooterCafe').addEventListener('click', abrirModalCafe);
  document.getElementById('btnCerrarCafe').addEventListener('click', cerrarModalCafe);
  document.getElementById('coffeeModal').addEventListener('click', (e) => {
    if (e.target.id === 'coffeeModal') cerrarModalCafe();
  });

  document.getElementById('tabCero').addEventListener('click', () => cambiarModo('cero'));
  document.getElementById('tabPromo').addEventListener('click', () => cambiarModo('promo'));
  document.getElementById('materialCero').addEventListener('change', aplicarMaterialCero);
  document.getElementById('insumoPromo').addEventListener('change', aplicarInsumoPromo);
  document.getElementById('logoInput').addEventListener('change', cargarLogo);
  document.getElementById('btnAgregarPartida').addEventListener('click', agregarPartida);
  document.getElementById('btnGenerarPdf').addEventListener('click', generarPDF);
  document.getElementById('btnLimpiarTodo').addEventListener('click', limpiarTodo);

  document.getElementById('tablaPartidas').addEventListener('click', (e) => {
    const btn = e.target.closest('.del-btn');
    if (!btn) return;
    eliminarPartida(parseInt(btn.getAttribute('data-index'), 10));
  });

  const idsActualizacion = [
    'currencySelect', 'cantidad', 'costoMaterial', 'costoUnitarioPromo',
    'segundoDiseno', 'herrajePromo', 'minutosLaser', 'tarifaMinuto',
    'pintura', 'manoObra', 'otrosCostos', 'margen', 'mayoreoMinPzas',
    'mayoreoDescPct', 'tipoDescuento', 'valorDescuento', 'ivaSwitch', 'ivaPorcentaje'
  ];

  idsActualizacion.forEach(id => {
    const el = document.getElementById(id);
    const evento = (el.tagName === 'SELECT' || el.type === 'checkbox') ? 'change' : 'input';
    el.addEventListener(evento, actualizarTodo);
  });
}

configurarDonaciones();
vincularEventos();
inicializarAuth();
actualizarTodo();
