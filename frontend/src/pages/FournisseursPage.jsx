import { useState, useEffect } from 'react'
import { fournisseurService } from '../services/fournisseurService'
import { useAuth } from '../hooks/useAuth'
import DataTable from '../components/common/DataTable'
import Button from '../components/common/Button'
import Modal from '../components/common/Modal'
import { FiPlus, FiEdit2, FiTrash2, FiRefreshCw } from 'react-icons/fi'
import toast from 'react-hot-toast'

const FournisseursPage = () => {
  const { user } = useAuth()
  const [fournisseurs, setFournisseurs] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingFournisseur, setEditingFournisseur] = useState(null)
  const [formData, setFormData] = useState({
    code: '',
    nom: '',
    email: '',
    telephone: '',
    adresse: '',
    delaiLivraison: ''
  })

  const isChef = user?.role === 'CHEF_RESPONSABLE'

  useEffect(() => {
    fetchFournisseurs()
  }, [])

  const fetchFournisseurs = async () => {
    try {
      const data = await fournisseurService.getAll()
      setFournisseurs(data.data || data)
    } catch (error) {
      toast.error('Erreur chargement fournisseurs')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingFournisseur) {
        await fournisseurService.update(editingFournisseur.id, formData)
        toast.success('Fournisseur modifié')
      } else {
        await fournisseurService.create(formData)
        toast.success('Fournisseur créé')
      }
      setShowModal(false)
      setEditingFournisseur(null)
      setFormData({ code: '', nom: '', email: '', telephone: '', adresse: '', delaiLivraison: '' })
      fetchFournisseurs()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur')
    }
  }

  const handleDelete = async (fournisseur) => {
    if (confirm(`Supprimer ${fournisseur.nom} ?`)) {
      try {
        await fournisseurService.delete(fournisseur.id)
        toast.success('Fournisseur supprimé')
        fetchFournisseurs()
      } catch (error) {
        toast.error('Erreur suppression')
      }
    }
  }

  const handleEdit = (fournisseur) => {
    setEditingFournisseur(fournisseur)
    setFormData({
      code: fournisseur.code,
      nom: fournisseur.nom,
      email: fournisseur.email || '',
      telephone: fournisseur.telephone || '',
      adresse: fournisseur.adresse || '',
      delaiLivraison: fournisseur.delaiLivraison || ''
    })
    setShowModal(true)
  }

  const columns = [
    { header: 'Code', accessor: 'code' },
    { header: 'Nom', accessor: 'nom' },
    { header: 'Email', accessor: 'email' },
    { header: 'Téléphone', accessor: 'telephone' },
    { header: 'Délai livraison', accessor: 'delaiLivraison', cell: (value) => value ? `${value} jours` : '-' },
    {
      header: 'Actions',
      accessor: 'id',
      cell: (id, row) => isChef && (
        <div className="flex space-x-2">
          <button onClick={() => handleEdit(row)} className="p-1 text-emerald-600 hover:text-emerald-800">
            <FiEdit2 size={18} />
          </button>
          <button onClick={() => handleDelete(row)} className="p-1 text-red-600 hover:text-red-800">
            <FiTrash2 size={18} />
          </button>
        </div>
      )
    }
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
          Gestion des fournisseurs
        </h1>
        <div className="flex space-x-3">
          <button onClick={fetchFournisseurs} className="btn-secondary">
            <FiRefreshCw size={18} className="mr-2" />
            Actualiser
          </button>
          {isChef && (
            <Button variant="primary" icon={FiPlus} onClick={() => {
              setEditingFournisseur(null)
              setFormData({ code: '', nom: '', email: '', telephone: '', adresse: '', delaiLivraison: '' })
              setShowModal(true)
            }}>
              Nouveau fournisseur
            </Button>
          )}
        </div>
      </div>

      <DataTable columns={columns} data={fournisseurs} itemsPerPage={10} />

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingFournisseur ? 'Modifier fournisseur' : 'Nouveau fournisseur'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Code *</label>
              <input
                type="text"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                className="input"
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
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">Téléphone</label>
              <input
                type="tel"
                value={formData.telephone}
                onChange={(e) => setFormData({ ...formData, telephone: e.target.value })}
                className="input"
              />
            </div>
          </div>

          <div>
            <label className="label">Adresse</label>
            <textarea
              value={formData.adresse}
              onChange={(e) => setFormData({ ...formData, adresse: e.target.value })}
              className="input"
              rows="2"
            />
          </div>

          <div>
            <label className="label">Délai de livraison (jours)</label>
            <input
              type="number"
              value={formData.delaiLivraison}
              onChange={(e) => setFormData({ ...formData, delaiLivraison: e.target.value })}
              className="input"
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">
              Annuler
            </button>
            <button type="submit" className="btn-primary">
              {editingFournisseur ? 'Modifier' : 'Créer'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default FournisseursPage