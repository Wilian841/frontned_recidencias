// =========================================
// Movimientos.js - Conectado a InventarioAPI
// =========================================

let listaMovimientos = [];
let listaActivos = [];
let listaDepartamentos = [];
let listaEstados = [];
let stockMaximo = 0;

// ---------- Cargar datos ----------
async function cargarMovimientos() {
    try {
        const query = document.getElementById("buscar")?.value || "";
        const tipo = document.getElementById("filtro")?.value || "";
        listaMovimientos = await listarMovimientos(query, tipo);
        mostrarMovimientos();
    } catch (err) {
        mostrarError("Error al cargar movimientos: " + err.message);
    }
}

async function cargarActivosDisponibles() {
    if (listaActivos.length) {
        return;
    }

    try {
        listaActivos = await listarArticulos();
    } catch (err) {
        mostrarError("Error al cargar activos: " + err.message);
    }
}

async function cargarDepartamentos() {
    if (listaDepartamentos.length) {
        return;
    }

    try {
        listaDepartamentos = await listarDepartamentos();
    } catch (err) {
        mostrarError("Error al cargar departamentos: " + err.message);
    }
}

async function cargarEstados() {
    if (listaEstados.length) {
        return;
    }

    try {
        listaEstados = await listarEstadosArticulo();
    } catch (err) {
        mostrarError("Error al cargar estados: " + err.message);
    }
}

// ---------- UI ----------
function getClaseTipo(tipo) {
    if (tipo === "Alta") return "alta";
    if (tipo === "Baja") return "baja";
    if (tipo === "Reasignación" || tipo === "Reasignacion") return "reasignacion";
    if (tipo === "Cambio de estado") return "estado";
    return "";
}

function getClaseEstado(estado) {
    if (estado === "Completado") return "green";
    if (estado === "En proceso") return "blue";
    if (estado === "Cancelado") return "red";
    return "yellow";
}

function mostrarMovimientos() {
    const tabla = document.getElementById("tablaMovimientos");
    tabla.innerHTML = "";

    if (!listaMovimientos || listaMovimientos.length === 0) {
        tabla.innerHTML = '<tr><td colspan="11">No hay movimientos registrados.</td></tr>';
        document.getElementById("contador").innerText = "Mostrando 0 movimientos";
        return;
    }

    listaMovimientos.forEach(m => {
        const clase = getClaseTipo(m.tipo_movimiento);
        const estadoClass = getClaseEstado(m.estado_movimiento);
        const fecha = formatearFecha(m.fecha_movimiento);
        const motivo = m.observaciones || "-";
        const stock = m.stock_resultante != null ? m.stock_resultante : "-";
        const estadoActivo = m.estado_activo || "-";

        tabla.innerHTML += `
        <tr>
            <td>${m.numero_inventario}</td>
            <td>${fecha}</td>
            <td>${m.nombre_articulo}</td>
            <td><span class="badge ${clase}">${m.tipo_movimiento}</span></td>
            <td>${m.cantidad}</td>
            <td>${stock}</td>
            <td>${m.nombre_usuario}</td>
            <td>${motivo}</td>
            <td><span class="status ${estadoClass}">${m.estado_movimiento}</span></td>
            <td>${estadoActivo}</td>
            <td class="acciones"><i class="fa fa-eye"></i></td>
        </tr>`;
    });

    document.getElementById("contador").innerText = "Mostrando " + listaMovimientos.length + " movimientos";
}

// ---------- Modal Nuevo ----------
async function abrirModal() {
    await cargarActivosDisponibles();
    await cargarDepartamentos();
    await cargarEstados();
    clearNuevoMovimientoForm();
    llenarSelectActivos();
    llenarSelectDepartamentosDestino();
    llenarSelectEstadosDestino();
    document.getElementById("modalNuevoMovimiento").style.display = "flex";
}

function cerrarModalNuevo() {
    document.getElementById("modalNuevoMovimiento").style.display = "none";
}

function clearNuevoMovimientoForm() {
    const user = getUser();
    document.getElementById("nuevoActivo").value = "";
    document.getElementById("nuevoTipo").value = "";
    document.getElementById("nuevoDepartamentoDestino").value = "";
    document.getElementById("nuevoEstadoDestino").value = "";
    document.getElementById("nuevoUsuario").value = user ? user.nombre : "";
    document.getElementById("nuevaCantidad").value = 1;
    document.getElementById("nuevasObservaciones").value = "";
    document.getElementById("stockDisponible").innerText = "";
    stockMaximo = 0;

    // Ocultar campos condicionales
    document.getElementById("grupoDepartamentoDestino").style.display = "none";
    document.getElementById("grupoEstadoDestino").style.display = "none";
}

function llenarSelectActivos() {
    const select = document.getElementById("nuevoActivo");
    select.innerHTML = '<option value="">Selecciona un activo</option>';
    if (!listaActivos || listaActivos.length === 0) return;

    const user = getUser();
    const departamentoUsuarioNombre = user ? user.departamentoNombre : null;

    const activosFiltrados = departamentoUsuarioNombre ? listaActivos.filter(a => a.departamento === departamentoUsuarioNombre) : listaActivos;

    // Filtrar activos que no estén dados de baja
    const activosNoDadosDeBaja = activosFiltrados.filter(a =>
        a.estado !== "Dado de baja" &&
        a.estado !== "Dado de Baja" &&
        a.estado !== "DadoDeBaja"
    );

    activosNoDadosDeBaja.forEach(a => {
        const numInv = a.numero_inventario || ("INV-" + String(a.articulo_id).padStart(6, "0"));
        select.innerHTML += `<option value="${a.articulo_id}">${numInv} - ${a.nombre}</option>`;
    });
}

function llenarSelectDepartamentosDestino() {
    const select = document.getElementById("nuevoDepartamentoDestino");
    select.innerHTML = '<option value="">Selecciona un departamento</option>';
    if (!listaDepartamentos || listaDepartamentos.length === 0) return;

    listaDepartamentos.forEach(d => {
        select.innerHTML += `<option value="${d.departamento_id}">${d.nombre}</option>`;
    });
}

function llenarSelectEstadosDestino() {
    const select = document.getElementById("nuevoEstadoDestino");
    select.innerHTML = '<option value="">Selecciona un estado</option>';
    if (!listaEstados || listaEstados.length === 0) return;

    // Filtrar estados válidos para cambio: Activo, Defectuoso, Extraviado, Mantenimiento (sin Dado de baja)
    const estadosValidos = ["Activo", "Defectuoso", "Extraviado", "Mantenimiento"];
    const estadosFiltrados = listaEstados.filter(e => estadosValidos.includes(e.nombre));

    estadosFiltrados.forEach(e => {
        select.innerHTML += `<option value="${e.estado_articulo_id}">${e.nombre}</option>`;
    });
}

function actualizarStockMaximo() {
    const articuloId = parseInt(document.getElementById("nuevoActivo").value, 10);
    if (!articuloId) {
        stockMaximo = 0;
        document.getElementById("stockDisponible").innerText = "";
        return;
    }

    const activo = listaActivos.find(a => a.articulo_id === articuloId);
    if (activo) {
        stockMaximo = activo.cantidad || 0;
        document.getElementById("stockDisponible").innerText = `Stock disponible: ${stockMaximo}`;
    }
}

function cerrarTodosLosModales() {
    cerrarModalNuevo();
}

async function guardarNuevoMovimiento() {
    const articulo_id = parseInt(document.getElementById("nuevoActivo").value, 10);
    const tipo_movimiento = document.getElementById("nuevoTipo").value;
    const cantidad = parseInt(document.getElementById("nuevaCantidad").value, 10);
    const observaciones = document.getElementById("nuevasObservaciones").value.trim();
    const departamento_destino = document.getElementById("nuevoDepartamentoDestino").value ? parseInt(document.getElementById("nuevoDepartamentoDestino").value, 10) : null;
    const estado_destino = document.getElementById("nuevoEstadoDestino").value ? parseInt(document.getElementById("nuevoEstadoDestino").value, 10) : null;

    if (!articulo_id || !tipo_movimiento || !cantidad || cantidad < 1) {
        alert("Por favor completa todos los campos obligatorios.");
        return;
    }

    if (cantidad > stockMaximo) {
        alert(`La cantidad no puede exceder el stock disponible (${stockMaximo}).`);
        return;
    }

    // Validaciones según tipo de movimiento
    if (tipo_movimiento === "Reasignación" && !departamento_destino) {
        alert("Para una reasignación debes seleccionar un departamento de destino.");
        return;
    }

    if (tipo_movimiento === "Cambio de estado" && !estado_destino) {
        alert("Para un cambio de estado debes seleccionar el nuevo estado.");
        return;
    }

    const stock_resultante = stockMaximo - cantidad;

    try {
        await crearMovimiento({
            articulo_id,
            tipo_movimiento,
            cantidad,
            observaciones,
            stock_resultante,
            estado_movimiento: "Completado",
            departamento_destino,
            estado_destino
        });
        await cargarMovimientos();
        cerrarModalNuevo();
    } catch (err) {
        mostrarError("Error al crear movimiento: " + err.message);
    }
}

// ---------- Eventos ----------
document.addEventListener('DOMContentLoaded', function() {
    const filtro = document.getElementById("filtro");
    if (filtro) {
        filtro.addEventListener('change', cargarMovimientos);
    }

    const buscar = document.getElementById("buscar");
    if (buscar) {
        buscar.addEventListener('input', debounce(cargarMovimientos));
    }

    // Evento para cambio de tipo de movimiento
    const tipoSelect = document.getElementById("nuevoTipo");
    if (tipoSelect) {
        tipoSelect.addEventListener('change', function() {
            const tipo = this.value;
            const grupoDepartamento = document.getElementById("grupoDepartamentoDestino");
            const grupoEstado = document.getElementById("grupoEstadoDestino");

            // Ocultar ambos primero
            grupoDepartamento.style.display = "none";
            grupoEstado.style.display = "none";

            // Mostrar según el tipo
            if (tipo === "Reasignación") {
                grupoDepartamento.style.display = "block";
            } else if (tipo === "Cambio de estado") {
                grupoEstado.style.display = "block";
            }
        });
    }

    // Evento para cambio de activo
    const activoSelect = document.getElementById("nuevoActivo");
    if (activoSelect) {
        activoSelect.addEventListener('change', actualizarStockMaximo);
    }

    // Evento para input manual de cantidad
    const cantidadInput = document.getElementById("nuevaCantidad");
    if (cantidadInput) {
        cantidadInput.addEventListener('input', function() {
            let valor = parseInt(this.value, 10);
            if (valor > stockMaximo) {
                this.value = stockMaximo;
            }
            if (valor < 1) {
                this.value = 1;
            }
        });
    }

    cerrarTodosLosModales();
    cargarMovimientos();
});