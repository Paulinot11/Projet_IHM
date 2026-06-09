const cron = require('node-cron')
const { alerteService } = require('../services/alerteService')

// Logger simple console
const logger = {
  info: (msg, data) => console.log(`[INFO] ${msg}`, data || ''),
  warn: (msg, data) => console.warn(`[WARN] ${msg}`, data || ''),
  error: (msg, data) => console.error(`[ERROR] ${msg}`, data || '')
}

/**
 * Job planifié pour la génération automatique des alertes
 */
class AlerteJob {
  constructor() {
    this.isRunning = false
    this.tasks = []
  }

  init() {
    // Job 1: Alertes de stock et péremption - Tous les jours à 08h00
    const job1 = cron.schedule('0 8 * * *', async () => {
      await this.executerGenerationAlertes('Matin')
    }, {
      scheduled: true,
      timezone: "Europe/Paris"
    })
    this.tasks.push(job1)

    // Job 2: Vérification des commandes en retard - Tous les jours à 12h00
    const job2 = cron.schedule('0 12 * * *', async () => {
      await this.executerVerificationCommandes()
    }, {
      scheduled: true,
      timezone: "Europe/Paris"
    })
    this.tasks.push(job2)

    // Job 3: Nettoyage - Tous les dimanches à 02h00
    const job3 = cron.schedule('0 2 * * 0', async () => {
      await this.executerNettoyageAlertes()
    }, {
      scheduled: true,
      timezone: "Europe/Paris"
    })
    this.tasks.push(job3)

    logger.info('📅 Jobs planifiés initialisés')
    return this.tasks
  }

  async executerGenerationAlertes(periode = '') {
    if (this.isRunning) {
      logger.warn('⚠️ Génération des alertes déjà en cours')
      return
    }

    this.isRunning = true
    logger.info(`🔄 Début génération des alertes - ${periode}`)

    try {
      const resultat = await alerteService.genererToutesLesAlertes()
      logger.info(`✅ Alertes générées - Critique: ${resultat.stockCritique}, Bas: ${resultat.stockBas}, Péremption: ${resultat.peremption}`)
      return resultat
    } catch (error) {
      logger.error('❌ Erreur génération alertes:', error)
      throw error
    } finally {
      this.isRunning = false
    }
  }

  async executerVerificationCommandes() {
    logger.info('🔄 Vérification des commandes en retard...')
    try {
      const commandesRetard = await alerteService.genererAlertesCommandesRetard()
      logger.info(`✅ ${commandesRetard} commande(s) en retard`)
      return commandesRetard
    } catch (error) {
      logger.error('❌ Erreur:', error)
      throw error
    }
  }

  async executerNettoyageAlertes() {
    logger.info('🧹 Nettoyage des anciennes alertes...')
    try {
      const resultat = await alerteService.nettoyerAnciennesAlertes()
      logger.info(`✅ ${resultat.supprimees} alertes supprimées`)
      return resultat
    } catch (error) {
      logger.error('❌ Erreur nettoyage:', error)
      throw error
    }
  }

  stop() {
    logger.info('🛑 Arrêt des jobs...')
    this.tasks.forEach(task => {
      if (task && typeof task.stop === 'function') {
        task.stop()
      }
    })
    this.tasks = []
  }
}

const alerteJob = new AlerteJob()
module.exports = { alerteJob, AlerteJob }