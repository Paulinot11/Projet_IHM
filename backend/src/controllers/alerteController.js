const prisma = require('../utils/prisma')
const { alerteService } = require('../services/alerteService')

const alerteController = {
  // Liste des alertes
  async getAll(req, res) {
    try {
      const { page = 1, limit = 50, type, traitee } = req.query
      const skip = (page - 1) * limit
      
      let where = {}
      if (type) where.typeAlerte = type
      if (traitee !== undefined) where.estTraitee = traitee === 'true'
      
      const [alertes, total] = await Promise.all([
        prisma.alerte.findMany({
          where,
          skip,
          take: parseInt(limit),
          include: {
            medicament: true,
            lot: true,
            traiteur: { select: { nom: true, prenom: true } }
          },
          orderBy: { dateAlerte: 'desc' }
        }),
        prisma.alerte.count({ where })
      ])
      
      res.json({
        data: alertes,
        pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) }
      })
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  // Alertes non traitées
  async getNonTraitees(req, res) {
    try {
      const alertes = await prisma.alerte.findMany({
        where: { estTraitee: false },
        include: {
          medicament: true,
          lot: true
        },
        orderBy: { dateAlerte: 'desc' }
      })
      
      res.json(alertes)
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  // Traiter une alerte
  async traiter(req, res) {
    try {
      const { id } = req.params
      const { commentaireTraitement } = req.body
      
      const alerte = await prisma.alerte.update({
        where: { id: parseInt(id) },
        data: {
          estTraitee: true,
          dateTraitement: new Date(),
          traiteePar: req.user.id,
          commentaireTraitement: commentaireTraitement
        }
      })
      
      res.json(alerte)
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  // Générer les alertes manuellement
  async genererAlertes(req, res) {
    try {
      const resultat = await alerteService.genererToutesLesAlertes()
      res.json(resultat)
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  // Compter les alertes par type
  async getCount(req, res) {
    try {
      const counts = await prisma.alerte.groupBy({
        by: ['typeAlerte'],
        where: { estTraitee: false },
        _count: true
      })
      
      res.json(counts)
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  }
}

module.exports = alerteController