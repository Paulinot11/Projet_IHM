const prisma = require('../utils/prisma')

const auditService = {
  /**
   * Enregistrer une action dans les logs d'audit
   * @param {number} userId - ID de l'utilisateur qui fait l'action
   * @param {string} action - Nom de l'action (ex: CREATE_MEDICAMENT)
   * @param {string} entityType - Type d'entité (MEDICAMENT, COMMANDE, etc.)
   * @param {number} entityId - ID de l'entité concernée
   * @param {object} oldState - Ancien état (avant modification)
   * @param {object} newState - Nouvel état (après modification)
   * @param {object} req - Requête Express (pour IP et User-Agent)
   * @param {string} motif - Motif (pour annulation/suppression)
   */
  async log(userId, action, entityType, entityId, oldState = null, newState = null, req = null, motif = null) {
    try {
      const logData = {
        idUtilisateur: userId,
        action,
        entityType,
        entityId,
        oldState: oldState ? JSON.stringify(oldState) : null,
        newState: newState ? JSON.stringify(newState) : null,
        ipAdresse: req?.ip || req?.connection?.remoteAddress || null,
        userAgent: req?.headers?.['user-agent'] || null
      }
      
      // Ajouter motif si fourni (pour annulations)
      if (motif) {
        // Le motif peut être ajouté dans oldState ou newState selon le besoin
        if (newState) {
          const newStateWithMotif = { ...newState, motifAnnulation: motif }
          logData.newState = JSON.stringify(newStateWithMotif)
        }
      }
      
      await prisma.logAudit.create({ data: logData })
      console.log(`📝 [AUDIT] ${action} - Utilisateur ${userId} - Entité ${entityType}/${entityId}`)
    } catch (error) {
      console.error('❌ Erreur journalisation audit:', error)
    }
  },
  
  /**
   * Récupérer l'historique d'une entité spécifique
   */
  async getHistoriqueEntity(entityType, entityId, options = {}) {
    const { limit = 100, offset = 0 } = options
    
    const logs = await prisma.logAudit.findMany({
      where: {
        entityType,
        entityId
      },
      include: {
        utilisateur: {
          select: { nom: true, prenom: true, email: true }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset
    })
    
    return logs
  },
  
  /**
   * Récupérer toutes les actions d'un utilisateur
   */
  async getHistoriqueUtilisateur(userId, options = {}) {
    const { limit = 100, offset = 0, dateDebut, dateFin } = options
    
    let where = { idUtilisateur: userId }
    if (dateDebut || dateFin) {
      where.createdAt = {}
      if (dateDebut) where.createdAt.gte = new Date(dateDebut)
      if (dateFin) where.createdAt.lte = new Date(dateFin)
    }
    
    const logs = await prisma.logAudit.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset
    })
    
    return logs
  }
}

module.exports = auditService