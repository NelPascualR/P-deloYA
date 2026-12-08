
document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('pideloyaToken');
    const user = JSON.parse(localStorage.getItem('pideloyaUser') || 'null');

    if (!token || !user || user.role !== 'Admin') {
        window.location.href = '/';
        return;
    }

    // Elementos principales
    const adminMessage = document.getElementById('adminMessage');
    const pendingCommercesList = document.getElementById('pendingCommercesList');
    const deliveriesList = document.getElementById('deliveriesList');

    // Elementos de gestión de comercios
    const managedCommercesList = document.getElementById('managedCommercesList');
    const managedCommercesMessage = document.getElementById('managedCommercesMessage');
    const commerceStatusFilter = document.getElementById('commerceStatusFilter');

    // Elementos del formulario de edición de comercios
    const editCommerceDialog = document.getElementById('editCommerceDialog');
    const editCommerceForm = document.getElementById('editCommerceForm');
    const editCommerceMessage = document.getElementById('editCommerceMessage');
    const saveCommerceChangesButton = document.getElementById('saveCommerceChanges');

    // Elementos del formulario de edición de repartidores
    const editDeliveryDialog = document.getElementById('editDeliveryDialog');
    const editDeliveryForm = document.getElementById('editDeliveryForm');
    const editDeliveryMessage = document.getElementById('editDeliveryMessage');
    const saveDeliveryChangesButton = document.getElementById('saveDeliveryChanges');

    // Mostrar mensajes generales
    const showMessage = (message, type = 'info') => {
        if (!adminMessage) return;

        adminMessage.className = `alert alert-${type} mb-3`;
        adminMessage.textContent = message;
    };

    // Mostrar mensajes de gestión de comercios
    const showManagedMessage = (message, type = 'info') => {
        if (!managedCommercesMessage) return;

        managedCommercesMessage.className = `alert alert-${type} mb-3`;
        managedCommercesMessage.textContent = message;
    };

    // Mostrar mensajes del formulario de edición de comercios
    const showEditMessage = (message, type = 'danger') => {
        if (!editCommerceMessage) return;

        editCommerceMessage.className = `alert alert-${type} mb-3`;
        editCommerceMessage.textContent = message;
    };

    // Mostrar mensajes del formulario de edición de repartidores
    const showDeliveryEditMessage = (message, type = 'danger') => {
        if (!editDeliveryMessage) return;

        editDeliveryMessage.className = `alert alert-${type} mb-3`;
        editDeliveryMessage.textContent = message;
    };

    // Solicitudes a la API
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
            throw new Error(data.message || 'Ocurrió un error en la solicitud.');
        }

        return data;
    };

    // Crear elementos de texto de forma segura
    const createTextElement = (tag, className, text) => {
        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        element.textContent = text || '';

        return element;
    };

    // Formatear dirección
    const formatAddress = (address) => {
        if (!address) return 'Dirección no registrada';

        const parts = [
            address.street,
            address.sector,
            address.city,
            address.province
        ].filter(Boolean);

        return parts.length
            ? parts.join(', ')
            : 'Dirección no registrada';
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

        const title = createTextElement(
            'h5',
            'card-title',
            commerce.name || 'Comercio sin nombre'
        );

        const type = createTextElement(
            'p',
            'mb-1',
            `Tipo: ${commerce.type?.name || 'No especificado'}`
        );

        const owner = createTextElement(
            'p',
            'mb-1',
            `Propietario: ${commerce.owner?.name || 'No disponible'}`
        );

        const email = createTextElement(
            'p',
            'mb-3',
            `Correo: ${commerce.owner?.email || 'No disponible'}`
        );

        const approveButton = createTextElement(
            'button',
            'btn btn-success btn-sm me-2',
            'Aprobar'
        );

        approveButton.type = 'button';

        const rejectButton = createTextElement(
            'button',
            'btn btn-danger btn-sm',
            'Rechazar'
        );

        rejectButton.type = 'button';

        approveButton.addEventListener('click', () => {
            updateCommerceStatus(commerce._id, 'Active', 'pending');
        });

        rejectButton.addEventListener('click', () => {
            updateCommerceStatus(commerce._id, 'Inactive', 'pending');
        });

        body.append(
            title,
            type,
            owner,
            email,
            approveButton,
            rejectButton
        );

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

    // Abrir formulario de edición de repartidor
    const openEditDelivery = (delivery) => {
        if (!editDeliveryDialog) {
            showMessage('No se encontró el formulario de edición de repartidores.', 'danger');
            return;
        }

        const profile = delivery.deliveryProfile || {};

        document.getElementById('editDeliveryId').value = delivery._id;
        document.getElementById('editDeliveryName').value = delivery.name || '';
        document.getElementById('editDeliveryEmail').value = delivery.email || '';
        document.getElementById('editDeliveryPhone').value = delivery.phone || '';

        document.getElementById('editDeliveryVehicleType').value =
            profile.vehicleType || 'Motorcycle';

        document.getElementById('editDeliveryVehicleDescription').value =
            profile.vehicleDescription || '';

        editDeliveryMessage.textContent = '';
        editDeliveryMessage.className = '';

        editDeliveryDialog.showModal();
    };

    // Guardar cambios del repartidor
    const saveDeliveryChanges = async (event) => {
        event.preventDefault();

        const deliveryId = document.getElementById('editDeliveryId').value;

        const deliveryData = {
            name: document.getElementById('editDeliveryName').value.trim(),
            email: document.getElementById('editDeliveryEmail').value.trim(),
            phone: document.getElementById('editDeliveryPhone').value.trim(),
            vehicleType: document.getElementById('editDeliveryVehicleType').value,
            vehicleDescription: document.getElementById('editDeliveryVehicleDescription').value.trim()
        };

        if (!deliveryData.name || !deliveryData.email) {
            showDeliveryEditMessage('El nombre y el correo son obligatorios.');
            return;
        }

        saveDeliveryChangesButton.disabled = true;
        saveDeliveryChangesButton.textContent = 'Guardando...';

        try {
            const data = await request(
                `/api/admin/deliveries/${deliveryId}`,
                {
                    method: 'PUT',
                    body: JSON.stringify(deliveryData)
                }
            );

            editDeliveryDialog.close();

            showMessage(
                data.message || 'Datos del repartidor actualizados correctamente.',
                'success'
            );

            await loadDeliveries();
            await loadDashboard();

        } catch (error) {
            showDeliveryEditMessage(error.message, 'danger');

        } finally {
            saveDeliveryChangesButton.disabled = false;
            saveDeliveryChangesButton.textContent = 'Guardar cambios';
        }
    };

    // Crear tarjeta de repartidor
    const createDeliveryCard = (delivery) => {
        const card = document.createElement('div');
        card.className = 'card mb-3';

        const body = document.createElement('div');
        body.className = 'card-body';

        const header = document.createElement('div');
        header.className =
            'd-flex flex-wrap justify-content-between align-items-start gap-2 mb-3';

        const information = document.createElement('div');

        const name = createTextElement(
            'h5',
            'card-title mb-1',
            delivery.name || 'Repartidor sin nombre'
        );

        const email = createTextElement(
            'p',
            'mb-1 text-muted',
            `Correo: ${delivery.email || 'No disponible'}`
        );

        const phone = createTextElement(
            'p',
            'mb-1 text-muted',
            `Teléfono: ${delivery.phone || 'No registrado'}`
        );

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

        const vehicle = createTextElement(
            'p',
            'mb-1',
            `Vehículo: ${profile?.vehicleType || 'No registrado'}`
        );

        const availability = createTextElement(
            'p',
            'mb-3',
            profile?.isAvailable
                ? 'Disponibilidad: Disponible para recibir pedidos'
                : 'Disponibilidad: No disponible'
        );

        // Botón para editar los datos del repartidor
        const editButton = createTextElement(
            'button',
            'btn btn-outline-primary btn-sm me-2 mb-2',
            'Editar'
        );

        editButton.type = 'button';

        editButton.addEventListener('click', () => {
            openEditDelivery(delivery);
        });

        const availabilityButton = createTextElement(
            'button',
            profile?.isAvailable
                ? 'btn btn-outline-danger btn-sm me-2 mb-2'
                : 'btn btn-outline-success btn-sm me-2 mb-2',
            profile?.isAvailable
                ? 'Marcar como no disponible'
                : 'Marcar como disponible'
        );

        availabilityButton.type = 'button';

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

        const toggleButton = createTextElement(
            'button',
            delivery.status === 'Active'
                ? 'btn btn-outline-danger btn-sm me-2 mb-2'
                : 'btn btn-success btn-sm me-2 mb-2',
            delivery.status === 'Active'
                ? 'Desactivar cuenta'
                : 'Activar cuenta'
        );

        toggleButton.type = 'button';

        toggleButton.addEventListener('click', () => {
            const newStatus = delivery.status === 'Active'
                ? 'Inactive'
                : 'Active';

            updateDeliveryStatus(delivery._id, delivery.name, newStatus);
        });

        const deleteButton = createTextElement(
            'button',
            'btn btn-danger btn-sm mb-2',
            'Eliminar repartidor'
        );

        deleteButton.type = 'button';

        deleteButton.addEventListener('click', () => {
            deleteDelivery(delivery._id, delivery.name);
        });

        body.append(
            header,
            vehicle,
            availability,
            editButton,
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

        if (!confirm(
            `¿Estás seguro de que deseas ${action} la cuenta de ${deliveryName}?`
        )) {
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

        if (!confirmed) return;

        try {
            const data = await request(
                `/api/admin/deliveries/${deliveryId}`,
                { method: 'DELETE' }
            );

            showMessage(data.message, 'success');

            await loadDashboard();
            await loadDeliveries();

        } catch (error) {
            showMessage(error.message, 'danger');
        }
    };

    // Aprobar, rechazar, activar o desactivar un comercio
    const updateCommerceStatus = async (
        commerceId,
        status,
        source = 'managed'
    ) => {
        const action = status === 'Active'
            ? (source === 'pending' ? 'aprobar' : 'reactivar')
            : (source === 'pending' ? 'rechazar' : 'desactivar');

        if (!confirm(`¿Estás seguro de que deseas ${action} este comercio?`)) {
            return;
        }

        try {
            await request(`/api/admin/commerces/${commerceId}/status`, {
                method: 'PUT',
                body: JSON.stringify({ status })
            });

            const message = source === 'pending'
                ? status === 'Active'
                    ? 'Comercio aprobado correctamente.'
                    : 'Solicitud de comercio rechazada.'
                : status === 'Active'
                    ? 'Comercio reactivado correctamente.'
                    : 'Comercio desactivado correctamente.';

            if (source === 'pending') {
                showMessage(message, 'success');
            } else {
                showManagedMessage(message, 'success');
            }

            await loadDashboard();
            await loadPendingCommerces();
            await loadManagedCommerces();

        } catch (error) {
            if (source === 'pending') {
                showMessage(error.message, 'danger');
            } else {
                showManagedMessage(error.message, 'danger');
            }
        }
    };

    // Crear tarjeta de comercio administrable
    const createManagedCommerceCard = (commerce) => {
        const card = document.createElement('article');
        card.className = 'card mb-3 admin-managed-commerce-card';

        const body = document.createElement('div');
        body.className = 'card-body';

        const header = document.createElement('div');
        header.className = 'admin-managed-commerce-header';

        const information = document.createElement('div');

        const title = createTextElement(
            'h5',
            'card-title',
            commerce.name || 'Comercio sin nombre'
        );

        const type = createTextElement(
            'p',
            'mb-1 text-muted',
            `Tipo: ${commerce.type?.name || 'No especificado'}`
        );

        information.append(title, type);

        const status = createTextElement(
            'span',
            commerce.status === 'Active'
                ? 'badge bg-success'
                : 'badge bg-secondary',
            commerce.status === 'Active' ? 'Activo' : 'Inactivo'
        );

        header.append(information, status);

        const owner = createTextElement(
            'p',
            'mb-1',
            `Propietario: ${commerce.owner?.name || 'No disponible'}`
        );

        const ownerEmail = createTextElement(
            'p',
            'mb-1 text-muted',
            `Correo del propietario: ${commerce.owner?.email || 'No disponible'}`
        );

        const phone = createTextElement(
            'p',
            'mb-1 text-muted',
            `Teléfono: ${commerce.phone || 'No registrado'}`
        );

        const email = createTextElement(
            'p',
            'mb-1 text-muted',
            `Correo del comercio: ${commerce.email || 'No registrado'}`
        );

        const address = createTextElement(
            'p',
            'mb-1 text-muted',
            `Dirección: ${formatAddress(commerce.address)}`
        );

        const openingStatus = createTextElement(
            'p',
            'mb-3 text-muted',
            commerce.isOpen
                ? 'Estado del negocio: Abierto'
                : 'Estado del negocio: Cerrado'
        );

        const actions = document.createElement('div');
        actions.className = 'admin-managed-commerce-actions';

        const editButton = createTextElement(
            'button',
            'btn btn-outline-primary btn-sm',
            'Editar información'
        );

        editButton.type = 'button';

        editButton.addEventListener('click', () => {
            openEditCommerce(commerce);
        });

        const toggleButton = createTextElement(
            'button',
            commerce.status === 'Active'
                ? 'btn btn-outline-danger btn-sm'
                : 'btn btn-success btn-sm',
            commerce.status === 'Active'
                ? 'Desactivar'
                : 'Reactivar'
        );

        toggleButton.type = 'button';

        toggleButton.addEventListener('click', () => {
            updateCommerceStatus(
                commerce._id,
                commerce.status === 'Active' ? 'Inactive' : 'Active'
            );
        });

        const deleteButton = createTextElement(
            'button',
            'btn btn-danger btn-sm',
            'Eliminar'
        );

        deleteButton.type = 'button';

        deleteButton.addEventListener('click', () => {
            deleteCommerce(commerce._id, commerce.name);
        });

        actions.append(editButton, toggleButton, deleteButton);

        body.append(
            header,
            owner,
            ownerEmail,
            phone,
            email,
            address,
            openingStatus,
            actions
        );

        card.appendChild(body);

        return card;
    };

    // Cargar comercios activos o inactivos
    const loadManagedCommerces = async () => {
        if (!managedCommercesList) return;

        const status = commerceStatusFilter.value;

        managedCommercesList.textContent = 'Cargando comercios...';

        try {
            const data = await request(
                `/api/admin/commerces?status=${encodeURIComponent(status)}`
            );

            managedCommercesList.replaceChildren();

            if (!data.commerces || data.commerces.length === 0) {
                managedCommercesList.textContent =
                    status === 'Active'
                        ? 'No hay comercios activos registrados.'
                        : 'No hay comercios inactivos registrados.';

                return;
            }

            data.commerces.forEach(commerce => {
                managedCommercesList.appendChild(
                    createManagedCommerceCard(commerce)
                );
            });

        } catch (error) {
            managedCommercesList.textContent = error.message;
        }
    };

    // Abrir formulario de edición de comercio
    const openEditCommerce = (commerce) => {
        const address = commerce.address || {};

        document.getElementById('editCommerceId').value = commerce._id;
        document.getElementById('editCommerceName').value = commerce.name || '';
        document.getElementById('editCommerceDescription').value =
            commerce.description || '';

        document.getElementById('editCommercePhone').value =
            commerce.phone || '';

        document.getElementById('editCommerceEmail').value =
            commerce.email || '';

        document.getElementById('editCommerceStreet').value =
            address.street || '';

        document.getElementById('editCommerceSector').value =
            address.sector || '';

        document.getElementById('editCommerceCity').value =
            address.city || '';

        document.getElementById('editCommerceProvince').value =
            address.province || '';

        document.getElementById('editCommerceReference').value =
            address.reference || '';

        editCommerceMessage.textContent = '';
        editCommerceMessage.className = '';

        editCommerceDialog.showModal();
    };

    // Guardar cambios de un comercio
    const saveCommerceChanges = async (event) => {
        event.preventDefault();

        const commerceId = document.getElementById('editCommerceId').value;

        const commerceData = {
            name: document.getElementById('editCommerceName').value.trim(),
            description: document.getElementById('editCommerceDescription').value.trim(),
            phone: document.getElementById('editCommercePhone').value.trim(),
            email: document.getElementById('editCommerceEmail').value.trim(),

            address: {
                street: document.getElementById('editCommerceStreet').value.trim(),
                sector: document.getElementById('editCommerceSector').value.trim(),
                city: document.getElementById('editCommerceCity').value.trim(),
                province: document.getElementById('editCommerceProvince').value.trim(),
                reference: document.getElementById('editCommerceReference').value.trim()
            }
        };

        if (!commerceData.name) {
            showEditMessage('El nombre del comercio es obligatorio.');
            return;
        }

        saveCommerceChangesButton.disabled = true;
        saveCommerceChangesButton.textContent = 'Guardando...';

        try {
            const data = await request(
                `/api/admin/commerces/${commerceId}`,
                {
                    method: 'PUT',
                    body: JSON.stringify(commerceData)
                }
            );

            editCommerceDialog.close();

            showManagedMessage(
                data.message || 'Información del comercio actualizada correctamente.',
                'success'
            );

            await loadManagedCommerces();
            await loadDashboard();

        } catch (error) {
            showEditMessage(error.message, 'danger');

        } finally {
            saveCommerceChangesButton.disabled = false;
            saveCommerceChangesButton.textContent = 'Guardar cambios';
        }
    };

    // Eliminar un comercio
    const deleteCommerce = async (commerceId, commerceName) => {
        const confirmed = confirm(
            `¿Estás seguro de que deseas eliminar el comercio "${commerceName}"?\n\n` +
            'Esta acción eliminará sus productos, categorías, favoritos y otros datos relacionados.\n\n' +
            'Los comercios que tengan pedidos históricos no podrán eliminarse, para proteger el historial de la plataforma.\n\n' +
            'Esta acción no se puede deshacer.'
        );

        if (!confirmed) return;

        try {
            const data = await request(
                `/api/admin/commerces/${commerceId}`,
                { method: 'DELETE' }
            );

            showManagedMessage(
                data.message || 'Comercio eliminado correctamente.',
                'success'
            );

            await loadDashboard();
            await loadPendingCommerces();
            await loadManagedCommerces();

        } catch (error) {
            showManagedMessage(error.message, 'danger');
        }
    };

    // Actualizar solicitudes pendientes
    document.getElementById('refreshCommerces')
        .addEventListener('click', async () => {
            await loadDashboard();
            await loadPendingCommerces();
        });

    // Actualizar repartidores
    document.getElementById('refreshDeliveries')
        .addEventListener('click', async () => {
            await loadDashboard();
            await loadDeliveries();
        });

    // Actualizar gestión de comercios
    document.getElementById('refreshManagedCommerces')
        .addEventListener('click', loadManagedCommerces);

    // Cambiar filtro de comercios
    commerceStatusFilter.addEventListener('change', loadManagedCommerces);

    // Eventos del formulario de edición de comercios
    editCommerceForm.addEventListener('submit', saveCommerceChanges);

    document.getElementById('closeEditCommerce')
        .addEventListener('click', () => {
            editCommerceDialog.close();
        });

    document.getElementById('cancelEditCommerce')
        .addEventListener('click', () => {
            editCommerceDialog.close();
        });

    // Eventos del formulario de edición de repartidores
    editDeliveryForm.addEventListener('submit', saveDeliveryChanges);

    document.getElementById('closeEditDelivery')
        .addEventListener('click', () => {
            editDeliveryDialog.close();
        });

    document.getElementById('cancelEditDelivery')
        .addEventListener('click', () => {
            editDeliveryDialog.close();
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
    loadManagedCommerces();
});
