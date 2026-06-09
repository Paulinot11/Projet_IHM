import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useTheme } from '../../hooks/useTheme'
import { FiSun, FiMoon, FiUser, FiLogOut } from 'react-icons/fi'
import NotificationBell from '../notifications/NotificationBell'
import Modal from '../common/Modal'

const Header = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { darkMode, toggleDarkMode } = useTheme()
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/')
    setShowLogoutConfirm(false)
    setShowUserMenu(false)
  }

  return (
    <>
      <header className="fixed top-0 left-0 right-0 h-16 bg-emerald-600 dark:bg-gray-900 shadow-lg z-50">
        <div className="h-full px-6 flex items-center justify-between">
          {/* Logo - seulement visible sur mobile */}
          <div className="flex items-center space-x-4 lg:hidden">
            <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center">
              <span className="text-emerald-600 font-bold text-lg">P</span>
            </div>
            <h1 className="text-white font-bold text-sm">
              Gestion Stock
            </h1>
          </div>

          {/* Titre central (visible sur desktop) */}
          <div className="hidden lg:flex flex-1 justify-center">
            <h1 className="text-white font-bold text-xl">
              GESTION DES STOCKS MÉDICAMENTS
            </h1>
          </div>

          {/* Actions droite */}
          <div className="flex items-center space-x-4">
            {/* Mode sombre/clair */}
            <button
              onClick={toggleDarkMode}
              className="text-white hover:text-gray-200 transition"
              title={darkMode ? 'Mode clair' : 'Mode sombre'}
            >
              {darkMode ? <FiSun size={20} /> : <FiMoon size={20} />}
            </button>

            {/* Notifications (si connecté) */}
            {user && <NotificationBell />}

            {/* Menu utilisateur (si connecté) */}
            {user && (
              <div className="relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center space-x-2"
                >
                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                    <FiUser className="text-emerald-600" size={14} />
                  </div>
                  <span className="text-white text-sm hidden md:inline">
                    {user.prenom} {user.nom}
                  </span>
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg py-1 z-50">
                    <Link
                      to="/profile"
                      className="block px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                      onClick={() => setShowUserMenu(false)}
                    >
                      Mon profil
                    </Link>
                    <button
                      onClick={() => {
                        setShowUserMenu(false)
                        setShowLogoutConfirm(true)
                      }}
                      className="w-full text-left px-4 py-2 text-red-600 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      Déconnexion
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Modal de confirmation déconnexion */}
      <Modal
        isOpen={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        title="Déconnexion"
      >
        <div className="text-center">
          <div className="mb-4">
            <div className="mx-auto w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
              <FiLogOut size={32} className="text-red-600" />
            </div>
          </div>
          <p className="text-gray-700 dark:text-gray-300 mb-6">
            Êtes-vous sûr de vouloir vous déconnecter ?
          </p>
          <div className="flex space-x-3 justify-center">
            <button
              onClick={() => setShowLogoutConfirm(false)}
              className="btn-secondary"
            >
              Annuler
            </button>
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition-all duration-200"
            >
              Se déconnecter
            </button>
          </div>
        </div>
      </Modal>
    </>
  )
}

export default Header