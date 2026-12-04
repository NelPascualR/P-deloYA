
document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('pideloyaToken');
    const user = JSON.parse(localStorage.getItem('pideloyaUser') || 'null');

    if (!token || !user || user.role !== 'Admin') {
        window.location.href = '/';
        return;
    }

    const adminMessage = document.getElementById('adminMessage');
    const pendingCommercesList = document.getElementById('pendingCommercesList');
    const deliveriesList = document.getElementById('deliveriesList');

    const showMessage = (message, type = 'info') => {
        adminMessage.className = `alert alert-${type} mb-3`;
        adminMessage.textContent = message;
    };

    const request = async (url, options = {}) => {
        const response = await fetch(url, {
            ...options,
            headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
                ...options.headers
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Ocurrió un error en la solicitud');
        }

        return data;
    };

    // Cargar estadísticas generales
    const loadDashboard = async () => {
        try {
            const data = await request('/api/admin/dashboard');
            const stats = data.dashboard;

            document.getElementById('totalUsers').textContent =
                stats.users.total ?? 0;

            document.getElementById('activeCommerces').textContent =
                stats.commerces.active ?? 0;

            document.getElementById('pendingCommerces').textContent =
                stats.commerces.pending ?? 0;

            document.getElementById('totalOrders').textContent =
                stats.orders.total ?? 0;

            document.getElementById('pendingOrders').textContent =
                stats.orders.pending ?? 0;

            document.getElementById('completedOrders').textContent =
                stats.orders.completed ?? 0;

            document.getElementById('totalProducts').textContent =
                stats.products.active ?? 0;

            document.getElementById('availableDeliveries').textContent =
                stats.deliveries.available ?? 0;

        } catch (error) {
            showMessage(error.message, 'danger');
        }
    };

    // Crear tarjeta de comercio pendiente
    const createCommerceCard = (commerce) => {
        const card = document.createElement('div');
        card.className = 'card mb-3';

        const body = document.createElement('div');
        body.className = 'card-body';

        const title = document.createElement('h5');
        title.className = 'card-title';
        title.textContent = commerce.name || 'Comercio sin nombre';

        const type = document.createElement('p');
        type.className = 'mb-1';
        type.textContent = `Tipo: ${commerce.type?.name || 'No especificado'}`;

        const owner = document.createElement('p');
        owner.className = 'mb-1';
        owner.textContent = `Propietario: ${commerce.owner?.name || 'No disponible'}`;

        const email = document.createElement('p');
        email.className = 'mb-3';
        email.textContent = `Correo: ${commerce.owner?.email || 'No disponible'}`;

        const approveButton = document.createElement('button');
        approveButton.className = 'btn btn-success btn-sm me-2';
        approveButton.textContent = 'Aprobar';

        const rejectButton = document.createElement('button');
        rejectButton.className = 'btn btn-danger btn-sm';
        rejectButton.textContent = 'Rechazar';

        approveButton.addEventListener('click', () => {
            updateCommerceStatus(commerce._id, 'Active');
        });

        rejectButton.addEventListener('click', () => {
            updateCommerceStatus(commerce._id, 'Inactive');
        });

        body.append(title, type, owner, email, approveButton, rejectButton);
        card.appendChild(body);

        return card;
    };

    // Consultar comercios pendientes
    const loadPendingCommerces = async () => {
        pendingCommercesList.textContent = 'Cargando comercios...';

        try {
            const data = await request('/api/admin/commerces/pending');

            pendingCommercesList.replaceChildren();

            if (!data.commerces || data.commerces.length === 0) {
                pendingCommercesList.textContent =
                    'No hay comercios pendientes de aprobación.';
                return;
            }

            data.commerces.forEach(commerce => {
                pendingCommercesList.appendChild(
                    createCommerceCard(commerce)
                );
            });

        } catch (error) {
            pendingCommercesList.textContent = error.message;
        }
    };

    // Crear tarjeta de repartidor
    const createDeliveryCard = (delivery) => {
        const card = document.createElement('div');
        card.className = 'card mb-3';

        const body = document.createElement('div');
        body.className = 'card-body';

        const header = document.createElement('div');
        header.className = 'd-flex flex-wrap justify-content-between align-items-start gap-2 mb-3';

        const information = document.createElement('div');

        const name = document.createElement('h5');
        name.className = 'card-title mb-1';
        name.textContent = delivery.name || 'Repartidor sin nombre';

        const email = document.createElement('p');
        email.className = 'mb-1 text-muted';
        email.textContent = `Correo: ${delivery.email || 'No disponible'}`;

        const phone = document.createElement('p');
        phone.className = 'mb-1 text-muted';
        phone.textContent = `Teléfono: ${delivery.phone || 'No registrado'}`;

        information.append(name, email, phone);

        const status = document.createElement('span');
        status.className = delivery.status === 'Active'
            ? 'badge bg-success'
            : delivery.status === 'Suspended'
                ? 'badge bg-danger'
                : 'badge bg-secondary';

        status.textContent = delivery.status || 'Sin estado';

        header.append(information, status);

        const profile = delivery.deliveryProfile;

        const vehicle = document.createElement('p');
        vehicle.className = 'mb-1';
        vehicle.textContent =
            `Vehículo: ${profile?.vehicleType || 'No registrado'}`;

        const availability = document.createElement('p');
        availability.className = 'mb-3';

        availability.textContent = profile?.isAvailable
            ? 'Disponibilidad: Disponible para recibir pedidos'
            : 'Disponibilidad: No disponible';

        // Botón para cambiar disponibilidad
        const availabilityButton = document.createElement('button');

        availabilityButton.className = profile?.isAvailable
            ? 'btn btn-outline-danger btn-sm me-2 mb-2'
            : 'btn btn-outline-success btn-sm me-2 mb-2';

        availabilityButton.textContent = profile?.isAvailable
            ? 'Marcar como no disponible'
            : 'Marcar como disponible';

        const cannotEnable =
            !profile ||
            delivery.status !== 'Active' ||
            Boolean(profile.currentOrder);

        availabilityButton.disabled =
            !profile || (!profile.isAvailable && cannotEnable);

        availabilityButton.addEventListener('click', () => {
            updateDeliveryAvailability(
                delivery._id,
                delivery.name,
                !profile.isAvailable
            );
        });

        // Botón para activar o desactivar la cuenta
        const toggleButton = document.createElement('button');

        toggleButton.className = delivery.status === 'Active'
            ? 'btn btn-outline-danger btn-sm me-2 mb-2'
            : 'btn btn-success btn-sm me-2 mb-2';

        toggleButton.textContent = delivery.status === 'Active'
            ? 'Desactivar cuenta'
            : 'Activar cuenta';

        toggleButton.addEventListener('click', () => {
            const newStatus = delivery.status === 'Active'
                ? 'Inactive'
                : 'Active';

            updateDeliveryStatus(delivery._id, delivery.name, newStatus);
        });

        // Botón para eliminar completamente al repartidor
        const deleteButton = document.createElement('button');
        deleteButton.className = 'btn btn-danger btn-sm mb-2';
        deleteButton.textContent = 'Eliminar repartidor';

        deleteButton.addEventListener('click', () => {
            deleteDelivery(delivery._id, delivery.name);
        });

        body.append(
            header,
            vehicle,
            availability,
            availabilityButton,
            toggleButton,
            deleteButton
        );

        card.appendChild(body);

        return card;
    };

    // Consultar repartidores
    const loadDeliveries = async () => {
        deliveriesList.textContent = 'Cargando repartidores...';

        try {
            const data = await request('/api/admin/deliveries');

            deliveriesList.replaceChildren();

            if (!data.deliveries || data.deliveries.length === 0) {
                deliveriesList.textContent =
                    'No hay repartidores registrados.';
                return;
            }

            data.deliveries.forEach(delivery => {
                deliveriesList.appendChild(
                    createDeliveryCard(delivery)
                );
            });

        } catch (error) {
            deliveriesList.textContent = error.message;
        }
    };

    // Activar o desactivar un repartidor
    const updateDeliveryStatus = async (deliveryId, deliveryName, status) => {
        const action = status === 'Active' ? 'activar' : 'desactivar';

        if (!confirm(`¿Estás seguro de que deseas ${action} la cuenta de ${deliveryName}?`)) {
            return;
        }

        try {
            await request(`/api/admin/users/${deliveryId}/status`, {
                method: 'PUT',
                body: JSON.stringify({ status })
            });

            showMessage(
                status === 'Active'
                    ? 'Cuenta del repartidor activada correctamente.'
                    : 'Cuenta del repartidor desactivada correctamente.',
                'success'
            );

            await loadDashboard();
            await loadDeliveries();

        } catch (error) {
            showMessage(error.message, 'danger');
        }
    };

    // Cambiar disponibilidad de un repartidor
    const updateDeliveryAvailability = async (
        deliveryId,
        deliveryName,
        isAvailable
    ) => {
        const action = isAvailable
            ? 'marcar como disponible'
            : 'marcar como no disponible';

        if (!confirm(`¿Deseas ${action} a ${deliveryName}?`)) {
            return;
        }

        try {
            await request(
                `/api/admin/deliveries/${deliveryId}/availability`,
                {
                    method: 'PUT',
                    body: JSON.stringify({ isAvailable })
                }
            );

            showMessage(
                isAvailable
                    ? `${deliveryName} ahora está disponible para recibir pedidos.`
                    : `${deliveryName} ya no está disponible para recibir pedidos.`,
                'success'
            );

            await loadDashboard();
            await loadDeliveries();

        } catch (error) {
            showMessage(error.message, 'danger');
        }
    };

    // Eliminar un repartidor
    const deleteDelivery = async (deliveryId, deliveryName) => {
        const confirmed = confirm(
            `¿Estás seguro de que deseas eliminar a ${deliveryName}?\n\n` +
            'Se eliminarán su cuenta y su perfil de repartidor. ' +
            'Sus pedidos anteriores se conservarán en el historial, ' +
            'pero dejarán de estar asociados a esta cuenta.\n\n' +
            'Esta acción no se puede deshacer.'
        );

        if (!confirmed) {
            return;
        }

        try {
            const data = await request(
                `/api/admin/deliveries/${deliveryId}`,
                {
                    method: 'DELETE'
                }
            );

            showMessage(data.message, 'success');

            await loadDashboard();
            await loadDeliveries();

        } catch (error) {
            showMessage(error.message, 'danger');
        }
    };

    // Aprobar o rechazar comercio
    const updateCommerceStatus = async (commerceId, status) => {
        const action = status === 'Active' ? 'aprobar' : 'rechazar';

        if (!confirm(`¿Estás seguro de que deseas ${action} este comercio?`)) {
            return;
        }

        try {
            await request(`/api/admin/commerces/${commerceId}/status`, {
                method: 'PUT',
                body: JSON.stringify({ status })
            });

            showMessage(
                status === 'Active'
                    ? 'Comercio aprobado correctamente.'
                    : 'Comercio rechazado correctamente.',
                'success'
            );

            await loadDashboard();
            await loadPendingCommerces();

        } catch (error) {
            showMessage(error.message, 'danger');
        }
    };

    // Botones para actualizar las secciones
    document.getElementById('refreshCommerces')
        .addEventListener('click', async () => {
            await loadDashboard();
            await loadPendingCommerces();
        });

    document.getElementById('refreshDeliveries')
        .addEventListener('click', async () => {
            await loadDashboard();
            await loadDeliveries();
        });

    // Cerrar sesión
    document.getElementById('logoutButton')
        .addEventListener('click', () => {
            localStorage.removeItem('pideloyaToken');
            localStorage.removeItem('pideloyaUser');
            window.location.href = '/';
        });

    // Carga inicial
    loadDashboard();
    loadPendingCommerces();
    loadDeliveries();
});
