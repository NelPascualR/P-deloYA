
const token = localStorage.getItem('pideloyaToken');
const user = JSON.parse(localStorage.getItem('pideloyaUser') || 'null');

const ordersContainer = document.getElementById('deliveryOrdersContainer');
const ordersMessage = document.getElementById('ordersMessage');
const availabilityButton = document.getElementById('availabilityButton');
const availabilityMessage = document.getElementById('availabilityMessage');

if (!token || !user || user.role !== 'Delivery') {
    window.location.href = '/';
} else {

    let deliveryProfile = null;

    const escapeHTML = (value) => {
        return String(value ?? '').replace(/[&<>"']/g, character => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        })[character]);
    };

    const request = async (url, options = {}) => {
        const response = await fetch(url, {
            ...options,
            headers: {
                Authorization: `Bearer ${token}`,
                ...(options.body ? { 'Content-Type': 'application/json' } : {}),
                ...options.headers
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Ocurrió un error.');
        }

        return data;
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('es-DO', {
            style: 'currency',
            currency: 'DOP'
        }).format(amount || 0);
    };

    // Consultar el perfil del repartidor
    const loadProfile = async () => {
        try {
            const data = await request('/api/delivery/profile');

            deliveryProfile = data.profile;

            const isAvailable = deliveryProfile?.isAvailable;
            const hasCurrentOrder = Boolean(deliveryProfile?.currentOrder);

            if (hasCurrentOrder) {
                availabilityMessage.textContent =
                    'Tienes una entrega asignada. Debes completarla antes de volver a estar disponible.';

                availabilityButton.textContent = 'Entrega en curso';
                availabilityButton.className = 'btn btn-secondary';
                availabilityButton.disabled = true;

            } else {
                availabilityMessage.textContent = isAvailable
                    ? 'Estás disponible para recibir pedidos.'
                    : 'Actualmente no estás disponible.';

                availabilityButton.textContent = isAvailable
                    ? 'Desactivar disponibilidad'
                    : 'Activar disponibilidad';

                availabilityButton.className = isAvailable
                    ? 'btn btn-danger'
                    : 'btn btn-success';

                availabilityButton.disabled = false;
            }

        } catch (error) {
            availabilityMessage.textContent = error.message;
            availabilityButton.textContent = 'No disponible';
            availabilityButton.disabled = true;
        }
    };

    // Activar o desactivar disponibilidad
    availabilityButton.addEventListener('click', async () => {
        if (!deliveryProfile) return;

        const newAvailability = !deliveryProfile.isAvailable;

        availabilityButton.disabled = true;

        try {
            await request('/api/delivery/availability', {
                method: 'PUT',
                body: JSON.stringify({
                    isAvailable: newAvailability
                })
            });

            await loadProfile();

        } catch (error) {
            alert(error.message);
            availabilityButton.disabled = false;
        }
    });

    // Consultar las entregas
    const loadOrders = async () => {
        ordersMessage.hidden = false;
        ordersMessage.className = 'alert alert-info';
        ordersMessage.textContent = 'Cargando tus entregas...';

        try {
            const data = await request('/api/delivery/orders');
            const orders = data.orders || [];

            document.getElementById('totalOrders').textContent = orders.length;

            document.getElementById('inProgressOrders').textContent =
                orders.filter(order => order.status === 'InProgress').length;

            document.getElementById('completedOrders').textContent =
                orders.filter(order => order.status === 'Completed').length;

            ordersContainer.innerHTML = '';

            if (orders.length === 0) {
                ordersMessage.textContent = 'Todavía no tienes pedidos asignados.';
                ordersMessage.className = 'alert alert-secondary';
                return;
            }

            ordersMessage.hidden = true;

            orders.forEach(order => {
                const commerceName = escapeHTML(order.commerce?.name || 'Comercio');
                const clientName = escapeHTML(order.client?.name || 'Cliente');

                const address = order.deliveryAddress || {};

                const fullAddress = [
                    address.street,
                    address.sector,
                    address.city,
                    address.province,
                    address.reference
                ].filter(Boolean).map(escapeHTML).join(', ');

                const statusLabels = {
                    Pending: 'Pendiente',
                    InProgress: 'En proceso',
                    Completed: 'Completado'
                };

                const statusLabel = statusLabels[order.status] || order.status;

                let actionButton = '';

                if (order.status === 'Pending') {
                    actionButton = `
                        <button class="btn btn-primary update-status"
                            data-id="${escapeHTML(order._id)}"
                            data-status="InProgress">
                            Iniciar entrega
                        </button>
                    `;
                } else if (order.status === 'InProgress') {
                    actionButton = `
                        <button class="btn btn-success update-status"
                            data-id="${escapeHTML(order._id)}"
                            data-status="Completed">
                            Marcar como completado
                        </button>
                    `;
                } else {
                    actionButton = `
                        <span class="badge bg-success">Entrega completada</span>
                    `;
                }

                const card = document.createElement('div');
                card.className = 'col-md-6';

                card.innerHTML = `
                    <div class="card h-100 shadow-sm">
                        <div class="card-body">
                            <h5 class="fw-bold">
                                Pedido ${escapeHTML(order.orderNumber || order._id)}
                            </h5>

                            <p class="mb-1">
                                <strong>Cliente:</strong> ${clientName}
                            </p>

                            <p class="mb-1">
                                <strong>Comercio:</strong> ${commerceName}
                            </p>

                            <p class="mb-1">
                                <strong>Dirección:</strong>
                                ${fullAddress || 'No especificada'}
                            </p>

                            <p class="mb-2">
                                <strong>Total:</strong> ${formatCurrency(order.total)}
                            </p>

                            <p>
                                <strong>Estado:</strong> ${escapeHTML(statusLabel)}
                            </p>

                            ${actionButton}
                        </div>
                    </div>
                `;

                ordersContainer.appendChild(card);
            });

        } catch (error) {
            ordersMessage.hidden = false;
            ordersMessage.className = 'alert alert-danger';
            ordersMessage.textContent = error.message;
        }
    };

    // Iniciar o completar una entrega
    ordersContainer.addEventListener('click', async (event) => {
        const button = event.target.closest('.update-status');

        if (!button) return;

        const orderId = button.dataset.id;
        const newStatus = button.dataset.status;

        button.disabled = true;
        button.textContent = 'Actualizando...';

        try {
            await request(`/api/delivery/orders/${orderId}/status`, {
                method: 'PUT',
                body: JSON.stringify({
                    status: newStatus
                })
            });

            alert(
                newStatus === 'InProgress'
                    ? '¡Has iniciado la entrega!'
                    : '¡Pedido completado correctamente!'
            );

            await loadOrders();
            await loadProfile();

        } catch (error) {
            alert(error.message);
            button.disabled = false;
            button.textContent = newStatus === 'InProgress'
                ? 'Iniciar entrega'
                : 'Marcar como completado';
        }
    });

    document.getElementById('refreshOrders').addEventListener('click', async () => {
        await loadOrders();
        await loadProfile();
    });

    document.getElementById('logoutButton').addEventListener('click', () => {
        localStorage.removeItem('pideloyaToken');
        localStorage.removeItem('pideloyaUser');
        window.location.href = '/';
    });

    loadProfile();
    loadOrders();
}
