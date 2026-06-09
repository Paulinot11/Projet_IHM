import { useState, useEffect } from 'react'
import { mouvementService } from '../services/mouvementService'
import { medicamentService } from '../services/medicamentService'
import { useAuth } from '../hooks/useAuth'
import DataTable from '../components/common/DataTable'
import Button from '../components/common/Button'
import Modal from '../components/common/Modal'
import { FiPlus, FiRefreshCw } from 'react-icons/fi'
import toast from 'react-hot-toast'

const MouvementsPage = () => {
  const { user } = useAuth()
  const [mouvements, setMouvements] = useState([])
  const [medicaments, setMedicaments] = useState([])
  const [loading, setLoading] = useState(true)
  const [showVenteModal, setShowVenteModal] = useState(false)
  const [showEntreeModal, setShowEntreeModal] = useState(false)
  const [venteForm, setVenteForm] = useState({
    idMedicament: '',
    quantite: '',
    numeroOrdonnance: ''
  })
  const [entreeForm, setEntreeForm] = useState({
    idMedicament: '',
    numeroLot: '',
    dateExpiration: '',
    quantite: '',
    prixAchat: ''
  })

  const isChef = user?.role === 'CHEF_RESPONSABLE'

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [mvtData, medData] = await Promise.all([
        mouvementService.getHistorique(),
        medicamentService.getAll()
      ])
      setMouvements(mvtData.data || mvtData)
      setMedicaments(medData.data || medData)
    } catch (error) {
      toast.error('Erreur chargement')
    } finally {
      setLoading(false)
    }
  }

  const handleVente = async (e) => {
    e.preventDefault()
    try {
      await mouvementService.enregistrerVente({
        ...venteForm,
        idMedicament: parseInt(venteForm.idMedicament),
        quantite: parseInt(venteForm.quantite)
      })
      toast.success('Vente enregistrée')
      setShowVenteModal(false)
      setVenteForm({ idMedicament: '', quantite: '', numeroOrdonnance: '' })
      fetchData()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur')
    }
  }

  const handleEntree = async (e) => {
    e.preventDefault()
    try {
      await mouvementService.enregistrerEntree({
        ...entreeForm,
        idMedicament: parseInt(entreeForm.idMedicament),
        quantite: parseInt(entreeForm.quantite),
        prixAchat: parseFloat(entreeForm.prixAchat)
      })
      toast.success('Entrée enregistrée')
      setShowEntreeModal(false)
      setEntreeForm({ idMedicament: '', numeroLot: '', dateExpiration: '', quantite: '', prixAchat: '' })
      fetchData()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur')
    }
  }

  const columns = [
    {
      header: 'Date',
      accessor: 'dateMouvement',
      cell: (value) => new Date(value).toLocaleString()
    },
    {
      header: 'Type',
      accessor: 'type',
      cell: (value) => (
        <span className={`px-2 py-1 rounded-full text-xs ${
          value === 'ENTREE' ? 'bg-green-100 text-green-800' :
          value === 'SORTIE' ? 'bg-red-100 text-red-800' :
          'bg-gray-100 text-gray-800'
        }`}>
          {value}
        </span>
      )
    },
    { header: 'Médicament', accessor: 'lot.medicament.nom' },
    { header: 'Lot', accessor: 'lot.numeroLotFournisseur' },
    { header: 'Quantité', accessor: 'quantite' },
    { header: 'Utilisateur', accessor: 'utilisateur', cell: (value) => value ? `${value.prenom} ${value.nom}` : '-' }
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
          Mouvements de stock
        </h1>
        <div className="flex space-x-3">
          <button onClick={fetchData} className="btn-secondary">
            <FiRefreshCw size={18} className="mr-2" />
            Actualiser
          </button>
          <Button variant="primary" icon={FiPlus} onClick={() => setShowVenteModal(true)}>
            Nouvelle vente
          </Button>
          <Button variant="secondary" icon={FiPlus} onClick={() => setShowEntreeModal(true)}>
            Nouvelle entrée
          </Button>
        </div>
      </div>

      <DataTable columns={columns} data={mouvements} itemsPerPage={15} />

      {/* Modal Vente */}
      <Modal isOpen={showVenteModal} onClose={() => setShowVenteModal(false)} title="Enregistrer une vente">
        <form onSubmit={handleVente} className="space-y-4">
          <div>
            <label className="label">Médicament *</label>
            <select
              value={venteForm.idMedicament}
              onChange={(e) => setVenteForm({ ...venteForm, idMedicament: e.target.value })}
              className="input"
              required
            >
              <option value="">Sélectionner</option>
              {medicaments.map(med => (
                <option key={med.id} value={med.id}>{med.nom} ({med.codeCip})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Quantité *</label>
            <input
              type="number"
              min="1"
              value={venteForm.quantite}
              onChange={(e) => setVenteForm({ ...venteForm, quantite: e.target.value })}
              className="input"
              required
            />
          </div>

          <div>
            <label className="label">Numéro d'ordonnance</label>
            <input
              type="text"
              value={venteForm.numeroOrdonnance}
              onChange={(e) => setVenteForm({ ...venteForm, numeroOrdonnance: e.target.value })}
              className="input"
              placeholder="Optionnel"
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button type="button" onClick={() => setShowVenteModal(false)} className="btn-secondary">
              Annuler
            </button>
            <button type="submit" className="btn-primary">
              Enregistrer
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Entrée */}
      <Modal isOpen={showEntreeModal} onClose={() => setShowEntreeModal(false)} title="Enregistrer une entrée">
        <form onSubmit={handleEntree} className="space-y-4">
          <div>
            <label className="label">Médicament *</label>
            <select
              value={entreeForm.idMedicament}
              onChange={(e) => setEntreeForm({ ...entreeForm, idMedicament: e.target.value })}
              className="input"
              required
            >
              <option value="">Sélectionner</option>
              {medicaments.map(med => (
                <option key={med.id} value={med.id}>{med.nom} ({med.codeCip})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Numéro de lot *</label>
            <input
              type="text"
              value={entreeForm.numeroLot}
              onChange={(e) => setEntreeForm({ ...entreeForm, numeroLot: e.target.value })}
              className="input"
              required
            />
          </div>

          <div>
            <label className="label">Date d'expiration *</label>
            <input
              type="date"
              value={entreeForm.dateExpiration}
              onChange={(e) => setEntreeForm({ ...entreeForm, dateExpiration: e.target.value })}
              className="input"
              required
            />
          </div>

          <div>
            <label className="label">Quantité *</label>
            <input
              type="number"
              min="1"
              value={entreeForm.quantite}
              onChange={(e) => setEntreeForm({ ...entreeForm, quantite: e.target.value })}
              className="input"
              required
            />
          </div>

          <div>
            <label className="label">Prix d'achat unitaire</label>
            <input
              type="number"
              step="0.01"
              value={entreeForm.prixAchat}
              onChange={(e) => setEntreeForm({ ...entreeForm, prixAchat: e.target.value })}
              className="input"
              placeholder="Optionnel"
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button type="button" onClick={() => setShowEntreeModal(false)} className="btn-secondary">
              Annuler
            </button>
            <button type="submit" className="btn-primary">
              Enregistrer
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default MouvementsPage