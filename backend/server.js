const app = require('./src/app')
const prisma = require('./src/utils/prisma')
const { alerteJob } = require('./src/jobs/alerteJob')
const { logger } = require('./src/utils/logger')

const PORT = process.env.PORT || 5000

// ============================================
// Initialisation des jobs planifiés
// ============================================

let jobsInitialises = false

/**
 * Démarrage du serveur
 */
async function startServer() {
  try {
    // Tester la connexion à la base de données
    await prisma.$connect()
    logger.info('✅ Connexion à PostgreSQL établie')

    // Initialiser les jobs d'alertes (une seule fois)
    if (!jobsInitialises) {
      alerteJob.init()
      jobsInitialises = true
      logger.info('✅ Jobs d\'alertes initialisés')
    }

    // Démarrer le serveur
    const server = app.listen(PORT, () => {
      console.log(`
      ╔══════════════════════════════════════════════════════════════╗
      ║     🚀 Gestion Stock Pharmaceutique - Backend                ║
      ╠══════════════════════════════════════════════════════════════╣
      ║  📡 Serveur:     http://localhost:${PORT}                       ║
      ║  🌍 Environnement: ${process.env.NODE_ENV || 'development'}${' '.repeat(30 - (process.env.NODE_ENV || 'development').length)}║
      ║  🗄️  Base:        PostgreSQL                                   ║
      ║  ⏰ Jobs:        Actifs (voir logs)                           ║
      ╚══════════════════════════════════════════════════════════════╝
      `)
    })

    // Gestion de l'arrêt propre
    const gracefulShutdown = async () => {
      logger.info('\n🛑 Arrêt du serveur...')
      
      // Arrêter les jobs planifiés
      alerteJob.stop()
      
      server.close(async () => {
        await prisma.$disconnect()
        logger.info('✅ Déconnexion DB réussie')
        process.exit(0)
      })
    }

    process.on('SIGTERM', gracefulShutdown)
    process.on('SIGINT', gracefulShutdown)

  } catch (error) {
    logger.error('❌ Erreur au démarrage:', error)
    process.exit(1)
  }
}

startServer()

// Exporter pour les tests
module.exports = { startServer }