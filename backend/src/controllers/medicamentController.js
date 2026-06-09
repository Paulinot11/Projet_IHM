const prisma = require('../utils/prisma')
const auditService = require('../services/auditService')

const medicamentController = {
  async getAll(req, res) {
    try {
      const { page = 1, limit = 20, search } = req.query
      const skip = (page - 1) * limit
      
      let where = { estActif: true }
      
      if (search) {
        where.OR = [
          { nom: { contains: search, mode: 'insensitive' } },
          { codeCip: { contains: search, mode: 'insensitive' } }
        ]
      }
      
      const [medicaments, total] = await Promise.all([
        prisma.medicament.findMany({
          where,
          skip,
          take: parseInt(limit),
          include: {
            lots: {
              where: { statut: 'ACTIF' },
              select: {
                id: true,
                numeroLotFournisseur: true,
                dateExpiration: true,
                quantiteRestante: true
              }
            }
          },
          orderBy: { nom: 'asc' }
        }),
        prisma.medicament.count({ where })
      ])
      
      const medicamentsAvecStock = medicaments.map(med => ({
        ...med,
        stockTotal: med.lots.reduce((sum, lot) => sum + lot.quantiteRestante, 0)
      }))
      
      res.json({
        data: medicamentsAvecStock,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      })
    } catch (error) {
      console.error('❌ Erreur getAll medicaments:', error)
      res.status(500).json({ message: error.message })
    }
  },
  
  async getById(req, res) {
    try {
      const { id } = req.params
      
      const medicament = await prisma.medicament.findUnique({
        where: { id: parseInt(id) },
        include: {
          lots: {
            where: { statut: 'ACTIF' },
            orderBy: { dateExpiration: 'asc' }
          }
        }
      })
      
      if (!medicament) {
        return res.status(404).json({ message: 'Médicament non trouvé' })
      }
      
      const stockTotal = medicament.lots.reduce((sum, lot) => sum + lot.quantiteRestante, 0)
      
      res.json({ ...medicament, stockTotal })
    } catch (error) {
      console.error('❌ Erreur getById medicament:', error)
      res.status(500).json({ message: error.message })
    }
  },
  
  async create(req, res) {
    try {
      const { codeCip, nom, forme, dosage, uniteDosage, prixAchat, prixVente, seuilAlerteQte, seuilAlertePeremption } = req.body

      const existant = await prisma.medicament.findUnique({
        where: { codeCip }
      })
      
      if (existant) {
        return res.status(400).json({ message: 'Ce code CIP existe déjà' })
      }
      
      const medicament = await prisma.medicament.create({
        data: {
          codeCip,
          nom,
          forme: forme || null,
          dosage: dosage ? parseFloat(dosage) : null,
          uniteDosage: uniteDosage || null,
          prixAchat: prixAchat ? parseFloat(prixAchat) : null,
          prixVente: prixVente ? parseFloat(prixVente) : null,
          seuilAlerteQte: seuilAlerteQte ? parseInt(seuilAlerteQte) : 30,
          seuilAlertePeremption: seuilAlertePeremption ? parseInt(seuilAlertePeremption) : 30
        }
      })
      
      await auditService.log(req.user.id, 'CREATE_MEDICAMENT', 'MEDICAMENT', medicament.id, null, medicament, req)
      
      res.status(201).json(medicament)
    } catch (error) {
      console.error('❌ Erreur create medicament:', error)
      res.status(500).json({ message: error.message })
    }
  },
  
  async update(req, res) {
    try {
      const { id } = req.params
      const data = req.body
      
      const oldMedicament = await prisma.medicament.findUnique({
        where: { id: parseInt(id) }
      })
      
      const medicament = await prisma.medicament.update({
        where: { id: parseInt(id) },
        data: {
          codeCip: data.codeCip,
          nom: data.nom,
          forme: data.forme || null,
          dosage: data.dosage ? parseFloat(data.dosage) : null,
          uniteDosage: data.uniteDosage || null,
          prixAchat: data.prixAchat ? parseFloat(data.prixAchat) : null,
          prixVente: data.prixVente ? parseFloat(data.prixVente) : null,
          seuilAlerteQte: data.seuilAlerteQte ? parseInt(data.seuilAlerteQte) : 30,
          seuilAlertePeremption: data.seuilAlertePeremption ? parseInt(data.seuilAlertePeremption) : 30
        }
      })
      
      await auditService.log(req.user.id, 'UPDATE_MEDICAMENT', 'MEDICAMENT', medicament.id, oldMedicament, medicament, req)
      
      res.json(medicament)
    } catch (error) {
      console.error('❌ Erreur update medicament:', error)
      res.status(500).json({ message: error.message })
    }
  },
  
  async delete(req, res) {
    try {
      const { id } = req.params
      
      const oldMedicament = await prisma.medicament.findUnique({
        where: { id: parseInt(id) }
      })
      
      const medicament = await prisma.medicament.update({
        where: { id: parseInt(id) },
        data: { estActif: false }
      })
      
      await auditService.log(req.user.id, 'DELETE_MEDICAMENT', 'MEDICAMENT', medicament.id, oldMedicament, medicament, req, 'Désactivation du médicament')
      
      res.json({ message: 'Médicament désactivé' })
    } catch (error) {
      console.error('❌ Erreur delete medicament:', error)
      res.status(500).json({ message: error.message })
    }
  },
  
  async search(req, res) {
    try {
      const { q } = req.query
      
      let where = { estActif: true }
      
      if (q) {
        where.OR = [
          { nom: { contains: q, mode: 'insensitive' } },
          { codeCip: { contains: q, mode: 'insensitive' } }
        ]
      }
      
      const medicaments = await prisma.medicament.findMany({
        where,
        include: {
          lots: {
            where: { statut: 'ACTIF' },
            select: { quantiteRestante: true }
          }
        },
        take: 50
      })
      
      const results = medicaments.map(med => ({
        ...med,
        stockTotal: med.lots.reduce((sum, lot) => sum + lot.quantiteRestante, 0)
      }))
      
      res.json(results)
    } catch (error) {
      console.error('❌ Erreur search medicaments:', error)
      res.status(500).json({ message: error.message })
    }
  },
  
  async getStockCritique(req, res) {
    try {
      const medicaments = await prisma.medicament.findMany({
        where: { estActif: true },
        include: {
          lots: {
            where: { statut: 'ACTIF' },
            select: { quantiteRestante: true }
          }
        }
      })
      
      const critiques = medicaments
        .map(med => ({
          ...med,
          stockTotal: med.lots.reduce((sum, lot) => sum + lot.quantiteRestante, 0)
        }))
        .filter(med => med.stockTotal < med.seuilAlerteQte)
        .sort((a, b) => a.stockTotal - b.stockTotal)
      
      res.json(critiques)
    } catch (error) {
      console.error('❌ Erreur getStockCritique:', error)
      res.status(500).json({ message: error.message })
    }
  }
}

module.exports = medicamentController