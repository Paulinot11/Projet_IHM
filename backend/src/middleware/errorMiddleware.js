const errorMiddleware = (err, req, res, next) => {
    console.error('Error:', err)
    
    if (err.code === 'P2002') {
      return res.status(400).json({ 
        message: 'Violation de contrainte unique', 
        field: err.meta?.target 
      })
    }
    
    if (err.code === 'P2025') {
      return res.status(404).json({ message: 'Enregistrement non trouvé' })
    }
    
    res.status(err.status || 500).json({
      message: err.message || 'Erreur serveur',
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    })
  }
  
  module.exports = errorMiddleware