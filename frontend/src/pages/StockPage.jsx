import { useState, useEffect } from 'react'
import { medicamentService } from '../services/medicamentService'
import DataTable from '../components/common/DataTable'
import Button from '../components/common/Button'
import Modal from '../components/common/Modal'
import { FiSearch, FiPlus, FiEye, FiEdit2, FiTrash2 } from 'react-icons/fi'
import toast from 'react-hot-toast'

const StockPage = () => {
  const [medicaments, setMedicaments] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [selectedMedicament, setSelectedMedicament] = useState(null)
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

  useEffect(() => {
    fetchMedicaments()
  }, [])

  const fetchMedicaments = async () => {
    try {
      const data = await medicamentService.getAll()
      setMedicaments(data.data || data)
    } catch (error) {
      toast.error('Erreur chargement des médicaments')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await medicamentService.create({
        ...formData,
        dosage: parseFloat(formData.dosage),
        prixAchat: parseFloat(formData.prixAchat),
        prixVente: parseFloat(formData.prixVente)
      })
      toast.success('Médicament créé')
      setShowModal(false)
      setFormData({
        codeCip: '', nom: '', forme: '', dosage: '', uniteDosage: '',
        prixAchat: '', prixVente: '', seuilAlerteQte: '30', seuilAlertePeremption: '30'
      })
      fetchMedicaments()
    } catch (error) {
      toast.error('Erreur création')
    }
  }

  const columns = [
    { header: 'Code CIP', accessor: 'codeCip' },
    { header: 'Nom', accessor: 'nom' },
    { header: 'Forme', accessor: 'forme' },
    { 
      header: 'Stock total', 
      accessor: 'stockTotal',
      cell: (value) => (
        <span className={`font-semibold ${
          value === 0 ? 'text-red-600' : 
          value < 30 ? 'text-orange-600' : 'text-green-600'
        }`}>
          {value} unités
        </span>
      )
    },
    {
      header: 'Actions',
      accessor: 'id',
      cell: (id, row) => (
        <div className="flex space-x-2">
          <button onClick={() => {
            setSelectedMedicament(row)
            setShowModal(true)
          }} className="p-1 text-blue-600 hover:text-blue-800" title="Voir">
            <FiEye size={18} />
          </button>
        </div>
      )
    }
  ]

  const filteredMedicaments = medicaments.filter(med =>
    med.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    med.codeCip?.includes(searchTerm)
  )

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
          Gestion des stocks
        </h1>
        <Button variant="primary" icon={FiPlus} onClick={() => {
          setSelectedMedicament(null)
          setFormData({
            codeCip: '', nom: '', forme: '', dosage: '', uniteDosage: '',
            prixAchat: '', prixVente: '', seuilAlerteQte: '30', seuilAlertePeremption: '30'
          })
          setShowModal(true)
        }}>
          Nouveau médicament
        </Button>
      </div>

      {/* Barre de recherche */}
      <div className="mb-6">
        <div className="relative max-w-md">
          <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="🔍 Rechercher par nom ou CIP... (ex: Paracétamol ou 3400930123456)"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input pl-10"
          />
        </div>
      </div>

      {/* Tableau */}
      <DataTable
        columns={columns}
        data={filteredMedicaments}
        itemsPerPage={10}
      />

      {/* Modal Ajout/Détail */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={selectedMedicament ? 'Détails du médicament' : 'Nouveau médicament'}
        size="lg"
      >
        {selectedMedicament ? (
          // Vue détail
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">Code CIP</p>
                <p className="font-semibold">{selectedMedicament.codeCip}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Nom</p>
                <p className="font-semibold">{selectedMedicament.nom}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Forme</p>
                <p>{selectedMedicament.forme || '-'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Dosage</p>
                <p>{selectedMedicament.dosage} {selectedMedicament.uniteDosage}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Prix achat</p>
                <p>{selectedMedicament.prixAchat} €</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Prix vente</p>
                <p>{selectedMedicament.prixVente} €</p>
              </div>
            </div>
            <div className="flex justify-end">
              <button onClick={() => setShowModal(false)} className="btn-secondary">
                Fermer
              </button>
            </div>
          </div>
        ) : (
          // Formulaire d'ajout avec placeholders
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
                  placeholder="ex: Comprimé, Gélule, Sirop"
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
                  placeholder="ex: 30 (défaut)"
                />
              </div>
              <div>
                <label className="label">Seuil alerte péremption (jours)</label>
                <input
                  type="number"
                  value={formData.seuilAlertePeremption}
                  onChange={(e) => setFormData({ ...formData, seuilAlertePeremption: e.target.value })}
                  className="input"
                  placeholder="ex: 30 (défaut)"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">
                Annuler
              </button>
              <button type="submit" className="btn-primary">
                Créer le médicament
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}

export default StockPage