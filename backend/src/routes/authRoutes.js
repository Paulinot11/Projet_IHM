const express = require('express')
const router = express.Router()
const authController = require('../controllers/authController')
const { authMiddleware, chefOnly } = require('../middleware/authMiddleware')

// Routes publiques
router.post('/login', authController.login)
router.post('/register', authController.register)  // ← AJOUTER CETTE LIGNE

// Routes protégées
router.post('/change-password', authMiddleware, authController.changePassword)
router.get('/profile', authMiddleware, authController.getProfile)

// Routes Chef only
router.get('/utilisateurs', authMiddleware, chefOnly, authController.getUtilisateurs)
router.post('/utilisateurs', authMiddleware, chefOnly, authController.createUtilisateur)
router.put('/utilisateurs/:id', authMiddleware, chefOnly, authController.updateUtilisateur)
router.delete('/utilisateurs/:id', authMiddleware, chefOnly, authController.deleteUtilisateur)

module.exports = router