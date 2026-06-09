import { useState, useEffect } from 'react'
import Modal from '../common/Modal'
import { fournisseurService } from '../../services/fournisseurService'
import { medicamentService } from '../../services/medicamentService'
import { commandeService } from '../../services/commandeService'
import { FiPlus, FiTrash2 } from 'react-icons/fi'
import toast from 'react-hot-toast'

const AddCommandeModal = ({ isOpen, onClose }) => {
  const [loading, setLoading] = useState(false)
  const [fournisseurs, setFournisseurs] = useState([])
  const [medicaments, setMedicaments] = useState([])
  const [formData, setFormData] = useState({
    idFournisseur: '',
    lignes: []
  })
  const [selectedMedicament, setSelectedMedicament] = useState('')
  const [quantite, setQuantite] = useState('')
  const [prixUnitaire, setPrixUnitaire] = useState('')

  useEffect(() => {
    if (isOpen) {
      fetchData()
    }
  }, [isOpen])

  const fetchData = async () => {
    try {
      const [fourData, medData] = await Promise.all([
        fournisseurService.getAll(),
        medicamentService.getAll()
      ])
      setFournisseurs(fourData.data || fourData)
      setMedicaments(medData.data || medData)
    } catch (error) {
      console.error('Erreur chargement')
    }
  }

  const addLigne = () => {
    if (!selectedMedicament || !quantite || !prixUnitaire) {
      toast.error('Veuillez remplir tous les champs')
      return
    }
    const medicament = medicaments.find(m => m.id === parseInt(selectedMedicament))
    setFormData(prev => ({
      ...prev,
      lignes: [...prev.lignes, {
        idMedicament: parseInt(selectedMedicament),
        nom: medicament?.nom,
        quantite: parseInt(quantite),
        prixUnitaire: parseFloat(prixUnitaire)
      }]
    }))
    setSelectedMedicament('')
    setQuantite('')
    setPrixUnitaire('')
  }

  const removeLigne = (index) => {
    setFormData(prev => ({
      ...prev,
      lignes: prev.lignes.filter((_, i) => i !== index)
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (formData.lignes.length === 0) {
      toast.error('Ajoutez au moins une ligne')
      return
    }
    setLoading(true)
    try {
      await commandeService.create({
        idFournisseur: parseInt(formData.idFournisseur),
        lignes: formData.lignes.map(l => ({
          idMedicament: l.idMedicament,
          quantite: l.quantite,
          prixUnitaire: l.prixUnitaire
        }))
      })
      toast.success('Commande créée avec succès')
      onClose()
      setFormData({ idFournisseur: '', lignes: [] })
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur création')
    } finally {
      setLoading(false)
    }
  }

  const total = formData.lignes.reduce((sum, l) => sum + (l.quantite * l.prixUnitaire), 0)

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Nouvelle commande" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Fournisseur *</label>
          <select
            value={formData.idFournisseur}
            onChange={(e) => setFormData({ ...formData, idFournisseur: e.target.value })}
            className="input"
            required
          >
            <option value="">Sélectionner un fournisseur</option>
            {fournisseurs.map(f => (
              <option key={f.id} value={f.id}>{f.nom}</option>
            ))}
          </select>
        </div>

        <div className="border rounded-lg p-4">
          <h3 className="font-semibold mb-3">Ajouter un produit</h3>
          <div className="grid grid-cols-3 gap-3 mb-3">
            <select
              value={selectedMedicament}
              onChange={(e) => setSelectedMedicament(e.target.value)}
              className="input"
            >
              <option value="">Médicament</option>
              {medicaments.map(m => (
                <option key={m.id} value={m.id}>{m.nom}</option>
              ))}
            </select>
            <input
              type="number"
              placeholder="Quantité"
              value={quantite}
              onChange={(e) => setQuantite(e.target.value)}
              className="input"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Prix unitaire (€)"
              value={prixUnitaire}
              onChange={(e) => setPrixUnitaire(e.target.value)}
              className="input"
            />
          </div>
          <button type="button" onClick={addLigne} className="btn-secondary w-full">
            <FiPlus size={16} className="inline mr-1" /> Ajouter
          </button>
        </div>

        {formData.lignes.length > 0 && (
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-3 py-2 text-left">Médicament</th>
                  <th className="px-3 py-2 text-right">Qté</th>
                  <th className="px-3 py-2 text-right">Prix</th>
                  <th className="px-3 py-2 text-right">Total</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {formData.lignes.map((ligne, idx) => (
                  <tr key={idx} className="border-t">
                    <td className="px-3 py-2">{ligne.nom}</td>
                    <td className="px-3 py-2 text-right">{ligne.quantite}</td>
                    <td className="px-3 py-2 text-right">{ligne.prixUnitaire} €</td>
                    <td className="px-3 py-2 text-right">{ligne.quantite * ligne.prixUnitaire} €</td>
                    <td className="px-3 py-2 text-right">
                      <button type="button" onClick={() => removeLigne(idx)} className="text-red-500">
                        <FiTrash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
                <tr className="border-t font-bold">
                  <td colSpan="3" className="px-3 py-2 text-right">Total:</td>
                  <td className="px-3 py-2 text-right">{total.toFixed(2)} €</td>
                  <td></td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        <div className="flex justify-end space-x-3 pt-4">
          <button type="button" onClick={onClose} className="btn-secondary">
            Annuler
          </button>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Création...' : 'Créer la commande'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default AddCommandeModal