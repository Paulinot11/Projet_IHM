import { createContext, useState, useContext, useEffect } from 'react'
import { authService } from '../services/authService'
import toast from 'react-hot-toast'

export const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [showRegisterModal, setShowRegisterModal] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('token')
    const storedUser = localStorage.getItem('user')
    if (token && storedUser) {
      const userData = JSON.parse(storedUser)
      setUser(userData)
    }
    setLoading(false)
  }, [])

  const login = async (email, password) => {
    try {
      const response = await authService.login(email, password)
      const { token, user: userData } = response
      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(userData))
      setUser(userData)
      setShowLoginModal(false)
      toast.success(`Bienvenue ${userData.prenom} ${userData.nom}`)
      return true
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur de connexion')
      return false
    }
  }

  const register = async (userData) => {
    try {
      const response = await authService.register(userData)
      toast.success('Compte créé avec succès ! Veuillez vous connecter.')
      setShowRegisterModal(false)
      setShowLoginModal(true)
      return true
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur lors de l\'inscription')
      return false
    }
  }

  // Fonction logout - SUPPRIME le token et l'utilisateur
  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
    toast.success('Déconnecté')
  }

  const openLoginModal = () => {
    setShowRegisterModal(false)
    setShowLoginModal(true)
  }

  const openRegisterModal = () => {
    setShowLoginModal(false)
    setShowRegisterModal(true)
  }

  const closeModals = () => {
    setShowLoginModal(false)
    setShowRegisterModal(false)
  }

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      login,
      register,
      logout,
      showLoginModal,
      showRegisterModal,
      openLoginModal,
      openRegisterModal,
      closeModals
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}