// =========================================
// Reportes.js - Conectado a InventarioAPI
// =========================================

let listaDepartamentos = [];

async function cargarDepartamentos() {
    try {
        listaDepartamentos = await listarDepartamentos();
        llenarSelectDepartamentos();
    } catch (err) {
        console.error("Error al cargar departamentos:", err);
    }
}

function llenarSelectDepartamentos() {
    const select = document.getElementById("departamento");
    if (!select) return;

    select.innerHTML = '<option value="">Departamento por defecto</option>';
    listaDepartamentos.forEach(d => {
        select.innerHTML += `<option value="${d.departamento_id}">${d.nombre}</option>`;
    });
}

async function cargarReportes() {
    try {
        const stats = await obtenerEstadisticas();
        mostrarResumenGeneral(stats);
        await cargarEstadisticasPorDepartamento();
    } catch (err) {
        mostrarError("Error al cargar reportes: " + err.message);
    }
}

async function cargarEstadisticasPorDepartamento() {
    try {
        const estadisticas = await obtenerEstadisticasDepartamentos();
        mostrarTablaPorDepartamento(estadisticas);
        mostrarDistribucionPorEstado(estadisticas);
    } catch (err) {
        console.error("Error al cargar estadísticas por departamento:", err);
    }
}

function mostrarResumenGeneral(stats) {
    const total = stats.totalActivos || 0;
    const mobiliario = stats.totalMobiliario || 0;
    const equipos = stats.totalEquipos || 0;
    const archivos = stats.totalArchivos || 0;

    // Actualizar resumen superior
    const cards = document.querySelectorAll('.resumen .card-mini h2');
    if (cards.length >= 4) {
        cards[0].textContent = total;
        cards[1].textContent = mobiliario;
        cards[2].textContent = equipos;
        cards[3].textContent = archivos;
    }
}

function mostrarTablaPorDepartamento(estadisticas) {
    const tabla = document.getElementById("tablaReportes");
    if (!tabla) return;
    tabla.innerHTML = "";

    let totalActivos = 0;
    let totalActivo = 0;
    let totalMantenimiento = 0;
    let totalDefectuoso = 0;
    let totalExtraviado = 0;

    estadisticas.forEach(est => {
        tabla.innerHTML += `
            <tr>
                <td>${est.nombreDepartamento}</td>
                <td>${est.totalActivos}</td>
                <td><span class="status green">${est.activos}</span></td>
                <td><span class="status yellow">${est.mantenimiento}</span></td>
                <td><span class="status red">${est.defectuoso}</span></td>
                <td><span class="status blue">${est.extraviado}</span></td>
            </tr>
        `;

        totalActivos += est.totalActivos;
        totalActivo += est.activos;
        totalMantenimiento += est.mantenimiento;
        totalDefectuoso += est.defectuoso;
        totalExtraviado += est.extraviado;
    });

    // Actualizar totales
    const totalActivosEl = document.getElementById("totalActivos");
    if (totalActivosEl) totalActivosEl.textContent = totalActivos;

    const totalActivoEl = document.getElementById("totalActivo");
    if (totalActivoEl) totalActivoEl.textContent = totalActivo;

    const totalMantenimientoEl = document.getElementById("totalMantenimiento");
    if (totalMantenimientoEl) totalMantenimientoEl.textContent = totalMantenimiento;

    const totalDefectuosoEl = document.getElementById("totalDefectuoso");
    if (totalDefectuosoEl) totalDefectuosoEl.textContent = totalDefectuoso;

    const totalExtraviadoEl = document.getElementById("totalExtraviado");
    if (totalExtraviadoEl) totalExtraviadoEl.textContent = totalExtraviado;
}

function mostrarDistribucionPorEstado(estadisticas) {
    let totalActivo = 0;
    let totalMantenimiento = 0;
    let totalDefectuoso = 0;
    let totalExtraviado = 0;

    estadisticas.forEach(est => {
        totalActivo += est.activos;
        totalMantenimiento += est.mantenimiento;
        totalDefectuoso += est.defectuoso;
        totalExtraviado += est.extraviado;
    });

    // Actualizar distribución por estado
    const estadoActivoEl = document.getElementById("estadoActivo");
    if (estadoActivoEl) estadoActivoEl.textContent = totalActivo;

    const estadoMantenimientoEl = document.getElementById("estadoMantenimiento");
    if (estadoMantenimientoEl) estadoMantenimientoEl.textContent = totalMantenimiento;

    const estadoDefectuosoEl = document.getElementById("estadoDefectuoso");
    if (estadoDefectuosoEl) estadoDefectuosoEl.textContent = totalDefectuoso;

    const estadoExtraviadoEl = document.getElementById("estadoExtraviado");
    if (estadoExtraviadoEl) estadoExtraviadoEl.textContent = totalExtraviado;
}

// ---------- Manejador del botón exportar ----------
function registrarBotonExportarReportes() {
    const btnExportar = document.querySelector(".btn_exportar");
    if (btnExportar) {
        btnExportar.addEventListener("click", function() {
            try {
                const tipoReporte = document.getElementById("tipoReporte")?.value;
                const departamento = document.getElementById("departamento")?.value;
                const tipoActivo = document.getElementById("tipoActivo")?.value;
                const estado = document.getElementById("estado")?.value;

                const filtroDto = {
                    tipo_reporte: tipoReporte || "Activos"
                };

                // Solo agregar departamento_id si no está vacío
                if (departamento) {
                    const deptId = parseInt(departamento, 10);
                    if (!isNaN(deptId) && deptId > 0) {
                        filtroDto.departamento_id = deptId;
                    }
                }

                // Agregar tipo_activo si no está vacío
                if (tipoActivo) {
                    filtroDto.tipo_activo = tipoActivo;
                }

                // Agregar estado si no está vacío
                if (estado) {
                    filtroDto.estado = estado;
                }

                mostrarSpinner?.();
                descargarReporte(filtroDto).then(() => {
                    ocultarSpinner?.();
                    console.log("Descarga completada");
                }).catch(err => {
                    ocultarSpinner?.();
                    mostrarError("Error al exportar reporte: " + err.message);
                });
            } catch (err) {
                ocultarSpinner?.();
                mostrarError("Error al exportar reporte: " + err.message);
            }
        });
    }
}

// Ejecutar cuando el DOM esté listo o inmediatamente si ya está listo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', async () => {
        await cargarDepartamentos();
        registrarBotonExportarReportes();
        try {
            await cargarReportes();
        } catch (err) {
            console.error("Error en cargarReportes durante DOMContentLoaded:", err);
        }
    });
} else {
    // DOM ya está listo
    cargarDepartamentos().catch(err => console.error("Error en cargarDepartamentos:", err));
    registrarBotonExportarReportes();
    cargarReportes().catch(err => console.error("Error en cargarReportes:", err));
}