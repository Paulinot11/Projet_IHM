import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { ThemeProvider } from './contexts/ThemeContext'
import { NotificationProvider } from './contexts/NotificationContext'
import { StockProvider } from './contexts/StockContext'
import { Toaster } from 'react-hot-toast'

import Layout from './components/layout/Layout'
import ProtectedRoute from './components/auth/ProtectedRoute'

// Pages publiques
import HomePage from './pages/HomePage'

// Pages protégées
import DashboardPage from './pages/DashboardPage'
import StockPage from './pages/StockPage'
import MouvementsPage from './pages/MouvementsPage'
import CommandesPage from './pages/CommandesPage'
import AlertesPage from './pages/AlertesPage'
import RapportsPage from './pages/RapportsPage'
import FournisseursPage from './pages/FournisseursPage'
import ProfilePage from './pages/ProfilePage'
import UtilisateursPage from './pages/UtilisateursPage'
import LogsAuditPage from './pages/LogsAuditPage'

function App() {
  return (
    <Router>
      <ThemeProvider>
        <AuthProvider>
          <NotificationProvider>
            <StockProvider>
              <Toaster position="top-right" />
              <Routes>
                <Route path="/" element={<HomePage />} />
                
                <Route element={<ProtectedRoute />}>
                  <Route element={<Layout />}>
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/stock" element={<StockPage />} />
                    <Route path="/stock/new" element={<StockPage />} />
                    <Route path="/stock/lots" element={<StockPage />} />
                    <Route path="/mouvements" element={<MouvementsPage />} />
                    <Route path="/mouvements/vente" element={<MouvementsPage />} />
                    <Route path="/mouvements/entree" element={<MouvementsPage />} />
                    <Route path="/commandes" element={<CommandesPage />} />
                    <Route path="/commandes/new" element={<CommandesPage />} />
                    <Route path="/commandes/validation" element={<CommandesPage />} />
                    <Route path="/alertes" element={<AlertesPage />} />
                    <Route path="/rapports" element={<RapportsPage />} />
                    <Route path="/rapports/stock" element={<RapportsPage />} />
                    <Route path="/rapports/ventes" element={<RapportsPage />} />
                    <Route path="/rapports/export" element={<RapportsPage />} />
                    <Route path="/fournisseurs" element={<FournisseursPage />} />
                    <Route path="/utilisateurs" element={<UtilisateursPage />} />
                    <Route path="/logs-audit" element={<LogsAuditPage />} />
                    <Route path="/profile" element={<ProfilePage />} />
                  </Route>
                </Route>
              </Routes>
            </StockProvider>
          </NotificationProvider>
        </AuthProvider>
      </ThemeProvider>
    </Router>
  )
}

export default App