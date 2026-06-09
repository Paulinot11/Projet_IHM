const prisma = require('../utils/prisma')

const fournisseurController = {
  // Liste des fournisseurs
  async getAll(req, res) {
    try {
      const { page = 1, limit = 20, search, actif } = req.query
      const skip = (page - 1) * limit
      
      let where = {}
      if (search) {
        where.OR = [
          { nom: { contains: search, mode: 'insensitive' } },
          { code: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } }
        ]
      }
      if (actif !== undefined) {
        where.estActif = actif === 'true'
      }
      
      const [fournisseurs, total] = await Promise.all([
        prisma.fournisseur.findMany({
          where,
          skip,
          take: parseInt(limit),
          include: {
            _count: {
              select: { commandes: true, livraisons: true }
            }
          },
          orderBy: { nom: 'asc' }
        }),
        prisma.fournisseur.count({ where })
      ])
      
      res.json({
        data: fournisseurs,
        pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) }
      })
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  // Récupérer un fournisseur par ID
  async getById(req, res) {
    try {
      const { id } = req.params
      
      const fournisseur = await prisma.fournisseur.findUnique({
        where: { id: parseInt(id) },
        include: {
          commandes: {
            take: 10,
            orderBy: { dateCommande: 'desc' },
            include: { lignes: { include: { medicament: true } } }
          },
          livraisons: {
            take: 10,
            orderBy: { dateLivraison: 'desc' }
          }
        }
      })
      
      if (!fournisseur) {
        return res.status(404).json({ message: 'Fournisseur non trouvé' })
      }
      
      // Calculer statistiques
      const commandesCompletees = fournisseur.commandes.filter(c => c.statut === 'LIVREE_COMPLETE').length
      const commandesEnRetard = fournisseur.commandes.filter(c => {
        return c.dateLivraisonPrevue && 
               c.dateLivraisonPrevue < new Date() && 
               c.statut !== 'LIVREE_COMPLETE'
      }).length
      
      const totalAchats = fournisseur.commandes
        .filter(c => c.statut === 'LIVREE_COMPLETE')
        .reduce((sum, c) => sum + (c.montantTotal || 0), 0)
      
      res.json({
        ...fournisseur,
        statistiques: {
          commandesCompletees,
          commandesEnRetard,
          totalAchats,
          delaiMoyenLivraison: null // À calculer avec les dates réelles
        }
      })
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  // Créer un fournisseur
  async create(req, res) {
    try {
      const { code, nom, email, telephone, adresse, delaiLivraison } = req.body
      
      // Vérifier unicité du code
      const existant = await prisma.fournisseur.findUnique({
        where: { code }
      })
      
      if (existant) {
        return res.status(400).json({ message: 'Ce code fournisseur existe déjà' })
      }
      
      const fournisseur = await prisma.fournisseur.create({
        data: {
          code,
          nom,
          email,
          telephone,
          adresse,
          delaiLivraison: delaiLivraison ? parseInt(delaiLivraison) : null
        }
      })
      
      await prisma.logAudit.create({
        data: {
          idUtilisateur: req.user.id,
          action: 'CREATE_FOURNISSEUR',
          entityType: 'FOURNISSEUR',
          entityId: fournisseur.id,
          newState: fournisseur
        }
      })
      
      res.status(201).json(fournisseur)
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  // Mettre à jour un fournisseur
  async update(req, res) {
    try {
      const { id } = req.params
      const { code, nom, email, telephone, adresse, delaiLivraison, estActif } = req.body
      
      const oldFournisseur = await prisma.fournisseur.findUnique({
        where: { id: parseInt(id) }
      })
      
      if (!oldFournisseur) {
        return res.status(404).json({ message: 'Fournisseur non trouvé' })
      }
      
      const fournisseur = await prisma.fournisseur.update({
        where: { id: parseInt(id) },
        data: {
          code,
          nom,
          email,
          telephone,
          adresse,
          delaiLivraison: delaiLivraison ? parseInt(delaiLivraison) : null,
          estActif
        }
      })
      
      await prisma.logAudit.create({
        data: {
          idUtilisateur: req.user.id,
          action: 'UPDATE_FOURNISSEUR',
          entityType: 'FOURNISSEUR',
          entityId: fournisseur.id,
          oldState: oldFournisseur,
          newState: fournisseur
        }
      })
      
      res.json(fournisseur)
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  // Supprimer (soft delete) un fournisseur
  async delete(req, res) {
    try {
      const { id } = req.params
      
      // Vérifier si des commandes existent
      const commandesCount = await prisma.commande.count({
        where: { idFournisseur: parseInt(id) }
      })
      
      if (commandesCount > 0) {
        return res.status(400).json({ 
          message: 'Impossible de supprimer: ce fournisseur a des commandes associées',
          commandesCount
        })
      }
      
      const fournisseur = await prisma.fournisseur.update({
        where: { id: parseInt(id) },
        data: { estActif: false }
      })
      
      await prisma.logAudit.create({
        data: {
          idUtilisateur: req.user.id,
          action: 'DELETE_FOURNISSEUR',
          entityType: 'FOURNISSEUR',
          entityId: fournisseur.id
        }
      })
      
      res.json({ message: 'Fournisseur désactivé' })
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  // Statistiques des fournisseurs
  async getStats(req, res) {
    try {
      const stats = await prisma.fournisseur.findMany({
        where: { estActif: true },
        include: {
          _count: {
            select: { commandes: true, livraisons: true }
          }
        }
      })
      
      const topFournisseurs = await prisma.commande.groupBy({
        by: ['idFournisseur'],
        where: { statut: 'LIVREE_COMPLETE' },
        _sum: { montantTotal: true },
        orderBy: { _sum: { montantTotal: 'desc' } },
        take: 5
      })
      
      const fournisseursAvecNoms = await Promise.all(
        topFournisseurs.map(async (f) => {
          const fournisseur = await prisma.fournisseur.findUnique({
            where: { id: f.idFournisseur }
          })
          return {
            nom: fournisseur?.nom,
            totalAchats: f._sum.montantTotal,
            commandesCount: f._count
          }
        })
      )
      
      res.json({
        totalFournisseurs: stats.length,
        fournisseursActifs: stats.filter(f => f.estActif).length,
        topFournisseurs: fournisseursAvecNoms
      })
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  }
}

module.exports = fournisseurController