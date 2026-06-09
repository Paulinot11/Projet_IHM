const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')
const rateLimit = require('express-rate-limit')
const compression = require('compression')
const cookieParser = require('cookie-parser')
const path = require('path')
const fs = require('fs')

// Import des routes
const authRoutes = require('./routes/authRoutes')
const medicamentRoutes = require('./routes/medicamentRoutes')
const lotRoutes = require('./routes/lotRoutes')
const mouvementRoutes = require('./routes/mouvementRoutes')
const commandeRoutes = require('./routes/commandeRoutes')
const fournisseurRoutes = require('./routes/fournisseurRoutes')
const alerteRoutes = require('./routes/alerteRoutes')
const rapportRoutes = require('./routes/rapportRoutes')
const dashboardRoutes = require('./routes/dashboardRoutes')
const auditRoutes = require('./routes/auditRoutes')

// Import des middleware
const { authMiddleware, chefOnly, pharmacienOrChef } = require('./middleware/authMiddleware')

const app = express()

// ============================================
// 1. Middleware de sécurité
// ============================================

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }))

app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001', 'http://127.0.0.1:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']
}))

app.use(compression())
app.use(cookieParser())

// Rate limiting
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { message: 'Trop de requêtes, réessayez plus tard' }
})
app.use('/api/', globalLimiter)

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skipSuccessfulRequests: true
})

// ============================================
// 2. Middleware de parsing
// ============================================

app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

// ============================================
// 3. Logging simple
// ============================================

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'))
}

// ============================================
// 4. Routes publiques
// ============================================

app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() })
})

app.get('/api/version', (req, res) => {
  res.json({ version: '1.0.0', name: 'Gestion Stock API' })
})

app.use('/api/auth', authLimiter, authRoutes)

// ============================================
// 5. Routes protégées
// ============================================

app.use('/api/medicaments', authMiddleware, medicamentRoutes)
app.use('/api/lots', authMiddleware, lotRoutes)
app.use('/api/mouvements', authMiddleware, mouvementRoutes)
app.use('/api/commandes', authMiddleware, commandeRoutes)
app.use('/api/fournisseurs', authMiddleware, fournisseurRoutes)
app.use('/api/alertes', authMiddleware, alerteRoutes)
app.use('/api/rapports', authMiddleware, rapportRoutes)
app.use('/api/dashboard', authMiddleware, dashboardRoutes)
app.use('/api/audit', authMiddleware, chefOnly, auditRoutes)

// ============================================
// 6. Gestion des erreurs 404
// ============================================

app.use((req, res) => {
  res.status(404).json({ message: 'Route non trouvée', path: req.originalUrl })
})

// ============================================
// 7. Middleware d'erreur global
// ============================================

app.use((err, req, res, next) => {
  console.error('Erreur:', err.message)
  res.status(err.status || 500).json({ 
    message: err.message || 'Erreur serveur' 
  })
})

module.exports = app