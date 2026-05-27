// =========================================
// Activos.js - Conectado a InventarioAPI
// =========================================

let listaArticulos = [];
let articuloEnEdicion = null;
let articuloAEliminar = null;

let catalogoCategorias = [];
let catalogoEstados = [];
let catalogoUbicaciones = [];

// ---------- Validación de permisos ----------
function puedeCrearActivos() {
    const rolId = getRolId();
    // RolId 2 = AdministradorNivel1, RolId 3 = AdministradorNivel2
    return rolId === 2 || rolId === 3;
}

function soloLectura() {
    const rolId = getRolId();
    // RolId 1 = Consulta (solo lectura)
    return rolId === 1;
}

// ---------- Cargar catálogos ----------
async function cargarCatalogos() {
    if (catalogoCategorias.length && catalogoEstados.length && catalogoUbicaciones.length) {
        return;
    }

    try {
        const [cat, est, ubi] = await Promise.all([
            listarCategorias(),
            listarEstadosArticulo(),
            listarUbicaciones()
        ]);
        catalogoCategorias = cat || [];
        catalogoEstados = est || [];
        catalogoUbicaciones = ubi || [];
    } catch (err) {
        mostrarError("Error al cargar catálogos: " + err.message);
    }
}

function llenarSelect(idSelect, items, valueField, textField, selectedValue = "") {
    const sel = document.getElementById(idSelect);
    if (!sel) return;
    
    // Para el select de Estado en nuevo activo, dejar opción vacía
    if (idSelect === "nuevoEstado") {
        sel.innerHTML = '<option value="">Sin seleccionar (Disponible por defecto)</option>';
    } else {
        sel.innerHTML = '<option value="">Selecciona una opción</option>';
    }
    
    items.forEach(item => {
        const val = item[valueField];
        const txt = item[textField];
        const selected = String(val) === String(selectedValue) ? " selected" : "";
        sel.innerHTML += `<option value="${val}"${selected}>${txt}</option>`;
    });
}

// ---------- CRUD ----------
async function cargarArticulos() {
    try {
        const query = document.getElementById("buscar")?.value || "";
        listaArticulos = await listarArticulos(query);
        mostrarActivos();
    } catch (err) {
        mostrarError("Error al cargar activos: " + err.message);
    }
}

function getClaseCategoria(nombre) {
    if (nombre.toLowerCase().includes("equipo")) return "equipo";
    if (nombre.toLowerCase().includes("mobiliario")) return "mobiliario";
    if (nombre.toLowerCase().includes("archivo")) return "archivo";
    return "";
}

function getClaseEstado(nombre) {
    if (nombre.toLowerCase().includes("operando") || nombre.toLowerCase().includes("uso")) return "operando";
    if (nombre.toLowerCase().includes("disponible")) return "disponible";
    if (nombre.toLowerCase().includes("mantenimiento")) return "mantenimiento";
    if (nombre.toLowerCase().includes("dañado")) return "danado";
    return "";
}

function mostrarActivos() {
    const tabla = document.getElementById("tablaActivos");
    if (!tabla) return;  // Prevent crash if element missing
    
    tabla.innerHTML = "";

    if (!listaArticulos || listaArticulos.length === 0) {
        tabla.innerHTML = '<tr><td colspan="8">No hay activos registrados.</td></tr>';
        const contador = document.getElementById("contador");
        if (contador) contador.innerText = "Mostrando 0 activos";
        return;
    }

    const puedoEditar = puedeCrearActivos(); // Solo admin nivel 1 y 2 pueden editar

    listaArticulos.forEach(a => {
        const tipoClase = getClaseCategoria(a.categoria || "");
        const estadoClase = getClaseEstado(a.estado || "");
        const numInv = a.numero_inventario || ("INV-" + String(a.articulo_id).padStart(6, "0"));

        let accionesHtml = "";
        if (puedoEditar) {
            accionesHtml = `
                <button class="btn-accion edit" onclick="abrirModalEditar(${a.articulo_id})" title="Editar">
                    <i class="fa fa-pen"></i>
                </button>
                <button class="btn-accion delete" onclick="abrirModalEliminar(${a.articulo_id}, '${a.nombre.replace(/'/g, "\\'")}')" title="Eliminar">
                    <i class="fa fa-trash"></i>
                </button>`;
        }

        tabla.innerHTML += `
        <tr>
            <td>${numInv}</td>
            <td>${a.nombre}</td>
            <td><span class="badge ${tipoClase}">${a.categoria}</span></td>
            <td><span class="badge ${estadoClase}">${a.estado}</span></td>
            <td>${a.departamento}</td>
            <td>${a.ubicacion}</td>
            <td>${a.cantidad || 1}</td>
            <td class="acciones">
                ${accionesHtml}
            </td>
        </tr>`;
    });

    const contador = document.getElementById("contador");
    if (contador) contador.innerText = "Mostrando " + listaArticulos.length + " activos";
}

// ---------- Modal Nuevo ----------
async function abrirModal() {
    // Validar permisos
    if (!puedeCrearActivos()) {
        mostrarError("No tienes permisos para crear nuevos activos. Solo administradores pueden realizar esta acción.");
        return;
    }

    await cargarCatalogos();
    llenarSelect("nuevoCategoria", catalogoCategorias, "categoria_id", "nombre");
    llenarSelect("nuevoUbicacion", catalogoUbicaciones, "ubicacion_id", "nombre");
    clearNuevoActivoForm();
    document.getElementById("modalNuevoActivo").style.display = "block";
}

function cerrarModalNuevo() {
    document.getElementById("modalNuevoActivo").style.display = "none";
}

function clearNuevoActivoForm() {
    document.getElementById("nuevoNombre").value = "";
    document.getElementById("nuevoDescripcion").value = "";
    document.getElementById("nuevoNumeroSerie").value = "";
    document.getElementById("nuevoCategoria").value = "";
    document.getElementById("nuevoUbicacion").value = "";
}

async function guardarNuevoActivo() {
    const nombre = document.getElementById("nuevoNombre").value.trim();
    const descripcion = document.getElementById("nuevoDescripcion").value.trim();
    const numero_serie = document.getElementById("nuevoNumeroSerie").value.trim();
    const cantidad = parseInt(document.getElementById("nuevoCantidad").value, 10);
    const categoria_id = parseInt(document.getElementById("nuevoCategoria").value, 10);
    const ubicacion_id = parseInt(document.getElementById("nuevoUbicacion").value, 10);

    if (!nombre || !categoria_id || !ubicacion_id || cantidad < 1) {
        alert("Por favor completa los campos obligatorios: Nombre, Categoría, Ubicación y Cantidad (mínimo 1).");
        return;
    }

    try {
        // Estado por defecto: Activo
        const datosActivo = {
            nombre,
            descripcion,
            numero_serie,
            cantidad,
            categoria_id,
            ubicacion_id
        };

        await crearArticulo(datosActivo);
        await cargarArticulos();
        cerrarModalNuevo();
    } catch (err) {
        mostrarError("Error al crear activo: " + err.message);
    }
}

// ---------- Modal Editar disponible para admin nivel 1 y 2 ----------
async function abrirModalEditar(articuloId) {
    await cargarCatalogos();
    articuloEnEdicion = listaArticulos.find(a => a.articulo_id === articuloId);
    if (!articuloEnEdicion) return;

    // Necesitamos obtener los IDs numéricos de los catálogos a partir de los nombres
    const cat = catalogoCategorias.find(c => c.nombre === articuloEnEdicion.categoria);

    llenarSelect("editCategoria", catalogoCategorias, "categoria_id", "nombre", cat ? cat.categoria_id : "");

    document.getElementById("editNombre").value = articuloEnEdicion.nombre;
    document.getElementById("editDescripcion").value = articuloEnEdicion.descripcion || "";
    document.getElementById("editNumeroSerie").value = articuloEnEdicion.numero_serie || "";

    document.getElementById("modalEditar").style.display = "block";
}

function cerrarModalEditar() {
    document.getElementById("modalEditar").style.display = "none";
    articuloEnEdicion = null;
}

async function guardarCambios() {
    if (!articuloEnEdicion) return;

    const nombre = document.getElementById("editNombre").value.trim();
    const descripcion = document.getElementById("editDescripcion").value.trim();
    const numero_serie = document.getElementById("editNumeroSerie").value.trim();
    const categoria_id = parseInt(document.getElementById("editCategoria").value, 10);

    if (!nombre || !categoria_id) {
        alert("Por favor completa todos los campos obligatorios.");
        return;
    }

    try {
        await actualizarArticulo(articuloEnEdicion.articulo_id, { nombre, descripcion, numero_serie, categoria_id });
        await cargarArticulos();
        cerrarModalEditar();
    } catch (err) {
        mostrarError("Error al actualizar activo: " + err.message);
    }
}

// ---------- Modal Eliminar disponible para admin nivel 1 y 2----------
function abrirModalEliminar(articuloId, nombre) {
    articuloAEliminar = articuloId;
    document.getElementById("nombreActivoEliminar").textContent = nombre;
    document.getElementById("modalEliminar").style.display = "block";
}

function cerrarModalEliminar() {
    document.getElementById("modalEliminar").style.display = "none";
    articuloAEliminar = null;
}

async function confirmarEliminar() {
    if (!articuloAEliminar) return;
    try {
        await eliminarArticulo(articuloAEliminar);
        await cargarArticulos();
        cerrarModalEliminar();
    } catch (err) {
        mostrarError("Error al eliminar activo: " + err.message);
    }
}

function cerrarTodosLosModales() {
    cerrarModalNuevo();
    cerrarModalEditar();
    cerrarModalEliminar();
}

// ---------- Eventos ----------
window.onclick = function(event) {
    if (event.target == document.getElementById("modalNuevoActivo")) cerrarModalNuevo();
    if (event.target == document.getElementById("modalEditar")) cerrarModalEditar();
    if (event.target == document.getElementById("modalEliminar")) cerrarModalEliminar();
};

document.addEventListener("DOMContentLoaded", async function() {
    // Controlar visibilidad de botones según permisos
    const btnNuevo = document.querySelector(".btn_nuevo");
    if (btnNuevo) {
        if (!puedeCrearActivos()) {
            btnNuevo.style.display = "none";
        }
    }

    // El botón Exportar siempre está disponible (para consultar, admin nivel 1 y 2)
    // pero validaremos permisos en el backend

    const formEditar = document.getElementById("formEditar");
    if (formEditar) {
        formEditar.addEventListener("submit", function(e) {
            e.preventDefault();
            guardarCambios();
        });
    }

    const formNuevo = document.getElementById("formNuevoActivo");
    if (formNuevo) {
        formNuevo.addEventListener("submit", function(e) {
            e.preventDefault();
            guardarNuevoActivo();
        });
    }

    const inputBuscar = document.getElementById("buscar");
    if (inputBuscar) {
        inputBuscar.addEventListener("input", debounce(cargarArticulos));
    }

    cerrarTodosLosModales();
    try {
        await cargarArticulos();
    } catch (err) {
        console.error("Error en cargarArticulos durante DOMContentLoaded:", err);
    }
});

// Manejador del botón exportar - Registrar en cualquier momento
function registrarBotonExportar() {
    const btnExportar = document.querySelector(".btn_exportar");
    if (btnExportar) {
        btnExportar.addEventListener("click", function() {
            const filtroDto = {
                tipo_reporte: "Activos"
            };
            
            try {
                if (typeof descargarReporte === 'undefined') {
                    mostrarError("Error: función descargarReporte no encontrada");
                    return;
                }
                
                descargarReporte(filtroDto).then(() => {
                    console.log("Descarga completada");
                }).catch(err => {
                    mostrarError("Error al exportar reporte: " + err.message);
                });
            } catch (err) {
                mostrarError("Error al exportar reporte: " + err.message);
            }
        });
    }
}

// Ejecutar cuando el DOM esté listo o inmediatamente si ya está listo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', registrarBotonExportar);
} else {
    registrarBotonExportar();
}