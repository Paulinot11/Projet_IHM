import api from './api'

export const medicamentService = {
  getAll: (params) => 
    api.get('/medicaments', { params }).then(res => res.data),
  
  getById: (id) =>
    api.get(`/medicaments/${id}`).then(res => res.data),
  
  create: (data) =>
    api.post('/medicaments', data).then(res => res.data),
  
  update: (id, data) =>
    api.put(`/medicaments/${id}`, data).then(res => res.data),
  
  delete: (id) =>
    api.delete(`/medicaments/${id}`).then(res => res.data),
  
  search: (params) =>
    api.get('/medicaments/search', { params }).then(res => res.data),
  
  getStockCritique: () =>
    api.get('/medicaments/stock-critique').then(res => res.data)
}