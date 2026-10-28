import api from './api';

// GET /users/my -> { code, message, result: { fullName, email, role, ... } }
export const getMyProfile = () => api.get('/users/my').then((res) => res.data.result);
