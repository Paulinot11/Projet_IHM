const { body, param, query, validationResult } = require('express-validator')

const validationMiddleware = {
  // Vérifier les erreurs de validation
  handleValidationErrors: (req, res, next) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Erreur de validation',
        errors: errors.array()
      })
    }
    next()
  },
  
  // Validations pour Médicament
  validateMedicament: [
    body('codeCip').notEmpty().withMessage('Le code CIP est requis'),
    body('nom').notEmpty().withMessage('Le nom est requis'),
    body('prixAchat').optional().isFloat({ min: 0 }).withMessage('Le prix d\'achat doit être un nombre positif'),
    body('prixVente').optional().isFloat({ min: 0 }).withMessage('Le prix de vente doit être un nombre positif'),
    body('seuilAlerteQte').optional().isInt({ min: 0 }).withMessage('Le seuil doit être un entier positif'),
    validationMiddleware.handleValidationErrors
  ],
  
  // Validations pour Mouvement
  validateMouvement: [
    body('idLot').isInt().withMessage('ID lot invalide'),
    body('quantite').isInt({ min: 1 }).withMessage('La quantité doit être positive'),
    body('type').isIn(['ENTREE', 'SORTIE', 'PERTE', 'RETOUR', 'AJUSTEMENT']).withMessage('Type invalide'),
    body('motif').optional().isIn(['VENTE', 'DISPENSATION', 'DON', 'PERTE', 'TRANSFERT']).withMessage('Motif invalide'),
    body('numeroOrdonnance').if(body('motif').equals('DISPENSATION')).notEmpty().withMessage('Numéro d\'ordonnance requis'),
    validationMiddleware.handleValidationErrors
  ],
  
  // Validations pour Vente
  validateVente: [
    body('idMedicament').isInt().withMessage('ID médicament invalide'),
    body('quantite').isInt({ min: 1 }).withMessage('La quantité doit être positive'),
    body('numeroOrdonnance').optional().isString(),
    body('prixVenteUnitaire').optional().isFloat({ min: 0 }).withMessage('Prix invalide'),
    validationMiddleware.handleValidationErrors
  ],
  
  // Validations pour Commande
  validateCommande: [
    body('idFournisseur').isInt().withMessage('ID fournisseur invalide'),
    body('lignes').isArray({ min: 1 }).withMessage('Au moins une ligne requise'),
    body('lignes.*.idMedicament').isInt().withMessage('ID médicament invalide'),
    body('lignes.*.quantite').isInt({ min: 1 }).withMessage('Quantité invalide'),
    body('lignes.*.prixUnitaire').isFloat({ min: 0 }).withMessage('Prix invalide'),
    validationMiddleware.handleValidationErrors
  ],
  
  // Validations pour Utilisateur
  validateUtilisateur: [
    body('email').isEmail().withMessage('Email invalide'),
    body('password').isLength({ min: 6 }).withMessage('Mot de passe trop court (min 6 caractères)'),
    body('nom').notEmpty().withMessage('Nom requis'),
    body('prenom').notEmpty().withMessage('Prénom requis'),
    body('role').isIn(['CHEF_RESPONSABLE', 'PHARMACIEN']).withMessage('Rôle invalide'),
    validationMiddleware.handleValidationErrors
  ],
  
  // Validations pour Login
  validateLogin: [
    body('email').isEmail().withMessage('Email invalide'),
    body('password').notEmpty().withMessage('Mot de passe requis'),
    validationMiddleware.handleValidationErrors
  ],
  
  // Validations pour Fournisseur
  validateFournisseur: [
    body('code').notEmpty().withMessage('Le code fournisseur est requis'),
    body('nom').notEmpty().withMessage('Le nom est requis'),
    body('email').optional().isEmail().withMessage('Email invalide'),
    body('telephone').optional().isString(),
    body('delaiLivraison').optional().isInt({ min: 0 }).withMessage('Délai invalide'),
    validationMiddleware.handleValidationErrors
  ],
  
  // Validations pour Lot
  validateLot: [
    body('numeroLotFournisseur').notEmpty().withMessage('Numéro de lot requis'),
    body('dateExpiration').isISO8601().withMessage('Date d\'expiration invalide'),
    body('quantiteInitiale').isInt({ min: 1 }).withMessage('Quantité initiale invalide'),
    body('prixAchatUnitaire').optional().isFloat({ min: 0 }),
    validationMiddleware.handleValidationErrors
  ],
  
  // Validations pour Réception Livraison
  validateReception: [
    body('numeroBl').notEmpty().withMessage('Numéro BL requis'),
    body('dateLivraison').isISO8601().withMessage('Date livraison invalide'),
    body('lignesRecues').isArray({ min: 1 }).withMessage('Au moins une ligne'),
    body('lignesRecues.*.idCommandeLigne').isInt(),
    body('lignesRecues.*.quantiteRecue').isInt({ min: 0 }),
    body('lignesRecues.*.numeroLot').optional().isString(),
    body('lignesRecues.*.dateExpirationLot').optional().isISO8601(),
    validationMiddleware.handleValidationErrors
  ],
  
  // Validations pour ID paramètre
  validateId: [
    param('id').isInt().withMessage('ID invalide'),
    validationMiddleware.handleValidationErrors
  ],
  
  // Validations pour pagination
  validatePagination: [
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    validationMiddleware.handleValidationErrors
  ],
  
  // Validations pour changement mot de passe
  validateChangePassword: [
    body('oldPassword').notEmpty().withMessage('Ancien mot de passe requis'),
    body('newPassword').isLength({ min: 6 }).withMessage('Nouveau mot de passe trop court (min 6 caractères)'),
    validationMiddleware.handleValidationErrors
  ]
}

module.exports = validationMiddleware