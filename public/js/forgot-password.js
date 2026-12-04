const forgotForm = document.getElementById('forgotPasswordForm');

if (forgotForm) {
    forgotForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const email = document.getElementById('email').value.trim();
        const message = document.getElementById('forgotMessage');
        const button = forgotForm.querySelector('button');

        button.disabled = true;
        button.textContent = 'Enviando...';

        try {
            const response = await fetch('/api/auth/forgot-password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || 'No se pudo enviar la solicitud.');
            }

            message.hidden = false;
            message.className = 'alert alert-success';
            message.textContent = data.message;

            forgotForm.reset();

        } catch (error) {
            message.hidden = false;
            message.className = 'alert alert-danger';
            message.textContent = error.message;

        } finally {
            button.disabled = false;
            button.textContent = 'Enviar instrucciones';
        }
    });
}