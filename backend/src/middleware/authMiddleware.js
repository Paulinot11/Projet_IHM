const jwt = require('jsonwebtoken')
const prisma = require('../utils/prisma')

const authMiddleware = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1]
    
    if (!token) {
      return res.status(401).json({ message: 'Non authentifié' })
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    const utilisateur = await prisma.utilisateur.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        email: true,
        nom: true,
        prenom: true,
        role: true,
        actif: true,
      }
    })
    
    if (!utilisateur || !utilisateur.actif) {
      return res.status(401).json({ message: 'Utilisateur invalide' })
    }
    
    req.user = utilisateur
    next()
  } catch (error) {
    return res.status(401).json({ message: 'Token invalide' })
  }
}

const chefOnly = (req, res, next) => {
  if (req.user.role !== 'CHEF_RESPONSABLE') {
    return res.status(403).json({ message: 'Accès réservé au Chef Responsable' })
  }
  next()
}

const pharmacienOrChef = (req, res, next) => {
  if (req.user.role !== 'CHEF_RESPONSABLE' && req.user.role !== 'PHARMACIEN') {
    return res.status(403).json({ message: 'Accès non autorisé' })
  }
  next()
}

module.exports = { authMiddleware, chefOnly, pharmacienOrChef }