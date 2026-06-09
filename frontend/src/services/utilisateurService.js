import api from './api'

export const utilisateurService = {
  getAll: () => 
    api.get('/auth/utilisateurs').then(res => res.data),
  
  getById: (id) =>
    api.get(`/auth/utilisateurs/${id}`).then(res => res.data),
  
  create: (data) =>
    api.post('/auth/utilisateurs', data).then(res => res.data),
  
  update: (id, data) =>
    api.put(`/auth/utilisateurs/${id}`, data).then(res => res.data),
  
  delete: (id) =>
    api.delete(`/auth/utilisateurs/${id}`).then(res => res.data)
}