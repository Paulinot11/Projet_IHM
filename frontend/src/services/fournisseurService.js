import api from './api'

export const fournisseurService = {
  getAll: (params) =>
    api.get('/fournisseurs', { params }).then(res => res.data),
  
  getById: (id) =>
    api.get(`/fournisseurs/${id}`).then(res => res.data),
  
  create: (data) =>
    api.post('/fournisseurs', data).then(res => res.data),
  
  update: (id, data) =>
    api.put(`/fournisseurs/${id}`, data).then(res => res.data),
  
  delete: (id) =>
    api.delete(`/fournisseurs/${id}`).then(res => res.data),
  
  getStats: () =>
    api.get('/fournisseurs/stats').then(res => res.data)
}