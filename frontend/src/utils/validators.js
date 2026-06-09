export const validateEmail = (email) => {
    const regex = /^[^\s@]+@([^\s@.,]+\.)+[^\s@.,]{2,}$/
    return regex.test(email)
  }
  
  export const validatePassword = (password) => {
    return password && password.length >= 6
  }
  
  export const validatePhone = (phone) => {
    const regex = /^(?:(?:\+|00)33|0)\s*[1-9](?:[\s.-]*\d{2}){4}$/
    return regex.test(phone)
  }
  
  export const validateCIP = (cip) => {
    const regex = /^\d{13}$/
    return regex.test(cip)
  }
  
  export const validateQuantity = (quantity, min = 0, max = null) => {
    if (typeof quantity !== 'number' || isNaN(quantity)) return false
    if (quantity < min) return false
    if (max !== null && quantity > max) return false
    return true
  }
  
  export const validateDate = (date) => {
    const d = new Date(date)
    return d instanceof Date && !isNaN(d)
  }
  
  export const validateFutureDate = (date) => {
    if (!validateDate(date)) return false
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return new Date(date) > today
  }
  
  export const validateRequired = (value) => {
    if (value === null || value === undefined) return false
    if (typeof value === 'string') return value.trim().length > 0
    if (typeof value === 'number') return true
    if (Array.isArray(value)) return value.length > 0
    return !!value
  }
  
  export const validateForm = (data, rules) => {
    const errors = {}
    
    for (const [field, fieldRules] of Object.entries(rules)) {
      const value = data[field]
      
      if (fieldRules.required && !validateRequired(value)) {
        errors[field] = 'Ce champ est requis'
        continue
      }
      
      if (fieldRules.email && value && !validateEmail(value)) {
        errors[field] = 'Email invalide'
      }
      
      if (fieldRules.password && value && !validatePassword(value)) {
        errors[field] = 'Mot de passe trop court (min 6 caractères)'
      }
      
      if (fieldRules.phone && value && !validatePhone(value)) {
        errors[field] = 'Numéro de téléphone invalide'
      }
      
      if (fieldRules.cip && value && !validateCIP(value)) {
        errors[field] = 'Code CIP invalide (13 chiffres)'
      }
      
      if (fieldRules.min !== undefined && value < fieldRules.min) {
        errors[field] = `La valeur minimale est ${fieldRules.min}`
      }
      
      if (fieldRules.max !== undefined && value > fieldRules.max) {
        errors[field] = `La valeur maximale est ${fieldRules.max}`
      }
    }
    
    return errors
  }