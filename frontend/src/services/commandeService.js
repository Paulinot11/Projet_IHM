import api from './api'

export const commandeService = {
  getAll: (params) =>
    api.get('/commandes', { params }).then(res => res.data),
  
  getById: (id) =>
    api.get(`/commandes/${id}`).then(res => res.data),
  
  create: (data) =>
    api.post('/commandes', data).then(res => res.data),
  
  update: (id, data) =>
    api.put(`/commandes/${id}`, data).then(res => res.data),
  
  soumettreValidation: (id) =>
    api.post(`/commandes/${id}/soumettre`).then(res => res.data),
  
  valider: (id, data) =>
    api.post(`/commandes/${id}/valider`, data).then(res => res.data),
  
  rejeter: (id, data) =>
    api.post(`/commandes/${id}/rejeter`, data).then(res => res.data),
  
  annuler: (id, data) =>
    api.post(`/commandes/${id}/annuler`, data).then(res => res.data),
  
  recevoir: (id, data) =>
    api.post(`/commandes/${id}/recevoir`, data).then(res => res.data),
  
  getStats: () =>
    api.get('/commandes/stats').then(res => res.data)
}