const prisma = require('../utils/prisma')
const { ROLES } = require('../utils/constants')

const roleMiddleware = {
  // Vérifier si l'utilisateur a un rôle spécifique
  hasRole: (roles) => {
    return (req, res, next) => {
      if (!req.user) {
        return res.status(401).json({ message: 'Non authentifié' })
      }
      
      const rolesAutorises = Array.isArray(roles) ? roles : [roles]
      
      if (!rolesAutorises.includes(req.user.role)) {
        return res.status(403).json({
          message: 'Accès non autorisé. Rôle requis: ' + rolesAutorises.join(' ou ')
        })
      }
      
      next()
    }
  },
  
  // Vérifier si l'utilisateur est Chef
  isChef: (req, res, next) => {
    if (!req.user || req.user.role !== ROLES.CHEF_RESPONSABLE) {
      return res.status(403).json({ message: 'Accès réservé au Chef Responsable' })
    }
    next()
  },
  
  // Vérifier si l'utilisateur est Pharmacien ou Chef
  isPharmacienOrChef: (req, res, next) => {
    if (!req.user || (req.user.role !== ROLES.PHARMACIEN && req.user.role !== ROLES.CHEF_RESPONSABLE)) {
      return res.status(403).json({ message: 'Accès réservé au personnel autorisé' })
    }
    next()
  },
  
  // Vérifier les permissions sur une ressource spécifique
  checkResourcePermission: (resourceType) => {
    return async (req, res, next) => {
      try {
        const { id } = req.params
        const user = req.user
        
        // Chef a tous les droits
        if (user.role === ROLES.CHEF_RESPONSABLE) {
          return next()
        }
        
        // Vérifications spécifiques pour Pharmacien
        if (user.role === ROLES.PHARMACIEN) {
          switch (resourceType) {
            case 'commande':
              const commande = await prisma.commande.findUnique({
                where: { id: parseInt(id) }
              })
              // Pharmacien ne peut modifier que ses propres commandes en brouillon
              if (commande && commande.idCreateur !== user.id && commande.statut !== 'BROUILLON') {
                return res.status(403).json({ message: 'Vous ne pouvez modifier que vos propres commandes en brouillon' })
              }
              break
              
            case 'mouvement':
              const mouvement = await prisma.mouvementStock.findUnique({
                where: { id: parseInt(id) }
              })
              // Pharmacien ne peut annuler que ses propres mouvements récents
              if (mouvement && mouvement.idUtilisateur !== user.id) {
                return res.status(403).json({ message: 'Vous ne pouvez annuler que vos propres mouvements' })
              }
              break
          }
        }
        
        next()
      } catch (error) {
        res.status(500).json({ message: error.message })
      }
    }
  }
}

module.exports = roleMiddleware