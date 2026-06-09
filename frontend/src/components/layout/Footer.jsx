const Footer = () => {
    const year = new Date().getFullYear()
    
    return (
      <footer className="bg-transparent dark:bg-transparent py-4 text-center text-gray-600 dark:text-gray-400 text-sm">
        <p>© {year} - Gestion des Stocks Médicaments. Tous droits réservés.</p>
      </footer>
    )
  }
  
  export default Footer