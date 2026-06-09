const express = require('express')
const router = express.Router()
const alerteController = require('../controllers/alerteController')
const { authMiddleware, pharmacienOrChef } = require('../middleware/authMiddleware')

router.get('/', authMiddleware, pharmacienOrChef, alerteController.getAll)
router.get('/non-traitees', authMiddleware, pharmacienOrChef, alerteController.getNonTraitees)
router.get('/count', authMiddleware, pharmacienOrChef, alerteController.getCount)
router.post('/generer', authMiddleware, pharmacienOrChef, alerteController.genererAlertes)
router.put('/:id/traiter', authMiddleware, pharmacienOrChef, alerteController.traiter)

module.exports = router