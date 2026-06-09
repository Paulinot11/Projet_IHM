import { useState } from 'react'
import { FiBell } from 'react-icons/fi'
import { useNotifications } from '../../contexts/NotificationContext'

const NotificationBell = () => {
  const [showDropdown, setShowDropdown] = useState(false)
  const { notifications, unreadCount, markAsRead } = useNotifications()

  return (
    <div className="relative">
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="relative text-white hover:text-gray-200"
      >
        <FiBell size={20} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {showDropdown && (
        <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-800 rounded-lg shadow-lg z-50">
          <div className="p-3 border-b dark:border-gray-700">
            <h3 className="font-semibold text-gray-800 dark:text-white">
              Notifications ({notifications.length})
            </h3>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="p-4 text-center text-gray-500 dark:text-gray-400">
                Aucune notification
              </p>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  className="p-3 border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
                  onClick={() => markAsRead(notif.id)}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm text-gray-800 dark:text-white">
                        {notif.message}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {new Date(notif.dateAlerte).toLocaleString()}
                      </p>
                    </div>
                    <div className={`w-2 h-2 rounded-full ${
                      notif.niveau === 'CRITICAL' ? 'bg-red-500' : 
                      notif.niveau === 'WARNING' ? 'bg-yellow-500' : 'bg-blue-500'
                    }`} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default NotificationBell