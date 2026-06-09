const crypto = require('crypto')

const helpers = {
  // Générer un numéro unique (pour commandes, lots, etc.)
  genererNumeroUnique(prefix = 'REF') {
    const timestamp = Date.now()
    const random = Math.floor(Math.random() * 10000)
    return `${prefix}-${timestamp}-${random}`
  },
  
  // Formater une date
  formaterDate(date, format = 'DD/MM/YYYY') {
    const d = new Date(date)
    const day = d.getDate().toString().padStart(2, '0')
    const month = (d.getMonth() + 1).toString().padStart(2, '0')
    const year = d.getFullYear()
    const hours = d.getHours().toString().padStart(2, '0')
    const minutes = d.getMinutes().toString().padStart(2, '0')
    
    return format
      .replace('DD', day)
      .replace('MM', month)
      .replace('YYYY', year)
      .replace('HH', hours)
      .replace('mm', minutes)
  },
  
  // Calculer jours entre deux dates
  joursEntre(date1, date2) {
    const d1 = new Date(date1)
    const d2 = new Date(date2)
    const diffTime = Math.abs(d2 - d1)
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  },
  
  // Vérifier si une date est valide
  estDateValide(date) {
    const d = new Date(date)
    return d instanceof Date && !isNaN(d)
  },
  
  // Arrondir un nombre à X décimales
  arrondir(nombre, decimales = 2) {
    return Math.round(nombre * Math.pow(10, decimales)) / Math.pow(10, decimales)
  },
  
  // Formater un prix
  formaterPrix(prix, devise = '€') {
    if (prix === null || prix === undefined) return 'N/A'
    return `${this.arrondir(prix, 2).toLocaleString('fr-FR')} ${devise}`
  },
  
  // Générer une couleur aléatoire (pour graphiques)
  genererCouleur(index) {
    const couleurs = [
      '#4CAF50', '#2196F3', '#FF9800', '#F44336', '#9C27B0',
      '#00BCD4', '#E91E63', '#FFEB3B', '#795548', '#607D8B'
    ]
    return couleurs[index % couleurs.length]
  },
  
  // Grouper un tableau par clé
  grouperPar(tableau, cle) {
    return tableau.reduce((result, item) => {
      const key = item[cle]
      if (!result[key]) result[key] = []
      result[key].push(item)
      return result
    }, {})
  },
  
  // Filtrer les valeurs null/undefined d'un objet
  nettoyerObjet(obj) {
    return Object.fromEntries(
      Object.entries(obj).filter(([_, v]) => v !== null && v !== undefined)
    )
  },
  
  // Paginer un tableau
  paginer(tableau, page = 1, limit = 20) {
    const start = (page - 1) * limit
    const end = start + limit
    return {
      data: tableau.slice(start, end),
      pagination: {
        page,
        limit,
        total: tableau.length,
        pages: Math.ceil(tableau.length / limit)
      }
    }
  },
  
  // Exporter en CSV
  convertirEnCSV(donnees, entetes) {
    const lignes = []
    
    // Entêtes
    lignes.push(entetes.join(','))
    
    // Données
    for (const ligne of donnees) {
      const valeurs = entetes.map(entete => {
        let valeur = ligne[entete]
        if (valeur === undefined) valeur = ''
        if (typeof valeur === 'string' && valeur.includes(',')) {
          valeur = `"${valeur}"`
        }
        return valeur
      })
      lignes.push(valeurs.join(','))
    }
    
    return lignes.join('\n')
  },
  
  // Générer un hash simple
  hasher(chaine) {
    return crypto.createHash('sha256').update(chaine).digest('hex')
  },
  
  // Vérifier si un string est un JSON valide
  estJSON(chaine) {
    try {
      JSON.parse(chaine)
      return true
    } catch {
      return false
    }
  },
  
  // Extraire les erreurs Prisma
  extraireErreurPrisma(error) {
    if (error.code === 'P2002') {
      return {
        message: 'Violation de contrainte unique',
        champ: error.meta?.target?.join(', ') || 'unknown'
      }
    }
    if (error.code === 'P2025') {
      return {
        message: 'Enregistrement non trouvé',
        champ: error.meta?.cause || 'unknown'
      }
    }
    return { message: error.message }
  }
}

module.exports = helpers