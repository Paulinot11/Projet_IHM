import { Outlet, useNavigate } from 'react-router-dom'
import Header from './Header'
import Sidebar from './Sidebar'
import Footer from './Footer'
import { useAuth } from '../../hooks/useAuth'
import { useState } from 'react'
import Modal from '../common/Modal'
import { FiLogOut } from 'react-icons/fi'
import AddMedicamentModal from '../modals/AddMedicamentModal'
import AddVenteModal from '../modals/AddVenteModal'
import AddEntreeModal from '../modals/AddEntreeModal'
import AddCommandeModal from '../modals/AddCommandeModal'
import RapportModal from '../modals/RapportModal'

const Layout = () => {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [activeModal, setActiveModal] = useState(null)

  const handleLogout = () => {
    logout()
    navigate('/')
    setShowLogoutConfirm(false)
  }

  const handleOpenModal = (modalType, modalData) => {
    setActiveModal({ type: modalType, data: modalData })
  }

  const handleCloseModal = () => {
    setActiveModal(null)
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Header />
      <Sidebar 
        onLogoutClick={() => setShowLogoutConfirm(true)} 
        onOpenModal={handleOpenModal}
      />
      <main className="ml-64 mt-16 p-6">
        <div className="max-w-7xl mx-auto">
          <Outlet context={{ openModal: handleOpenModal }} />
        </div>
      </main>
      <Footer />

      {/* Modales */}
      <AddMedicamentModal 
        isOpen={activeModal?.type === 'addMedicament'} 
        onClose={handleCloseModal} 
      />
      <AddVenteModal 
        isOpen={activeModal?.type === 'addVente'} 
        onClose={handleCloseModal} 
      />
      <AddEntreeModal 
        isOpen={activeModal?.type === 'addEntree'} 
        onClose={handleCloseModal} 
      />
      <AddCommandeModal 
        isOpen={activeModal?.type === 'addCommande'} 
        onClose={handleCloseModal} 
      />
      <RapportModal 
        isOpen={activeModal?.type === 'rapportStock' || activeModal?.type === 'rapportVentes' || activeModal?.type === 'exportDonnees'}
        type={activeModal?.type}
        onClose={handleCloseModal} 
      />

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
    </div>
  )
}

export default Layout