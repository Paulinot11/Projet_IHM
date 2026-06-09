const express = require('express')
const router = express.Router()
const lotController = require('../controllers/lotController')
const { authMiddleware, pharmacienOrChef } = require('../middleware/authMiddleware')

router.get('/', authMiddleware, pharmacienOrChef, lotController.getAll)
router.get('/peremption-proche', authMiddleware, pharmacienOrChef, lotController.getPeremptionProche)
router.get('/:id', authMiddleware, pharmacienOrChef, lotController.getById)

module.exports = router