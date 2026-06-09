const Spinner = ({ size = 'md', color = 'emerald', fullScreen = false }) => {
    const sizes = {
      sm: 'w-6 h-6',
      md: 'w-10 h-10',
      lg: 'w-16 h-16'
    }
  
    const colors = {
      emerald: 'border-emerald-600',
      white: 'border-white',
      gray: 'border-gray-600'
    }
  
    const spinner = (
      <div className={`${sizes[size]} animate-spin rounded-full border-4 border-t-transparent ${colors[color]}`} />
    )
  
    if (fullScreen) {
      return (
        <div className="fixed inset-0 flex items-center justify-center bg-white dark:bg-gray-900 bg-opacity-80 z-50">
          {spinner}
        </div>
      )
    }
  
    return spinner
  }
  
  export default Spinner