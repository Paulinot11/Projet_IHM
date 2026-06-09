const express = require('express')
const router = express.Router()
const commandeController = require('../controllers/commandeController')
const { authMiddleware, pharmacienOrChef, chefOnly } = require('../middleware/authMiddleware')

router.get('/', authMiddleware, pharmacienOrChef, commandeController.getAll)
router.get('/stats', authMiddleware, pharmacienOrChef, commandeController.getStats)
router.get('/:id', authMiddleware, pharmacienOrChef, commandeController.getById)
router.post('/', authMiddleware, pharmacienOrChef, commandeController.create)
router.put('/:id', authMiddleware, pharmacienOrChef, commandeController.update)
router.post('/:id/soumettre', authMiddleware, pharmacienOrChef, commandeController.soumettreValidation)
router.post('/:id/valider', authMiddleware, chefOnly, commandeController.valider)
router.post('/:id/rejeter', authMiddleware, chefOnly, commandeController.rejeter)
router.post('/:id/annuler', authMiddleware, chefOnly, commandeController.annuler)
router.post('/:id/recevoir', authMiddleware, pharmacienOrChef, commandeController.recevoir)

module.exports = router