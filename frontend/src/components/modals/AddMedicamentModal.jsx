import { useState } from 'react'
import Modal from '../common/Modal'
import { medicamentService } from '../../services/medicamentService'
import toast from 'react-hot-toast'

const AddMedicamentModal = ({ isOpen, onClose }) => {
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    codeCip: '',
    nom: '',
    forme: '',
    dosage: '',
    uniteDosage: '',
    prixAchat: '',
    prixVente: '',
    seuilAlerteQte: '30',
    seuilAlertePeremption: '30'
  })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      // Conversion des types avant envoi
      const dataToSend = {
        codeCip: formData.codeCip,
        nom: formData.nom,
        forme: formData.forme || null,
        dosage: formData.dosage ? parseFloat(formData.dosage) : null,
        uniteDosage: formData.uniteDosage || null,
        prixAchat: formData.prixAchat ? parseFloat(formData.prixAchat) : null,
        prixVente: formData.prixVente ? parseFloat(formData.prixVente) : null,
        seuilAlerteQte: parseInt(formData.seuilAlerteQte) || 30,
        seuilAlertePeremption: parseInt(formData.seuilAlertePeremption) || 30
      }
      
      await medicamentService.create(dataToSend)
      toast.success('Médicament ajouté avec succès')
      onClose()
      setFormData({
        codeCip: '', nom: '', forme: '', dosage: '', uniteDosage: '',
        prixAchat: '', prixVente: '', seuilAlerteQte: '30', seuilAlertePeremption: '30'
      })
      // Recharger la page pour voir le nouveau médicament
      window.location.reload()
    } catch (error) {
      console.error('Erreur création:', error)
      toast.error(error.response?.data?.message || 'Erreur création')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Ajouter un médicament" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Code CIP *</label>
            <input
              type="text"
              value={formData.codeCip}
              onChange={(e) => setFormData({ ...formData, codeCip: e.target.value })}
              className="input"
              placeholder="ex: 3400930123456 (13 chiffres)"
              required
            />
          </div>
          <div>
            <label className="label">Nom *</label>
            <input
              type="text"
              value={formData.nom}
              onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
              className="input"
              placeholder="ex: Paracétamol 500mg"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="label">Forme</label>
            <input
              type="text"
              value={formData.forme}
              onChange={(e) => setFormData({ ...formData, forme: e.target.value })}
              className="input"
              placeholder="ex: Comprimé, Gélule"
            />
          </div>
          <div>
            <label className="label">Dosage</label>
            <input
              type="number"
              step="any"
              value={formData.dosage}
              onChange={(e) => setFormData({ ...formData, dosage: e.target.value })}
              className="input"
              placeholder="ex: 500"
            />
          </div>
          <div>
            <label className="label">Unité</label>
            <input
              type="text"
              value={formData.uniteDosage}
              onChange={(e) => setFormData({ ...formData, uniteDosage: e.target.value })}
              className="input"
              placeholder="ex: mg, ml, g"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Prix achat (€)</label>
            <input
              type="number"
              step="0.01"
              value={formData.prixAchat}
              onChange={(e) => setFormData({ ...formData, prixAchat: e.target.value })}
              className="input"
              placeholder="ex: 5.50"
            />
          </div>
          <div>
            <label className="label">Prix vente (€)</label>
            <input
              type="number"
              step="0.01"
              value={formData.prixVente}
              onChange={(e) => setFormData({ ...formData, prixVente: e.target.value })}
              className="input"
              placeholder="ex: 7.90"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Seuil alerte stock</label>
            <input
              type="number"
              value={formData.seuilAlerteQte}
              onChange={(e) => setFormData({ ...formData, seuilAlerteQte: e.target.value })}
              className="input"
              placeholder="ex: 30"
            />
          </div>
          <div>
            <label className="label">Seuil alerte péremption (jours)</label>
            <input
              type="number"
              value={formData.seuilAlertePeremption}
              onChange={(e) => setFormData({ ...formData, seuilAlertePeremption: e.target.value })}
              className="input"
              placeholder="ex: 30"
            />
          </div>
        </div>

        <div className="flex justify-end space-x-3 pt-4">
          <button type="button" onClick={onClose} className="btn-secondary">
            Annuler
          </button>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Ajout...' : 'Ajouter'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default AddMedicamentModal