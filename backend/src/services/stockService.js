const prisma = require('../utils/prisma')
const dayjs = require('dayjs')

const stockService = {
  // Obtenir le stock total d'un médicament
  async getStockTotal(idMedicament) {
    const lots = await prisma.lot.findMany({
      where: {
        idMedicament: parseInt(idMedicament),
        statut: 'ACTIF'
      }
    })
    
    return lots.reduce((sum, lot) => sum + lot.quantiteRestante, 0)
  },
  
  // Obtenir la valeur totale du stock
  async getValeurTotale() {
    const lots = await prisma.lot.findMany({
      where: { statut: 'ACTIF' },
      include: { medicament: true }
    })
    
    return lots.reduce((sum, lot) => {
      const prix = lot.prixAchatUnitaire || lot.medicament.prixAchat || 0
      return sum + (lot.quantiteRestante * prix)
    }, 0)
  },
  
  // Obtenir les lots par médicament avec détails péremption
  async getLotsAvecPeremption(idMedicament) {
    const lots = await prisma.lot.findMany({
      where: {
        idMedicament: parseInt(idMedicament),
        statut: 'ACTIF',
        quantiteRestante: { gt: 0 }
      },
      orderBy: { dateExpiration: 'asc' }
    })
    
    return lots.map(lot => ({
      ...lot,
      joursAvantPeremption: dayjs(lot.dateExpiration).diff(dayjs(), 'day'),
      estCritique: dayjs(lot.dateExpiration).diff(dayjs(), 'day') <= 7,
      estAlerte: dayjs(lot.dateExpiration).diff(dayjs(), 'day') <= 30
    }))
  },
  
  // Vérifier les seuils d'alerte
  async verifierSeuils() {
    const medicaments = await prisma.medicament.findMany({
      where: { estActif: true }
    })
    
    const alertes = []
    
    for (const med of medicaments) {
      const stock = await this.getStockTotal(med.id)
      
      if (stock < med.seuilAlerteQte) {
        alertes.push({
          medicament: med,
          stock,
          seuil: med.seuilAlerteQte,
          niveau: stock === 0 ? 'RUPTURE' : (stock < med.seuilAlerteQte / 2 ? 'CRITIQUE' : 'BAS')
        })
      }
    }
    
    return alertes
  },
  
  // Mettre à jour le stock après mouvement
  async mettreAJourStock(idLot, quantite, operation) {
    const lot = await prisma.lot.findUnique({
      where: { id: parseInt(idLot) }
    })
    
    if (!lot) {
      throw new Error('Lot non trouvé')
    }
    
    let nouvelleQuantite = lot.quantiteRestante
    
    if (operation === 'ENTREE' || operation === 'RETOUR') {
      nouvelleQuantite += quantite
    } else if (operation === 'SORTIE' || operation === 'PERTE') {
      if (lot.quantiteRestante < quantite) {
        throw new Error('Stock insuffisant')
      }
      nouvelleQuantite -= quantite
    }
    
    const nouveauStatut = nouvelleQuantite === 0 ? 'EPUISE' : lot.statut
    
    return prisma.lot.update({
      where: { id: parseInt(idLot) },
      data: {
        quantiteRestante: nouvelleQuantite,
        statut: nouveauStatut
      }
    })
  },
  
  // Obtenir le stock par fournisseur
  async getStockParFournisseur() {
    const result = await prisma.$queryRaw`
      SELECT 
        f.id,
        f.nom as fournisseur,
        COUNT(DISTINCT l.id) as nb_lots,
        SUM(l.quantite_restante) as stock_total,
        SUM(l.quantite_restante * COALESCE(l.prix_achat_unitaire, m.prix_achat, 0)) as valeur_totale
      FROM fournisseurs f
      LEFT JOIN livraisons liv ON liv.id_fournisseur = f.id
      LEFT JOIN lots l ON l.id_livraison = liv.id
      LEFT JOIN medicaments m ON m.id = l.id_medicament
      WHERE l.statut = 'ACTIF'
      GROUP BY f.id, f.nom
    `
    
    return result
  },
  
  // Obtenir stock par catégorie (forme galénique)
  async getStockParCategorie() {
    const result = await prisma.$queryRaw`
      SELECT 
        m.forme as categorie,
        COUNT(DISTINCT m.id) as nb_medicaments,
        SUM(l.quantite_restante) as stock_total
      FROM medicaments m
      LEFT JOIN lots l ON l.id_medicament = m.id AND l.statut = 'ACTIF'
      WHERE m.est_actif = true
      GROUP BY m.forme
    `
    
    return result
  },
  
  // Historique des mouvements par médicament
  async getHistoriqueStock(idMedicament, options = {}) {
    const { dateDebut, dateFin, limit = 100 } = options
    
    let where = {
      lot: { idMedicament: parseInt(idMedicament) },
      estAnnule: false
    }
    
    if (dateDebut || dateFin) {
      where.dateMouvement = {}
      if (dateDebut) where.dateMouvement.gte = new Date(dateDebut)
      if (dateFin) where.dateMouvement.lte = new Date(dateFin)
    }
    
    const mouvements = await prisma.mouvementStock.findMany({
      where,
      include: {
        lot: true,
        utilisateur: { select: { nom: true, prenom: true } }
      },
      orderBy: { dateMouvement: 'desc' },
      take: limit
    })
    
    return mouvements
  },
  
  // Calculer la rotation de stock
  async calculerRotationStock(idMedicament, periodeJours = 30) {
    const dateDebut = dayjs().subtract(periodeJours, 'day').toDate()
    
    const sorties = await prisma.mouvementStock.aggregate({
      where: {
        lot: { idMedicament: parseInt(idMedicament) },
        type: 'SORTIE',
        dateMouvement: { gte: dateDebut },
        estAnnule: false
      },
      _sum: { quantite: true }
    })
    
    const stockMoyen = await this.getStockTotal(idMedicament)
    
    return {
      periode: periodeJours,
      sortiesTotal: sorties._sum.quantite || 0,
      stockMoyen,
      rotation: stockMoyen > 0 ? (sorties._sum.quantite || 0) / stockMoyen : 0
    }
  }
}

module.exports = stockService