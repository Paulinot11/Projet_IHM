const express = require('express')
const router = express.Router()
const rapportController = require('../controllers/rapportController')
const { authMiddleware, pharmacienOrChef } = require('../middleware/authMiddleware')

router.get('/dashboard/stats', authMiddleware, pharmacienOrChef, rapportController.getDashboardStats)
router.get('/pdf/stock', authMiddleware, pharmacienOrChef, rapportController.genererRapportStockPDF)
router.get('/excel/mouvements', authMiddleware, pharmacienOrChef, rapportController.genererRapportMouvementsExcel)
router.get('/csv/:type', authMiddleware, pharmacienOrChef, rapportController.exportCSV)

module.exports = router