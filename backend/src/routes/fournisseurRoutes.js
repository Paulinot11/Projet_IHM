const express = require('express')
const router = express.Router()
const fournisseurController = require('../controllers/fournisseurController')
const { authMiddleware, pharmacienOrChef, chefOnly } = require('../middleware/authMiddleware')

router.get('/', authMiddleware, pharmacienOrChef, fournisseurController.getAll)
router.get('/:id', authMiddleware, pharmacienOrChef, fournisseurController.getById)
router.post('/', authMiddleware, chefOnly, fournisseurController.create)
router.put('/:id', authMiddleware, chefOnly, fournisseurController.update)
router.delete('/:id', authMiddleware, chefOnly, fournisseurController.delete)

module.exports = router