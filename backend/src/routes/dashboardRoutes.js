const express = require('express')
const router = express.Router()
const dashboardController = require('../controllers/dashboardController')
const { authMiddleware, chefOnly, pharmacienOrChef } = require('../middleware/authMiddleware')

// Routes accessibles à tous (Pharmacien + Chef)
router.get('/stats', authMiddleware, pharmacienOrChef, dashboardController.getDashboardData)
router.get('/kpi', authMiddleware, pharmacienOrChef, dashboardController.getKPI)

// Routes Chef uniquement
router.get('/chef', authMiddleware, chefOnly, dashboardController.getChefDashboard)

module.exports = router