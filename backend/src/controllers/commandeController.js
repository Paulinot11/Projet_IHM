const prisma = require('../utils/prisma')
const { STATUT_COMMANDE } = require('../utils/constants')
const auditService = require('../services/auditService')

const commandeController = {
  async getAll(req, res) {
    try {
      const { page = 1, limit = 20, statut, idFournisseur, dateDebut, dateFin } = req.query
      const skip = (page - 1) * limit
      
      let where = {}
      if (statut) where.statut = statut
      if (idFournisseur) where.idFournisseur = parseInt(idFournisseur)
      if (dateDebut || dateFin) {
        where.dateCommande = {}
        if (dateDebut) where.dateCommande.gte = new Date(dateDebut)
        if (dateFin) where.dateCommande.lte = new Date(dateFin)
      }
      
      const [commandes, total] = await Promise.all([
        prisma.commande.findMany({
          where,
          skip,
          take: parseInt(limit),
          include: {
            fournisseur: true,
            createur: { select: { nom: true, prenom: true } },
            validateur: { select: { nom: true, prenom: true } },
            lignes: { include: { medicament: true } }
          },
          orderBy: { dateCommande: 'desc' }
        }),
        prisma.commande.count({ where })
      ])
      
      res.json({
        data: commandes,
        pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) }
      })
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  async getById(req, res) {
    try {
      const { id } = req.params
      
      const commande = await prisma.commande.findUnique({
        where: { id: parseInt(id) },
        include: {
          fournisseur: true,
          createur: { select: { id: true, nom: true, prenom: true } },
          validateur: { select: { id: true, nom: true, prenom: true } },
          lignes: {
            include: { medicament: true }
          }
        }
      })
      
      if (!commande) {
        return res.status(404).json({ message: 'Commande non trouvée' })
      }
      
      res.json(commande)
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  async create(req, res) {
    try {
      const { idFournisseur, lignes, commentaire } = req.body
      
      const numeroCommande = `CMD-${Date.now()}-${Math.floor(Math.random() * 1000)}`
      
      let montantTotal = 0
      for (const ligne of lignes) {
        montantTotal += ligne.quantite * ligne.prixUnitaire
      }
      
      const commande = await prisma.commande.create({
        data: {
          numeroCommande,
          idFournisseur: parseInt(idFournisseur),
          idCreateur: req.user.id,
          statut: STATUT_COMMANDE.BROUILLON,
          montantTotal,
          commentaire,
          lignes: {
            create: lignes.map(ligne => ({
              idMedicament: parseInt(ligne.idMedicament),
              quantiteCommandee: parseInt(ligne.quantite),
              prixUnitaire: parseFloat(ligne.prixUnitaire)
            }))
          }
        },
        include: {
          lignes: { include: { medicament: true } },
          fournisseur: true
        }
      })
      
      await auditService.log(req.user.id, 'CREATE_COMMANDE', 'COMMANDE', commande.id, null, { numeroCommande, montantTotal, lignes: lignes.length }, req)
      
      res.status(201).json(commande)
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  async update(req, res) {
    try {
      const { id } = req.params
      const { lignes, commentaire } = req.body
      
      const commandeExistante = await prisma.commande.findUnique({
        where: { id: parseInt(id) }
      })
      
      if (!commandeExistante) {
        return res.status(404).json({ message: 'Commande non trouvée' })
      }
      
      if (commandeExistante.statut !== STATUT_COMMANDE.BROUILLON) {
        return res.status(400).json({ message: 'Seules les commandes en brouillon peuvent être modifiées' })
      }
      
      await prisma.commandeLigne.deleteMany({
        where: { idCommande: parseInt(id) }
      })
      
      let montantTotal = 0
      for (const ligne of lignes) {
        montantTotal += ligne.quantite * ligne.prixUnitaire
      }
      
      const commande = await prisma.commande.update({
        where: { id: parseInt(id) },
        data: {
          montantTotal,
          commentaire,
          lignes: {
            create: lignes.map(ligne => ({
              idMedicament: parseInt(ligne.idMedicament),
              quantiteCommandee: parseInt(ligne.quantite),
              prixUnitaire: parseFloat(ligne.prixUnitaire)
            }))
          }
        },
        include: { lignes: { include: { medicament: true } } }
      })
      
      await auditService.log(req.user.id, 'UPDATE_COMMANDE', 'COMMANDE', commande.id, commandeExistante, commande, req)
      
      res.json(commande)
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  async soumettreValidation(req, res) {
    try {
      const { id } = req.params
      
      const commande = await prisma.commande.findUnique({
        where: { id: parseInt(id) },
        include: { lignes: true }
      })
      
      if (!commande) {
        return res.status(404).json({ message: 'Commande non trouvée' })
      }
      
      if (commande.statut !== STATUT_COMMANDE.BROUILLON) {
        return res.status(400).json({ message: 'Seule une commande en brouillon peut être soumise' })
      }
      
      if (commande.lignes.length === 0) {
        return res.status(400).json({ message: 'La commande doit contenir au moins une ligne' })
      }
      
      const commandeSoumise = await prisma.commande.update({
        where: { id: parseInt(id) },
        data: { statut: STATUT_COMMANDE.EN_ATTENTE_VALIDATION }
      })
      
      await prisma.alerte.create({
        data: {
          typeAlerte: 'COMMANDE_A_VALIDER',
          message: `Commande ${commande.numeroCommande} en attente de validation`,
          niveau: 'WARNING'
        }
      })
      
      await auditService.log(req.user.id, 'SOUMETTRE_COMMANDE', 'COMMANDE', commande.id, commande, commandeSoumise, req)
      
      res.json(commandeSoumise)
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  async valider(req, res) {
    try {
      const { id } = req.params
      const { dateLivraisonPrevue } = req.body
      
      const commande = await prisma.commande.findUnique({
        where: { id: parseInt(id) }
      })
      
      if (!commande) {
        return res.status(404).json({ message: 'Commande non trouvée' })
      }
      
      if (commande.statut !== STATUT_COMMANDE.EN_ATTENTE_VALIDATION) {
        return res.status(400).json({ message: 'Commande non en attente de validation' })
      }
      
      const commandeValidee = await prisma.commande.update({
        where: { id: parseInt(id) },
        data: {
          statut: STATUT_COMMANDE.VALIDEE,
          idValidateur: req.user.id,
          dateValidation: new Date(),
          dateLivraisonPrevue: dateLivraisonPrevue ? new Date(dateLivraisonPrevue) : null
        }
      })
      
      await auditService.log(req.user.id, 'VALIDER_COMMANDE', 'COMMANDE', commande.id, commande, commandeValidee, req)
      
      res.json(commandeValidee)
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  async rejeter(req, res) {
    try {
      const { id } = req.params
      const { motifRejet } = req.body
      
      if (!motifRejet) {
        return res.status(400).json({ message: 'Motif de rejet obligatoire' })
      }
      
      const commande = await prisma.commande.findUnique({
        where: { id: parseInt(id) }
      })
      
      if (!commande) {
        return res.status(404).json({ message: 'Commande non trouvée' })
      }
      
      const commandeRejetee = await prisma.commande.update({
        where: { id: parseInt(id) },
        data: {
          statut: STATUT_COMMANDE.REJETEE,
          idValidateur: req.user.id,
          dateValidation: new Date(),
          motifRejet
        }
      })
      
      await auditService.log(req.user.id, 'REJETER_COMMANDE', 'COMMANDE', commande.id, commande, commandeRejetee, req, motifRejet)
      
      res.json(commandeRejetee)
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  async annuler(req, res) {
    try {
      const { id } = req.params
      const { motifAnnulation } = req.body
      
      const commande = await prisma.commande.findUnique({
        where: { id: parseInt(id) }
      })
      
      if (!commande) {
        return res.status(404).json({ message: 'Commande non trouvée' })
      }
      
      if (commande.statut === STATUT_COMMANDE.LIVREE_COMPLETE) {
        return res.status(400).json({ message: 'Commande déjà livrée, ne peut être annulée' })
      }
      
      const commandeAnnulee = await prisma.commande.update({
        where: { id: parseInt(id) },
        data: {
          statut: STATUT_COMMANDE.ANNULEE,
          idValidateur: req.user.id,
          commentaire: motifAnnulation
        }
      })
      
      await auditService.log(req.user.id, 'ANNULER_COMMANDE', 'COMMANDE', commande.id, commande, commandeAnnulee, req, motifAnnulation)
      
      res.json(commandeAnnulee)
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  async recevoir(req, res) {
    try {
      const { id } = req.params
      const { lignesRecues } = req.body
      
      const commande = await prisma.commande.findUnique({
        where: { id: parseInt(id) },
        include: { lignes: true }
      })
      
      if (!commande) {
        return res.status(404).json({ message: 'Commande non trouvée' })
      }
      
      for (const ligneRecue of lignesRecues) {
        await prisma.commandeLigne.update({
          where: { id: parseInt(ligneRecue.idLigne) },
          data: { quantiteRecue: parseInt(ligneRecue.quantiteRecue) }
        })
      }
      
      const lignesMaj = await prisma.commandeLigne.findMany({
        where: { idCommande: parseInt(id) }
      })
      
      let toutesRecues = true
      let aucuneRecue = true
      
      for (const ligne of lignesMaj) {
        if (ligne.quantiteRecue < ligne.quantiteCommandee) {
          toutesRecues = false
        }
        if (ligne.quantiteRecue > 0) {
          aucuneRecue = false
        }
      }
      
      let nouveauStatut = STATUT_COMMANDE.EN_COURS_LIVRAISON
      if (toutesRecues) {
        nouveauStatut = STATUT_COMMANDE.LIVREE_COMPLETE
      } else if (!aucuneRecue) {
        nouveauStatut = STATUT_COMMANDE.LIVREE_PARTIELLE
      }
      
      const commandeMaj = await prisma.commande.update({
        where: { id: parseInt(id) },
        data: {
          statut: nouveauStatut,
          dateLivraisonReelle: toutesRecues ? new Date() : null
        }
      })
      
      await auditService.log(req.user.id, 'RECEVOIR_COMMANDE', 'COMMANDE', commande.id, commande, commandeMaj, req)
      
      res.json(commandeMaj)
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  async getStats(req, res) {
    try {
      const stats = await prisma.commande.groupBy({
        by: ['statut'],
        _count: true,
        _sum: { montantTotal: true }
      })
      
      const commandesParMois = await prisma.$queryRaw`
        SELECT DATE_TRUNC('month', date_commande) as mois,
               COUNT(*) as total,
               SUM(montant_total) as montant
        FROM commandes
        WHERE date_commande >= NOW() - INTERVAL '12 months'
        GROUP BY DATE_TRUNC('month', date_commande)
        ORDER BY mois DESC
      `
      
      res.json({ stats, commandesParMois })
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  }
}

module.exports = commandeController