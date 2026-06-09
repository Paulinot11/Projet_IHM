const dayjs = require('dayjs')

const fefoService = {
  /**
   * Calcule les quantités à prélever selon FEFO
   * @param {Array} lots - Lots disponibles triés par date expiration
   * @param {number} quantiteDemandee - Quantité demandée
   * @returns {Object} Résultat avec prélevements
   */
  calculerPrelevement(lots, quantiteDemandee) {
    let quantiteRestante = quantiteDemandee
    const prelevements = []
    
    // Trier par date d'expiration (FEFO)
    const lotsTries = [...lots].sort((a, b) => 
      new Date(a.dateExpiration) - new Date(b.dateExpiration)
    )
    
    for (const lot of lotsTries) {
      if (quantiteRestante <= 0) break
      
      const quantiteDisponible = lot.quantiteRestante
      const quantitePrelevee = Math.min(quantiteRestante, quantiteDisponible)
      
      if (quantitePrelevee > 0) {
        prelevements.push({
          lot: {
            id: lot.id,
            numeroLotFournisseur: lot.numeroLotFournisseur,
            dateExpiration: lot.dateExpiration,
            quantiteRestante: lot.quantiteRestante,
            medicament: lot.medicament
          },
          quantitePrelevee,
          joursAvantPeremption: dayjs(lot.dateExpiration).diff(dayjs(), 'day')
        })
        
        quantiteRestante -= quantitePrelevee
      }
    }
    
    return {
      succes: quantiteRestante === 0,
      message: quantiteRestante === 0 
        ? 'Prélèvement réussi' 
        : `Stock insuffisant. Manque ${quantiteRestante} unités`,
      prelevements,
      restant: quantiteRestante
    }
  },
  
  /**
   * Vérifie si un lot est périmé ou proche
   */
  verifierPeremption(lot, seuilJours = 30) {
    const aujourdhui = new Date()
    const dateExpiration = new Date(lot.dateExpiration)
    const joursRestants = Math.ceil((dateExpiration - aujourdhui) / (1000 * 60 * 60 * 24))
    
    return {
      estPerime: joursRestants < 0,
      joursRestants,
      niveau: joursRestants <= 7 ? 'CRITIQUE' : (joursRestants <= seuilJours ? 'WARNING' : 'OK')
    }
  },
  
  /**
   * Trouve le meilleur lot pour une sortie
   */
  trouverMeilleurLot(lots) {
    if (!lots || lots.length === 0) return null
    
    return lots.reduce((meilleur, current) => {
      const meilleurPeremption = dayjs(meilleur.dateExpiration)
      const currentPeremption = dayjs(current.dateExpiration)
      
      if (currentPeremption.isBefore(meilleurPeremption)) {
        return current
      }
      return meilleur
    })
  },
  
  /**
   * Vérifie la disponibilité du stock pour un médicament
   */
  verifierDisponibilite(lots, quantiteDemandee) {
    const stockTotal = lots.reduce((sum, lot) => sum + lot.quantiteRestante, 0)
    
    return {
      disponible: stockTotal >= quantiteDemandee,
      stockTotal,
      quantiteDemandee,
      manquant: Math.max(0, quantiteDemandee - stockTotal)
    }
  }
}

module.exports = fefoService