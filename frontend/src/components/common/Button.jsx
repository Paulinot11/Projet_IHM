const Button = ({ 
    children, 
    variant = 'primary', 
    icon: Icon, 
    onClick, 
    disabled = false,
    className = ''
  }) => {
    const variants = {
      primary: 'bg-emerald-600 hover:bg-emerald-700 text-white',
      secondary: 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-white',
      danger: 'bg-red-600 hover:bg-red-700 text-white',
      outline: 'border-2 border-emerald-600 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950'
    }
  
    return (
      <button
        onClick={onClick}
        disabled={disabled}
        className={`
          flex items-center space-x-2 px-4 py-2 rounded-lg font-semibold
          transition-all duration-200
          ${variants[variant]}
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
          ${className}
        `}
      >
        {Icon && <Icon size={18} />}
        <span>{children}</span>
      </button>
    )
  }
  
  export default Button