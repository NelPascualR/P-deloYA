
const token = localStorage.getItem('pideloyaToken');

const user = JSON.parse(
    localStorage.getItem('pideloyaUser') || 'null'
);

const ordersTableBody = document.getElementById('ordersTableBody');
const ordersMessage = document.getElementById('ordersMessage');

const commerceList = document.getElementById('commerceList');
const commerceAvailabilityMessage = document.getElementById(
    'commerceAvailabilityMessage'
);

if (!token || !user || user.role !== 'Commerce') {
    window.location.href = '/';
}

const formatCurrency = (amount) => {
    return new Intl.NumberFormat('es-DO', {
        style: 'currency',
        currency: 'DOP'
    }).format(amount || 0);
};

// Consultar los comercios del propietario
const loadCommerces = async () => {
    commerceAvailabilityMessage.hidden = false;
    commerceAvailabilityMessage.className = 'alert alert-info';
    commerceAvailabilityMessage.textContent = 'Cargando tus comercios...';

    commerceList.innerHTML = '';

    try {
        const response = await fetch('/api/commerces/my', {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'No se pudieron cargar tus comercios.');
        }

        const commerces = data.commerces || [];

        if (commerces.length === 0) {
            commerceAvailabilityMessage.textContent =
                'Todavía no tienes comercios registrados.';

            commerceAvailabilityMessage.className = 'alert alert-secondary';
            return;
        }

        commerceAvailabilityMessage.hidden = true;

        commerces.forEach(commerce => {
            const isActive = commerce.status === 'Active';
            const isOpen = commerce.isOpen === true;

            const statusLabel = {
                Active: 'Aprobado',
                Pending: 'Pendiente de aprobación',
                Inactive: 'Inactivo'
            };

            const card = document.createElement('div');
            card.className = 'col-md-6';

            card.innerHTML = `
                <div class="border rounded p-3 h-100">
                    <div class="d-flex justify-content-between align-items-start gap-2">
                        <div>
                            <h5 class="fw-bold mb-1">${commerce.name}</h5>
                            <p class="text-muted mb-2">
                                ${commerce.type?.name || 'Sin categoría'}
                            </p>
                        </div>

                        <span class="badge ${isOpen ? 'bg-success' : 'bg-secondary'}">
                            ${isOpen ? 'Abierto' : 'Cerrado'}
                        </span>
                    </div>

                    <p class="mb-3">
                        Estado:
                        <strong>${statusLabel[commerce.status] || commerce.status}</strong>
                    </p>

                    ${
                        isActive
                            ? `
                                <button
                                    class="btn ${isOpen ? 'btn-outline-danger' : 'btn-success'} availability-button"
                                    data-id="${commerce._id}"
                                    data-open="${!isOpen}"
                                >
                                    ${isOpen ? 'Cerrar comercio' : 'Abrir comercio'}
                                </button>
                            `
                            : `
                                <button class="btn btn-secondary" disabled>
                                    Pendiente de aprobación
                                </button>
                            `
                    }
                </div>
            `;

            commerceList.appendChild(card);
        });

    } catch (error) {
        commerceAvailabilityMessage.hidden = false;
        commerceAvailabilityMessage.className = 'alert alert-danger';
        commerceAvailabilityMessage.textContent = error.message;
    }
};

// Abrir o cerrar un comercio
commerceList.addEventListener('click', async (event) => {
    const button = event.target.closest('.availability-button');

    if (!button) return;

    const commerceId = button.dataset.id;
    const isOpen = button.dataset.open === 'true';

    button.disabled = true;
    button.textContent = 'Actualizando...';

    try {
        const response = await fetch(
            `/api/commerces/my/${commerceId}/availability`,
            {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ isOpen })
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'No se pudo cambiar la disponibilidad.');
        }

        alert(data.message);

        await loadCommerces();

    } catch (error) {
        alert(error.message);
        button.disabled = false;
        button.textContent = isOpen ? 'Abrir comercio' : 'Cerrar comercio';
    }
});

// Consultar los pedidos del comercio
const loadOrders = async () => {
    ordersMessage.hidden = false;
    ordersMessage.className = 'alert alert-info';
    ordersMessage.textContent = 'Cargando pedidos...';

    try {
        const response = await fetch('/api/commerces/my/orders', {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'No se pudieron cargar los pedidos.');
        }

        const orders = data.orders || [];

        document.getElementById('totalOrders').textContent = orders.length;

        document.getElementById('pendingOrders').textContent =
            orders.filter(order => order.status === 'Pending').length;

        document.getElementById('completedOrders').textContent =
            orders.filter(order => order.status === 'Completed').length;

        ordersTableBody.innerHTML = '';

        if (orders.length === 0) {
            ordersMessage.textContent = 'Todavía no has recibido pedidos.';
            ordersMessage.className = 'alert alert-secondary';
            return;
        }

        ordersMessage.hidden = true;

        orders.forEach(order => {
            const row = document.createElement('tr');

            const clientName = order.client?.name || 'Cliente';
            const commerceName = order.commerce?.name || 'Comercio';
            const deliveryName = order.delivery?.name || 'Sin asignar';

            const statusLabels = {
                Pending: 'Pendiente',
                InProgress: 'En proceso',
                Completed: 'Completado',
                Cancelled: 'Cancelado'
            };

            const statusLabel = statusLabels[order.status] || order.status;

            const canAssign =
                order.status === 'Pending' && !order.delivery;

            const canCancel =
                order.status === 'Pending';

            row.innerHTML = `
                <td>${order.orderNumber || order._id}</td>
                <td>${clientName}</td>
                <td>${commerceName}</td>
                <td>${formatCurrency(order.total)}</td>
                <td>
                    <span class="badge ${
                        order.status === 'Cancelled'
                            ? 'bg-danger'
                            : order.status === 'Completed'
                                ? 'bg-success'
                                : 'bg-secondary'
                    }">
                        ${statusLabel}
                    </span>
                </td>
                <td>${deliveryName}</td>
                <td>
                    ${
                        canAssign
                            ? `<button class="btn btn-sm btn-primary assign-button mb-1"
                                data-id="${order._id}">
                                Asignar repartidor
                               </button>`
                            : ''
                    }

                    ${
                        canCancel
                            ? `<button class="btn btn-sm btn-outline-danger cancel-button mb-1"
                                data-id="${order._id}">
                                Cancelar pedido
                               </button>`
                            : ''
                    }

                    ${
                        !canAssign && !canCancel
                            ? '<span class="text-muted">No disponible</span>'
                            : ''
                    }
                </td>
            `;

            ordersTableBody.appendChild(row);
        });

    } catch (error) {
        ordersMessage.hidden = false;
        ordersMessage.className = 'alert alert-danger';
        ordersMessage.textContent = error.message;
    }
};

// Gestionar acciones de los pedidos
ordersTableBody.addEventListener('click', async (event) => {
    const assignButton = event.target.closest('.assign-button');
    const cancelButton = event.target.closest('.cancel-button');

    if (assignButton) {
        const orderId = assignButton.dataset.id;

        assignButton.disabled = true;
        assignButton.textContent = 'Asignando...';

        try {
            const response = await fetch(
                `/api/commerces/my/orders/${orderId}/assign-delivery`,
                {
                    method: 'PUT',
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || 'No se pudo asignar el repartidor.');
            }

            alert('Repartidor asignado correctamente.');
            await loadOrders();

        } catch (error) {
            alert(error.message);
            assignButton.disabled = false;
            assignButton.textContent = 'Asignar repartidor';
        }

        return;
    }

    if (cancelButton) {
        const orderId = cancelButton.dataset.id;

        const confirmed = confirm(
            '¿Estás seguro de cancelar este pedido? Esta acción no se puede deshacer.'
        );

        if (!confirmed) return;

        cancelButton.disabled = true;
        cancelButton.textContent = 'Cancelando...';

        try {
            const response = await fetch(
                `/api/commerces/my/orders/${orderId}/cancel`,
                {
                    method: 'PUT',
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || 'No se pudo cancelar el pedido.');
            }

            alert(data.message || 'Pedido cancelado correctamente.');
            await loadOrders();

        } catch (error) {
            alert(error.message);
            cancelButton.disabled = false;
            cancelButton.textContent = 'Cancelar pedido';
        }
    }
});

// Actualizar pedidos
document.getElementById('refreshOrders').addEventListener('click', loadOrders);

// Cerrar sesión
document.getElementById('logoutButton').addEventListener('click', () => {
    localStorage.removeItem('pideloyaToken');
    localStorage.removeItem('pideloyaUser');
    window.location.href = '/';
});

// Cargar información inicial
loadCommerces();
loadOrders();
