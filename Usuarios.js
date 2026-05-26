// =========================================
// Usuarios.js - Conectado a InventarioAPI
// =========================================

let listaUsuarios = [];
let usuarioEnEdicion = null;
let usuarioAEliminarId = null;

let catalogoRoles = [];
let catalogoDepartamentos = [];

// ---------- Helpers de catálogos ----------
async function cargarCatalogosUsuarios() {
    try {
        const [roles, deptos] = await Promise.all([
            obtenerRolesDisponibles(),
            listarDepartamentos()
        ]);
        catalogoRoles = roles || [];
        catalogoDepartamentos = deptos || [];
    } catch (err) {
        mostrarError("Error al cargar catálogos: " + err.message);
    }
}

function llenarSelectUsuarios(idSelect, items, valueField, textField, selectedValue = "") {
    const sel = document.getElementById(idSelect);
    if (!sel) return;
    sel.innerHTML = '<option value="">Selecciona una opción</option>';
    items.forEach(item => {
        const val = item[valueField];
        const txt = item[textField];
        const selected = String(val) === String(selectedValue) ? " selected" : "";
        sel.innerHTML += `<option value="${val}"${selected}>${txt}</option>`;
    });
}

// ---------- CRUD ----------
async function cargarUsuarios() {
    try {
        listaUsuarios = await listarUsuarios();
        mostrarUsuarios();
    } catch (err) {
        mostrarError("Error al cargar usuarios: " + err.message);
    }
}

function mostrarUsuarios() {
    const tabla = document.getElementById("tablaUsuarios");
    tabla.innerHTML = "";

    if (!listaUsuarios || listaUsuarios.length === 0) {
        tabla.innerHTML = '<tr><td colspan="6">No hay usuarios registrados.</td></tr>';
        document.getElementById("contador").innerText = "Mostrando 0 usuarios";
        return;
    }

    const miRolId = getRolId();

    listaUsuarios.forEach(u => {
        const clase = u.activo ? "activo" : "inactivo";
        const estadoTexto = u.activo ? "Activo" : "Inactivo";

        // Ocultar botones según permisos
        let botones = '';
        const puedeEditar = miRolId === 3 || (miRolId === 2 && u.rolId === 1) || (u.usuarioId === getUserId());
        const puedeEliminar = miRolId === 3;

        if (puedeEditar) {
            botones += `<button class="btn-accion edit" onclick="abrirModalEditar(${u.usuarioId})" title="Editar"><i class="fa fa-pen"></i></button>`;
        }
        if (puedeEliminar) {
            botones += `<button class="btn-accion delete" onclick="abrirModalEliminar(${u.usuarioId}, '${u.nombre.replace(/'/g, "\\'")}')" title="Eliminar"><i class="fa fa-trash"></i></button>`;
        }

        tabla.innerHTML += `
        <tr>
            <td>${u.nombre}</td>
            <td>${u.correo}</td>
            <td>${u.rolNombre}</td>
            <td>${u.departamentoNombre}</td>
            <td><span class="badge ${clase}">${estadoTexto}</span></td>
            <td class="acciones">${botones}</td>
        </tr>`;
    });

    document.getElementById("contador").innerText = "Mostrando " + listaUsuarios.length + " usuarios";
}

// ---------- Modal Nuevo ----------
async function abrirModal() {
    await cargarCatalogosUsuarios();
    llenarSelectUsuarios("nuevoRol", catalogoRoles, "rolId", "nombre");
    llenarSelectUsuarios("nuevoDepartamento", catalogoDepartamentos, "departamento_id", "nombre");
    clearNuevoUsuarioForm();
    document.getElementById("modalNuevoUsuario").style.display = "block";
}

function cerrarModalNuevo() {
    document.getElementById("modalNuevoUsuario").style.display = "none";
}

function clearNuevoUsuarioForm() {
    document.getElementById("nuevoNombre").value = "";
    document.getElementById("nuevoEmail").value = "";
    document.getElementById("nuevoPassword").value = "";
    document.getElementById("nuevoConfirmPassword").value = "";
    document.getElementById("nuevoRol").value = "";
    document.getElementById("nuevoDepartamento").value = "";
}

async function guardarNuevoUsuario() {
    const nombre = document.getElementById("nuevoNombre").value.trim();
    const correo = document.getElementById("nuevoEmail").value.trim();
    const contraseña = document.getElementById("nuevoPassword").value;
    const confirmarContraseña = document.getElementById("nuevoConfirmPassword").value;
    const rolId = parseInt(document.getElementById("nuevoRol").value, 10);
    const departamentoId = parseInt(document.getElementById("nuevoDepartamento").value, 10);

    if (!nombre || !correo || !contraseña || !confirmarContraseña || !rolId || !departamentoId) {
        alert("Por favor completa todos los campos.");
        return;
    }

    if (contraseña !== confirmarContraseña) {
        alert("Las contraseñas no coinciden.");
        return;
    }

    try {
        await registrarUsuario({ Nombre: nombre, Correo: correo, Contraseña: contraseña, ConfirmarContraseña: confirmarContraseña, RolId: rolId, DepartamentoId: departamentoId });
        await cargarUsuarios();
        cerrarModalNuevo();
    } catch (err) {
        mostrarError("Error al registrar usuario: " + err.message);
    }
}

// ---------- Modal Editar ----------
async function abrirModalEditar(usuarioId) {
    await cargarCatalogosUsuarios();
    usuarioEnEdicion = listaUsuarios.find(u => u.usuarioId === usuarioId);
    if (!usuarioEnEdicion) return;

    llenarSelectUsuarios("editRol", catalogoRoles, "rolId", "nombre", usuarioEnEdicion.rolId);
    llenarSelectUsuarios("editDepartamento", catalogoDepartamentos, "departamento_id", "nombre", usuarioEnEdicion.departamentoId);

    document.getElementById("editNombre").value = usuarioEnEdicion.nombre;
    document.getElementById("editEmail").value = usuarioEnEdicion.correo;
    document.getElementById("editEstado").value = usuarioEnEdicion.activo ? "Activo" : "Inactivo";

    document.getElementById("modalEditar").style.display = "block";
}

function cerrarModalEditar() {
    document.getElementById("modalEditar").style.display = "none";
    usuarioEnEdicion = null;
}

async function guardarCambios() {
    if (!usuarioEnEdicion) return;

    const nombre = document.getElementById("editNombre").value.trim();
    const correo = document.getElementById("editEmail").value.trim();
    const rolId = parseInt(document.getElementById("editRol").value, 10);
    const departamentoId = parseInt(document.getElementById("editDepartamento").value, 10);
    const activo = document.getElementById("editEstado").value === "Activo";

    if (!nombre || !correo || !rolId || !departamentoId) {
        alert("Por favor completa todos los campos obligatorios.");
        return;
    }

    try {
        await editarUsuario(usuarioEnEdicion.usuarioId, { Nombre: nombre, Correo: correo, RolId: rolId, DepartamentoId: departamentoId, Activo: activo });
        await cargarUsuarios();
        cerrarModalEditar();
    } catch (err) {
        mostrarError("Error al editar usuario: " + err.message);
    }
}

// ---------- Modal Eliminar ----------
function abrirModalEliminar(usuarioId, nombre) {
    usuarioAEliminarId = usuarioId;
    document.getElementById("nombreUsuarioEliminar").textContent = nombre;
    document.getElementById("modalEliminar").style.display = "block";
}

function cerrarModalEliminar() {
    document.getElementById("modalEliminar").style.display = "none";
    usuarioAEliminarId = null;
}

async function confirmarEliminar() {
    if (!usuarioAEliminarId) return;
    try {
        await eliminarUsuario(usuarioAEliminarId);
        await cargarUsuarios();
        cerrarModalEliminar();
    } catch (err) {
        mostrarError("Error al eliminar usuario: " + err.message);
    }
}

function cerrarTodosLosModales() {
    cerrarModalNuevo();
    cerrarModalEditar();
    cerrarModalEliminar();
}

// ---------- Eventos ----------
window.onclick = function(event) {
    if (event.target == document.getElementById("modalNuevoUsuario")) cerrarModalNuevo();
    if (event.target == document.getElementById("modalEditar")) cerrarModalEditar();
    if (event.target == document.getElementById("modalEliminar")) cerrarModalEliminar();
};

document.addEventListener("DOMContentLoaded", function() {
    let formEditar = document.getElementById("formEditar");
    if (formEditar) {
        formEditar.addEventListener("submit", function(e) {
            e.preventDefault();
            guardarCambios();
        });
    }

    let formNuevo = document.getElementById("formNuevoUsuario");
    if (formNuevo) {
        formNuevo.addEventListener("submit", function(e) {
            e.preventDefault();
            guardarNuevoUsuario();
        });
    }

    cerrarTodosLosModales();
    cargarUsuarios();
});