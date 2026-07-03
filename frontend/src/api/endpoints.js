import api from './axios';

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
};

export const adminApi = {
  dashboard: () => api.get('/admin/dashboard'),
  createDoctor: (data) => api.post('/admin/doctors', data),
  listDoctors: () => api.get('/admin/doctors'),
  getDoctor: (id) => api.get(`/admin/doctors/${id}`),
  updateDoctor: (id, data) => api.put(`/admin/doctors/${id}`, data),
  deactivateDoctor: (id) => api.delete(`/admin/doctors/${id}`),
  addLeave: (id, data) => api.post(`/admin/doctors/${id}/leave`, data),
  removeLeave: (id, date) => api.delete(`/admin/doctors/${id}/leave/${date}`),
  listPatients: () => api.get('/admin/patients'),
};

export const doctorApi = {
  search: (params) => api.get('/doctors', { params }),
  getById: (id) => api.get(`/doctors/${id}`),
  getSlots: (id, date) => api.get(`/doctors/${id}/slots`, { params: { date } }),
  myProfile: () => api.get('/doctor/me/profile'),
  updateMyProfile: (data) => api.put('/doctor/me/profile', data),
  myAppointments: (params) => api.get('/doctor/me/appointments', { params }),
  getMyAppointment: (id) => api.get(`/doctor/me/appointments/${id}`),
  submitVisit: (id, data) => api.post(`/doctor/me/appointments/${id}/visit`, data),
  regenerateSummary: (id) => api.post(`/doctor/me/appointments/${id}/regenerate-pre-visit-summary`),
};

export const patientApi = {
  myProfile: () => api.get('/patient/me/profile'),
  updateMyProfile: (data) => api.put('/patient/me/profile', data),
  holdSlot: (data) => api.post('/patient/me/appointments/hold', data),
  confirmBooking: (id, data) => api.post(`/patient/me/appointments/${id}/confirm`, data),
  myAppointments: (params) => api.get('/patient/me/appointments', { params }),
  getMyAppointment: (id) => api.get(`/patient/me/appointments/${id}`),
  cancelAppointment: (id, data) => api.delete(`/patient/me/appointments/${id}`, { data }),
  getCalendarConnectUrl: () => api.get('/patient/me/calendar/connect'),
};
