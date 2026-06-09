import { createContext, useContext, useState, useEffect } from 'react'
import { alerteService } from '../services/alerteService'
import toast from 'react-hot-toast'

// Exporter le contexte
export const NotificationContext = createContext(null)

// Exporter le hook personnalisé
export const useNotifications = () => {
  const context = useContext(NotificationContext)
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider')
  }
  return context
}

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [user, setUser] = useState(null)

  // Récupérer l'utilisateur depuis localStorage
  useEffect(() => {
    const storedUser = localStorage.getItem('user')
    if (storedUser) {
      setUser(JSON.parse(storedUser))
    }
  }, [])

  const fetchNotifications = async () => {
    if (!user) return
    try {
      const data = await alerteService.getNonTraitees()
      setNotifications(data)
      setUnreadCount(data.length)
      
      const critiques = data.filter(a => a.niveau === 'CRITICAL')
      critiques.forEach(alert => {
        toast.error(alert.message, { duration: 5000 })
      })
    } catch (error) {
      console.error('Erreur chargement notifications:', error)
    }
  }

  useEffect(() => {
    if (user) {
      fetchNotifications()
      const interval = setInterval(fetchNotifications, 30000)
      return () => clearInterval(interval)
    }
  }, [user])

  const markAsRead = async (id) => {
    try {
      await alerteService.traiter(id, { commentaireTraitement: 'Lu' })
      fetchNotifications()
    } catch (error) {
      console.error('Erreur marquage lu:', error)
    }
  }

  return (
    <NotificationContext.Provider value={{
      notifications,
      unreadCount,
      fetchNotifications,
      markAsRead
    }}>
      {children}
    </NotificationContext.Provider>
  )
}