
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('commerceRegisterForm');
    const typeSelect = document.getElementById('commerceType');
    const customTypeGroup = document.getElementById('customCommerceTypeGroup');
    const customTypeInput = document.getElementById('customCommerceType');
    const message = document.getElementById('commerceRegisterMessage');
    const submitButton = document.getElementById('commerceRegisterButton');

    const CUSTOM_TYPE_VALUE = 'custom';

    const showMessage = (text, type = 'error') => {
        message.textContent = text;
        message.hidden = false;
        message.className = `login-message ${type}`;
    };

    // Mostrar u ocultar el campo de tipo personalizado
    const toggleCustomCommerceType = () => {
        const isCustomType = typeSelect.value === CUSTOM_TYPE_VALUE;

        customTypeGroup.hidden = !isCustomType;
        customTypeInput.disabled = !isCustomType;
        customTypeInput.required = isCustomType;

        if (!isCustomType) {
            customTypeInput.value = '';
        }
    };

    typeSelect.addEventListener('change', toggleCustomCommerceType);

    // Cargar los tipos de comercio disponibles
    const loadCommerceTypes = async () => {
        try {
            const response = await fetch('/api/commerces/types');
            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || 'No se pudieron cargar los tipos.');
            }

            typeSelect.innerHTML = '<option value="">Selecciona un tipo de comercio</option>';

            if (!data.types.length) {
                typeSelect.innerHTML = '<option value="">No hay tipos disponibles</option>';
                return;
            }

            data.types.forEach(type => {
                const option = document.createElement('option');
                option.value = type._id;
                option.textContent = type.name;
                typeSelect.appendChild(option);
            });

            const customOption = document.createElement('option');
            customOption.value = CUSTOM_TYPE_VALUE;
            customOption.textContent = 'Otro (especificar)';
            typeSelect.appendChild(customOption);

            toggleCustomCommerceType();

        } catch (error) {
            typeSelect.innerHTML = '<option value="">Error al cargar los tipos</option>';
            showMessage(error.message);
        }
    };

    loadCommerceTypes();

    // Enviar el registro del propietario y su comercio
    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        const ownerPassword = document.getElementById('ownerPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        if (ownerPassword !== confirmPassword) {
            showMessage('Las contraseñas no coinciden.');
            return;
        }

        if (!typeSelect.value) {
            showMessage('Selecciona un tipo de comercio disponible.');
            return;
        }

        const isCustomType = typeSelect.value === CUSTOM_TYPE_VALUE;
        const customCommerceType = customTypeInput.value.trim();

        if (isCustomType && !customCommerceType) {
            showMessage('Especifica el tipo de tu negocio.');
            customTypeInput.focus();
            return;
        }

        if (isCustomType && customCommerceType.length > 60) {
            showMessage('El tipo de comercio no puede superar los 60 caracteres.');
            customTypeInput.focus();
            return;
        }

        const formData = new FormData(form);

        const data = {
            ownerName: formData.get('ownerName').trim(),
            ownerEmail: formData.get('ownerEmail').trim(),
            ownerPassword: ownerPassword,
            commerceName: formData.get('commerceName').trim(),
            commerceDescription: formData.get('commerceDescription').trim(),
            commerceType: isCustomType ? '' : typeSelect.value,
            customCommerceType: isCustomType ? customCommerceType : '',
            commercePhone: formData.get('commercePhone').trim(),
            commerceEmail: formData.get('commerceEmail').trim(),
            street: formData.get('street').trim(),
            sector: formData.get('sector').trim(),
            city: formData.get('city').trim(),
            province: formData.get('province').trim(),
            reference: formData.get('reference').trim()
        };

        submitButton.disabled = true;
        submitButton.textContent = 'Registrando...';
        message.hidden = true;

        try {
            const response = await fetch('/api/auth/register-commerce', {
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

            form.reset();
            toggleCustomCommerceType();

            showMessage(result.message, 'success');

        } catch (error) {
            showMessage(error.message);
        } finally {
            submitButton.disabled = false;
            submitButton.innerHTML = 'Registrar mi comercio <span>→</span>';
        }
    });
});
