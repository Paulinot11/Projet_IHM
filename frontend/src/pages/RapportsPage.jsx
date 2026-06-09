import { useState } from 'react'
import { rapportService } from '../services/rapportService'
import Button from '../components/common/Button'
import { FiFileText, FiFile, FiDownload, FiCalendar, FiPrinter } from 'react-icons/fi'
import toast from 'react-hot-toast'

const RapportsPage = () => {
  const [loading, setLoading] = useState(false)
  const [dateRange, setDateRange] = useState({
    dateDebut: '',
    dateFin: ''
  })

  const handleExport = async (type, format) => {
    setLoading(true)
    try {
      let blob
      let filename

      if (format === 'pdf') {
        if (type === 'stock') {
          blob = await rapportService.exportPDFStock()
          filename = `rapport-stock-${new Date().toISOString()}.pdf`
        }
      } else if (format === 'excel') {
        if (type === 'mouvements') {
          blob = await rapportService.exportExcelMouvements(dateRange)
          filename = `rapport-mouvements-${new Date().toISOString()}.xlsx`
        }
      } else if (format === 'csv') {
        blob = await rapportService.exportCSV(type)
        filename = `${type}-${new Date().toISOString()}.csv`
      }

      if (blob) {
        const url = window.URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.setAttribute('download', filename)
        document.body.appendChild(link)
        link.click()
        link.remove()
        toast.success('Rapport généré avec succès')
      }
    } catch (error) {
      toast.error('Erreur lors de la génération du rapport')
    } finally {
      setLoading(false)
    }
  }

  const reports = [
    {
      title: 'Inventaire des stocks',
      description: 'Liste complète des médicaments avec stock et valeur',
      icon: FiFileText,
      formats: ['pdf'],
      type: 'stock'
    },
    {
      title: 'Mouvements de stock',
      description: 'Historique des entrées et sorties sur une période',
      icon: FiFile,
      formats: ['excel', 'csv'],
      type: 'mouvements',
      hasDateRange: true
    },
    {
      title: 'Médicaments',
      description: 'Export de la liste des médicaments',
      icon: FiFile,
      formats: ['csv'],
      type: 'medicaments'
    }
  ]

  const formatLabels = {
    pdf: { label: 'PDF', icon: FiFileText, color: 'bg-red-600' },
    excel: { label: 'Excel', icon: FiFile, color: 'bg-green-600' },
    csv: { label: 'CSV', icon: FiDownload, color: 'bg-blue-600' }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
          Rapports & Exports
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Générez des rapports personnalisés au format PDF, Excel ou CSV
        </p>
      </div>

      {/* Filtres pour rapports avec date range */}
      <div className="card mb-6">
        <h3 className="text-md font-semibold text-gray-800 dark:text-white mb-4">
          Période (pour les mouvements)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="label">Date début</label>
            <div className="relative">
              <FiCalendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="date"
                value={dateRange.dateDebut}
                onChange={(e) => setDateRange({ ...dateRange, dateDebut: e.target.value })}
                className="input pl-10"
              />
            </div>
          </div>
          <div>
            <label className="label">Date fin</label>
            <div className="relative">
              <FiCalendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="date"
                value={dateRange.dateFin}
                onChange={(e) => setDateRange({ ...dateRange, dateFin: e.target.value })}
                className="input pl-10"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Liste des rapports */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {reports.map((report, index) => (
          <div key={index} className="card hover:shadow-xl transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 bg-emerald-100 dark:bg-emerald-900 rounded-lg">
                <report.icon className="text-emerald-600 dark:text-emerald-400" size={24} />
              </div>
              <span className="text-2xl">📊</span>
            </div>
            
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-2">
              {report.title}
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              {report.description}
            </p>

            <div className="flex flex-wrap gap-2">
              {report.formats.map(format => {
                const FormatIcon = formatLabels[format].icon
                return (
                  <button
                    key={format}
                    onClick={() => handleExport(report.type, format)}
                    disabled={loading || (report.hasDateRange && (!dateRange.dateDebut || !dateRange.dateFin))}
                    className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-white ${formatLabels[format].color} hover:opacity-90 disabled:opacity-50`}
                  >
                    <FormatIcon size={16} />
                    <span>{formatLabels[format].label}</span>
                  </button>
                )
              })}
            </div>

            {report.hasDateRange && (!dateRange.dateDebut || !dateRange.dateFin) && (
              <p className="text-xs text-orange-500 mt-3">
                * Sélectionnez une période pour exporter
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Impression rapide */}
      <div className="card mt-6 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
              Impression rapide
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Générer un rapport d'inventaire pour impression
            </p>
          </div>
          <Button
            variant="primary"
            icon={FiPrinter}
            onClick={() => window.print()}
          >
            Imprimer la page
          </Button>
        </div>
      </div>
    </div>
  )
}

export default RapportsPage