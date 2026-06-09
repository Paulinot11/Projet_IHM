import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { 
  FiHome, FiPackage, FiTrendingUp, FiShoppingCart, 
  FiBell, FiBarChart2, FiUsers, FiLogOut,
  FiChevronDown, FiChevronRight,
  FiPlus, FiList, FiAlertTriangle, FiTruck, FiFileText, FiSettings
} from 'react-icons/fi'

const Sidebar = ({ onLogoutClick, onOpenModal }) => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const isChef = user?.role === 'CHEF_RESPONSABLE'
  const [openMenus, setOpenMenus] = useState({})

  const toggleMenu = (menuName) => {
    setOpenMenus(prev => ({
      ...prev,
      [menuName]: !prev[menuName]
    }))
  }

  const handleSubMenuClick = (subMenu) => {
    if (subMenu.modal) {
      onOpenModal?.(subMenu.modalType, subMenu.modalData)
    } else if (subMenu.path) {
      navigate(subMenu.path)
    }
  }

  const menuStructure = [
    {
      name: 'Tableau de bord',
      icon: FiHome,
      path: '/dashboard',
      isLink: true,
      roles: ['PHARMACIEN', 'CHEF_RESPONSABLE']
    },
    {
      name: 'Gestion des stocks',
      icon: FiPackage,
      isLink: false,
      roles: ['PHARMACIEN', 'CHEF_RESPONSABLE'],
      subMenus: [
        { name: 'Liste des médicaments', icon: FiList, path: '/stock' },
        { name: 'Nouveau médicament', icon: FiPlus, modal: true, modalType: 'addMedicament' },
        { name: 'Lots & Péremptions', icon: FiAlertTriangle, path: '/stock/lots' }
      ]
    },
    {
      name: 'Mouvements',
      icon: FiTrendingUp,
      isLink: false,
      roles: ['PHARMACIEN', 'CHEF_RESPONSABLE'],
      subMenus: [
        { name: 'Historique', icon: FiList, path: '/mouvements' },
        { name: 'Nouvelle vente', icon: FiPlus, modal: true, modalType: 'addVente' },
        { name: 'Nouvelle entrée', icon: FiPlus, modal: true, modalType: 'addEntree' },
        { name: 'Perte / Casse', icon: FiAlertTriangle, modal: true, modalType: 'addPerte' }
      ]
    },
    {
      name: 'Commandes',
      icon: FiShoppingCart,
      isLink: false,
      roles: ['PHARMACIEN', 'CHEF_RESPONSABLE'],
      subMenus: [
        { name: 'Liste des commandes', icon: FiList, path: '/commandes' },
        // Seul le Pharmacien peut créer une nouvelle commande
        ...(isChef ? [] : [{ name: 'Nouvelle commande', icon: FiPlus, modal: true, modalType: 'addCommande' }]),
        ...(isChef ? [{ name: 'À valider', icon: FiAlertTriangle, path: '/commandes/validation' }] : [])
      ]
    },
    {
      name: 'Alertes',
      icon: FiBell,
      path: '/alertes',
      isLink: true,
      roles: ['PHARMACIEN', 'CHEF_RESPONSABLE']
    },
    {
      name: 'Rapports',
      icon: FiBarChart2,
      isLink: false,
      roles: ['PHARMACIEN', 'CHEF_RESPONSABLE'],
      subMenus: [
        { name: 'Rapport de stock', icon: FiFileText, modal: true, modalType: 'rapportStock' },
        { name: 'Rapport de ventes', icon: FiFileText, modal: true, modalType: 'rapportVentes' },
        { name: 'Export données', icon: FiFileText, modal: true, modalType: 'exportDonnees' }
      ]
    },
    {
      name: 'Administration',
      icon: FiSettings,
      isLink: false,
      roles: ['CHEF_RESPONSABLE'],
      subMenus: [
        { name: 'Fournisseurs', icon: FiTruck, path: '/fournisseurs' },
        { name: 'Utilisateurs', icon: FiUsers, path: '/utilisateurs' },
        { name: 'Audit & Logs', icon: FiFileText, path: '/logs-audit' }
      ]
    }
  ]

  const filteredMenus = menuStructure.filter(menu => 
    menu.roles.includes(user?.role)
  )

  const renderMenuItem = (menu) => {
    if (menu.isLink) {
      return (
        <NavLink
          key={menu.name}
          to={menu.path}
          className={({ isActive }) =>
            `flex items-center justify-between px-4 py-3 text-white rounded-lg ${
              isActive
                ? 'bg-emerald-700 dark:bg-gray-800'
                : ''
            }`
          }
        >
          <div className="flex items-center space-x-3">
            <menu.icon size={20} />
            <span>{menu.name}</span>
          </div>
        </NavLink>
      )
    }

    const isOpen = openMenus[menu.name]
    
    return (
      <div key={menu.name}>
        <button
          onClick={() => toggleMenu(menu.name)}
          className="w-full flex items-center justify-between px-4 py-3 text-white rounded-lg"
        >
          <div className="flex items-center space-x-3">
            <menu.icon size={20} />
            <span>{menu.name}</span>
          </div>
          {isOpen ? <FiChevronDown size={16} /> : <FiChevronRight size={16} />}
        </button>
        
        {isOpen && (
          <div className="ml-8 mt-1 space-y-1">
            {menu.subMenus?.map((sub) => (
              <button
                key={sub.name}
                onClick={() => handleSubMenuClick(sub)}
                className="w-full flex items-center space-x-3 px-4 py-2 text-white text-sm rounded-lg"
              >
                <sub.icon size={16} />
                <span>{sub.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-64 bg-emerald-600 dark:bg-gray-900 shadow-lg overflow-y-auto z-40">
      <nav className="py-4 h-full flex flex-col">
        {/* Logo */}
        <div className="px-4 pb-4 mb-4 border-b border-emerald-500 dark:border-gray-700">
          <div className="flex items-center space-x-2">
            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center">
              <span className="text-emerald-600 font-bold text-xl">P</span>
            </div>
            <div>
              <span className="text-white font-bold text-sm">Pharmacie</span>
              <span className="text-emerald-200 text-xs block">Centrale</span>
            </div>
          </div>
        </div>

        {/* Info utilisateur */}
        <div className="px-4 pb-4 mb-4 border-b border-emerald-500 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
              <span className="text-emerald-600 font-bold text-lg">
                {user?.prenom?.charAt(0)}{user?.nom?.charAt(0)}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-semibold text-sm truncate">
                {user?.prenom} {user?.nom}
              </p>
              <p className="text-emerald-200 text-xs">
                {user?.role === 'CHEF_RESPONSABLE' ? '👑 Chef Responsable' : '💊 Pharmacien'}
              </p>
            </div>
          </div>
        </div>

        {/* Menus */}
        <div className="flex-1 space-y-1 px-2">
          {filteredMenus.map(renderMenuItem)}
        </div>

        {/* Déconnexion */}
        <div className="p-4 mt-auto border-t border-emerald-500 dark:border-gray-700">
          <button
            onClick={onLogoutClick}
            className="flex items-center space-x-3 px-4 py-3 text-white rounded-lg w-full"
          >
            <FiLogOut size={20} />
            <span>Déconnexion</span>
          </button>
        </div>
      </nav>
    </aside>
  )
}

export default Sidebar