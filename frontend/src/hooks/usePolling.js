import { useEffect, useRef, useCallback } from 'react'

export const usePolling = (callback, interval = 30000, immediate = true) => {
  const savedCallback = useRef(callback)
  const intervalRef = useRef(null)

  // Mettre à jour la référence du callback
  useEffect(() => {
    savedCallback.current = callback
  }, [callback])

  // Fonction pour démarrer le polling
  const startPolling = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
    }
    intervalRef.current = setInterval(() => {
      savedCallback.current()
    }, interval)
  }, [interval])

  // Fonction pour arrêter le polling
  const stopPolling = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  // Démarrer/arrêter le polling
  useEffect(() => {
    if (immediate) {
      startPolling()
    }
    return () => {
      stopPolling()
    }
  }, [immediate, startPolling, stopPolling])

  return { startPolling, stopPolling }
}