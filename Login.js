document.querySelector(".login-form").addEventListener("submit", async function(e) {
    e.preventDefault();

    const correo = document.getElementById("username").value.trim();
    const contraseña = document.getElementById("password").value;
    const errorDiv = document.getElementById("loginError");

    errorDiv.style.display = "none";
    errorDiv.textContent = "";

    if (!correo || !contraseña) {
        errorDiv.textContent = "Por favor ingresa correo y contraseña.";
        errorDiv.style.display = "block";
        return;
    }

    try {
        const data = await login(correo, contraseña);

        if (data.exitoso && data.token) {
            saveToken(data.token);
            if (data.usuario) {
                saveUser(data.usuario);
            }
            window.location.href = "Dashboard.html";
        } else {
            errorDiv.textContent = data.mensaje || "Credenciales incorrectas.";
            errorDiv.style.display = "block";
        }
    } catch (err) {
        errorDiv.textContent = err.message || "Error al iniciar sesión.";
        errorDiv.style.display = "block";
    }
});