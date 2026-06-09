import { useState } from 'react'
import Modal from '../common/Modal'
import { rapportService } from '../../services/rapportService'
import toast from 'react-hot-toast'

const RapportModal = ({ isOpen, type, onClose }) => {
  const [loading, setLoading] = useState(false)
  const [dateRange, setDateRange] = useState({ dateDebut: '', dateFin: '' })

  const titles = {
    rapportStock: 'Générer rapport de stock',
    rapportVentes: 'Générer rapport de ventes',
    exportDonnees: 'Exporter les données'
  }

  const handleExport = async () => {
    setLoading(true)
    try {
      let blob
      let filename
      
      if (type === 'rapportStock') {
        blob = await rapportService.exportPDFStock()
        filename = `rapport-stock-${new Date().toISOString()}.pdf`
      } else if (type === 'rapportVentes') {
        if (!dateRange.dateDebut || !dateRange.dateFin) {
          toast.error('Veuillez sélectionner une période')
          setLoading(false)
          return
        }
        blob = await rapportService.exportExcelMouvements(dateRange)
        filename = `rapport-ventes-${new Date().toISOString()}.xlsx`
      } else {
        blob = await rapportService.exportCSV('medicaments')
        filename = `export-donnees-${new Date().toISOString()}.csv`
      }
      
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', filename)
      document.body.appendChild(link)
      link.click()
      link.remove()
      toast.success('Rapport généré avec succès')
      onClose()
    } catch (error) {
      toast.error('Erreur lors de la génération')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={titles[type] || 'Générer rapport'}>
      <div className="space-y-4">
        {(type === 'rapportVentes') && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Date début</label>
              <input
                type="date"
                value={dateRange.dateDebut}
                onChange={(e) => setDateRange({ ...dateRange, dateDebut: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">Date fin</label>
              <input
                type="date"
                value={dateRange.dateFin}
                onChange={(e) => setDateRange({ ...dateRange, dateFin: e.target.value })}
                className="input"
              />
            </div>
          </div>
        )}

        <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
          <p className="text-sm text-blue-700 dark:text-blue-300">
            {type === 'rapportStock' && '📊 Un rapport PDF complet de l\'inventaire sera généré.'}
            {type === 'rapportVentes' && '📈 Un rapport Excel des ventes sur la période sélectionnée sera généré.'}
            {type === 'exportDonnees' && '📁 Un fichier CSV avec toutes les données sera téléchargé.'}
          </p>
        </div>

        <div className="flex justify-end space-x-3 pt-4">
          <button type="button" onClick={onClose} className="btn-secondary">
            Annuler
          </button>
          <button onClick={handleExport} disabled={loading} className="btn-primary">
            {loading ? 'Génération...' : 'Générer le rapport'}
          </button>
        </div>
      </div>
    </Modal>
  )
}

export default RapportModal