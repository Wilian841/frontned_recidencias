// logout() ya está definido en api.js

// =========================================
// Dashboard.js - Conectado a InventarioAPI
// =========================================

// ---------- Notificaciones (localStorage, UX only) ----------
let notificaciones = JSON.parse(localStorage.getItem('notificaciones')) || [];

function guardarNotificaciones() {
    localStorage.setItem('notificaciones', JSON.stringify(notificaciones));
}

function actualizarContadorNotificaciones() {
    const pendientes = notificaciones.filter(n => n.estado === 'pending').length;
    const contador = document.getElementById('notificationCount');
    contador.textContent = pendientes;
    contador.style.display = pendientes > 0 ? 'flex' : 'none';
}

function renderNotificaciones() {
    const lista = document.getElementById('notificationList');
    if (notificaciones.length === 0) {
        lista.innerHTML = '<div class="notification-empty">No hay notificaciones</div>';
        return;
    }

    lista.innerHTML = notificaciones.map(notif => `
        <div class="notification-item ${notif.estado}" onclick="manejarClickNotificacion(${notif.id})">
            <div class="title">${notif.titulo}</div>
            <div class="message">${notif.mensaje}</div>
            <div class="time">${formatFechaNotif(notif.fecha)}</div>
        </div>
    `).join('');
}

function formatFechaNotif(fechaStr) {
    const fecha = new Date(fechaStr);
    const ahora = new Date();
    const diffMs = ahora - fecha;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHoras = Math.floor(diffMins / 60);
    const diffDias = Math.floor(diffHoras / 24);

    if (diffMins < 1) return 'Ahora';
    if (diffMins < 60) return `Hace ${diffMins} min`;
    if (diffHoras < 24) return `Hace ${diffHoras} h`;
    return `Hace ${diffDias} días`;
}

function toggleNotificaciones() {
    const dropdown = document.getElementById('notificationDropdown');
    dropdown.classList.toggle('show');
}

function manejarClickNotificacion(id) {
    const notif = notificaciones.find(n => n.id === id);
    if (!notif || notif.estado === 'confirmed') return;
    mostrarModalConfirmacion(notif);
}

let notificacionActual = null;

function mostrarModalConfirmacion(notif) {
    notificacionActual = notif;
    const modal = document.getElementById('confirmationModal');
    const mensaje = document.getElementById('confirmationMessage');
    mensaje.textContent = `¿Confirmas que has recibido: ${notif.mensaje}?`;
    modal.classList.add('show');
}

function ocultarModalConfirmacion() {
    const modal = document.getElementById('confirmationModal');
    modal.classList.remove('show');
    notificacionActual = null;
}

function confirmarRecepcion() {
    if (!notificacionActual) return;
    notificacionActual.estado = 'confirmed';
    guardarNotificaciones();
    actualizarContadorNotificaciones();
    renderNotificaciones();
    ocultarModalConfirmacion();
    console.log('Recepción confirmada para:', notificacionActual.mensaje);
}

// Cerrar dropdown al hacer clic fuera
document.addEventListener('click', function(e) {
    const btn = document.getElementById('notificationBtn');
    const dropdown = document.getElementById('notificationDropdown');
    if (!btn.contains(e.target) && !dropdown.contains(e.target)) {
        dropdown.classList.remove('show');
    }
});

// Event listeners para modal
document.getElementById('confirmBtn').addEventListener('click', confirmarRecepcion);
document.getElementById('cancelConfirmBtn').addEventListener('click', ocultarModalConfirmacion);

// Event listener para botón de notificaciones
document.getElementById('notificationBtn').addEventListener('click', toggleNotificaciones);

// ---------- Datos reales del backend ----------
async function cargarDashboard() {
    try {
        const stats = await obtenerEstadisticas();
        renderTarjetas(stats);
        renderUltimosMovimientos(stats.ultimosMovimientos || []);
    } catch (err) {
        mostrarError("Error al cargar dashboard: " + err.message);
    }
}

function renderTarjetas(stats) {
    const cards = document.querySelectorAll('.cards .card h2');
    if (cards.length >= 5) {
        cards[0].textContent = stats.totalActivos || 0;
        cards[1].textContent = stats.totalMobiliario || 0;
        cards[2].textContent = stats.totalEquipos || 0;
        cards[3].textContent = stats.totalArchivos || 0;
        cards[4].textContent = stats.activosDefectuosos || 0;
    }
}

function getTipoBadgeClass(tipo) {
    if (tipo === "Alta") return "alta";
    if (tipo === "Baja") return "baja";
    if (tipo === "Reasignacion" || tipo === "Reasignación") return "reasignacion";
    if (tipo === "Cambio de estado") return "estado";
    return "";
}

function getEstadoClass(estado) {
    if (estado === "Completado") return "green";
    if (estado === "En proceso") return "blue";
    if (estado === "Cancelado") return "red";
    return "yellow";
}

function renderUltimosMovimientos(movimientos) {
    const tbody = document.getElementById('ultimosMovimientos');
    if (!tbody) return;

    if (!movimientos || movimientos.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7">No hay movimientos disponibles.</td></tr>';
        return;
    }

    const filas = movimientos
        .slice()
        .sort((a, b) => new Date(b.fechaMovimiento) - new Date(a.fechaMovimiento))
        .slice(0, 10)
        .map(m => `
            <tr>
                <td>${m.numeroInventario || '-'}</td>
                <td>${formatearFecha(m.fechaMovimiento)}</td>
                <td>${m.nombreProducto}</td>
                <td><span class="badge ${getTipoBadgeClass(m.tipoMovimiento)}">${m.tipoMovimiento}</span></td>
                <td>${m.cantidad ?? '-'}</td>
                <td>${m.usuario}</td>
                <td><span class="status ${getEstadoClass(m.estado)}">${m.estado}</span></td>
            </tr>
        `)
        .join('');

    tbody.innerHTML = filas;
}

// Inicializar cuando se carga la página
document.addEventListener('DOMContentLoaded', function() {
    cargarDashboard();
    actualizarContadorNotificaciones();
    renderNotificaciones();
});
