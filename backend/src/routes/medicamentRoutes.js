
const express = require('express')
const router = express.Router()
const medicamentController = require('../controllers/medicamentController')
const { authMiddleware, pharmacienOrChef, chefOnly } = require('../middleware/authMiddleware')

router.get('/', authMiddleware, pharmacienOrChef, medicamentController.getAll)
router.get('/search', authMiddleware, pharmacienOrChef, medicamentController.search)
router.get('/stock-critique', authMiddleware, pharmacienOrChef, medicamentController.getStockCritique)
router.get('/:id', authMiddleware, pharmacienOrChef, medicamentController.getById)
router.post('/', authMiddleware, pharmacienOrChef, medicamentController.create)
router.put('/:id', authMiddleware, pharmacienOrChef, medicamentController.update)
router.delete('/:id', authMiddleware, chefOnly, medicamentController.delete)

module.exports = router