import { format } from 'date-fns'
import frLocale from 'date-fns/locale/fr'

export const formatDate = (date, formatStr = 'dd/MM/yyyy') => {
  if (!date) return '-'
  try {
    return format(new Date(date), formatStr, { locale: frLocale })
  } catch {
    return '-'
  }
}

export const formatDateTime = (date) => {
  return formatDate(date, 'dd/MM/yyyy HH:mm')
}

export const formatPrice = (price) => {
  if (price === null || price === undefined) return '-'
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR'
  }).format(price)
}

export const formatNumber = (number, decimals = 0) => {
  if (number === null || number === undefined) return '-'
  return new Intl.NumberFormat('fr-FR').format(number)
}

export const formatPercentage = (value) => {
  if (value === null || value === undefined) return '-'
  return `${Math.round(value * 100)}%`
}

export const truncateText = (text, maxLength = 50) => {
  if (!text) return ''
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength) + '...'
}

export const capitalize = (str) => {
  if (!str) return ''
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
}

export const formatStatut = (statut) => {
  if (!statut) return ''
  return statut
    .toLowerCase()
    .split('_')
    .map(word => capitalize(word))
    .join(' ')
}

export const getInitials = (firstName, lastName) => {
  return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase()
}