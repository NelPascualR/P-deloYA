
document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('pideloyaToken');
    const user = JSON.parse(localStorage.getItem('pideloyaUser') || '{}');

    if (!token || user.role !== 'Client') {
        window.location.href = '/';
        return;
    }

    const API = '/api';
    let commerces = [];
    let addresses = [];
    let currentCommerce = null;

    const $ = (selector) => document.querySelector(selector);

    async function request(url, options = {}) {
        const response = await fetch(`${API}${url}`, {
            ...options,
            headers: {
                Authorization: `Bearer ${token}`,
                ...(options.body instanceof FormData
                    ? {}
                    : { 'Content-Type': 'application/json' }),
                ...options.headers
            }
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.message || data.error || 'Ocurrió un error.');
        }

        return data;
    }

    function getItems(data, keys = []) {
        if (Array.isArray(data)) return data;

        for (const key of keys) {
            if (Array.isArray(data[key])) return data[key];
        }

        if (data.data && Array.isArray(data.data)) return data.data;

        return [];
    }

    function money(value) {
        return new Intl.NumberFormat('es-DO', {
            style: 'currency',
            currency: 'DOP'
        }).format(Number(value || 0));
    }

    function showMessage(container, message, type = 'info') {
        container.innerHTML = `
            <div class="alert alert-${type}">${message}</div>
        `;
    }

    function showSection(section) {
        ['home', 'cart', 'orders', 'addresses'].forEach(name => {
            $(`#section-${name}`).classList.toggle('d-none', name !== section);
        });

        document.querySelectorAll('[data-section]').forEach(button => {
            button.classList.toggle(
                'btn-primary',
                button.dataset.section === section
            );

            button.classList.toggle(
                'btn-light',
                button.dataset.section !== section
            );
        });

        if (section === 'cart') loadCart();
        if (section === 'orders') loadOrders();
        if (section === 'addresses') loadAddresses();
    }

    // Cargar comercios
    async function loadCommerces() {
        const container = $('#commerce-list');

        try {
            const data = await request('/commerces');
            commerces = getItems(data, ['commerces']);

            renderCommerces(commerces);
        } catch (error) {
            showMessage(container, error.message, 'danger');
        }
    }

    // Mostrar comercios
    function renderCommerces(items) {
        const container = $('#commerce-list');

        if (!items.length) {
            container.innerHTML = `
                <div class="col-12">
                    <div class="alert alert-info">
                        No hay comercios disponibles actualmente.
                    </div>
                </div>
            `;
            return;
        }

        container.innerHTML = items.map(commerce => `
            <div class="col-md-6 col-xl-4">
                <div class="card h-100 border-0 shadow-sm rounded-4 overflow-hidden">
                    <div class="bg-light text-center p-4">
                        ${commerce.logo
                            ? `<img src="${commerce.logo}" alt="" style="height:90px;max-width:100%;object-fit:contain">`
                            : '<i class="bi bi-shop fs-1 text-primary"></i>'}
                    </div>

                    <div class="card-body">
                        <h5 class="fw-bold">${commerce.name || 'Comercio'}</h5>

                        <p class="text-muted small">
                            ${commerce.description || 'Descubre sus productos disponibles.'}
                        </p>

                        <button class="btn btn-primary w-100"
                            data-commerce-id="${commerce._id}">
                            Ver productos
                        </button>
                    </div>
                </div>
            </div>
        `).join('');

        container.querySelectorAll('[data-commerce-id]').forEach(button => {
            button.addEventListener('click', () => {
                openCommerce(button.dataset.commerceId);
            });
        });
    }

    // Abrir comercio
    async function openCommerce(id) {
        const commerce = commerces.find(item => item._id === id);

        if (!commerce) return;

        currentCommerce = commerce;

        $('#selected-commerce-name').textContent = commerce.name || 'Productos';
        $('#commerce-list').classList.add('d-none');
        $('#products-section').classList.remove('d-none');

        const container = $('#product-list');

        container.innerHTML = '<p class="text-muted">Cargando productos...</p>';

        try {
            const data = await request(`/products/commerce/${id}`);
            const products = getItems(data, ['products']);

            renderProducts(products);
        } catch (error) {
            showMessage(container, error.message, 'danger');
        }
    }

    // Mostrar productos
    function renderProducts(products) {
        const container = $('#product-list');

        if (!products.length) {
            container.innerHTML = `
                <div class="col-12">
                    <div class="alert alert-info">
                        Este comercio todavía no tiene productos disponibles.
                    </div>
                </div>
            `;
            return;
        }

        container.innerHTML = products.map(product => `
            <div class="col-md-6 col-xl-4">
                <div class="card h-100 border-0 shadow-sm rounded-4 overflow-hidden">
                    ${product.image
                        ? `<img src="${product.image}" class="card-img-top" style="height:170px;object-fit:cover" alt="">`
                        : ''}

                    <div class="card-body">
                        <h5 class="fw-bold">${product.name || 'Producto'}</h5>

                        <p class="text-muted small">
                            ${product.description || ''}
                        </p>

                        <p class="fw-bold text-primary">
                            ${money(product.price)}
                        </p>

                        <button class="btn btn-primary w-100"
                            data-product-id="${product._id}">
                            <i class="bi bi-cart-plus"></i>
                            Agregar al carrito
                        </button>
                    </div>
                </div>
            </div>
        `).join('');

        container.querySelectorAll('[data-product-id]').forEach(button => {
            button.addEventListener('click', () => {
                addToCart(button.dataset.productId);
            });
        });
    }

    // Agregar producto al carrito
    async function addToCart(productId) {
        try {
            await request('/cart/items', {
                method: 'POST',
                body: JSON.stringify({
                    productId,
                    quantity: 1
                })
            });

            alert('Producto agregado al carrito.');

            loadCartCount();
        } catch (error) {
            alert(error.message);
        }
    }

    // Actualizar cantidad del carrito
    async function loadCartCount() {
        try {
            const data = await request('/cart');
            const cart = data.cart || data;
            const items = getItems(cart, ['items', 'products']);

            const count = items.reduce(
                (total, item) => total + Number(item.quantity || 0),
                0
            );

            $('#cart-count').textContent = count;
        } catch (error) {
            console.error('No se pudo consultar el carrito:', error.message);
        }
    }

    // Cargar carrito
    async function loadCart() {
        const container = $('#cart-content');

        container.innerHTML = '<p class="text-muted">Cargando carrito...</p>';

        try {
            const data = await request('/cart');
            const cart = data.cart || data;
            const items = getItems(cart, ['items', 'products']);

            if (!items.length) {
                container.innerHTML = `
                    <div class="alert alert-info">
                        Tu carrito está vacío.
                    </div>
                `;

                $('#cart-count').textContent = '0';

                return;
            }

            const total = items.reduce((sum, item) => {
                const product = item.product || item;

                return sum +
                    Number(product.price || item.price || 0) *
                    Number(item.quantity || 0);
            }, 0);

            container.innerHTML = `
                <div class="card border-0 shadow-sm rounded-4 p-3">
                    ${items.map(item => {
                        const product = item.product || item;
                        const id = product._id || item.productId;

                        return `
                            <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 border-bottom py-3">
                                <div>
                                    <h6 class="fw-bold mb-1">
                                        ${product.name || 'Producto'}
                                    </h6>

                                    <span class="text-muted">
                                        ${money(product.price || item.price)}
                                    </span>
                                </div>

                                <div class="d-flex align-items-center gap-2">
                                    <input
                                        type="number"
                                        min="1"
                                        value="${item.quantity || 1}"
                                        class="form-control"
                                        style="width:75px"
                                        data-quantity-id="${id}"
                                    >

                                    <button
                                        class="btn btn-outline-danger btn-sm"
                                        data-remove-id="${id}">
                                        Eliminar
                                    </button>
                                </div>
                            </div>
                        `;
                    }).join('')}

                    <div class="text-end mt-3">
                        <h5>Total: ${money(total)}</h5>

                        <button id="clear-cart"
                            class="btn btn-outline-danger me-2">
                            Vaciar carrito
                        </button>

                        <button id="checkout-button"
                            class="btn btn-primary">
                            Continuar compra
                        </button>
                    </div>
                </div>
            `;

            container.querySelectorAll('[data-quantity-id]').forEach(input => {
                input.addEventListener('change', () => {
                    updateCartItem(input.dataset.quantityId, input.value);
                });
            });

            container.querySelectorAll('[data-remove-id]').forEach(button => {
                button.addEventListener('click', () => {
                    removeCartItem(button.dataset.removeId);
                });
            });

            $('#clear-cart').addEventListener('click', clearCart);
            $('#checkout-button').addEventListener('click', openCheckout);

        } catch (error) {
            showMessage(container, error.message, 'danger');
        }
    }

    // Actualizar cantidad
    async function updateCartItem(id, quantity) {
        try {
            await request(`/cart/items/${id}`, {
                method: 'PUT',
                body: JSON.stringify({
                    quantity: Number(quantity)
                })
            });

            loadCart();
            loadCartCount();

        } catch (error) {
            alert(error.message);
            loadCart();
        }
    }

    // Eliminar producto del carrito
    async function removeCartItem(id) {
        try {
            await request(`/cart/items/${id}`, {
                method: 'DELETE'
            });

            loadCart();
            loadCartCount();

        } catch (error) {
            alert(error.message);
        }
    }

    // Vaciar carrito
    async function clearCart() {
        if (!confirm('¿Deseas vaciar tu carrito?')) return;

        try {
            await request('/cart', {
                method: 'DELETE'
            });

            loadCart();
            loadCartCount();

        } catch (error) {
            alert(error.message);
        }
    }

    // Cargar direcciones
    async function loadAddresses() {
        const container = $('#addresses-content');

        container.innerHTML = '<p class="text-muted">Cargando direcciones...</p>';

        try {
            const data = await request('/addresses');
            addresses = getItems(data, ['addresses']);

            if (!addresses.length) {
                container.innerHTML = `
                    <div class="alert alert-info">
                        Todavía no tienes direcciones registradas.
                    </div>
                `;
                return;
            }

            container.innerHTML = addresses.map(address => `
                <div class="card border-0 shadow-sm rounded-4 p-3 mb-3">
                    <h6 class="fw-bold">
                        ${address.label || 'Dirección'}
                    </h6>

                    <p class="mb-1">${address.street || ''}</p>

                    <p class="text-muted mb-0">
                        ${address.city || ''}
                    </p>
                </div>
            `).join('');

        } catch (error) {
            showMessage(container, error.message, 'danger');
        }
    }

    // Registrar dirección
    $('#address-form').addEventListener('submit', async event => {
        event.preventDefault();

        const form = new FormData(event.target);
        const address = Object.fromEntries(form.entries());

        try {
            await request('/addresses', {
                method: 'POST',
                body: JSON.stringify(address)
            });

            event.target.reset();

            alert('Dirección guardada correctamente.');

            loadAddresses();

        } catch (error) {
            alert(error.message);
        }
    });

    // Abrir proceso de compra
    async function openCheckout() {
        try {
            const data = await request('/addresses');
            addresses = getItems(data, ['addresses']);

            if (!addresses.length) {
                alert('Primero debes registrar una dirección de entrega.');

                showSection('addresses');

                return;
            }

            $('#checkout-address').innerHTML = addresses.map(address => `
                <option value="${address._id}">
                    ${address.label || 'Dirección'} -
                    ${address.street || ''},
                    ${address.city || ''}
                </option>
            `).join('');

            $('#checkout-message').innerHTML = '';

            bootstrap.Modal.getOrCreateInstance(
                $('#checkout-modal')
            ).show();

        } catch (error) {
            alert(error.message);
        }
    }

    // Confirmar pedido
    $('#confirm-order').addEventListener('click', async () => {
        const addressId = $('#checkout-address').value;
        const notes = $('#checkout-notes').value;

        if (!addressId) {
            alert('Selecciona una dirección.');
            return;
        }

        try {
            const result = await request('/orders', {
                method: 'POST',
                body: JSON.stringify({
                    addressId,
                    notes
                })
            });

            bootstrap.Modal.getOrCreateInstance(
                $('#checkout-modal')
            ).hide();

            alert(result.message || '¡Pedido realizado correctamente!');

            $('#checkout-notes').value = '';

            loadCartCount();
            showSection('orders');

        } catch (error) {
            $('#checkout-message').innerHTML = `
                <div class="alert alert-danger">
                    ${error.message}
                </div>
            `;
        }
    });

    // Cargar pedidos del cliente
    async function loadOrders() {
        const container = $('#orders-content');

        container.innerHTML = '<p class="text-muted">Cargando pedidos...</p>';

        try {
            const data = await request('/orders/my');
            const orders = getItems(data, ['orders']);

            if (!orders.length) {
                container.innerHTML = `
                    <div class="alert alert-info">
                        Todavía no tienes pedidos visibles.
                    </div>
                `;
                return;
            }

            const statusLabels = {
                Pending: 'Pendiente',
                InProgress: 'En proceso',
                Completed: 'Completado',
                Cancelled: 'Cancelado'
            };

            const statusColors = {
                Pending: 'warning',
                InProgress: 'info',
                Completed: 'success',
                Cancelled: 'danger'
            };

            container.innerHTML = orders.map(order => {
                const canCancel = order.status === 'Pending';

                const canHide = [
                    'Completed',
                    'Cancelled'
                ].includes(order.status);

                return `
                    <div class="card border-0 shadow-sm rounded-4 p-3 mb-3">
                        <div class="d-flex justify-content-between flex-wrap gap-2">
                            <h5 class="fw-bold">
                                ${order.orderNumber || 'Pedido'}
                            </h5>

                            <span class="badge bg-${statusColors[order.status] || 'secondary'}">
                                ${statusLabels[order.status] || order.status || 'Pendiente'}
                            </span>
                        </div>

                        <p class="mb-1">
                            ${order.commerce?.name || 'Comercio'}
                        </p>

                        <p class="text-muted small">
                            ${order.createdAt
                                ? new Date(order.createdAt).toLocaleString('es-DO')
                                : ''}
                        </p>

                        <h6 class="fw-bold">
                            ${money(order.total)}
                        </h6>

                        <div class="d-flex flex-wrap gap-2 mt-2">
                            ${canCancel ? `
                                <button
                                    class="btn btn-outline-danger btn-sm"
                                    data-cancel-order="${order._id}">
                                    Cancelar pedido
                                </button>
                            ` : ''}

                            ${canHide ? `
                                <button
                                    class="btn btn-outline-secondary btn-sm"
                                    data-hide-order="${order._id}">
                                    Ocultar pedido
                                </button>
                            ` : ''}
                        </div>
                    </div>
                `;
            }).join('');

            // Cancelar pedidos pendientes
            container.querySelectorAll('[data-cancel-order]').forEach(button => {
                button.addEventListener('click', async () => {
                    const orderId = button.dataset.cancelOrder;

                    if (!confirm(
                        '¿Estás seguro de que deseas cancelar este pedido? Se devolverán los productos al inventario.'
                    )) {
                        return;
                    }

                    button.disabled = true;

                    try {
                        const result = await request(
                            `/orders/${orderId}/cancel`,
                            {
                                method: 'PUT'
                            }
                        );

                        alert(
                            result.message ||
                            'Pedido cancelado correctamente.'
                        );

                        await loadOrders();

                    } catch (error) {
                        alert(error.message);
                        button.disabled = false;
                    }
                });
            });

            // Ocultar pedidos completados o cancelados
            container.querySelectorAll('[data-hide-order]').forEach(button => {
                button.addEventListener('click', async () => {
                    const orderId = button.dataset.hideOrder;

                    if (!confirm(
                        '¿Deseas ocultar este pedido de tu pantalla? El registro seguirá guardado en el sistema.'
                    )) {
                        return;
                    }

                    button.disabled = true;

                    try {
                        const result = await request(
                            `/orders/${orderId}/hide`,
                            {
                                method: 'PUT'
                            }
                        );

                        alert(
                            result.message ||
                            'Pedido ocultado correctamente.'
                        );

                        await loadOrders();

                    } catch (error) {
                        alert(error.message);
                        button.disabled = false;
                    }
                });
            });

        } catch (error) {
            showMessage(container, error.message, 'danger');
        }
    }

    // Navegación
    document.querySelectorAll('[data-section]').forEach(button => {
        button.addEventListener('click', () => {
            showSection(button.dataset.section);
        });
    });

    // Volver a los comercios
    $('#back-commerces').addEventListener('click', () => {
        $('#products-section').classList.add('d-none');
        $('#commerce-list').classList.remove('d-none');

        currentCommerce = null;
    });

    // Buscar comercios
    $('#commerce-search').addEventListener('input', event => {
        const term = event.target.value.toLowerCase();

        renderCommerces(
            commerces.filter(commerce =>
                (commerce.name || '').toLowerCase().includes(term)
            )
        );
    });

    // Cerrar sesión
    $('#logout-button').addEventListener('click', () => {
        localStorage.removeItem('pideloyaToken');
        localStorage.removeItem('pideloyaUser');

        window.location.href = '/';
    });

    // Inicialización
    loadCommerces();
    loadCartCount();
});
