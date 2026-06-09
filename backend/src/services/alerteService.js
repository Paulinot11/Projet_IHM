const prisma = require('../utils/prisma')
const dayjs = require('dayjs')
const { TYPE_ALERTE, ALERTE_NIVEAU } = require('../utils/constants')

const alerteService = {
  // Générer toutes les alertes
  async genererToutesLesAlertes() {
    const resultats = {
      stockCritique: 0,
      stockBas: 0,
      peremption: 0,
      commandesRetard: 0,
      erreurs: 0
    }
    
    try {
      // 1. Alertes stock critique/bas
      const stockAlertes = await this.genererAlertesStock()
      resultats.stockCritique = stockAlertes.critique
      resultats.stockBas = stockAlertes.bas
      
      // 2. Alertes péremption
      const peremptionAlertes = await this.genererAlertesPeremption()
      resultats.peremption = peremptionAlertes
      
      // 3. Alertes commandes en retard
      const commandesRetard = await this.genererAlertesCommandesRetard()
      resultats.commandesRetard = commandesRetard
      
      return resultats
    } catch (error) {
      console.error('Erreur génération alertes:', error)
      throw error
    }
  },
  
  // Générer alertes stock
  async genererAlertesStock() {
    const medicaments = await prisma.medicament.findMany({
      where: { estActif: true },
      include: {
        lots: {
          where: { statut: 'ACTIF' }
        }
      }
    })
    
    let critiqueCount = 0
    let basCount = 0
    
    for (const medicament of medicaments) {
      const stockTotal = medicament.lots.reduce((sum, lot) => sum + lot.quantiteRestante, 0)
      const seuilCritique = Math.floor(medicament.seuilAlerteQte / 2)
      
      // Alerte critique (moins de 50% du seuil)
      if (stockTotal < seuilCritique && stockTotal > 0) {
        await this.creerAlerte(
          medicament.id,
          null,
          TYPE_ALERTE.STOCK_CRITIQUE,
          `Stock critique: ${medicament.nom} - ${stockTotal} unités restantes (seuil: ${medicament.seuilAlerteQte})`,
          ALERTE_NIVEAU.CRITICAL
        )
        critiqueCount++
      }
      // Alerte stock bas
      else if (stockTotal < medicament.seuilAlerteQte && stockTotal > 0) {
        await this.creerAlerte(
          medicament.id,
          null,
          TYPE_ALERTE.STOCK_BAS,
          `Stock bas: ${medicament.nom} - ${stockTotal} unités restantes (seuil: ${medicament.seuilAlerteQte})`,
          ALERTE_NIVEAU.WARNING
        )
        basCount++
      }
    }
    
    return { critique: critiqueCount, bas: basCount }
  },
  
  // Générer alertes péremption
  async genererAlertesPeremption() {
    const lots = await prisma.lot.findMany({
      where: {
        statut: 'ACTIF',
        quantiteRestante: { gt: 0 }
      },
      include: { medicament: true }
    })
    
    let alertesCount = 0
    
    for (const lot of lots) {
      const joursRestants = dayjs(lot.dateExpiration).diff(dayjs(), 'day')
      const seuil = lot.medicament.seuilAlertePeremption || 30
      
      if (joursRestants <= 7 && joursRestants > 0) {
        await this.creerAlerte(
          lot.idMedicament,
          lot.id,
          TYPE_ALERTE.PEREMPTION_IMMINENTE,
          `Péremption imminente: Lot ${lot.numeroLotFournisseur} - ${lot.medicament.nom} expire dans ${joursRestants} jours (${lot.quantiteRestante} unités)`,
          ALERTE_NIVEAU.CRITICAL
        )
        alertesCount++
      }
      else if (joursRestants <= seuil && joursRestants > 7) {
        await this.creerAlerte(
          lot.idMedicament,
          lot.id,
          TYPE_ALERTE.PEREMPTION_PROCHAINE,
          `Péremption proche: Lot ${lot.numeroLotFournisseur} - ${lot.medicament.nom} expire dans ${joursRestants} jours (${lot.quantiteRestante} unités)`,
          ALERTE_NIVEAU.WARNING
        )
        alertesCount++
      }
      
      // Lot déjà périmé
      if (joursRestants < 0 && lot.statut === 'ACTIF') {
        await prisma.lot.update({
          where: { id: lot.id },
          data: { statut: 'PERIME' }
        })
      }
    }
    
    return alertesCount
  },
  
  // Générer alertes commandes en retard
  async genererAlertesCommandesRetard() {
    const commandes = await prisma.commande.findMany({
      where: {
        statut: { in: ['VALIDEE', 'EN_COURS_LIVRAISON', 'LIVREE_PARTIELLE'] },
        dateLivraisonPrevue: { lt: new Date() }
      },
      include: { fournisseur: true }
    })
    
    let alertesCount = 0
    
    for (const commande of commandes) {
      const joursRetard = dayjs().diff(dayjs(commande.dateLivraisonPrevue), 'day')
      
      // Vérifier si alerte existe déjà
      const alerteExistante = await prisma.alerte.findFirst({
        where: {
          typeAlerte: TYPE_ALERTE.COMMANDE_EN_RETARD,
          message: { contains: commande.numeroCommande },
          estTraitee: false
        }
      })
      
      if (!alerteExistante) {
        await this.creerAlerte(
          null,
          null,
          TYPE_ALERTE.COMMANDE_EN_RETARD,
          `Commande en retard: ${commande.numeroCommande} - Fournisseur ${commande.fournisseur.nom} - Retard de ${joursRetard} jours`,
          ALERTE_NIVEAU.WARNING
        )
        alertesCount++
      }
    }
    
    return alertesCount
  },
  
  // Créer une alerte (évite les doublons)
  async creerAlerte(idMedicament, idLot, typeAlerte, message, niveau) {
    // Vérifier si alerte similaire non traitée existe
    const alerteExistante = await prisma.alerte.findFirst({
      where: {
        typeAlerte,
        ...(idMedicament && { idMedicament }),
        ...(idLot && { idLot }),
        estTraitee: false,
        dateAlerte: { gte: dayjs().subtract(1, 'day').toDate() }
      }
    })
    
    if (!alerteExistante) {
      await prisma.alerte.create({
        data: {
          idMedicament,
          idLot,
          typeAlerte,
          message,
          niveau
        }
      })
    }
  },
  
  // Nettoyer les anciennes alertes (après 30 jours traitée)
  async nettoyerAnciennesAlertes() {
    const dateLimite = dayjs().subtract(30, 'day').toDate()
    
    const result = await prisma.alerte.deleteMany({
      where: {
        estTraitee: true,
        dateTraitement: { lt: dateLimite }
      }
    })
    
    return { supprimees: result.count }
  }
}

module.exports = alerteService