const express = require('express')
const router = express.Router()
const mouvementController = require('../controllers/mouvementController')
const { authMiddleware, pharmacienOrChef, chefOnly } = require('../middleware/authMiddleware')

router.get('/', authMiddleware, pharmacienOrChef, mouvementController.getHistorique)
router.get('/stats', authMiddleware, pharmacienOrChef, mouvementController.getStats)
router.post('/vente', authMiddleware, pharmacienOrChef, mouvementController.enregistrerVente)
router.post('/entree', authMiddleware, pharmacienOrChef, mouvementController.enregistrerEntree)
router.post('/perte', authMiddleware, pharmacienOrChef, mouvementController.enregistrerPerte)
router.post('/ajustement', authMiddleware, pharmacienOrChef, mouvementController.ajusterInventaire)
router.delete('/:id/annuler', authMiddleware, chefOnly, mouvementController.annulerMouvement)

module.exports = router