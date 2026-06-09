const PDFDocument = require('pdfkit')
const fs = require('fs')
const path = require('path')

class PDFService {
  constructor() {
    this.doc = null
  }
  
  // Créer un nouveau document
  creerDocument(options = {}) {
    this.doc = new PDFDocument({
      size: options.size || 'A4',
      margin: options.margin || 50,
      layout: options.layout || 'portrait'
    })
    return this.doc
  }
  
  // Ajouter l'en-tête
  ajouterEntete(titre, sousTitre = null) {
    this.doc
      .fontSize(20)
      .font('Helvetica-Bold')
      .text(titre, { align: 'center' })
      .moveDown(0.5)
    
    if (sousTitre) {
      this.doc
        .fontSize(12)
        .font('Helvetica')
        .text(sousTitre, { align: 'center' })
    }
    
    this.doc
      .fontSize(10)
      .text(`Généré le: ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}`, { align: 'center' })
      .moveDown()
    
    // Ligne de séparation
    this.doc
      .moveTo(50, this.doc.y)
      .lineTo(this.doc.page.width - 50, this.doc.y)
      .stroke()
      .moveDown()
  }
  
  // Ajouter un tableau
  ajouterTableau(entetes, donnees, options = {}) {
    const startX = options.x || 50
    let startY = this.doc.y
    const colWidths = options.colWidths || this.calculerLargeursColonnes(entetes.length)
    
    // Entêtes
    this.doc.font('Helvetica-Bold').fontSize(10)
    entetes.forEach((entete, i) => {
      this.doc.text(entete, startX + colWidths.slice(0, i).reduce((a, b) => a + b, 0), startY, {
        width: colWidths[i],
        align: 'center'
      })
    })
    
    startY += 20
    this.doc.font('Helvetica').fontSize(9)
    
    // Données
    for (const ligne of donnees) {
      // Vérifier si on doit sauter une page
      if (startY > this.doc.page.height - 50) {
        this.doc.addPage()
        startY = 50
        
        // Réafficher les entêtes
        this.doc.font('Helvetica-Bold')
        entetes.forEach((entete, i) => {
          this.doc.text(entete, startX + colWidths.slice(0, i).reduce((a, b) => a + b, 0), startY, {
            width: colWidths[i],
            align: 'center'
          })
        })
        startY += 20
        this.doc.font('Helvetica')
      }
      
      ligne.forEach((cell, i) => {
        this.doc.text(String(cell), startX + colWidths.slice(0, i).reduce((a, b) => a + b, 0), startY, {
          width: colWidths[i],
          align: i === 0 ? 'left' : 'center'
        })
      })
      startY += 20
    }
    
    this.doc.moveDown()
    return startY
  }
  
  // Calculer largeurs des colonnes
  calculerLargeursColonnes(nbColonnes) {
    const pageWidth = this.doc.page.width - 100
    const defaultWidth = pageWidth / nbColonnes
    return Array(nbColonnes).fill(defaultWidth)
  }
  
  // Ajouter un bloc récapitulatif
  ajouterRecap(titres, valeurs) {
    this.doc.font('Helvetica-Bold').fontSize(12)
    this.doc.text('Résumé', { underline: true }).moveDown(0.5)
    
    this.doc.font('Helvetica').fontSize(10)
    const startX = 50
    let y = this.doc.y
    
    titres.forEach((titre, i) => {
      this.doc.text(`${titre}:`, startX, y)
      this.doc.text(valeurs[i], startX + 150, y)
      y += 20
    })
    
    this.doc.moveDown()
  }
  
  // Ajouter un graphique simple (barres)
  ajouterBarChart(donnees, options = {}) {
    const { titre, x, y, width = 500, height = 200 } = options
    const barWidth = width / donnees.length - 10
    const maxValue = Math.max(...donnees.map(d => d.valeur))
    
    this.doc.fontSize(10).text(titre, x, y - 10)
    
    donnees.forEach((item, i) => {
      const barHeight = (item.valeur / maxValue) * height
      const barX = x + i * (barWidth + 10)
      const barY = y + height - barHeight
      
      this.doc
        .rect(barX, barY, barWidth, barHeight)
        .fill(item.couleur || '#4CAF50')
      
      this.doc
        .fontSize(8)
        .text(item.label, barX, barY - 15, { width: barWidth, align: 'center' })
        .text(item.valeur.toString(), barX, barY - 5, { width: barWidth, align: 'center' })
    })
  }
  
  // Ajouter pied de page
  ajouterPiedPage() {
    const pageCount = this.doc.bufferedPageRange().count
    for (let i = 0; i < pageCount; i++) {
      this.doc.switchToPage(i)
      this.doc
        .fontSize(8)
        .text(
          `Page ${i + 1} sur ${pageCount}`,
          50,
          this.doc.page.height - 50,
          { align: 'center' }
        )
    }
  }
  
  // Finaliser et sauvegarder
  async sauvegarder(filePath) {
    return new Promise((resolve, reject) => {
      const stream = fs.createWriteStream(filePath)
      this.doc.pipe(stream)
      this.doc.end()
      
      stream.on('finish', () => resolve(filePath))
      stream.on('error', reject)
    })
  }
  
  // Générer rapport de stock
  async genererRapportStock(medicaments, filePath) {
    this.creerDocument()
    this.ajouterEntete('Rapport d\'Inventaire des Stocks', 'Gestion Pharmaceutique')
    
    const recapTitres = ['Total médicaments', 'Total lots', 'Valeur totale stock']
    const recapValeurs = [
      medicaments.length,
      medicaments.reduce((sum, m) => sum + (m.lots?.length || 0), 0),
      `${medicaments.reduce((sum, m) => sum + (m.valeurTotale || 0), 0).toFixed(2)}€`
    ]
    this.ajouterRecap(recapTitres, recapValeurs)
    
    const entetes = ['Code CIP', 'Médicament', 'Stock', 'Valeur', 'Seuil']
    const donnees = medicaments.map(m => [
      m.codeCip,
      m.nom,
      m.stockTotal || 0,
      `${(m.valeurTotale || 0).toFixed(2)}€`,
      m.seuilAlerteQte
    ])
    
    this.ajouterTableau(entetes, donnees)
    this.ajouterPiedPage()
    
    return this.sauvegarder(filePath)
  }
  
  // Générer rapport de mouvements
  async genererRapportMouvements(mouvements, filePath) {
    this.creerDocument()
    this.ajouterEntete('Rapport des Mouvements de Stock', 'Historique des transactions')
    
    const entetes = ['Date', 'Type', 'Médicament', 'Lot', 'Quantité', 'Utilisateur']
    const donnees = mouvements.map(m => [
      new Date(m.dateMouvement).toLocaleDateString('fr-FR'),
      m.type,
      m.lot?.medicament?.nom || 'N/A',
      m.lot?.numeroLotFournisseur || 'N/A',
      m.quantite,
      `${m.utilisateur?.prenom} ${m.utilisateur?.nom}`
    ])
    
    this.ajouterTableau(entetes, donnees)
    this.ajouterPiedPage()
    
    return this.sauvegarder(filePath)
  }
}

module.exports = new PDFService()