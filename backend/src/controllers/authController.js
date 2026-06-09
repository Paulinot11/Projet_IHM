const prisma = require('../utils/prisma')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const auditService = require('../services/auditService')

const authController = {
  async register(req, res) {
    try {
      const { nom, prenom, email, password, role, matricule, telephone } = req.body

      const utilisateurExistant = await prisma.utilisateur.findUnique({
        where: { email }
      })

      if (utilisateurExistant) {
        return res.status(400).json({ message: 'Cet email est déjà utilisé' })
      }

      if (role === 'CHEF_RESPONSABLE') {
        const chefCount = await prisma.utilisateur.count({
          where: { role: 'CHEF_RESPONSABLE' }
        })
        if (chefCount >= 1) {
          return res.status(400).json({ message: 'Il ne peut y avoir qu\'un seul Chef Responsable' })
        }
      }

      if (role === 'PHARMACIEN') {
        const pharmacienCount = await prisma.utilisateur.count({
          where: { role: 'PHARMACIEN' }
        })
        if (pharmacienCount >= 3) {
          return res.status(400).json({ message: 'Nombre maximum de pharmaciens atteint (3 maximum)' })
        }
      }

      const hashedPassword = await bcrypt.hash(password, 10)

      const utilisateur = await prisma.utilisateur.create({
        data: {
          nom,
          prenom,
          email,
          password: hashedPassword,
          role: role || 'PHARMACIEN',
          matricule: matricule || null,
          telephone: telephone || null,
          actif: true
        },
        select: {
          id: true,
          nom: true,
          prenom: true,
          email: true,
          role: true,
          matricule: true,
          telephone: true
        }
      })

      res.status(201).json({
        message: 'Compte créé avec succès',
        user: utilisateur
      })
    } catch (error) {
      console.error('Erreur register:', error)
      res.status(500).json({ message: error.message })
    }
  },

  async login(req, res) {
    try {
      const { email, password } = req.body
      
      const utilisateur = await prisma.utilisateur.findUnique({
        where: { email }
      })
      
      if (!utilisateur) {
        return res.status(401).json({ message: 'Email ou mot de passe incorrect' })
      }
      
      if (!utilisateur.actif) {
        return res.status(401).json({ message: 'Compte désactivé' })
      }
      
      const isValid = await bcrypt.compare(password, utilisateur.password)
      if (!isValid) {
        await auditService.log(utilisateur.id, 'LOGIN_FAILED', 'UTILISATEUR', utilisateur.id, null, null, req, 'Mot de passe incorrect')
        return res.status(401).json({ message: 'Email ou mot de passe incorrect' })
      }
      
      await prisma.utilisateur.update({
        where: { id: utilisateur.id },
        data: { derniereConnexion: new Date() }
      })
      
      const token = jwt.sign(
        { id: utilisateur.id, email: utilisateur.email, role: utilisateur.role },
        process.env.JWT_SECRET || 'secret_dev_key_123456789',
        { expiresIn: '30d' }
      )

      await auditService.log(utilisateur.id, 'LOGIN_SUCCESS', 'UTILISATEUR', utilisateur.id, null, { email: utilisateur.email, role: utilisateur.role }, req)
      
      res.json({
        token,
        user: {
          id: utilisateur.id,
          nom: utilisateur.nom,
          prenom: utilisateur.prenom,
          email: utilisateur.email,
          role: utilisateur.role,
          matricule: utilisateur.matricule,
          telephone: utilisateur.telephone
        }
      })
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  async logout(req, res) {
    try {
      if (req.user) {
        await auditService.log(req.user.id, 'LOGOUT', 'UTILISATEUR', req.user.id, null, null, req)
      }
      res.json({ message: 'Déconnecté avec succès' })
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  async changePassword(req, res) {
    try {
      const { oldPassword, newPassword } = req.body
      const userId = req.user.id
      
      const utilisateur = await prisma.utilisateur.findUnique({
        where: { id: userId }
      })
      
      const isValid = await bcrypt.compare(oldPassword, utilisateur.password)
      if (!isValid) {
        return res.status(400).json({ message: 'Ancien mot de passe incorrect' })
      }
      
      const hashedPassword = await bcrypt.hash(newPassword, 10)
      await prisma.utilisateur.update({
        where: { id: userId },
        data: { password: hashedPassword }
      })
      
      await auditService.log(userId, 'CHANGE_PASSWORD', 'UTILISATEUR', userId, null, null, req)
      
      res.json({ message: 'Mot de passe modifié avec succès' })
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  async getProfile(req, res) {
    try {
      const utilisateur = await prisma.utilisateur.findUnique({
        where: { id: req.user.id },
        select: {
          id: true,
          nom: true,
          prenom: true,
          email: true,
          role: true,
          matricule: true,
          telephone: true,
          derniereConnexion: true,
          createdAt: true
        }
      })
      res.json(utilisateur)
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  async getUtilisateurs(req, res) {
    try {
      const utilisateurs = await prisma.utilisateur.findMany({
        select: {
          id: true,
          nom: true,
          prenom: true,
          email: true,
          role: true,
          matricule: true,
          telephone: true,
          actif: true,
          createdAt: true
        },
        orderBy: { createdAt: 'desc' }
      })
      res.json(utilisateurs)
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  async createUtilisateur(req, res) {
    try {
      const { nom, prenom, email, password, role, matricule, telephone } = req.body
      
      const hashedPassword = await bcrypt.hash(password, 10)
      
      const utilisateur = await prisma.utilisateur.create({
        data: {
          nom,
          prenom,
          email,
          password: hashedPassword,
          role,
          matricule,
          telephone,
          createdBy: req.user.id
        },
        select: {
          id: true,
          nom: true,
          prenom: true,
          email: true,
          role: true
        }
      })
      
      await auditService.log(req.user.id, 'CREATE_UTILISATEUR', 'UTILISATEUR', utilisateur.id, null, utilisateur, req)
      
      res.status(201).json(utilisateur)
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  async updateUtilisateur(req, res) {
    try {
      const { id } = req.params
      const { nom, prenom, email, role, matricule, telephone, actif } = req.body
      
      const oldUtilisateur = await prisma.utilisateur.findUnique({
        where: { id: parseInt(id) }
      })
      
      const utilisateur = await prisma.utilisateur.update({
        where: { id: parseInt(id) },
        data: { nom, prenom, email, role, matricule, telephone, actif }
      })
      
      await auditService.log(req.user.id, 'UPDATE_UTILISATEUR', 'UTILISATEUR', utilisateur.id, oldUtilisateur, utilisateur, req)
      
      res.json(utilisateur)
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  },
  
  async deleteUtilisateur(req, res) {
    try {
      const { id } = req.params
      
      const oldUtilisateur = await prisma.utilisateur.findUnique({
        where: { id: parseInt(id) }
      })
      
      const utilisateur = await prisma.utilisateur.update({
        where: { id: parseInt(id) },
        data: { actif: false }
      })
      
      await auditService.log(req.user.id, 'DELETE_UTILISATEUR', 'UTILISATEUR', utilisateur.id, oldUtilisateur, utilisateur, req)
      
      res.json({ message: 'Utilisateur désactivé' })
    } catch (error) {
      res.status(500).json({ message: error.message })
    }
  }
}

module.exports = authController