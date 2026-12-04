const resetForm = document.getElementById('resetPasswordForm');

if (resetForm) {
    resetForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        const message = document.getElementById('resetMessage');
        const button = resetForm.querySelector('button');

        if (password !== confirmPassword) {
            message.hidden = false;
            message.className = 'alert alert-danger';
            message.textContent = 'Las contraseñas no coinciden.';
            return;
        }

        const params = new URLSearchParams(window.location.search);
        const token = params.get('token');

        if (!token) {
            message.hidden = false;
            message.className = 'alert alert-danger';
            message.textContent = 'El enlace de recuperación no es válido.';
            return;
        }

        button.disabled = true;
        button.textContent = 'Guardando...';

        try {
            const response = await fetch('/api/auth/reset-password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ token, password })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || 'No se pudo cambiar la contraseña.');
            }

            message.hidden = false;
            message.className = 'alert alert-success';
            message.textContent = 'Contraseña actualizada. Ya puedes iniciar sesión.';

            resetForm.reset();

            setTimeout(() => {
                window.location.href = '/';
            }, 2500);

        } catch (error) {
            message.hidden = false;
            message.className = 'alert alert-danger';
            message.textContent = error.message;

        } finally {
            button.disabled = false;
            button.textContent = 'Cambiar contraseña';
        }
    });
}