
const registerForm = document.getElementById('registerForm');
const registerMessage = document.getElementById('registerMessage');

if (registerForm) {
    registerForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const formData = new FormData(registerForm);

        const name = formData.get('name').trim();
        const email = formData.get('email').trim();
        const password = formData.get('password');
        const confirmPassword = formData.get('confirmPassword');

        if (password !== confirmPassword) {
            registerMessage.hidden = false;
            registerMessage.textContent = 'Las contraseñas no coinciden.';
            return;
        }

        const submitButton = registerForm.querySelector(
            'button[type="submit"]'
        );

        submitButton.disabled = true;
        submitButton.textContent = 'Registrando...';

        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    name,
                    email,
                    password
                })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || 'No se pudo completar el registro.'
                );
            }

            registerMessage.hidden = false;
            registerMessage.textContent = result.message;
            registerMessage.className = 'login-message alert alert-success';

            registerForm.reset();

        } catch (error) {
            registerMessage.hidden = false;
            registerMessage.textContent = error.message;
            registerMessage.className = 'login-message alert alert-danger';

        } finally {
            submitButton.disabled = false;
            submitButton.innerHTML = 'Crear mi cuenta <span>→</span>';
        }
    });
}
