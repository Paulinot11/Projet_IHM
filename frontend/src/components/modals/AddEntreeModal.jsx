import { useState, useEffect } from 'react'
import Modal from '../common/Modal'
import { medicamentService } from '../../services/medicamentService'
import { mouvementService } from '../../services/mouvementService'
import toast from 'react-hot-toast'

const AddEntreeModal = ({ isOpen, onClose }) => {
  const [loading, setLoading] = useState(false)
  const [medicaments, setMedicaments] = useState([])
  const [formData, setFormData] = useState({
    idMedicament: '',
    numeroLot: '',
    dateExpiration: '',
    quantite: '',
    prixAchat: ''
  })

  useEffect(() => {
    if (isOpen) {
      fetchMedicaments()
      // Date minimale = aujourd'hui + 1 jour
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      setFormData(prev => ({ ...prev, dateExpiration: tomorrow.toISOString().split('T')[0] }))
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
      await mouvementService.enregistrerEntree({
        idMedicament: parseInt(formData.idMedicament),
        numeroLot: formData.numeroLot,
        dateExpiration: formData.dateExpiration,
        quantite: parseInt(formData.quantite),
        prixAchat: parseFloat(formData.prixAchat) || undefined
      })
      toast.success('Entrée enregistrée avec succès')
      onClose()
      setFormData({ idMedicament: '', numeroLot: '', dateExpiration: '', quantite: '', prixAchat: '' })
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur enregistrement')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Enregistrer une réception" size="lg">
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
                {med.nom} ({med.codeCip})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Numéro de lot *</label>
            <input
              type="text"
              value={formData.numeroLot}
              onChange={(e) => setFormData({ ...formData, numeroLot: e.target.value })}
              className="input"
              placeholder="ex: LOT-2024-001"
              required
            />
          </div>
          <div>
            <label className="label">Date d'expiration *</label>
            <input
              type="date"
              value={formData.dateExpiration}
              onChange={(e) => setFormData({ ...formData, dateExpiration: e.target.value })}
              className="input"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Quantité *</label>
            <input
              type="number"
              min="1"
              value={formData.quantite}
              onChange={(e) => setFormData({ ...formData, quantite: e.target.value })}
              className="input"
              placeholder="ex: 100"
              required
            />
          </div>
          <div>
            <label className="label">Prix d'achat unitaire (€)</label>
            <input
              type="number"
              step="0.01"
              value={formData.prixAchat}
              onChange={(e) => setFormData({ ...formData, prixAchat: e.target.value })}
              className="input"
              placeholder="ex: 5.50"
            />
          </div>
        </div>

        <div className="flex justify-end space-x-3 pt-4">
          <button type="button" onClick={onClose} className="btn-secondary">
            Annuler
          </button>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Enregistrement...' : 'Enregistrer l\'entrée'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default AddEntreeModal