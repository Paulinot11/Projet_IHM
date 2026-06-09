import api from './api'

export const mouvementService = {
  getHistorique: (params) =>
    api.get('/mouvements', { params }).then(res => res.data),
  
  getStats: () =>
    api.get('/mouvements/stats').then(res => res.data),
  
  enregistrerVente: (data) =>
    api.post('/mouvements/vente', data).then(res => res.data),
  
  enregistrerEntree: (data) =>
    api.post('/mouvements/entree', data).then(res => res.data),
  
  enregistrerPerte: (data) =>
    api.post('/mouvements/perte', data).then(res => res.data),
  
  ajusterInventaire: (data) =>
    api.post('/mouvements/ajustement', data).then(res => res.data),
  
  annulerMouvement: (id, data) =>
    api.delete(`/mouvements/${id}/annuler`, { data }).then(res => res.data)
}