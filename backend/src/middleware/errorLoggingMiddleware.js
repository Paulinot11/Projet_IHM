const { logError } = require('../utils/logger')

const errorLoggingMiddleware = (err, req, res, next) => {
  // Log complet de l'erreur
  logError(err, req)
  
  // Ajouter à la réponse pour le middleware suivant
  err.logged = true
  next(err)
}

module.exports = errorLoggingMiddleware