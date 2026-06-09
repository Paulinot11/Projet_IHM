const prisma = require('../utils/prisma')
const { fefoService } = require('../services/fefoService')
const auditService = require('../services/auditService')

const mouvementController = {
  async enregistrerVente(req, res) {
    try {
      const { idMedicament, quantite, numeroOrdonnance, prixVenteUnitaire, commentaire } = req.body
      
      const lotsDisponibles = await prisma.lot.findMany({
        where: {
          idMedicament: parseInt(idMedicament),
          statut: 'ACTIF',
          quantiteRestante: { gt: 0 }
        },
        orderBy: { dateExpiration: 'asc' },
        include: { medicament: true }
      })
      
      if (lotsDisponibles.length === 0) {
        return res.status(400).json({ message: 'Stock insuffisant ou inexistant' })
      }
      
      const mouvements = fefoService.calculerPrelevement(lotsDisponibles, quantite)
      
      if (!mouvements.succes) {
        return res.status(400).json({ message: mouvements.message })
      }
      
      const mouvementsCrees = []
      for (const prelevement of mouvements.prelevements) {
        const mouvement = await prisma.mouvementStock.create({
          data: {
            idLot: prelevement.lot.id,
            idUtilisateur: req.user.id,
            type: 'SORTIE',
            quantite: prelevement.quantitePrelevee,
            motif: 'VENTE',
            numeroOrdonnance: numeroOrdonnance,
            prixUnitaire: prixVenteUnitaire || prelevement.lot.medicament.prixVente,
            commentaire: commentaire
          }
        })
        
        await prisma.lot.update({
          where: { id: prelevement.lot.id },
          data: { 
            quantiteRestante: prelevement.lot.quantiteRestante - prelevement.quantitePrelevee,
            statut: prelevement.lot.quantiteRestante - prelevement.quantitePrelevee === 0 ? 'EPUISE' : 'ACTIF'
          }
        })
        
        mouvementsCrees.push(mouvement)
        
        await auditService.log(req.user.id, 'VENTE', 'MOUVEMENT', mouvement.id, null, {
          idMedicament,
          quantite: prelevement.quantitePrelevee,
          lotId: prelevement.lot.id,
          numeroOrdonnance
        }, req)
      }
      
      res.json({
        message: 'Vente enregistrée avec succès',
        mouvements: mouvementsCrees,
        details: mouvements.prelevements
      })
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  async enregistrerEntree(req, res) {
    try {
      const { idMedicament, idLivraison, numeroLot, dateExpiration, quantite, prixAchat, dateFabrication, commentaire } = req.body
      
      const lotExistant = await prisma.lot.findFirst({
        where: {
          numeroLotFournisseur: numeroLot,
          idMedicament: parseInt(idMedicament)
        }
      })
      
      if (lotExistant) {
        return res.status(400).json({ message: 'Ce lot existe déjà pour ce médicament' })
      }
      
      const lot = await prisma.lot.create({
        data: {
          numeroLotFournisseur: numeroLot,
          idMedicament: parseInt(idMedicament),
          idLivraison: idLivraison ? parseInt(idLivraison) : null,
          dateExpiration: new Date(dateExpiration),
          dateFabrication: dateFabrication ? new Date(dateFabrication) : null,
          quantiteInitiale: parseInt(quantite),
          quantiteRestante: parseInt(quantite),
          prixAchatUnitaire: prixAchat ? parseFloat(prixAchat) : null
        }
      })
      
      const mouvement = await prisma.mouvementStock.create({
        data: {
          idLot: lot.id,
          idUtilisateur: req.user.id,
          type: 'ENTREE',
          quantite: parseInt(quantite),
          commentaire: commentaire
        }
      })
      
      await auditService.log(req.user.id, 'ENTREE_STOCK', 'LOT', lot.id, null, lot, req)
      
      res.status(201).json({ lot, mouvement })
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  async enregistrerPerte(req, res) {
    try {
      const { idLot, quantite, motif, commentaire } = req.body
      
      const lot = await prisma.lot.findUnique({
        where: { id: parseInt(idLot) },
        include: { medicament: true }
      })
      
      if (!lot) {
        return res.status(404).json({ message: 'Lot non trouvé' })
      }
      
      if (lot.quantiteRestante < quantite) {
        return res.status(400).json({ message: 'Quantité supérieure au stock disponible' })
      }
      
      const mouvement = await prisma.mouvementStock.create({
        data: {
          idLot: parseInt(idLot),
          idUtilisateur: req.user.id,
          type: 'PERTE',
          quantite: parseInt(quantite),
          motif: motif || 'PERTE',
          commentaire: commentaire
        }
      })
      
      const nouvelleQuantite = lot.quantiteRestante - quantite
      await prisma.lot.update({
        where: { id: parseInt(idLot) },
        data: {
          quantiteRestante: nouvelleQuantite,
          statut: nouvelleQuantite === 0 ? 'EPUISE' : 'ACTIF'
        }
      })
      
      await auditService.log(req.user.id, 'PERTE_STOCK', 'MOUVEMENT', mouvement.id, null, { idLot, quantite, motif }, req)
      
      res.json(mouvement)
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  async ajusterInventaire(req, res) {
    try {
      const { idLot, nouvelleQuantite, commentaire } = req.body
      
      const lot = await prisma.lot.findUnique({
        where: { id: parseInt(idLot) }
      })
      
      if (!lot) {
        return res.status(404).json({ message: 'Lot non trouvé' })
      }
      
      const difference = nouvelleQuantite - lot.quantiteRestante
      
      if (difference === 0) {
        return res.status(400).json({ message: 'Aucun ajustement nécessaire' })
      }
      
      const mouvement = await prisma.mouvementStock.create({
        data: {
          idLot: parseInt(idLot),
          idUtilisateur: req.user.id,
          type: 'AJUSTEMENT',
          quantite: Math.abs(difference),
          commentaire: `Ajustement inventaire: ${commentaire || ''}`
        }
      })
      
      await prisma.lot.update({
        where: { id: parseInt(idLot) },
        data: {
          quantiteRestante: nouvelleQuantite,
          statut: nouvelleQuantite === 0 ? 'EPUISE' : 'ACTIF'
        }
      })
      
      await auditService.log(req.user.id, 'AJUSTEMENT_STOCK', 'MOUVEMENT', mouvement.id, { ancienneQuantite: lot.quantiteRestante }, { nouvelleQuantite }, req)
      
      res.json({ mouvement, difference })
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  async annulerMouvement(req, res) {
    try {
      const { id } = req.params
      const { motifAnnulation } = req.body
      
      const mouvement = await prisma.mouvementStock.findUnique({
        where: { id: parseInt(id) },
        include: { lot: true }
      })
      
      if (!mouvement) {
        return res.status(404).json({ message: 'Mouvement non trouvé' })
      }
      
      if (mouvement.estAnnule) {
        return res.status(400).json({ message: 'Mouvement déjà annulé' })
      }
      
      let nouvelleQuantite = mouvement.lot.quantiteRestante
      if (mouvement.type === 'SORTIE' || mouvement.type === 'PERTE') {
        nouvelleQuantite += mouvement.quantite
      } else if (mouvement.type === 'ENTREE') {
        nouvelleQuantite -= mouvement.quantite
        if (nouvelleQuantite < 0) nouvelleQuantite = 0
      }
      
      await prisma.lot.update({
        where: { id: mouvement.idLot },
        data: { quantiteRestante: nouvelleQuantite }
      })
      
      const mouvementAnnule = await prisma.mouvementStock.update({
        where: { id: parseInt(id) },
        data: {
          estAnnule: true,
          annulePar: req.user.id,
          motifAnnulation: motifAnnulation,
          dateAnnulation: new Date()
        }
      })
      
      await auditService.log(req.user.id, 'ANNULER_MOUVEMENT', 'MOUVEMENT', mouvement.id, mouvement, mouvementAnnule, req, motifAnnulation)
      
      res.json({ message: 'Mouvement annulé', mouvement: mouvementAnnule })
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  async getHistorique(req, res) {
    try {
      const { page = 1, limit = 50, type, idMedicament, idLot, dateDebut, dateFin } = req.query
      const skip = (page - 1) * limit
      
      let where = {}
      
      if (type) where.type = type
      if (idLot) where.idLot = parseInt(idLot)
      if (idMedicament) {
        where.lot = { idMedicament: parseInt(idMedicament) }
      }
      if (dateDebut || dateFin) {
        where.dateMouvement = {}
        if (dateDebut) where.dateMouvement.gte = new Date(dateDebut)
        if (dateFin) where.dateMouvement.lte = new Date(dateFin)
      }
      
      const [mouvements, total] = await Promise.all([
        prisma.mouvementStock.findMany({
          where,
          skip,
          take: parseInt(limit),
          include: {
            lot: {
              include: { medicament: true }
            },
            utilisateur: {
              select: { nom: true, prenom: true }
            }
          },
          orderBy: { dateMouvement: 'desc' }
        }),
        prisma.mouvementStock.count({ where })
      ])
      
      res.json({
        data: mouvements,
        pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) }
      })
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  async getStats(req, res) {
    try {
      const { periode = 'mois' } = req.query
      
      let dateDebut
      if (periode === 'semaine') {
        dateDebut = new Date()
        dateDebut.setDate(dateDebut.getDate() - 7)
      } else if (periode === 'mois') {
        dateDebut = new Date()
        dateDebut.setMonth(dateDebut.getMonth() - 1)
      } else if (periode === 'trimestre') {
        dateDebut = new Date()
        dateDebut.setMonth(dateDebut.getMonth() - 3)
      }
      
      const stats = await prisma.mouvementStock.groupBy({
        by: ['type'],
        where: {
          dateMouvement: { gte: dateDebut },
          estAnnule: false
        },
        _sum: { quantite: true },
        _count: true
      })
      
      const ventesParJour = await prisma.$queryRaw`
        SELECT DATE(date_mouvement) as jour, SUM(quantite) as total
        FROM mouvements_stock
        WHERE type = 'SORTIE' 
          AND motif = 'VENTE'
          AND date_mouvement >= ${dateDebut}
          AND est_annule = false
        GROUP BY DATE(date_mouvement)
        ORDER BY jour DESC
        LIMIT 30
      `
      
      res.json({ stats, ventesParJour })
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  }
}

module.exports = mouvementController