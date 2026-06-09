const helpers = require('./helpers')

const validation = {
  // Valider un code CIP
  validerCIP(code) {
    // CIP à 13 chiffres
    const regex = /^\d{13}$/
    return regex.test(code)
  },
  
  // Valider une date d'expiration (doit être dans le futur)
  validerDateExpiration(date) {
    if (!helpers.estDateValide(date)) return false
    const dateExp = new Date(date)
    const aujourdhui = new Date()
    aujourdhui.setHours(0, 0, 0, 0)
    return dateExp > aujourdhui
  },
  
  // Valider une quantité
  validerQuantite(quantite, min = 0, max = null) {
    if (typeof quantite !== 'number' || isNaN(quantite)) return false
    if (quantite < min) return false
    if (max !== null && quantite > max) return false
    return true
  },
  
  // Valider un email
  validerEmail(email) {
    const regex = /^[^\s@]+@([^\s@.,]+\.)+[^\s@.,]{2,}$/
    return regex.test(email)
  },
  
  // Valurer un numéro de téléphone
  validerTelephone(telephone) {
    const regex = /^(?:(?:\+|00)33|0)\s*[1-9](?:[\s.-]*\d{2}){4}$/
    return regex.test(telephone)
  },
  
  // Valider un mot de passe (force)
  validerForceMotDePasse(password) {
    const criteres = {
      longueur: password.length >= 8,
      minuscule: /[a-z]/.test(password),
      majuscule: /[A-Z]/.test(password),
      chiffre: /\d/.test(password),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    }
    
    const score = Object.values(criteres).filter(Boolean).length
    const estFort = score >= 4
    
    return {
      estFort,
      score,
      criteres,
      message: estFort ? 'Mot de passe fort' : `Mot de passe faible (${score}/5 critères)`
    }
  },
  
  // Valider un numéro de lot
  validerNumeroLot(numero) {
    // Format: lettres/chiffres/tirets, 5-50 caractères
    const regex = /^[A-Za-z0-9\-_]{5,50}$/
    return regex.test(numero)
  },
  
  // Valider un prix
  validerPrix(prix) {
    if (typeof prix !== 'number' || isNaN(prix)) return false
    return prix >= 0
  },
  
  // Valider un montant total
  validerMontantTotal(lignes) {
    if (!Array.isArray(lignes)) return false
    
    let total = 0
    for (const ligne of lignes) {
      if (!ligne.quantite || !ligne.prixUnitaire) return false
      total += ligne.quantite * ligne.prixUnitaire
    }
    
    return total
  },
  
  // Valider des coordonnées GPS
  validerCoordonneesGPS(lat, lng) {
    const estLatValide = typeof lat === 'number' && lat >= -90 && lat <= 90
    const estLngValide = typeof lng === 'number' && lng >= -180 && lng <= 180
    return estLatValide && estLngValide
  },
  
  // Valider un code postal
  validerCodePostal(code, pays = 'FR') {
    if (pays === 'FR') {
      const regex = /^\d{5}$/
      return regex.test(code)
    }
    // Autres pays à implémenter
    return true
  },
  
  // Sanitizer un string (XSS prevention)
  sanitizer(chaine) {
    if (!chaine) return ''
    return chaine
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;')
  }
}

module.exports = validation