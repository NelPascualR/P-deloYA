
const registerDeliveryForm = document.getElementById('registerDeliveryForm');
const registerDeliveryMessage = document.getElementById('registerDeliveryMessage');
const registerDeliveryButton = document.getElementById('registerDeliveryButton');

registerDeliveryForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    registerDeliveryMessage.textContent = '';

    const formData = new FormData(registerDeliveryForm);

    const data = {
        name: formData.get('name').trim(),
        email: formData.get('email').trim(),
        phone: formData.get('phone').trim(),
        vehicleType: formData.get('vehicleType'),
        vehicleDescription: formData.get('vehicleDescription').trim(),
        password: formData.get('password'),
        confirmPassword: formData.get('confirmPassword')
    };

    if (data.password !== data.confirmPassword) {
        registerDeliveryMessage.className = 'alert alert-danger';
        registerDeliveryMessage.textContent = 'Las contraseñas no coinciden.';
        return;
    }

    registerDeliveryButton.disabled = true;
    registerDeliveryButton.textContent = 'Registrando...';

    try {
        const response = await fetch('/api/auth/register-delivery', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || 'No se pudo completar el registro.');
        }

        registerDeliveryMessage.className = 'alert alert-success';
        registerDeliveryMessage.textContent = result.message;

        registerDeliveryForm.reset();

    } catch (error) {
        registerDeliveryMessage.className = 'alert alert-danger';
        registerDeliveryMessage.textContent = error.message;

    } finally {
        registerDeliveryButton.disabled = false;
        registerDeliveryButton.textContent = 'Crear cuenta de repartidor';
    }
});
