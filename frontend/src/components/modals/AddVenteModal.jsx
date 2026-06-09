import { useState, useEffect } from 'react'
import Modal from '../common/Modal'
import { medicamentService } from '../../services/medicamentService'
import { mouvementService } from '../../services/mouvementService'
import toast from 'react-hot-toast'

const AddVenteModal = ({ isOpen, onClose }) => {
  const [loading, setLoading] = useState(false)
  const [medicaments, setMedicaments] = useState([])
  const [formData, setFormData] = useState({
    idMedicament: '',
    quantite: '',
    numeroOrdonnance: ''
  })

  useEffect(() => {
    if (isOpen) {
      fetchMedicaments()
    }
  }, [isOpen])

  const fetchMedicaments = async () => {
    try {
      const data = await medicamentService.getAll()
      setMedicaments(data.data || data)
    } catch (error) {
      console.error('Erreur chargement médicaments')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await mouvementService.enregistrerVente({
        idMedicament: parseInt(formData.idMedicament),
        quantite: parseInt(formData.quantite),
        numeroOrdonnance: formData.numeroOrdonnance || undefined
      })
      toast.success('Vente enregistrée avec succès')
      onClose()
      setFormData({ idMedicament: '', quantite: '', numeroOrdonnance: '' })
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur vente')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Enregistrer une vente">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Médicament *</label>
          <select
            value={formData.idMedicament}
            onChange={(e) => setFormData({ ...formData, idMedicament: e.target.value })}
            className="input"
            required
          >
            <option value="">Sélectionner un médicament</option>
            {medicaments.map(med => (
              <option key={med.id} value={med.id}>
                {med.nom} ({med.codeCip}) - Stock: {med.stockTotal || 0}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label">Quantité *</label>
          <input
            type="number"
            min="1"
            value={formData.quantite}
            onChange={(e) => setFormData({ ...formData, quantite: e.target.value })}
            className="input"
            placeholder="ex: 2"
            required
          />
        </div>

        <div>
          <label className="label">Numéro d'ordonnance</label>
          <input
            type="text"
            value={formData.numeroOrdonnance}
            onChange={(e) => setFormData({ ...formData, numeroOrdonnance: e.target.value })}
            className="input"
            placeholder="ex: ORD-2024-00123 (optionnel)"
          />
        </div>

        <div className="flex justify-end space-x-3 pt-4">
          <button type="button" onClick={onClose} className="btn-secondary">
            Annuler
          </button>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Enregistrement...' : 'Enregistrer la vente'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default AddVenteModal