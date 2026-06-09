const express = require('express')
const router = express.Router()
const prisma = require('../utils/prisma')
const { authMiddleware, chefOnly } = require('../middleware/authMiddleware')

// GET /api/audit/logs - Récupérer les logs (Chef only)
router.get('/logs', authMiddleware, chefOnly, async (req, res) => {
  try {
    const { action, entityType, dateDebut, dateFin, page = 1, limit = 50 } = req.query
    const skip = (page - 1) * limit
    
    let where = {}
    if (action) where.action = { contains: action, mode: 'insensitive' }
    if (entityType) where.entityType = entityType
    if (dateDebut || dateFin) {
      where.createdAt = {}
      if (dateDebut) where.createdAt.gte = new Date(dateDebut)
      if (dateFin) where.createdAt.lte = new Date(dateFin)
    }
    
    const [logs, total] = await Promise.all([
      prisma.logAudit.findMany({
        where,
        skip,
        take: parseInt(limit),
        include: {
          utilisateur: {
            select: { nom: true, prenom: true, email: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.logAudit.count({ where })
    ])
    
    res.json({
      data: logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('❌ Erreur logs:', error)
    res.status(500).json({ message: error.message })
  }
})

// GET /api/audit/export - Exporter les logs en CSV
router.get('/export', authMiddleware, chefOnly, async (req, res) => {
  try {
    const { dateDebut, dateFin } = req.query
    
    let where = {}
    if (dateDebut || dateFin) {
      where.createdAt = {}
      if (dateDebut) where.createdAt.gte = new Date(dateDebut)
      if (dateFin) where.createdAt.lte = new Date(dateFin)
    }
    
    const logs = await prisma.logAudit.findMany({
      where,
      include: {
        utilisateur: {
          select: { nom: true, prenom: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    })
    
    let csv = 'Date,Utilisateur,Action,Entité,ID Entité,IP,User Agent\n'
    for (const log of logs) {
      csv += `"${new Date(log.createdAt).toLocaleString('fr-FR')}","${log.utilisateur?.prenom} ${log.utilisateur?.nom}","${log.action}","${log.entityType || ''}","${log.entityId || ''}","${log.ipAdresse || ''}","${log.userAgent || ''}"\n`
    }
    
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename=audit-logs-${Date.now()}.csv`)
    res.send('\uFEFF' + csv)
  } catch (error) {
    console.error('❌ Erreur export:', error)
    res.status(500).json({ message: error.message })
  }
})

// GET /api/audit/stats - Statistiques des logs
router.get('/stats', authMiddleware, chefOnly, async (req, res) => {
  try {
    const totalLogs = await prisma.logAudit.count()
    
    const actionsParType = await prisma.logAudit.groupBy({
      by: ['action'],
      _count: true,
      orderBy: { _count: { action: 'desc' } },
      take: 10
    })
    
    const logsParJour = await prisma.$queryRaw`
      SELECT DATE(created_at) as jour, COUNT(*) as total
      FROM logs_audit
      WHERE created_at >= NOW() - INTERVAL '30 days'
      GROUP BY DATE(created_at)
      ORDER BY jour DESC
    `
    
    res.json({
      totalLogs,
      actionsParType,
      logsParJour
    })
  } catch (error) {
    console.error('❌ Erreur stats:', error)
    res.status(500).json({ message: error.message })
  }
})

module.exports = router