import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { authService } from '../services/authService'
import { FiUser, FiMail, FiPhone, FiBriefcase, FiLock, FiSave } from 'react-icons/fi'
import toast from 'react-hot-toast'

const ProfilePage = () => {
  const { user, logout } = useAuth()
  const [changePassword, setChangePassword] = useState(false)
  const [passwordData, setPasswordData] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  })
  const [loading, setLoading] = useState(false)

  const handleChangePassword = async (e) => {
    e.preventDefault()
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('Les mots de passe ne correspondent pas')
      return
    }
    if (passwordData.newPassword.length < 6) {
      toast.error('Le mot de passe doit contenir au moins 6 caractères')
      return
    }

    setLoading(true)
    try {
      await authService.changePassword(passwordData.oldPassword, passwordData.newPassword)
      toast.success('Mot de passe modifié avec succès')
      setChangePassword(false)
      setPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' })
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur')
    } finally {
      setLoading(false)
    }
  }

  const roleInfo = {
    CHEF_RESPONSABLE: {
      name: 'Chef Responsable',
      icon: '👑',
      color: 'bg-purple-100 text-purple-800'
    },
    PHARMACIEN: {
      name: 'Pharmacien(ne)',
      icon: '💊',
      color: 'bg-emerald-100 text-emerald-800'
    }
  }

  const info = roleInfo[user?.role] || { name: 'Utilisateur', icon: '👤', color: 'bg-gray-100' }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">
        Mon profil
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Informations personnelles */}
        <div className="lg:col-span-2 card">
          <div className="flex items-center space-x-4 mb-6">
            <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-900 rounded-full flex items-center justify-center text-3xl">
              {user?.prenom?.charAt(0)}{user?.nom?.charAt(0)}
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-800 dark:text-white">
                {user?.prenom} {user?.nom}
              </h2>
              <span className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full text-sm ${info.color}`}>
                <span>{info.icon}</span>
                <span>{info.name}</span>
              </span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <FiMail className="text-gray-500" />
              <div>
                <p className="text-sm text-gray-500">Email</p>
                <p className="font-medium">{user?.email}</p>
              </div>
            </div>

            <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <FiBriefcase className="text-gray-500" />
              <div>
                <p className="text-sm text-gray-500">Matricule</p>
                <p className="font-medium">{user?.matricule || 'Non renseigné'}</p>
              </div>
            </div>

            <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <FiPhone className="text-gray-500" />
              <div>
                <p className="text-sm text-gray-500">Téléphone</p>
                <p className="font-medium">{user?.telephone || 'Non renseigné'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Changement mot de passe */}
        <div className="card">
          <div className="flex items-center space-x-2 mb-4">
            <FiLock className="text-emerald-600" />
            <h2 className="text-lg font-semibold text-gray-800 dark:text-white">
              Sécurité
            </h2>
          </div>

          {!changePassword ? (
            <button
              onClick={() => setChangePassword(true)}
              className="w-full btn-secondary"
            >
              Changer le mot de passe
            </button>
          ) : (
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className="label">Mot de passe actuel</label>
                <input
                  type="password"
                  value={passwordData.oldPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, oldPassword: e.target.value })}
                  className="input"
                  required
                />
              </div>

              <div>
                <label className="label">Nouveau mot de passe</label>
                <input
                  type="password"
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                  className="input"
                  required
                />
              </div>

              <div>
                <label className="label">Confirmer le mot de passe</label>
                <input
                  type="password"
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                  className="input"
                  required
                />
              </div>

              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setChangePassword(false)
                    setPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' })
                  }}
                  className="flex-1 btn-secondary"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 btn-primary"
                >
                  {loading ? '...' : <FiSave className="inline mr-2" />}
                  Enregistrer
                </button>
              </div>
            </form>
          )}

          <div className="mt-6 pt-6 border-t dark:border-gray-700">
            <button
              onClick={logout}
              className="w-full text-red-600 hover:text-red-700 font-semibold"
            >
              Déconnexion
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProfilePage