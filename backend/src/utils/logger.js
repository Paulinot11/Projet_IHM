const winston = require('winston')
const path = require('path')

// Configuration simple sans les transports rotate (pour éviter les dépendances supplémentaires)
const logDir = path.join(__dirname, '../../logs')

// S'assurer que le dossier logs existe
const fs = require('fs')
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true })
}

// Configuration du logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.printf(({ timestamp, level, message, ...meta }) => {
      return `${timestamp} [${level.toUpperCase()}]: ${message} ${Object.keys(meta).length ? JSON.stringify(meta) : ''}`
    })
  ),
  transports: [
    // Fichier d'erreurs
    new winston.transports.File({
      filename: path.join(logDir, 'error.log'),
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    // Fichier combiné
    new winston.transports.File({
      filename: path.join(logDir, 'combined.log'),
      maxsize: 5242880,
      maxFiles: 5
    })
  ]
})

// Ajout de la console en développement
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    )
  }))
}

// Fonctions utilitaires
const logApiRequest = (req, userId = null) => {
  logger.info(`API Request: ${req.method} ${req.originalUrl}`, {
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userId,
    userAgent: req.get('user-agent')
  })
}

const logApiResponse = (req, res, duration, userId = null) => {
  logger.info(`API Response: ${req.method} ${req.originalUrl} - ${res.statusCode} (${duration}ms)`, {
    method: req.method,
    url: req.originalUrl,
    statusCode: res.statusCode,
    duration,
    userId
  })
}

const logError = (error, req = null) => {
  const errorLog = {
    message: error.message,
    stack: error.stack,
    ...(req && {
      method: req.method,
      url: req.originalUrl,
      body: req.body,
      params: req.params,
      query: req.query,
      user: req.user?.id
    })
  }
  logger.error(error.message, errorLog)
}

module.exports = {
  logger,
  logApiRequest,
  logApiResponse,
  logError
}