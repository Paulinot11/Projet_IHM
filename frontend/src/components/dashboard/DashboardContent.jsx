import { useState, useEffect } from 'react'
import { dashboardService } from '../../services/api'
import StatCard from '../common/StatCard'
import Charts from './Charts'
import { useAuth } from '../../hooks/useAuth'
import { FiPackage, FiDollarSign, FiAlertCircle, FiShoppingCart, FiTrendingUp, FiUsers, FiClock } from 'react-icons/fi'

const DashboardContent = () => {
  const { user } = useAuth()
  const [dashboardData, setDashboardData] = useState(null)
  const [chefData, setChefData] = useState(null)
  const [loading, setLoading] = useState(true)
  const isChef = user?.role === 'CHEF_RESPONSABLE'

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [stats, chefStats] = await Promise.all([
          dashboardService.getStats(),
          isChef ? dashboardService.getChefDashboard() : Promise.resolve(null)
        ])
        setDashboardData(stats)
        if (chefStats) setChefData(chefStats)
      } catch (error) {
        console.error('Erreur chargement dashboard:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [isChef])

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
      value: dashboardData?.indicateurs?.stockTotal || 0,
      unit: 'unités',
      icon: FiPackage,
      color: 'emerald'
    },
    {
      title: 'Valeur du stock',
      value: dashboardData?.indicateurs?.valeurStock || 0,
      unit: '€',
      icon: FiDollarSign,
      color: 'blue'
    },
    {
      title: 'Alertes non traitées',
      value: dashboardData?.indicateurs?.alertesNonTraitees || 0,
      unit: 'alertes',
      icon: FiAlertCircle,
      color: 'red'
    },
    {
      title: 'Commandes en attente',
      value: dashboardData?.indicateurs?.commandesEnAttente || 0,
      unit: 'commandes',
      icon: FiShoppingCart,
      color: 'orange'
    }
  ]

  const chefCards = [
    {
      title: 'Délai validation',
      value: chefData?.performances?.delaiMoyenValidation || 0,
      unit: 'heures',
      icon: FiClock,
      color: 'purple'
    },
    {
      title: 'Taux validation',
      value: chefData?.performances?.tauxValidation || 0,
      unit: '%',
      icon: FiTrendingUp,
      color: 'indigo'
    },
    {
      title: 'Utilisateurs actifs',
      value: chefData?.utilisateurs?.actifs || 0,
      unit: `/${chefData?.utilisateurs?.maxPharmaciens + chefData?.utilisateurs?.maxChefs}`,
      icon: FiUsers,
      color: 'teal'
    }
  ]

  const allCards = isChef ? [...statCards, ...chefCards] : statCards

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
        {allCards.map((card, index) => (
          <StatCard key={index} {...card} />
        ))}
      </div>

      {/* Charts */}
      <Charts stats={dashboardData} />

      {/* Alertes récentes */}
      {dashboardData?.alertes?.recentes?.length > 0 && (
        <div className="card mt-8">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">
            Alertes récentes
          </h2>
          <div className="space-y-3">
            {dashboardData.alertes.recentes.map((alerte, index) => (
              <div 
                key={index} 
                className={`p-3 rounded-lg border-l-4 ${
                  alerte.niveau === 'CRITICAL' 
                    ? 'bg-red-50 dark:bg-red-900/20 border-red-500'
                    : 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-500'
                }`}
              >
                <p className="text-sm text-gray-800 dark:text-white">{alerte.message}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {new Date(alerte.dateAlerte).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Péremptions imminentes */}
      {dashboardData?.peremptionsImminentes?.length > 0 && (
        <div className="card mt-8">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">
            ⚠️ Lots proches de péremption (J-7)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-4 py-2 text-left">Médicament</th>
                  <th className="px-4 py-2 text-left">Lot</th>
                  <th className="px-4 py-2 text-right">Quantité</th>
                  <th className="px-4 py-2 text-right">Jours restants</th>
                </tr>
              </thead>
              <tbody>
                {dashboardData.peremptionsImminentes.map((lot, idx) => (
                  <tr key={idx} className="border-t dark:border-gray-700">
                    <td className="px-4 py-2">{lot.medicament}</td>
                    <td className="px-4 py-2">{lot.lot}</td>
                    <td className="px-4 py-2 text-right">{lot.quantite}</td>
                    <td className="px-4 py-2 text-right text-red-600 font-semibold">
                      {lot.joursRestants} jours
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stock critique */}
      {dashboardData?.stock?.stockCritique?.length > 0 && (
        <div className="card mt-8">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">
            📦 Stock critique
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-4 py-2 text-left">Médicament</th>
                  <th className="px-4 py-2 text-left">Code CIP</th>
                  <th className="px-4 py-2 text-right">Stock</th>
                  <th className="px-4 py-2 text-right">Seuil</th>
                </tr>
              </thead>
              <tbody>
                {dashboardData.stock.stockCritique.map((med, idx) => (
                  <tr key={idx} className="border-t dark:border-gray-700">
                    <td className="px-4 py-2">{med.nom}</td>
                    <td className="px-4 py-2">{med.codeCip}</td>
                    <td className="px-4 py-2 text-right text-red-600 font-semibold">
                      {med.stockTotal}
                    </td>
                    <td className="px-4 py-2 text-right">{med.seuil}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Derniers mouvements */}
      {dashboardData?.derniersMouvements?.length > 0 && (
        <div className="card mt-8">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">
            📋 Derniers mouvements
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-4 py-2 text-left">Date</th>
                  <th className="px-4 py-2 text-left">Type</th>
                  <th className="px-4 py-2 text-left">Médicament</th>
                  <th className="px-4 py-2 text-right">Quantité</th>
                  <th className="px-4 py-2 text-left">Utilisateur</th>
                </tr>
              </thead>
              <tbody>
                {dashboardData.derniersMouvements.map((mvt, idx) => (
                  <tr key={idx} className="border-t dark:border-gray-700">
                    <td className="px-4 py-2">{new Date(mvt.date).toLocaleString()}</td>
                    <td className="px-4 py-2">
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        mvt.type === 'ENTREE' ? 'bg-green-100 text-green-800' :
                        mvt.type === 'SORTIE' ? 'bg-red-100 text-red-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {mvt.type}
                      </span>
                    </td>
                    <td className="px-4 py-2">{mvt.medicament}</td>
                    <td className="px-4 py-2 text-right">{mvt.quantite}</td>
                    <td className="px-4 py-2">{mvt.utilisateur}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Commandes à valider (Chef only) */}
      {isChef && chefData?.commandesAValider?.length > 0 && (
        <div className="card mt-8 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">
            👑 Commandes en attente de validation ({chefData.commandesAValider.length})
          </h2>
          <div className="space-y-4">
            {chefData.commandesAValider.map((cmd, idx) => (
              <div key={idx} className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-semibold">{cmd.numeroCommande}</p>
                    <p className="text-sm text-gray-500">Fournisseur: {cmd.fournisseur}</p>
                    <p className="text-sm text-gray-500">Créée par: {cmd.createur}</p>
                    <p className="text-sm text-gray-500">Date: {new Date(cmd.dateCommande).toLocaleString()}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold text-emerald-600">{cmd.montantTotal?.toLocaleString()} €</p>
                    <p className="text-sm text-gray-500">{cmd.nbLignes} produit(s)</p>
                  </div>
                </div>
                {cmd.lignes?.length > 0 && (
                  <div className="mt-3 pt-3 border-t dark:border-gray-700">
                    <p className="text-sm font-semibold">Produits:</p>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {cmd.lignes.map((l, i) => (
                        <span key={i} className="text-xs bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                          {l.medicament} (x{l.quantite})
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default DashboardContent