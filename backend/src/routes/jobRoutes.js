const express = require('express')
const router = express.Router()
const { alerteJob } = require('../jobs/alerteJob')
const { authMiddleware, chefOnly } = require('../middleware/authMiddleware')

/**
 * Routes pour exécuter manuellement les jobs d'alertes
 * Accessible uniquement au Chef Responsable
 */

// Exécuter tous les jobs
router.post('/run/all', authMiddleware, chefOnly, async (req, res) => {
  try {
    const result = await alerteJob.executerManuellement('all')
    res.json({ message: 'Jobs exécutés avec succès', result })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// Exécuter uniquement les alertes stock
router.post('/run/stock', authMiddleware, chefOnly, async (req, res) => {
  try {
    const result = await alerteJob.executerManuellement('stock')
    res.json({ message: 'Alertes stock générées', result })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// Exécuter vérification commandes
router.post('/run/commandes', authMiddleware, chefOnly, async (req, res) => {
  try {
    const result = await alerteJob.executerManuellement('commandes')
    res.json({ message: 'Commandes vérifiées', result })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// Exécuter vérification péremption
router.post('/run/peremption', authMiddleware, chefOnly, async (req, res) => {
  try {
    const result = await alerteJob.executerManuellement('peremption')
    res.json({ message: 'Péremption vérifiée', result })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// Nettoyer les anciennes alertes
router.post('/clean', authMiddleware, chefOnly, async (req, res) => {
  try {
    const result = await alerteJob.executerManuellement('nettoyage')
    res.json({ message: 'Anciennes alertes nettoyées', result })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// Statut des jobs
router.get('/status', authMiddleware, chefOnly, (req, res) => {
  res.json({
    isRunning: alerteJob.isRunning,
    tasksCount: alerteJob.tasks.length,
    jobs: [
      { name: 'Alertes matin', schedule: '0 8 * * *', description: 'Alertes stock et péremption' },
      { name: 'Commandes retard', schedule: '0 12 * * *', description: 'Vérification commandes en retard' },
      { name: 'Péremption soir', schedule: '0 18 * * *', description: 'Alertes péremption imminente' },
      { name: 'Nettoyage', schedule: '0 2 * * 0', description: 'Nettoyage alertes traitées' },
      { name: 'Rappel commandes', schedule: '0 */4 * * *', description: 'Rappel commandes en attente' }
    ]
  })
})

module.exports = router