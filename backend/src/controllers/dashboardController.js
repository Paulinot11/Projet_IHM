const prisma = require('../utils/prisma')
const dayjs = require('dayjs')

const dashboardController = {
  async getDashboardData(req, res) {
    try {
      const today = new Date()
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
      const startOfWeek = new Date(today)
      startOfWeek.setDate(today.getDate() - 7)
      
      // 1. Stock total (somme des quantités restantes des lots actifs)
      const stockTotal = await prisma.lot.aggregate({
        where: { statut: 'ACTIF' },
        _sum: { quantiteRestante: true }
      })
      
      // 2. Valeur totale du stock
      const lots = await prisma.lot.findMany({
        where: { statut: 'ACTIF' },
        include: { medicament: true }
      })
      
      let valeurStock = 0
      for (const lot of lots) {
        const prix = lot.prixAchatUnitaire || lot.medicament.prixAchat || 0
        valeurStock += lot.quantiteRestante * prix
      }
      
      // 3. Nombre de médicaments actifs
      const medicamentsActifs = await prisma.medicament.count({
        where: { estActif: true }
      })
      
      // 4. Alertes non traitées par type
      const alertesNonTraiteesTotal = await prisma.alerte.count({
        where: { estTraitee: false }
      })
      
      const alertesCritiques = await prisma.alerte.count({
        where: { 
          niveau: 'CRITICAL', 
          estTraitee: false 
        }
      })
      
      const alertesParType = await prisma.alerte.groupBy({
        by: ['typeAlerte'],
        where: { estTraitee: false },
        _count: true
      })
      
      // 5. Commandes en attente de validation
      const commandesEnAttente = await prisma.commande.count({
        where: { statut: 'EN_ATTENTE_VALIDATION' }
      })
      
      // 6. Mouvements aujourd'hui
      const aujourdhui = new Date()
      aujourdhui.setHours(0, 0, 0, 0)
      const demain = new Date(aujourdhui)
      demain.setDate(demain.getDate() + 1)
      
      const mouvementsAujourdhui = await prisma.mouvementStock.count({
        where: {
          dateMouvement: { gte: aujourdhui, lt: demain }
        }
      })
      
      // 7. Lots proches de péremption (30 jours)
      const dateLimite30 = new Date()
      dateLimite30.setDate(dateLimite30.getDate() + 30)
      
      const lotsPeremption30 = await prisma.lot.count({
        where: {
          dateExpiration: { lte: dateLimite30, gt: new Date() },
          statut: 'ACTIF',
          quantiteRestante: { gt: 0 }
        }
      })
      
      // 8. Lots en péremption imminente (7 jours)
      const dateLimite7 = new Date()
      dateLimite7.setDate(dateLimite7.getDate() + 7)
      
      const lotsPeremption7 = await prisma.lot.findMany({
        where: {
          dateExpiration: { lte: dateLimite7, gt: new Date() },
          statut: 'ACTIF',
          quantiteRestante: { gt: 0 }
        },
        include: { medicament: true },
        orderBy: { dateExpiration: 'asc' },
        take: 5
      })
      
      // 9. Alertes récentes non traitées
      const alertesRecentes = await prisma.alerte.findMany({
        where: { estTraitee: false },
        orderBy: { dateAlerte: 'desc' },
        take: 5,
        include: {
          medicament: true,
          lot: true
        }
      })
      
      // 10. Évolution des ventes (30 derniers jours)
      const dateDebutVentes = new Date()
      dateDebutVentes.setDate(dateDebutVentes.getDate() - 30)
      
      const evolutionVentes = await prisma.$queryRaw`
        SELECT 
          DATE(date_mouvement) as jour,
          SUM(quantite) as total_ventes
        FROM mouvements_stock
        WHERE type = 'SORTIE' 
          AND motif = 'VENTE'
          AND date_mouvement >= ${dateDebutVentes}
          AND est_annule = false
        GROUP BY DATE(date_mouvement)
        ORDER BY jour ASC
      `
      
      // 11. Stock par forme galénique
      const stockParForme = await prisma.$queryRaw`
        SELECT 
          m.forme as forme,
          COALESCE(SUM(l.quantite_restante), 0) as quantite
        FROM medicaments m
        LEFT JOIN lots l ON l.id_medicament = m.id AND l.statut = 'ACTIF'
        WHERE m.est_actif = true
        GROUP BY m.forme
        ORDER BY quantite DESC
        LIMIT 5
      `
      
      // 12. Top 5 médicaments les plus vendus
      const topVentes = await prisma.$queryRaw`
        SELECT 
          m.nom,
          m.code_cip,
          SUM(mv.quantite) as total_vendus
        FROM mouvements_stock mv
        JOIN lots l ON l.id = mv.id_lot
        JOIN medicaments m ON m.id = l.id_medicament
        WHERE mv.type = 'SORTIE' 
          AND mv.motif = 'VENTE'
          AND mv.date_mouvement >= ${dateDebutVentes}
          AND mv.est_annule = false
        GROUP BY m.id, m.nom, m.code_cip
        ORDER BY total_vendus DESC
        LIMIT 5
      `
      
      // 13. Derniers mouvements
      const derniersMouvements = await prisma.mouvementStock.findMany({
        take: 10,
        orderBy: { dateMouvement: 'desc' },
        include: {
          lot: {
            include: { medicament: true }
          },
          utilisateur: {
            select: { nom: true, prenom: true }
          }
        }
      })
      
      // 14. Valeur des commandes par mois
      const commandesParMois = await prisma.$queryRaw`
        SELECT 
          TO_CHAR(date_commande, 'YYYY-MM') as mois,
          COUNT(*) as nb_commandes,
          COALESCE(SUM(montant_total), 0) as total
        FROM commandes
        WHERE date_commande >= NOW() - INTERVAL '6 months'
        GROUP BY TO_CHAR(date_commande, 'YYYY-MM')
        ORDER BY mois DESC
      `
      
      // 15. Stock critique (médicaments avec stock < seuil)
      const medicamentsStockCritique = await prisma.medicament.findMany({
        where: { estActif: true },
        include: {
          lots: {
            where: { statut: 'ACTIF' },
            select: { quantiteRestante: true }
          }
        }
      })
      
      const stockCritique = medicamentsStockCritique
        .map(med => ({
          ...med,
          stockTotal: med.lots.reduce((sum, lot) => sum + lot.quantiteRestante, 0)
        }))
        .filter(med => med.stockTotal < med.seuilAlerteQte)
        .sort((a, b) => a.stockTotal - b.stockTotal)
        .slice(0, 5)
      
      res.json({
        // Indicateurs principaux
        indicateurs: {
          stockTotal: stockTotal._sum.quantiteRestante || 0,
          valeurStock: Math.round(valeurStock * 100) / 100,
          medicamentsActifs,
          alertesNonTraitees: alertesNonTraiteesTotal,
          commandesEnAttente,
          mouvementsAujourdhui,
          lotsPeremptionProche: lotsPeremption30
        },
        
        // Alertes
        alertes: {
          total: alertesNonTraiteesTotal,
          critiques: alertesCritiques,
          parType: alertesParType,
          recentes: alertesRecentes
        },
        
        // Péremptions imminentes
        peremptionsImminentes: lotsPeremption7.map(lot => ({
          id: lot.id,
          medicament: lot.medicament.nom,
          lot: lot.numeroLotFournisseur,
          quantite: lot.quantiteRestante,
          expiration: lot.dateExpiration,
          joursRestants: dayjs(lot.dateExpiration).diff(dayjs(), 'day')
        })),
        
        // Ventes et statistiques
        ventes: {
          evolution: evolutionVentes,
          topMedicaments: topVentes
        },
        
        // Stock
        stock: {
          parForme: stockParForme,
          stockCritique: stockCritique.map(med => ({
            id: med.id,
            nom: med.nom,
            codeCip: med.codeCip,
            stockTotal: med.stockTotal,
            seuil: med.seuilAlerteQte
          }))
        },
        
        // Commandes
        commandesParMois,
        
        // Dernières activités
        derniersMouvements: derniersMouvements.map(mvt => ({
          id: mvt.id,
          date: mvt.dateMouvement,
          type: mvt.type,
          medicament: mvt.lot?.medicament?.nom,
          quantite: mvt.quantite,
          utilisateur: mvt.utilisateur ? `${mvt.utilisateur.prenom} ${mvt.utilisateur.nom}` : 'Inconnu'
        }))
      })
    } catch (error) {
      console.error('❌ Erreur dashboard:', error)
      res.status(500).json({ message: error.message })
    }
  },
  
  // Dashboard spécifique Chef (avec données supplémentaires)
  async getChefDashboard(req, res) {
    try {
      // Commandes à valider avec détails
      const commandesAValider = await prisma.commande.findMany({
        where: { statut: 'EN_ATTENTE_VALIDATION' },
        include: {
          fournisseur: true,
          createur: { select: { nom: true, prenom: true } },
          lignes: { 
            include: { medicament: true },
            take: 5
          }
        },
        orderBy: { dateCommande: 'asc' }
      })
      
      // Utilisateurs actifs
      const utilisateurs = await prisma.utilisateur.findMany({
        select: {
          id: true,
          nom: true,
          prenom: true,
          email: true,
          role: true,
          actif: true,
          derniereConnexion: true
        }
      })
      
      const utilisateursActifs = utilisateurs.filter(u => u.actif).length
      const pharmaciensCount = utilisateurs.filter(u => u.role === 'PHARMACIEN' && u.actif).length
      const chefCount = utilisateurs.filter(u => u.role === 'CHEF_RESPONSABLE' && u.actif).length
      
      // Délai moyen de validation des commandes
      const commandesValidees = await prisma.commande.findMany({
        where: {
          dateValidation: { not: null },
          dateCommande: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
        },
        select: { dateCommande: true, dateValidation: true }
      })
      
      let delaiMoyen = 0
      if (commandesValidees.length > 0) {
        const totalDelais = commandesValidees.reduce((sum, cmd) => {
          const delai = dayjs(cmd.dateValidation).diff(dayjs(cmd.dateCommande), 'hour')
          return sum + delai
        }, 0)
        delaiMoyen = Math.round(totalDelais / commandesValidees.length)
      }
      
      // Taux de validation des commandes (30 derniers jours)
      const commandesRecentes = await prisma.commande.groupBy({
        by: ['statut'],
        where: {
          dateCommande: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
        },
        _count: true
      })
      
      const totalCommandesRecentes = commandesRecentes.reduce((sum, s) => sum + s._count, 0)
      const commandesValideesRecentes = commandesRecentes.find(s => s.statut === 'VALIDEE')?._count || 0
      const tauxValidation = totalCommandesRecentes > 0 ? Math.round((commandesValideesRecentes / totalCommandesRecentes) * 100) : 0
      
      res.json({
        commandesAValider: commandesAValider.map(cmd => ({
          id: cmd.id,
          numeroCommande: cmd.numeroCommande,
          fournisseur: cmd.fournisseur.nom,
          montantTotal: cmd.montantTotal,
          dateCommande: cmd.dateCommande,
          createur: `${cmd.createur.prenom} ${cmd.createur.nom}`,
          nbLignes: cmd.lignes.length,
          lignes: cmd.lignes.slice(0, 3).map(l => ({
            medicament: l.medicament.nom,
            quantite: l.quantiteCommandee
          }))
        })),
        utilisateurs: {
          total: utilisateurs.length,
          actifs: utilisateursActifs,
          pharmaciens: pharmaciensCount,
          chefs: chefCount,
          maxPharmaciens: 3,
          maxChefs: 1
        },
        performances: {
          delaiMoyenValidation: delaiMoyen,
          tauxValidation,
          commandesTotal: totalCommandesRecentes,
          commandesValidees: commandesValideesRecentes
        },
        alertesCritiques: await prisma.alerte.count({
          where: { niveau: 'CRITICAL', estTraitee: false }
        })
      })
    } catch (error) {
      console.error('❌ Erreur chef dashboard:', error)
      res.status(500).json({ message: error.message })
    }
  },
  
  // KPI pour monitoring
  async getKPI(req, res) {
    try {
      const { dateDebut, dateFin } = req.query
      const debut = dateDebut ? new Date(dateDebut) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      const fin = dateFin ? new Date(dateFin) : new Date()
      
      // Rotation de stock
      const ventes = await prisma.mouvementStock.aggregate({
        where: {
          type: 'SORTIE',
          motif: 'VENTE',
          dateMouvement: { gte: debut, lte: fin },
          estAnnule: false
        },
        _sum: { quantite: true }
      })
      
      const stockMoyen = await prisma.lot.aggregate({
        where: { statut: 'ACTIF' },
        _avg: { quantiteRestante: true }
      })
      
      const rotationStock = stockMoyen._avg.quantiteRestante > 0 
        ? (ventes._sum.quantite || 0) / stockMoyen._avg.quantiteRestante 
        : 0
      
      // Taux de rupture (médicaments avec stock = 0)
      const medicaments = await prisma.medicament.findMany({
        where: { estActif: true },
        include: { 
          lots: { 
            where: { statut: 'ACTIF' },
            select: { quantiteRestante: true }
          }
        }
      })
      
      const ruptures = medicaments.filter(m => {
        const stock = m.lots.reduce((sum, lot) => sum + lot.quantiteRestante, 0)
        return stock === 0
      })
      
      const tauxRupture = medicaments.length > 0 ? (ruptures.length / medicaments.length) * 100 : 0
      
      // Valeur moyenne des commandes
      const commandesStats = await prisma.commande.aggregate({
        where: {
          dateCommande: { gte: debut, lte: fin },
          statut: { in: ['VALIDEE', 'LIVREE_COMPLETE'] }
        },
        _avg: { montantTotal: true },
        _count: true
      })
      
      res.json({
        periode: { debut, fin },
        rotationStock: Math.round(rotationStock * 100) / 100,
        tauxRupture: Math.round(tauxRupture * 100) / 100,
        ventesTotal: ventes._sum.quantite || 0,
        commandesCount: commandesStats._count,
        panierMoyen: commandesStats._avg.montantTotal || 0
      })
    } catch (error) {
      console.error('❌ Erreur KPI:', error)
      res.status(500).json({ message: error.message })
    }
  }
}

module.exports = dashboardController