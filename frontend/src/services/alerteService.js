import api from './api'

export const alerteService = {
  getAll: (params) =>
    api.get('/alertes', { params }).then(res => res.data),
  
  getNonTraitees: () =>
    api.get('/alertes/non-traitees').then(res => res.data),
  
  getCount: () =>
    api.get('/alertes/count').then(res => res.data),
  
  traiter: (id, data) =>
    api.put(`/alertes/${id}/traiter`, data).then(res => res.data),
  
  genererAlertes: () =>
    api.post('/alertes/generer').then(res => res.data)
}