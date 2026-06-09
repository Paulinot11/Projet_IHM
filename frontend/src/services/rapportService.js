import api from './api'

export const rapportService = {
  getDashboardStats: () =>
    api.get('/rapports/dashboard/stats').then(res => res.data),
  
  exportPDFStock: () =>
    api.get('/rapports/pdf/stock', { responseType: 'blob' }).then(res => res.data),
  
  exportExcelMouvements: (params) =>
    api.get('/rapports/excel/mouvements', { params, responseType: 'blob' }).then(res => res.data),
  
  exportCSV: (type) =>
    api.get(`/rapports/csv/${type}`, { responseType: 'blob' }).then(res => res.data)
}