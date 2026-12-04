
const loginForm = document.getElementById('loginForm');

if (loginForm) {
    loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const message = document.getElementById('loginMessage');
        const button = loginForm.querySelector('button[type="submit"]');

        message.hidden = false;
        message.textContent = 'Iniciando sesión...';
        message.className = 'login-message';

        button.disabled = true;

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || 'No se pudo iniciar sesión.'
                );
            }

            // Guardar la sesión
            localStorage.setItem('pideloyaToken', data.token);
            localStorage.setItem(
                'pideloyaUser',
                JSON.stringify(data.user)
            );

            message.textContent = '¡Inicio de sesión exitoso!';
            message.className = 'login-message success';

            // Redirigir según el rol
            const dashboards = {
                Client: '/client',
                Commerce: '/commerce',
                Delivery: '/delivery',
                Admin: '/admin'
            };

            const destination = dashboards[data.user.role];

            if (!destination) {
                throw new Error('El rol de usuario no es válido.');
            }

            window.location.href = destination;

        } catch (error) {
            message.textContent = error.message;
            message.className = 'login-message error';

        } finally {
            button.disabled = false;
        }
    });
}
