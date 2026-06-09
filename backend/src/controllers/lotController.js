const prisma = require('../utils/prisma')
const dayjs = require('dayjs')

const lotController = {
  // Liste des lots
  async getAll(req, res) {
    try {
      const { page = 1, limit = 20, idMedicament, statut, peremptionProche } = req.query
      const skip = (page - 1) * limit
      
      let where = {}
      if (idMedicament) where.idMedicament = parseInt(idMedicament)
      if (statut) where.statut = statut
      
      if (peremptionProche === 'true') {
        const dateLimite = dayjs().add(30, 'day').toDate()
        where.dateExpiration = { lte: dateLimite, gt: new Date() }
      }
      
      const [lots, total] = await Promise.all([
        prisma.lot.findMany({
          where,
          skip,
          take: parseInt(limit),
          include: {
            medicament: true,
            livraison: true,
            _count: { select: { mouvements: true } }
          },
          orderBy: [
            { dateExpiration: 'asc' },
            { dateReception: 'desc' }
          ]
        }),
        prisma.lot.count({ where })
      ])
      
      // Ajouter jours restants avant péremption
      const lotsAvecPeremption = lots.map(lot => ({
        ...lot,
        joursAvantPeremption: dayjs(lot.dateExpiration).diff(dayjs(), 'day'),
        estPerime: dayjs(lot.dateExpiration).isBefore(dayjs()),
        tauxUtilisation: Math.round(((lot.quantiteInitiale - lot.quantiteRestante) / lot.quantiteInitiale) * 100)
      }))
      
      res.json({
        data: lotsAvecPeremption,
        pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) }
      })
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  // Récupérer un lot par ID
  async getById(req, res) {
    try {
      const { id } = req.params
      
      const lot = await prisma.lot.findUnique({
        where: { id: parseInt(id) },
        include: {
          medicament: true,
          livraison: {
            include: { fournisseur: true }
          },
          mouvements: {
            orderBy: { dateMouvement: 'desc' },
            include: {
              utilisateur: { select: { nom: true, prenom: true } }
            }
          },
          alertes: {
            orderBy: { dateAlerte: 'desc' }
          }
        }
      })
      
      if (!lot) {
        return res.status(404).json({ message: 'Lot non trouvé' })
      }
      
      // Calculer statistiques
      const mouvementsSortie = lot.mouvements.filter(m => m.type === 'SORTIE')
      const totalVentes = mouvementsSortie.reduce((sum, m) => sum + m.quantite, 0)
      
      res.json({
        ...lot,
        joursAvantPeremption: dayjs(lot.dateExpiration).diff(dayjs(), 'day'),
        statistiques: {
          totalVentes,
          nombreMouvements: lot.mouvements.length,
          tauxRotation: Math.round((totalVentes / lot.quantiteInitiale) * 100)
        }
      })
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  // Lots proches de péremption
  async getPeremptionProche(req, res) {
    try {
      const { jours = 30 } = req.query
      const dateLimite = dayjs().add(parseInt(jours), 'day').toDate()
      
      const lots = await prisma.lot.findMany({
        where: {
          dateExpiration: { lte: dateLimite, gt: new Date() },
          statut: 'ACTIF',
          quantiteRestante: { gt: 0 }
        },
        include: {
          medicament: true
        },
        orderBy: { dateExpiration: 'asc' }
      })
      
      const lotsAvecAlerte = lots.map(lot => ({
        ...lot,
        joursRestants: dayjs(lot.dateExpiration).diff(dayjs(), 'day'),
        niveauUrgence: dayjs(lot.dateExpiration).diff(dayjs(), 'day') <= 7 ? 'CRITIQUE' : 'WARNING'
      }))
      
      res.json(lotsAvecAlerte)
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  // Mettre à jour statut lot (Chef only)
  async updateStatut(req, res) {
    try {
      const { id } = req.params
      const { statut, motif } = req.body
      
      const oldLot = await prisma.lot.findUnique({
        where: { id: parseInt(id) }
      })
      
      if (!oldLot) {
        return res.status(404).json({ message: 'Lot non trouvé' })
      }
      
      const lot = await prisma.lot.update({
        where: { id: parseInt(id) },
        data: { statut }
      })
      
      // Créer alerte si retiré ou périmé
      if (statut === 'RETIRE' || statut === 'PERIME') {
        await prisma.alerte.create({
          data: {
            idLot: lot.id,
            idMedicament: lot.idMedicament,
            typeAlerte: statut === 'PERIME' ? 'PEREMPTION_IMMINENTE' : 'STOCK_CRITIQUE',
            message: `Lot ${lot.numeroLotFournisseur} ${statut === 'PERIME' ? 'périmé' : 'retiré'}: ${motif || 'Aucun motif'}`,
            niveau: 'WARNING'
          }
        })
      }
      
      await prisma.logAudit.create({
        data: {
          idUtilisateur: req.user.id,
          action: 'UPDATE_LOT_STATUT',
          entityType: 'LOT',
          entityId: lot.id,
          oldState: oldLot,
          newState: lot
        }
      })
      
      res.json(lot)
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  }
}

module.exports = lotController