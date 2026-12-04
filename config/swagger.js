
const swaggerUi = require('swagger-ui-express');

const response = (description) => ({
    description
});

const pathParameter = (name) => ({
    name,
    in: 'path',
    required: true,
    schema: {
        type: 'string'
    }
});

const operation = (tag, summary, responses = {}, extra = {}) => ({
    tags: [tag],
    summary,
    responses: Object.keys(responses).length
        ? responses
        : {
            200: response('Operación realizada correctamente'),
            400: response('Solicitud incorrecta'),
            401: response('No autenticado'),
            403: response('Acceso denegado'),
            500: response('Error interno del servidor')
        },
    ...extra
});

const jsonBody = (schema) => ({
    required: true,
    content: {
        'application/json': {
            schema
        }
    }
});

const swaggerDocument = {
    openapi: '3.0.0',

    info: {
        title: 'PídeloYA API',
        version: '1.0.0',
        description: 'Documentación completa de la API REST de PídeloYA'
    },

    servers: [
        {
            url: 'http://localhost:3000',
            description: 'Servidor local de desarrollo'
        }
    ],

    components: {
        securitySchemes: {
            BearerAuth: {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT',
                description: 'Introduce tu token JWT'
            }
        }
    },

    security: [
        {
            BearerAuth: []
        }
    ],

    paths: {

        // SISTEMA
        '/health': {
            get: operation(
                'Sistema',
                'Comprobar el estado del servidor',
                {
                    200: response('Servidor funcionando correctamente')
                },
                { security: [] }
            )
        },

        // AUTENTICACIÓN
        '/api/auth/register': {
            post: operation(
                'Autenticación',
                'Registrar una cuenta',
                {
                    201: response('Cuenta registrada correctamente'),
                    409: response('Correo ya registrado')
                },
                {
                    security: [],
                    requestBody: jsonBody({
                        type: 'object',
                        required: ['name', 'email', 'password'],
                        properties: {
                            name: {
                                type: 'string',
                                example: 'Juan Pérez'
                            },
                            email: {
                                type: 'string',
                                example: 'juan@email.com'
                            },
                            password: {
                                type: 'string',
                                example: 'Password123'
                            }
                        }
                    })
                }
            )
        },

        '/api/auth/login': {
            post: operation(
                'Autenticación',
                'Iniciar sesión',
                {
                    200: response('Inicio de sesión exitoso'),
                    401: response('Credenciales incorrectas')
                },
                {
                    security: [],
                    requestBody: jsonBody({
                        type: 'object',
                        required: ['email', 'password'],
                        properties: {
                            email: {
                                type: 'string',
                                example: 'juan@email.com'
                            },
                            password: {
                                type: 'string',
                                example: 'Password123'
                            }
                        }
                    })
                }
            )
        },

        '/api/auth/verify-email/{token}': {
            get: operation(
                'Autenticación',
                'Verificar el correo electrónico',
                {},
                {
                    security: [],
                    parameters: [pathParameter('token')]
                }
            )
        },

        '/api/auth/logout': {
            post: operation(
                'Autenticación',
                'Cerrar sesión',
                {},
                { security: [] }
            )
        },

        '/api/auth/forgot-password': {
            post: operation(
                'Autenticación',
                'Solicitar recuperación de contraseña',
                {},
                { security: [] }
            )
        },

        '/api/auth/reset-password': {
            post: operation(
                'Autenticación',
                'Restablecer contraseña',
                {},
                { security: [] }
            )
        },

        // USUARIOS
        '/api/users/profile': {
            get: operation(
                'Usuarios',
                'Consultar mi perfil'
            ),
            put: operation(
                'Usuarios',
                'Actualizar mi perfil'
            )
        },

        '/api/users/profile/image': {
            put: operation(
                'Usuarios',
                'Actualizar imagen del perfil',
                {},
                {
                    requestBody: {
                        required: true,
                        content: {
                            'multipart/form-data': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        image: {
                                            type: 'string',
                                            format: 'binary'
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            )
        },

        // DIRECCIONES
        '/api/addresses': {
            get: operation(
                'Direcciones',
                'Consultar mis direcciones'
            ),
            post: operation(
                'Direcciones',
                'Registrar una dirección'
            )
        },

        '/api/addresses/{id}': {
            put: operation(
                'Direcciones',
                'Actualizar una dirección',
                {},
                { parameters: [pathParameter('id')] }
            ),
            delete: operation(
                'Direcciones',
                'Eliminar una dirección',
                {},
                { parameters: [pathParameter('id')] }
            )
        },

        // COMERCIOS
        '/api/commerces': {
            get: operation(
                'Comercios',
                'Consultar comercios activos',
                {},
                { security: [] }
            ),
            post: operation(
                'Comercios',
                'Registrar un comercio'
            )
        },

        '/api/commerces/my': {
            get: operation(
                'Comercios',
                'Consultar mis comercios'
            )
        },

        '/api/commerces/{id}': {
            get: operation(
                'Comercios',
                'Consultar un comercio específico',
                {},
                {
                    security: [],
                    parameters: [pathParameter('id')]
                }
            ),
            put: operation(
                'Comercios',
                'Actualizar un comercio',
                {},
                { parameters: [pathParameter('id')] }
            )
        },

        // CATEGORÍAS
        '/api/categories': {
            get: operation(
                'Categorías',
                'Consultar categorías',
                {},
                { security: [] }
            ),
            post: operation(
                'Categorías',
                'Crear una categoría'
            )
        },

        '/api/categories/{id}': {
            put: operation(
                'Categorías',
                'Actualizar una categoría',
                {},
                { parameters: [pathParameter('id')] }
            ),
            delete: operation(
                'Categorías',
                'Desactivar una categoría',
                {},
                { parameters: [pathParameter('id')] }
            )
        },

        // PRODUCTOS
        '/api/products': {
            get: operation(
                'Productos',
                'Consultar productos disponibles',
                {},
                { security: [] }
            ),
            post: operation(
                'Productos',
                'Crear un producto',
                {},
                {
                    requestBody: {
                        required: true,
                        content: {
                            'multipart/form-data': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        image: {
                                            type: 'string',
                                            format: 'binary'
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            )
        },

        '/api/products/{id}': {
            put: operation(
                'Productos',
                'Actualizar un producto',
                {},
                {
                    parameters: [pathParameter('id')],
                    requestBody: {
                        content: {
                            'multipart/form-data': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        image: {
                                            type: 'string',
                                            format: 'binary'
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            ),
            delete: operation(
                'Productos',
                'Desactivar un producto',
                {},
                { parameters: [pathParameter('id')] }
            )
        },

        // FAVORITOS
        '/api/favorites': {
            get: operation(
                'Favoritos',
                'Consultar mis comercios favoritos'
            ),
            post: operation(
                'Favoritos',
                'Agregar un comercio a favoritos'
            )
        },

        '/api/favorites/{commerceId}': {
            delete: operation(
                'Favoritos',
                'Eliminar un comercio de favoritos',
                {},
                { parameters: [pathParameter('commerceId')] }
            )
        },

        // CARRITO
        '/api/cart': {
            get: operation(
                'Carrito',
                'Consultar mi carrito'
            ),
            delete: operation(
                'Carrito',
                'Vaciar mi carrito'
            )
        },

        '/api/cart/items': {
            post: operation(
                'Carrito',
                'Agregar un producto al carrito'
            )
        },

        '/api/cart/items/{productId}': {
            put: operation(
                'Carrito',
                'Actualizar cantidad de un producto',
                {},
                { parameters: [pathParameter('productId')] }
            ),
            delete: operation(
                'Carrito',
                'Eliminar un producto del carrito',
                {},
                { parameters: [pathParameter('productId')] }
            )
        },

        // PEDIDOS
        '/api/orders': {
            post: operation(
                'Pedidos',
                'Crear un pedido desde el carrito',
                {
                    201: response('Pedido creado correctamente'),
                    400: response('No se pudo crear el pedido'),
                    401: response('No autenticado')
                }
            )
        },

        '/api/orders/my': {
            get: operation(
                'Pedidos',
                'Consultar mis pedidos'
            )
        },

        '/api/orders/{id}': {
            get: operation(
                'Pedidos',
                'Consultar un pedido específico',
                {},
                { parameters: [pathParameter('id')] }
            )
        },

        // REPARTIDORES
        '/api/delivery/profile': {
            get: operation(
                'Repartidores',
                'Consultar perfil de repartidor'
            )
        },

        '/api/delivery/availability': {
            put: operation(
                'Repartidores',
                'Cambiar disponibilidad'
            )
        },

        '/api/delivery/orders': {
            get: operation(
                'Repartidores',
                'Consultar pedidos asignados'
            )
        },

        '/api/delivery/orders/{id}/status': {
            put: operation(
                'Repartidores',
                'Actualizar estado de un pedido asignado',
                {},
                { parameters: [pathParameter('id')] }
            )
        },

        // NOTIFICACIONES
        '/api/notifications': {
            get: operation(
                'Notificaciones',
                'Consultar mis notificaciones'
            )
        },

        '/api/notifications/{id}/read': {
            put: operation(
                'Notificaciones',
                'Marcar una notificación como leída',
                {},
                { parameters: [pathParameter('id')] }
            )
        },

        '/api/notifications/read-all': {
            put: operation(
                'Notificaciones',
                'Marcar todas las notificaciones como leídas'
            )
        },

        '/api/notifications/{id}': {
            delete: operation(
                'Notificaciones',
                'Eliminar una notificación',
                {},
                { parameters: [pathParameter('id')] }
            )
        },

        // ADMINISTRACIÓN
        '/api/admin/dashboard': {
            get: operation(
                'Administración',
                'Consultar estadísticas del dashboard'
            )
        },

        '/api/admin/users': {
            get: operation(
                'Administración',
                'Consultar usuarios'
            )
        },

        '/api/admin/users/{id}/status': {
            put: operation(
                'Administración',
                'Actualizar estado de un usuario',
                {},
                { parameters: [pathParameter('id')] }
            )
        },

        '/api/admin/commerces/pending': {
            get: operation(
                'Administración',
                'Consultar comercios pendientes de aprobación'
            )
        },

        '/api/admin/commerces/{id}/status': {
            put: operation(
                'Administración',
                'Actualizar estado de un comercio',
                {},
                { parameters: [pathParameter('id')] }
            )
        },

        // CONFIGURACIONES
        '/api/configurations': {
            get: operation(
                'Configuraciones',
                'Consultar configuraciones'
            ),
            put: operation(
                'Configuraciones',
                'Guardar o actualizar configuración'
            )
        },

        '/api/configurations/{id}': {
            delete: operation(
                'Configuraciones',
                'Eliminar configuración',
                {},
                { parameters: [pathParameter('id')] }
            )
        },

        '/api/configurations/commerce-types': {
            get: operation(
                'Configuraciones',
                'Consultar tipos de comercios'
            ),
            post: operation(
                'Configuraciones',
                'Crear tipo de comercio'
            )
        },

        '/api/configurations/commerce-types/{id}': {
            put: operation(
                'Configuraciones',
                'Actualizar tipo de comercio',
                {},
                { parameters: [pathParameter('id')] }
            ),
            delete: operation(
                'Configuraciones',
                'Eliminar tipo de comercio',
                {},
                { parameters: [pathParameter('id')] }
            )
        },

        // RESEÑAS
        '/api/reviews/commerce/{commerceId}': {
            get: operation(
                'Reseñas',
                'Consultar reseñas de un comercio',
                {},
                {
                    security: [],
                    parameters: [pathParameter('commerceId')]
                }
            )
        },

        '/api/reviews': {
            post: operation(
                'Reseñas',
                'Crear una reseña'
            )
        }
    }
};

module.exports = {
    swaggerUi,
    swaggerDocument
};
