import { useState, useEffect } from 'react'
import { alerteService } from '../services/alerteService'
import { useAuth } from '../hooks/useAuth'
import DataTable from '../components/common/DataTable'
import Button from '../components/common/Button'
import { FiRefreshCw, FiCheckCircle, FiAlertTriangle, FiAlertCircle } from 'react-icons/fi'
import toast from 'react-hot-toast'

const AlertesPage = () => {
  const { user } = useAuth()
  const [alertes, setAlertes] = useState([])
  const [loading, setLoading] = useState(true)
  const isChef = user?.role === 'CHEF_RESPONSABLE'

  useEffect(() => {
    fetchAlertes()
  }, [])

  const fetchAlertes = async () => {
    try {
      const data = await alerteService.getAll()
      setAlertes(data.data || data)
    } catch (error) {
      toast.error('Erreur chargement des alertes')
    } finally {
      setLoading(false)
    }
  }

  const handleTraiter = async (id) => {
    try {
      await alerteService.traiter(id, { commentaireTraitement: 'Traité par utilisateur' })
      toast.success('Alerte traitée')
      fetchAlertes()
    } catch (error) {
      toast.error('Erreur')
    }
  }

  const handleGenererAlertes = async () => {
    try {
      await alerteService.genererAlertes()
      toast.success('Alertes générées')
      fetchAlertes()
    } catch (error) {
      toast.error('Erreur')
    }
  }

  const getIcon = (niveau) => {
    if (niveau === 'CRITICAL') return <FiAlertCircle className="text-red-500" />
    if (niveau === 'WARNING') return <FiAlertTriangle className="text-yellow-500" />
    return <FiAlertCircle className="text-blue-500" />
  }

  const columns = [
    {
      header: 'Niveau',
      accessor: 'niveau',
      cell: (value, row) => (
        <div className="flex items-center space-x-2">
          {getIcon(value)}
          <span className={`text-xs px-2 py-1 rounded-full ${
            value === 'CRITICAL' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300' :
            value === 'WARNING' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300' :
            'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
          }`}>
            {value}
          </span>
        </div>
      )
    },
    { header: 'Type', accessor: 'typeAlerte' },
    { header: 'Message', accessor: 'message' },
    {
      header: 'Date',
      accessor: 'dateAlerte',
      cell: (value) => new Date(value).toLocaleString()
    },
    {
      header: 'Statut',
      accessor: 'estTraitee',
      cell: (value) => (
        <span className={`px-2 py-1 rounded-full text-xs ${
          value ? 'bg-green-100 text-green-800' : 'bg-orange-100 text-orange-800'
        }`}>
          {value ? 'Traité' : 'En attente'}
        </span>
      )
    },
    {
      header: 'Actions',
      accessor: 'id',
      cell: (id, row) => !row.estTraitee && (
        <button
          onClick={() => handleTraiter(id)}
          className="p-1 text-emerald-600 hover:text-emerald-800"
          title="Marquer comme traitée"
        >
          <FiCheckCircle size={18} />
        </button>
      )
    }
  ]

  const nonTraitees = alertes.filter(a => !a.estTraitee).length
  const critiques = alertes.filter(a => a.niveau === 'CRITICAL' && !a.estTraitee).length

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
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
            Centre d'alertes
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {nonTraitees} alertes non traitées dont {critiques} critiques
          </p>
        </div>
        <div className="flex space-x-3">
          {isChef && (
            <Button variant="secondary" icon={FiRefreshCw} onClick={handleGenererAlertes}>
              Générer alertes
            </Button>
          )}
          <Button variant="secondary" icon={FiRefreshCw} onClick={fetchAlertes}>
            Actualiser
          </Button>
        </div>
      </div>

      <DataTable columns={columns} data={alertes} itemsPerPage={15} />
    </div>
  )
}

export default AlertesPage