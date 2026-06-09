import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { dashboardService } from '../services/api'
import StatCard from '../components/common/StatCard'
import DashboardCharts from '../components/dashboard/Charts'
import { FiPackage, FiDollarSign, FiAlertCircle, FiShoppingCart } from 'react-icons/fi'

const DashboardPage = () => {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await dashboardService.getStats()
        setStats(data)
      } catch (error) {
        console.error('Erreur chargement stats:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchStats()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      </div>
    )
  }

  const statCards = [
    {
      title: 'Stock total',
      value: stats?.stock?.total || 0,
      unit: 'unités',
      icon: FiPackage,
      color: 'emerald'
    },
    {
      title: 'Valeur du stock',
      value: stats?.stock?.valeur || 0,
      unit: '€',
      icon: FiDollarSign,
      color: 'blue'
    },
    {
      title: 'Alertes non traitées',
      value: stats?.alertes?.nonTraitees || 0,
      unit: 'alertes',
      icon: FiAlertCircle,
      color: 'red'
    },
    {
      title: 'Commandes en attente',
      value: stats?.commandesEnAttente || 0,
      unit: 'commandes',
      icon: FiShoppingCart,
      color: 'orange'
    }
  ]

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
          Tableau de bord
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Bienvenue {user?.prenom} {user?.nom} ! Voici votre activité récente.
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((card, index) => (
          <StatCard key={index} {...card} />
        ))}
      </div>

      {/* Charts */}
      <DashboardCharts stats={stats} />

      {/* Recent Alerts */}
      {stats?.alertesRecentes?.length > 0 && (
        <div className="card mt-8">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">
            Alertes récentes
          </h2>
          <div className="space-y-3">
            {stats.alertesRecentes.slice(0, 5).map((alerte, index) => (
              <div key={index} className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border-l-4 border-red-500">
                <p className="text-sm text-gray-800 dark:text-white">{alerte.message}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {new Date(alerte.dateAlerte).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default DashboardPage