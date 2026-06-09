import { createContext, useContext, useState, useCallback } from 'react'
import { medicamentService } from '../services/medicamentService'
import { mouvementService } from '../services/mouvementService'
import toast from 'react-hot-toast'

export const StockContext = createContext(null)

export const StockProvider = ({ children }) => {
  const [medicaments, setMedicaments] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedMedicament, setSelectedMedicament] = useState(null)

  const loadMedicaments = useCallback(async (params = {}) => {
    setLoading(true)
    try {
      const data = await medicamentService.getAll(params)
      setMedicaments(data.data || data)
      return data
    } catch (error) {
      toast.error('Erreur chargement des médicaments')
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const getMedicament = useCallback(async (id) => {
    setLoading(true)
    try {
      const data = await medicamentService.getById(id)
      setSelectedMedicament(data)
      return data
    } catch (error) {
      toast.error('Erreur chargement du médicament')
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const createMedicament = useCallback(async (data) => {
    setLoading(true)
    try {
      const result = await medicamentService.create(data)
      toast.success('Médicament créé avec succès')
      await loadMedicaments()
      return result
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur création')
      return null
    } finally {
      setLoading(false)
    }
  }, [loadMedicaments])

  const updateMedicament = useCallback(async (id, data) => {
    setLoading(true)
    try {
      const result = await medicamentService.update(id, data)
      toast.success('Médicament modifié avec succès')
      await loadMedicaments()
      return result
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur modification')
      return null
    } finally {
      setLoading(false)
    }
  }, [loadMedicaments])

  const deleteMedicament = useCallback(async (id) => {
    setLoading(true)
    try {
      await medicamentService.delete(id)
      toast.success('Médicament supprimé')
      await loadMedicaments()
      return true
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur suppression')
      return false
    } finally {
      setLoading(false)
    }
  }, [loadMedicaments])

  const enregistrerVente = useCallback(async (data) => {
    setLoading(true)
    try {
      const result = await mouvementService.enregistrerVente(data)
      toast.success('Vente enregistrée avec succès')
      return result
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur vente')
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const enregistrerEntree = useCallback(async (data) => {
    setLoading(true)
    try {
      const result = await mouvementService.enregistrerEntree(data)
      toast.success('Entrée enregistrée avec succès')
      await loadMedicaments()
      return result
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur entrée')
      return null
    } finally {
      setLoading(false)
    }
  }, [loadMedicaments])

  return (
    <StockContext.Provider value={{
      medicaments,
      loading,
      selectedMedicament,
      loadMedicaments,
      getMedicament,
      createMedicament,
      updateMedicament,
      deleteMedicament,
      enregistrerVente,
      enregistrerEntree,
      setSelectedMedicament
    }}>
      {children}
    </StockContext.Provider>
  )
}

export const useStock = () => {
  const context = useContext(StockContext)
  if (!context) {
    throw new Error('useStock must be used within StockProvider')
  }
  return context
}