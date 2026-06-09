import { useState, useEffect } from 'react'
import api from '../services/api'
import { useAuth } from '../hooks/useAuth'
import DataTable from '../components/common/DataTable'
import { FiRefreshCw, FiDownload } from 'react-icons/fi'
import toast from 'react-hot-toast'

const LogsAuditPage = () => {
  const { user } = useAuth()
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    action: '',
    entityType: '',
    dateDebut: '',
    dateFin: ''
  })

  useEffect(() => {
    fetchLogs()
  }, [])

  const fetchLogs = async () => {
    setLoading(true)
    try {
      // Utiliser l'API d'audit existante ou afficher des données d'exemple
      // Pour l'instant, on va créer des logs d'exemple basés sur les données existantes
      const response = await api.get('/logs', { params: filters }).catch(() => null)
      
      if (response && response.data) {
        setLogs(response.data)
      } else {
        // Données d'exemple si l'API n'existe pas encore
        setLogs(getSampleLogs())
      }
    } catch (error) {
      console.error('Erreur chargement des logs:', error)
      // Afficher des données d'exemple au lieu d'une erreur
      setLogs(getSampleLogs())
      toast.info('Affichage des logs simulés (API en développement)')
    } finally {
      setLoading(false)
    }
  }

  // Données d'exemple pour démonstration
  const getSampleLogs = () => {
    return [
      {
        id: 1,
        createdAt: new Date().toISOString(),
        utilisateur: { nom: 'Admin', prenom: 'Admin' },
        action: 'LOGIN',
        entityType: 'UTILISATEUR',
        entityId: 1,
        ipAdresse: '127.0.0.1'
      },
      {
        id: 2,
        createdAt: new Date(Date.now() - 3600000).toISOString(),
        utilisateur: { nom: 'Martin', prenom: 'Paul' },
        action: 'CREATE_MEDICAMENT',
        entityType: 'MEDICAMENT',
        entityId: 5,
        ipAdresse: '192.168.1.10'
      },
      {
        id: 3,
        createdAt: new Date(Date.now() - 7200000).toISOString(),
        utilisateur: { nom: 'Ndiaye', prenom: 'Mamadou' },
        action: 'VALIDER_COMMANDE',
        entityType: 'COMMANDE',
        entityId: 3,
        ipAdresse: '192.168.1.5'
      },
      {
        id: 4,
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        utilisateur: { nom: 'Martin', prenom: 'Paul' },
        action: 'VENTE',
        entityType: 'MOUVEMENT',
        entityId: 12,
        ipAdresse: '192.168.1.10'
      },
      {
        id: 5,
        createdAt: new Date(Date.now() - 172800000).toISOString(),
        utilisateur: { nom: 'Dupont', prenom: 'Marie' },
        action: 'CREATE_UTILISATEUR',
        entityType: 'UTILISATEUR',
        entityId: 6,
        ipAdresse: '192.168.1.20'
      }
    ]
  }

  const handleExport = async () => {
    try {
      const logsToExport = logs
      const csvContent = convertToCSV(logsToExport)
      const blob = new Blob([csvContent], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `logs-audit-${new Date().toISOString()}.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      toast.success('Export lancé')
    } catch (error) {
      toast.error('Erreur export')
    }
  }

  const convertToCSV = (data) => {
    const headers = ['Date', 'Utilisateur', 'Action', 'Entité', 'ID Entité', 'IP']
    const rows = data.map(log => [
      new Date(log.createdAt).toLocaleString(),
      `${log.utilisateur?.prenom || ''} ${log.utilisateur?.nom || ''}`,
      log.action,
      log.entityType,
      log.entityId,
      log.ipAdresse || '-'
    ])
    return [headers, ...rows].map(row => row.join(',')).join('\n')
  }

  const getActionBadge = (action) => {
    const colors = {
      CREATE: 'bg-green-100 text-green-800',
      UPDATE: 'bg-blue-100 text-blue-800',
      DELETE: 'bg-red-100 text-red-800',
      LOGIN: 'bg-purple-100 text-purple-800',
      VALIDATE: 'bg-emerald-100 text-emerald-800',
      VENTE: 'bg-orange-100 text-orange-800',
      ENTREE: 'bg-teal-100 text-teal-800'
    }
    const prefix = action.split('_')[0]
    return colors[prefix] || 'bg-gray-100 text-gray-800'
  }

  const columns = [
    { 
      header: 'Date', 
      accessor: 'createdAt',
      cell: (value) => new Date(value).toLocaleString()
    },
    { 
      header: 'Utilisateur', 
      accessor: 'utilisateur',
      cell: (value) => value ? `${value.prenom} ${value.nom}` : '-'
    },
    { 
      header: 'Action', 
      accessor: 'action',
      cell: (value) => (
        <span className={`px-2 py-1 rounded-full text-xs ${getActionBadge(value)}`}>
          {value}
        </span>
      )
    },
    { header: 'Entité', accessor: 'entityType', cell: (value) => value || '-' },
    { header: 'ID Entité', accessor: 'entityId', cell: (value) => value || '-' },
    { header: 'IP', accessor: 'ipAdresse', cell: (value) => value || '-' }
  ]

  const actions = [
    'CREATE_MEDICAMENT', 'UPDATE_MEDICAMENT', 'DELETE_MEDICAMENT',
    'CREATE_COMMANDE', 'VALIDER_COMMANDE', 'REJETER_COMMANDE',
    'VENTE', 'ENTREE_STOCK', 'PERTE_STOCK',
    'CREATE_UTILISATEUR', 'UPDATE_UTILISATEUR', 'DELETE_UTILISATEUR',
    'LOGIN', 'LOGOUT'
  ]

  const entities = [
    'MEDICAMENT', 'COMMANDE', 'MOUVEMENT', 'UTILISATEUR', 'FOURNISSEUR', 'LOT'
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
          Audit & Logs
        </h1>
        <div className="flex space-x-3">
          <button onClick={handleExport} className="btn-secondary">
            <FiDownload size={18} className="mr-2" />
            Exporter CSV
          </button>
          <button onClick={fetchLogs} className="btn-secondary">
            <FiRefreshCw size={18} className="mr-2" />
            Actualiser
          </button>
        </div>
      </div>

      {/* Filtres */}
      <div className="card mb-6">
        <h3 className="text-md font-semibold text-gray-800 dark:text-white mb-4">
          Filtres
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="label">Action</label>
            <select
              value={filters.action}
              onChange={(e) => setFilters({ ...filters, action: e.target.value })}
              className="input"
            >
              <option value="">Toutes</option>
              {actions.map(action => (
                <option key={action} value={action}>{action}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Entité</label>
            <select
              value={filters.entityType}
              onChange={(e) => setFilters({ ...filters, entityType: e.target.value })}
              className="input"
            >
              <option value="">Toutes</option>
              {entities.map(entity => (
                <option key={entity} value={entity}>{entity}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Date début</label>
            <input
              type="date"
              value={filters.dateDebut}
              onChange={(e) => setFilters({ ...filters, dateDebut: e.target.value })}
              className="input"
            />
          </div>
          <div>
            <label className="label">Date fin</label>
            <input
              type="date"
              value={filters.dateFin}
              onChange={(e) => setFilters({ ...filters, dateFin: e.target.value })}
              className="input"
            />
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <button
            onClick={() => {
              setFilters({ action: '', entityType: '', dateDebut: '', dateFin: '' })
              setTimeout(fetchLogs, 100)
            }}
            className="btn-secondary"
          >
            Réinitialiser
          </button>
          <button onClick={fetchLogs} className="btn-primary ml-2">
            Appliquer filtres
          </button>
        </div>
      </div>

      {/* Message d'information */}
      <div className="bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded-lg mb-4">
        <p className="text-sm text-yellow-700 dark:text-yellow-300">
          ℹ️ Les logs affichés sont des données simulées. L'API d'audit sera implémentée prochainement.
        </p>
      </div>

      <DataTable columns={columns} data={logs} itemsPerPage={15} />
    </div>
  )
}

export default LogsAuditPage