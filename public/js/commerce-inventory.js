
document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('pideloyaToken');
    const user = JSON.parse(localStorage.getItem('pideloyaUser') || 'null');

    const commerceSelector = document.getElementById('commerceSelector');
    const inventoryMessage = document.getElementById('inventoryMessage');

    const categoryForm = document.getElementById('categoryForm');
    const categoryId = document.getElementById('categoryId');
    const categoryName = document.getElementById('categoryName');
    const categoryDescription = document.getElementById('categoryDescription');
    const categorySubmit = document.getElementById('categorySubmit');
    const categoriesTableBody = document.getElementById('categoriesTableBody');

    const productForm = document.getElementById('productForm');
    const productId = document.getElementById('productId');
    const productName = document.getElementById('productName');
    const productCategory = document.getElementById('productCategory');
    const productPrice = document.getElementById('productPrice');
    const productStock = document.getElementById('productStock');
    const productDescription = document.getElementById('productDescription');
    const productImage = document.getElementById('productImage');
    const productSubmit = document.getElementById('productSubmit');
    const cancelProductEdit = document.getElementById('cancelProductEdit');
    const productsTableBody = document.getElementById('productsTableBody');

    let currentCommerceId = null;
    let categories = [];
    let products = [];

    // Verificar sesión y rol
    if (!token || !user || user.role !== 'Commerce') {
        window.location.href = '/';
        return;
    }

    // Mostrar mensajes
    const showMessage = (message, type = 'success') => {
        inventoryMessage.textContent = message;
        inventoryMessage.className = `alert alert-${type}`;
        inventoryMessage.scrollIntoView({
            behavior: 'smooth',
            block: 'nearest'
        });
    };

    // Ocultar mensajes
    const hideMessage = () => {
        inventoryMessage.textContent = '';
        inventoryMessage.className = 'alert d-none';
    };

    // Solicitudes a la API
    const apiRequest = async (url, options = {}) => {
        const response = await fetch(url, {
            ...options,
            headers: {
                ...(options.body instanceof FormData
                    ? {}
                    : { 'Content-Type': 'application/json' }),
                Authorization: `Bearer ${token}`,
                ...options.headers
            }
        });

        const data = await response.json().catch(() => ({
            success: false,
            message: 'El servidor devolvió una respuesta inválida'
        }));

        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'No se pudo completar la operación');
        }

        return data;
    };

    // Crear elementos de texto de forma segura
    const createCell = (text) => {
        const cell = document.createElement('td');
        cell.textContent = text ?? '';
        return cell;
    };

    const createButton = (text, className, action) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = className;
        button.textContent = text;
        button.addEventListener('click', action);
        return button;
    };

    // Cargar comercios propios
    const loadCommerces = async () => {
        try {
            const data = await apiRequest('/api/commerces/my');
            const activeCommerces = (data.commerces || []).filter(
                commerce => commerce.status === 'Active'
            );

            commerceSelector.replaceChildren();

            if (!activeCommerces.length) {
                const option = document.createElement('option');
                option.value = '';
                option.textContent = 'No tienes comercios activos';
                commerceSelector.appendChild(option);

                showMessage('No tienes un comercio activo para administrar.', 'warning');
                return;
            }

            activeCommerces.forEach(commerce => {
                const option = document.createElement('option');
                option.value = commerce._id;
                option.textContent = commerce.name;
                commerceSelector.appendChild(option);
            });

            currentCommerceId = activeCommerces[0]._id;
            commerceSelector.value = currentCommerceId;

            await loadInventory();

        } catch (error) {
            showMessage(error.message, 'danger');
        }
    };

    // Cargar categorías y productos
    const loadInventory = async () => {
        if (!currentCommerceId) return;

        hideMessage();

        try {
            await Promise.all([
                loadCategories(),
                loadProducts()
            ]);
        } catch (error) {
            showMessage(error.message, 'danger');
        }
    };

    // Cargar categorías activas
    const loadCategories = async () => {
        const data = await apiRequest(
            `/api/categories/commerce/${currentCommerceId}`
        );

        categories = data.categories || [];

        renderCategories();
        populateCategorySelector();
    };

    // Mostrar categorías
    const renderCategories = () => {
        categoriesTableBody.replaceChildren();

        if (!categories.length) {
            const row = document.createElement('tr');
            row.appendChild(createCell('Todavía no tienes categorías.'));
            categoriesTableBody.appendChild(row);
            return;
        }

        categories.forEach(category => {
            const row = document.createElement('tr');

            row.appendChild(createCell(category.name));
            row.appendChild(createCell(category.description || 'Sin descripción'));

            const actions = document.createElement('td');

            actions.appendChild(createButton(
                'Editar',
                'btn btn-sm btn-outline-primary me-2',
                () => editCategory(category)
            ));

            actions.appendChild(createButton(
                'Desactivar',
                'btn btn-sm btn-outline-danger',
                () => deactivateCategory(category)
            ));

            row.appendChild(actions);
            categoriesTableBody.appendChild(row);
        });
    };

    // Cargar categorías en el formulario de productos
    const populateCategorySelector = () => {
        productCategory.replaceChildren();

        const placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = 'Selecciona una categoría';
        productCategory.appendChild(placeholder);

        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category._id;
            option.textContent = category.name;
            productCategory.appendChild(option);
        });
    };

    // Crear o actualizar categoría
    categoryForm.addEventListener('submit', async event => {
        event.preventDefault();

        if (!currentCommerceId) return;

        const id = categoryId.value;

        const body = {
            name: categoryName.value.trim(),
            description: categoryDescription.value.trim()
        };

        try {
            if (id) {
                await apiRequest(`/api/categories/${id}`, {
                    method: 'PUT',
                    body: JSON.stringify(body)
                });

                showMessage('Categoría actualizada correctamente.');
            } else {
                await apiRequest(`/api/categories/commerce/${currentCommerceId}`, {
                    method: 'POST',
                    body: JSON.stringify(body)
                });

                showMessage('Categoría creada correctamente.');
            }

            categoryForm.reset();
            categoryId.value = '';
            categorySubmit.textContent = 'Crear categoría';

            await loadCategories();

        } catch (error) {
            showMessage(error.message, 'danger');
        }
    });

    // Preparar edición de categoría
    const editCategory = category => {
        categoryId.value = category._id;
        categoryName.value = category.name;
        categoryDescription.value = category.description || '';
        categorySubmit.textContent = 'Guardar cambios';

        categoryForm.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
        });
    };

    // Desactivar categoría
    const deactivateCategory = async category => {
        const confirmed = window.confirm(
            `¿Deseas desactivar la categoría "${category.name}"?`
        );

        if (!confirmed) return;

        try {
            await apiRequest(`/api/categories/${category._id}`, {
                method: 'DELETE'
            });

            showMessage('Categoría desactivada correctamente.');
            await loadCategories();
            await loadProducts();

        } catch (error) {
            showMessage(error.message, 'danger');
        }
    };

    // Cargar inventario completo
    const loadProducts = async () => {
        const data = await apiRequest(
            `/api/products/manage/commerce/${currentCommerceId}`
        );

        products = data.products || [];
        renderProducts();
    };

    // Mostrar productos
    const renderProducts = () => {
        productsTableBody.replaceChildren();

        if (!products.length) {
            const row = document.createElement('tr');
            const cell = createCell('Todavía no tienes productos registrados.');
            cell.colSpan = 7;
            cell.className = 'text-center text-muted';
            row.appendChild(cell);
            productsTableBody.appendChild(row);
            return;
        }

        products.forEach(product => {
            const row = document.createElement('tr');

            const imageCell = document.createElement('td');

            if (product.image) {
                const image = document.createElement('img');
                image.src = product.image;
                image.alt = product.name;
                image.width = 55;
                image.height = 55;
                image.style.objectFit = 'cover';
                image.className = 'rounded';
                imageCell.appendChild(image);
            } else {
                imageCell.textContent = 'Sin imagen';
            }

            row.appendChild(imageCell);
            row.appendChild(createCell(product.name));

            row.appendChild(createCell(
                product.category?.name || 'Sin categoría'
            ));

            row.appendChild(createCell(
                `RD$ ${Number(product.price).toFixed(2)}`
            ));

            row.appendChild(createCell(String(product.stock)));

            const statusCell = document.createElement('td');

            if (product.status === 'Inactive') {
                statusCell.textContent = 'Inactivo';
            } else if (Number(product.stock) <= 0) {
                statusCell.textContent = 'Agotado';
            } else if (product.isAvailable) {
                statusCell.textContent = 'Disponible';
            } else {
                statusCell.textContent = 'No disponible';
            }

            row.appendChild(statusCell);

            const actions = document.createElement('td');

            actions.appendChild(createButton(
                'Editar',
                'btn btn-sm btn-outline-primary me-2 mb-1',
                () => editProduct(product)
            ));

            if (product.status === 'Active') {
                actions.appendChild(createButton(
                    'Desactivar',
                    'btn btn-sm btn-outline-danger mb-1',
                    () => deactivateProduct(product)
                ));
            }

            row.appendChild(actions);
            productsTableBody.appendChild(row);
        });
    };

    // Crear o actualizar producto
    productForm.addEventListener('submit', async event => {
        event.preventDefault();

        if (!currentCommerceId) return;

        const id = productId.value;
        const formData = new FormData();

        formData.append('name', productName.value.trim());
        formData.append('category', productCategory.value);
        formData.append('price', productPrice.value);
        formData.append('stock', productStock.value);
        formData.append('description', productDescription.value.trim());

        if (productImage.files[0]) {
            formData.append('image', productImage.files[0]);
        }

        try {
            if (id) {
                await apiRequest(`/api/products/${id}`, {
                    method: 'PUT',
                    body: formData
                });

                showMessage('Producto actualizado correctamente.');
            } else {
                await apiRequest(`/api/products/commerce/${currentCommerceId}`, {
                    method: 'POST',
                    body: formData
                });

                showMessage('Producto creado correctamente.');
            }

            resetProductForm();
            await loadProducts();

        } catch (error) {
            showMessage(error.message, 'danger');
        }
    });

    // Preparar edición de producto
    const editProduct = product => {
        if (product.status === 'Inactive') {
            showMessage(
                'Este producto está inactivo. No se puede editar desde este formulario.',
                'warning'
            );
            return;
        }

        productId.value = product._id;
        productName.value = product.name;
        productCategory.value = product.category?._id || '';
        productPrice.value = product.price;
        productStock.value = product.stock;
        productDescription.value = product.description || '';
        productImage.value = '';

        productSubmit.textContent = 'Guardar cambios';
        cancelProductEdit.classList.remove('d-none');

        productForm.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
        });
    };

    // Limpiar formulario de producto
    const resetProductForm = () => {
        productForm.reset();
        productId.value = '';
        productStock.value = 0;
        productSubmit.textContent = 'Crear producto';
        cancelProductEdit.classList.add('d-none');
    };

    cancelProductEdit.addEventListener('click', resetProductForm);

    // Desactivar producto
    const deactivateProduct = async product => {
        const confirmed = window.confirm(
            `¿Deseas desactivar el producto "${product.name}"?`
        );

        if (!confirmed) return;

        try {
            await apiRequest(`/api/products/${product._id}`, {
                method: 'DELETE'
            });

            showMessage('Producto desactivado correctamente.');
            await loadProducts();

        } catch (error) {
            showMessage(error.message, 'danger');
        }
    };

    // Cambiar comercio seleccionado
    commerceSelector.addEventListener('change', async () => {
        currentCommerceId = commerceSelector.value;

        categoryForm.reset();
        categoryId.value = '';
        categorySubmit.textContent = 'Crear categoría';

        resetProductForm();

        await loadInventory();
    });

    // Cargar datos iniciales
    loadCommerces();
});
