const prisma = require('../utils/prisma')
const PDFDocument = require('pdfkit')
const ExcelJS = require('exceljs')

const rapportController = {
  // Générer rapport PDF - Stock
  async genererRapportStockPDF(req, res) {
    try {
      const { format = 'A4' } = req.query
      
      const medicaments = await prisma.medicament.findMany({
        where: { estActif: true },
        include: {
          lots: {
            where: { statut: 'ACTIF' }
          }
        },
        orderBy: { nom: 'asc' }
      })
      
      const stockData = medicaments.map(med => ({
        ...med,
        stockTotal: med.lots.reduce((sum, lot) => sum + lot.quantiteRestante, 0),
        valeurTotale: med.lots.reduce((sum, lot) => sum + (lot.quantiteRestante * (lot.prixAchatUnitaire || 0)), 0)
      }))
      
      const doc = new PDFDocument({ size: format, margin: 50 })
      
      res.setHeader('Content-Type', 'application/pdf')
      res.setHeader('Content-Disposition', `attachment; filename=rapport-stock-${Date.now()}.pdf`)
      
      doc.pipe(res)
      
      // En-tête
      doc.fontSize(20).text('Rapport d\'Inventaire des Stocks', { align: 'center' })
      doc.fontSize(12).text(`Généré le: ${new Date().toLocaleDateString('fr-FR')}`, { align: 'center' })
      doc.moveDown()
      
      // Résumé
      const totalValeur = stockData.reduce((sum, m) => sum + m.valeurTotale, 0)
      const totalMedicaments = stockData.length
      const totalLots = stockData.reduce((sum, m) => sum + m.lots.length, 0)
      
      doc.fontSize(14).text('Résumé', { underline: true })
      doc.fontSize(10)
        .text(`Nombre de médicaments: ${totalMedicaments}`)
        .text(`Nombre de lots: ${totalLots}`)
        .text(`Valeur totale du stock: ${totalValeur.toLocaleString('fr-FR')}€`)
      doc.moveDown()
      
      // Détail par médicament
      doc.fontSize(14).text('Détail par Médicament', { underline: true })
      doc.moveDown(0.5)
      
      for (const med of stockData) {
        doc.fontSize(12).text(`${med.nom} (${med.codeCip})`, { bold: true })
        doc.fontSize(10)
          .text(`Stock total: ${med.stockTotal} unités`)
          .text(`Valeur: ${med.valeurTotale.toFixed(2)}€`)
          .text(`Seuil d'alerte: ${med.seuilAlerteQte}`)
        
        if (med.lots.length > 0) {
          doc.text('Lots:', { underline: true })
          for (const lot of med.lots) {
            const daysLeft = Math.ceil((new Date(lot.dateExpiration) - new Date()) / (1000 * 60 * 60 * 24))
            doc.text(`  - Lot ${lot.numeroLotFournisseur}: ${lot.quantiteRestante} unités, Exp: ${new Date(lot.dateExpiration).toLocaleDateString()} (J-${daysLeft})`, { indent: 10 })
          }
        }
        doc.moveDown()
      }
      
      doc.end()
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  // Générer rapport Excel - Mouvements
  async genererRapportMouvementsExcel(req, res) {
    try {
      const { dateDebut, dateFin, type } = req.query
      
      let where = {}
      if (dateDebut) where.dateMouvement = { gte: new Date(dateDebut) }
      if (dateFin) where.dateMouvement = { ...where.dateMouvement, lte: new Date(dateFin) }
      if (type) where.type = type
      
      const mouvements = await prisma.mouvementStock.findMany({
        where,
        include: {
          lot: { include: { medicament: true } },
          utilisateur: { select: { nom: true, prenom: true } }
        },
        orderBy: { dateMouvement: 'desc' }
      })
      
      const workbook = new ExcelJS.Workbook()
      const worksheet = workbook.addWorksheet('Mouvements Stock')
      
      // En-têtes
      worksheet.columns = [
        { header: 'Date', key: 'date', width: 20 },
        { header: 'Type', key: 'type', width: 15 },
        { header: 'Médicament', key: 'medicament', width: 30 },
        { header: 'Lot', key: 'lot', width: 20 },
        { header: 'Quantité', key: 'quantite', width: 10 },
        { header: 'Motif', key: 'motif', width: 15 },
        { header: 'Utilisateur', key: 'utilisateur', width: 20 },
        { header: 'Commentaire', key: 'commentaire', width: 30 }
      ]
      
      // Style
      worksheet.getRow(1).font = { bold: true }
      worksheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD3D3D3' } }
      
      // Données
      for (const mvt of mouvements) {
        worksheet.addRow({
          date: new Date(mvt.dateMouvement).toLocaleString('fr-FR'),
          type: mvt.type,
          medicament: mvt.lot?.medicament?.nom || 'N/A',
          lot: mvt.lot?.numeroLotFournisseur || 'N/A',
          quantite: mvt.quantite,
          motif: mvt.motif || '-',
          utilisateur: `${mvt.utilisateur?.prenom} ${mvt.utilisateur?.nom}`,
          commentaire: mvt.commentaire || '-'
        })
      }
      
      // Bordure
      worksheet.eachRow(row => {
        row.eachCell(cell => {
          cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } }
        })
      })
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
      res.setHeader('Content-Disposition', `attachment; filename=rapport-mouvements-${Date.now()}.xlsx`)
      
      await workbook.xlsx.write(res)
      res.end()
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  // Dashboard statistiques
  async getDashboardStats(req, res) {
    try {
      // Stock total
      const lots = await prisma.lot.findMany({
        where: { statut: 'ACTIF' },
        include: { medicament: true }
      })
      
      const stockTotal = lots.reduce((sum, lot) => sum + lot.quantiteRestante, 0)
      const valeurStock = lots.reduce((sum, lot) => sum + (lot.quantiteRestante * (lot.prixAchatUnitaire || 0)), 0)
      
      // Alertes
      const alertesNonTraitees = await prisma.alerte.count({ where: { estTraitee: false } })
      const alertesCritiques = await prisma.alerte.count({ where: { niveau: 'CRITICAL', estTraitee: false } })
      
      // Commande en attente
      const commandesEnAttente = await prisma.commande.count({
        where: { statut: 'EN_ATTENTE_VALIDATION' }
      })
      
      // Mouvements aujourd'hui
      const aujourdhui = new Date()
      aujourdhui.setHours(0, 0, 0, 0)
      const demain = new Date(aujourdhui)
      demain.setDate(demain.getDate() + 1)
      
      const mouvementsAujourdhui = await prisma.mouvementStock.count({
        where: {
          dateMouvement: { gte: aujourdhui, lt: demain }
        }
      })
      
      // Lots bientôt périmés
      const dateLimite = new Date()
      dateLimite.setDate(dateLimite.getDate() + 30)
      
      const lotsPeremption = await prisma.lot.count({
        where: {
          dateExpiration: { lte: dateLimite, gt: new Date() },
          statut: 'ACTIF'
        }
      })
      
      res.json({
        stock: { total: stockTotal, valeur: valeurStock },
        alertes: { nonTraitees: alertesNonTraitees, critiques: alertesCritiques },
        commandesEnAttente,
        mouvementsAujourdhui,
        lotsPeremptionProche: lotsPeremption
      })
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  // Export CSV
  async exportCSV(req, res) {
    try {
      const { type } = req.params
      let data = []
      let filename = ''
      
      if (type === 'medicaments') {
        data = await prisma.medicament.findMany({
          where: { estActif: true },
          include: {
            lots: { where: { statut: 'ACTIF' } }
          }
        })
        filename = 'medicaments.csv'
      } else if (type === 'mouvements') {
        data = await prisma.mouvementStock.findMany({
          include: { lot: { include: { medicament: true } } },
          limit: 1000
        })
        filename = 'mouvements.csv'
      } else {
        return res.status(400).json({ message: 'Type non supporté' })
      }
      
      res.setHeader('Content-Type', 'text/csv')
      res.setHeader('Content-Disposition', `attachment; filename=${filename}`)
      
      res.write(Object.keys(data[0] || {}).join(',') + '\n')
      for (const row of data) {
        res.write(Object.values(row).map(v => JSON.stringify(v || '')).join(',') + '\n')
      }
      res.end()
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  }
}

module.exports = rapportController