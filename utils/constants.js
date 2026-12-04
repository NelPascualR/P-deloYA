
const USER_ROLES = {
    ADMIN: 'Admin',
    CLIENT: 'Client',
    DELIVERY: 'Delivery',
    COMMERCE: 'Commerce'
};

const ORDER_STATUS = {
    PENDING: 'Pending',
    IN_PROGRESS: 'InProgress',
    COMPLETED: 'Completed',
    CANCELLED: 'Cancelled'
};

const USER_STATUS = {
    ACTIVE: 'Active',
    INACTIVE: 'Inactive',
    SUSPENDED: 'Suspended'
};

module.exports = {
    USER_ROLES,
    ORDER_STATUS,
    USER_STATUS
};
