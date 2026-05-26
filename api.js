// =========================================
// api.js - Módulo central de comunicación con InventarioAPI
// =========================================

const API_BASE = "http://localhost:5223/api";

const TOKEN_KEY = "inv_token";
const USER_KEY = "inv_user";

// ---------- Token helpers ----------
function saveToken(token) {
    localStorage.setItem(TOKEN_KEY, token);
}
function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}
function clearToken() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
}
function isLoggedIn() {
    return !!getToken();
}

// ---------- User helpers ----------
function saveUser(user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
}
function getUser() {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
        return JSON.parse(raw);
    } catch {
        clearToken();
        return null;
    }
}
function getUserName() {
    const u = getUser();
    return u ? u.nombre : "";
}
function getUserId() {
    const u = getUser();
    return u ? u.usuarioId : null;
}
function getRolId() {
    const u = getUser();
    return u ? u.rolId : null;
}
function getDepartamentoId() {
    const u = getUser();
    return u ? u.departamentoId : null;
}
function getDepartamentoNombre() {
    const u = getUser();
    return u ? u.departamentoNombre : "";
}

// ---------- Request core ----------
async function request(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {})
    };

    const token = getToken();
    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    const config = {
        ...options,
        headers
    };

    try {
        const response = await fetch(url, config);

        if (response.status === 401) {
            clearToken();
            window.location.href = "Login.html";
            throw new Error("Sesión expirada. Por favor inicia sesión de nuevo.");
        }

        if (response.status === 403) {
            throw new Error("No tienes permisos para realizar esta acción.");
        }

        // Para 204 No Content
        if (response.status === 204) {
            return { ok: true, status: 204 };
        }

        const data = await response.json().catch(() => null);

        if (!response.ok) {
            const msg = data?.mensaje || data?.Mensaje || `Error HTTP ${response.status}`;
            throw new Error(msg);
        }

        return data;
    } catch (err) {
        if (err.message.includes("Failed to fetch") || err.message.includes("NetworkError")) {
            throw new Error("No se pudo conectar con el servidor. Verifica que la API esté corriendo.");
        }
        throw err;
    }
}

// ---------- HTTP shortcuts ----------
function get(endpoint) {
    return request(endpoint, { method: "GET" });
}
function post(endpoint, body) {
    return request(endpoint, { method: "POST", body: JSON.stringify(body) });
}
function put(endpoint, body) {
    return request(endpoint, { method: "PUT", body: JSON.stringify(body) });
}
function del(endpoint) {
    return request(endpoint, { method: "DELETE" });
}

function buildApiUrl(endpoint, params = {}) {
    const query = Object.entries(params)
        .filter(([, value]) => value !== undefined && value !== null && value !== "")
        .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
        .join("&");
    return `${API_BASE}${endpoint}${query ? "?" + query : ""}`;
}

// ---------- Auth endpoints ----------
function login(correo, contraseña) {
    return post("/usuarios/login", { correo: correo, contraseña: contraseña });
}
function logout() {
    clearToken();
    window.location.href = "Login.html";
}
function obtenerPerfil() {
    return get("/usuarios/perfil/me");
}

// ---------- Artículos endpoints ----------
function listarArticulos(query = "") {
    return get(`/articulos/buscar?query=${encodeURIComponent(query)}`);
}
function obtenerArticulo(id) {
    return get(`/articulos/${id}`);
}
function crearArticulo(dto) {
    return post("/articulos", dto);
}
function actualizarArticulo(id, dto) {
    return put(`/articulos/${id}`, dto);
}
function eliminarArticulo(id) {
    return del(`/articulos/${id}`);
}

// ---------- Catálogos ----------
function listarCategorias() {
    return get("/categorias");
}
function listarEstadosArticulo() {
    return get("/estadosarticulo");
}
function listarUbicaciones() {
    return get("/ubicaciones");
}
function listarDepartamentos() {
    return get("/departamentos");
}

// ---------- Usuarios endpoints ----------
function listarUsuarios() {
    return get("/usuarios");
}
function obtenerUsuario(id) {
    return get(`/usuarios/${id}`);
}
function registrarUsuario(dto) {
    return post("/usuarios/registrar", dto);
}
function editarUsuario(id, dto) {
    return put(`/usuarios/${id}`, dto);
}
function eliminarUsuario(id) {
    return del(`/usuarios/${id}`);
}
function obtenerRolesDisponibles() {
    return get("/usuarios/roles");
}
function cambiarContraseña(id, dto) {
    return post(`/usuarios/${id}/cambiar-contraseña`, dto);
}

// ---------- Movimientos endpoints ----------
function listarMovimientos(query = "", tipo = "") {
    let url = "/movimientos";
    const params = [];
    if (query) params.push(`query=${encodeURIComponent(query)}`);
    if (tipo && tipo !== "Todos los tipos") params.push(`tipo=${encodeURIComponent(tipo)}`);
    if (params.length) url += "?" + params.join("&");
    return get(url);
}
function obtenerMovimiento(id) {
    return get(`/movimientos/${id}`);
}
function crearMovimiento(dto) {
    return post("/movimientos", dto);
}
function actualizarEstadoMovimiento(id, estado) {
    return put(`/movimientos/${id}/estado`, { estado_movimiento: estado });
}

// ---------- Dashboard / Reportes ----------
function obtenerEstadisticas() {
    return get("/dashboard/estadisticas");
}
function obtenerFiltrosReportes() {
    return get("/reportes/filtros");
}
function generarReporte(filtroDto = {}) {
    return buildApiUrl("/reportes/exportar", filtroDto);
}

// ---------- Descarga de archivos con autenticación ----------
async function descargarReporte(filtroDto = {}, nombreArchivo = null) {
    try {
        const url = buildApiUrl("/reportes/exportar", filtroDto);
        const token = getToken();
        const headers = token ? { "Authorization": `Bearer ${token}` } : {};

        const res = await fetch(url, { method: "GET", headers });

        if (res.status === 401) {
            clearToken();
            throw new Error("Sesión expirada. Por favor inicia sesión de nuevo.");
        }

        if (res.status === 403) {
            throw new Error("No tienes permisos para descargar este reporte.");
        }

        if (!res.ok) {
            const txt = await res.text().catch(() => null);
            const msg = txt || `Error HTTP ${res.status}`;
            throw new Error(msg);
        }

        const blob = await res.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = nombreArchivo || `reporte_${new Date().toISOString().slice(0,10)}.xlsx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(downloadUrl);
    } catch (err) {
        throw err;
    }
}

// ---------- Estadísticas por departamento ----------
async function obtenerEstadisticasDepartamentos() {
    return await request("/dashboard/estadisticas-departamentos");
}


function debounce(fn, delay = 350) {
    let timeoutId;
    return function(...args) {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => fn.apply(this, args), delay);
    };
}

// ---------- UI helpers ----------
function mostrarSpinner() {
    // placeholder: el proyecto actual no tiene spinner implementado
}
function ocultarSpinner() {
    // placeholder
}
function mostrarError(msg) {
    alert(msg);
}
function formatearFecha(fechaIso) {
    if (!fechaIso) return "-";
    const d = new Date(fechaIso);
    if (Number.isNaN(d.getTime())) return fechaIso;
    return d.toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });
}
function formatearFechaHora(fechaIso) {
    if (!fechaIso) return "-";
    const d = new Date(fechaIso);
    if (Number.isNaN(d.getTime())) return fechaIso;
    return d.toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function mostrarUsuarioLogueado() {
    const el = document.getElementById("userDisplay");
    if (el) {
        const nombre = getUserName();
        const rol = getUser()?.rolNombre || "";
        el.textContent = nombre ? `${nombre} (${rol})` : "";
    }
}
