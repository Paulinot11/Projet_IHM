import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import Header from '../components/layout/Header'
import Footer from '../components/layout/Footer'
import LoginModal from '../components/auth/LoginModal'
import RegisterModal from '../components/auth/RegisterModal'
import { FiPackage, FiShoppingCart, FiBell, FiBarChart2, FiShield, FiUsers } from 'react-icons/fi'

const HomePage = () => {
  const { user, openLoginModal } = useAuth()
  const { darkMode } = useTheme()
  const navigate = useNavigate()

  useEffect(() => {
    if (user) {
      navigate('/dashboard')
    }
  }, [user, navigate])

  const features = [
    { icon: FiPackage, title: 'Gestion des stocks', description: 'Suivez vos médicaments en temps réel', for: 'Tous' },
    { icon: FiShoppingCart, title: 'Commandes', description: 'Gérez vos approvisionnements', for: 'Tous' },
    { icon: FiBell, title: 'Alertes', description: 'Soyez averti des ruptures et péremptions', for: 'Tous' },
    { icon: FiBarChart2, title: 'Rapports', description: 'Analysez vos données', for: 'Tous' },
    { icon: FiShield, title: 'Validation', description: 'Double validation des commandes', for: 'Chef uniquement' },
    { icon: FiUsers, title: 'Gestion équipe', description: 'Gérez les comptes utilisateurs', for: 'Chef uniquement' },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-950 dark:to-gray-900">
      <Header />
      <LoginModal />
      <RegisterModal />

      {/* Hero Section */}
      <main className="pt-24 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-emerald-100 dark:bg-emerald-900 rounded-2xl mb-4">
              <span className="text-4xl">💊</span>
            </div>
          </div>
          <h1 className="text-5xl font-bold text-gray-900 dark:text-white mb-4">
            Gestion des Stocks Médicaments
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto">
            Solution complète pour la gestion de votre pharmacie. 
            Gérez vos médicaments, lots, commandes et alertes en toute simplicité.
          </p>
          <button
            onClick={openLoginModal}
            className="btn-primary text-lg px-8 py-3"
          >
            Commencer
          </button>
        </div>

        {/* Features */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
          <h2 className="text-2xl font-bold text-center text-gray-800 dark:text-white mb-8">
            Fonctionnalités
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <div key={index} className="card text-center hover:shadow-xl transition-shadow">
                <feature.icon className="w-12 h-12 text-emerald-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-2">
                  {feature.description}
                </p>
                {feature.for !== 'Tous' && (
                  <span className="inline-block px-2 py-1 text-xs rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300">
                    {feature.for}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Rôles */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="card">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900 rounded-full flex items-center justify-center">
                  <span className="text-2xl">👑</span>
                </div>
                <h3 className="text-xl font-bold text-gray-800 dark:text-white">Chef Responsable</h3>
              </div>
              <ul className="space-y-2 text-gray-600 dark:text-gray-400">
                <li>✓ Accès complet à toutes les fonctionnalités</li>
                <li>✓ Validation des commandes</li>
                <li>✓ Gestion des utilisateurs (max 1 Chef)</li>
                <li>✓ Annulation des mouvements</li>
                <li>✓ Consultation des logs d'audit</li>
              </ul>
            </div>

            <div className="card">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900 rounded-full flex items-center justify-center">
                  <span className="text-2xl">💊</span>
                </div>
                <h3 className="text-xl font-bold text-gray-800 dark:text-white">Pharmacien(ne)</h3>
              </div>
              <ul className="space-y-2 text-gray-600 dark:text-gray-400">
                <li>✓ Gestion quotidienne des stocks</li>
                <li>✓ Création de commandes (soumis à validation)</li>
                <li>✓ Enregistrement des ventes et mouvements</li>
                <li>✓ Consultation des alertes</li>
                <li>✓ Génération de rapports</li>
              </ul>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default HomePage