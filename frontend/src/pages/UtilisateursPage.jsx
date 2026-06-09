import { useState, useEffect } from 'react'
import { utilisateurService } from '../services/utilisateurService'
import DataTable from '../components/common/DataTable'
import Button from '../components/common/Button'
import Modal from '../components/common/Modal'
import { FiUserPlus, FiEdit2, FiTrash2, FiRefreshCw } from 'react-icons/fi'
import toast from 'react-hot-toast'

const UtilisateursPage = () => {
  const [utilisateurs, setUtilisateurs] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    email: '',
    role: 'PHARMACIEN',
    matricule: '',
    telephone: '',
    password: ''
  })

  useEffect(() => {
    fetchUtilisateurs()
  }, [])

  const fetchUtilisateurs = async () => {
    try {
      const data = await utilisateurService.getAll()
      setUtilisateurs(data)
    } catch (error) {
      toast.error('Erreur chargement utilisateurs')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingUser) {
        await utilisateurService.update(editingUser.id, formData)
        toast.success('Utilisateur modifié')
      } else {
        await utilisateurService.create(formData)
        toast.success('Utilisateur créé')
      }
      setShowModal(false)
      setEditingUser(null)
      setFormData({ nom: '', prenom: '', email: '', role: 'PHARMACIEN', matricule: '', telephone: '', password: '' })
      fetchUtilisateurs()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur')
    }
  }

  const handleDelete = async (user) => {
    if (confirm(`Supprimer ${user.nom} ${user.prenom} ?`)) {
      try {
        await utilisateurService.delete(user.id)
        toast.success('Utilisateur supprimé')
        fetchUtilisateurs()
      } catch (error) {
        toast.error('Erreur suppression')
      }
    }
  }

  const handleEdit = (user) => {
    setEditingUser(user)
    setFormData({
      nom: user.nom,
      prenom: user.prenom,
      email: user.email,
      role: user.role,
      matricule: user.matricule || '',
      telephone: user.telephone || '',
      password: ''
    })
    setShowModal(true)
  }

  const columns = [
    { header: 'Nom', accessor: 'nom' },
    { header: 'Prénom', accessor: 'prenom' },
    { header: 'Email', accessor: 'email' },
    { 
      header: 'Rôle', 
      accessor: 'role',
      cell: (value) => (
        <span className={`px-2 py-1 rounded-full text-xs ${
          value === 'CHEF_RESPONSABLE' 
            ? 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300'
            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300'
        }`}>
          {value === 'CHEF_RESPONSABLE' ? '👑 Chef' : '💊 Pharmacien'}
        </span>
      )
    },
    { header: 'Matricule', accessor: 'matricule' },
    { header: 'Téléphone', accessor: 'telephone' },
    {
      header: 'Actions',
      accessor: 'id',
      cell: (id, row) => (
        <div className="flex space-x-2">
          <button
            onClick={() => handleEdit(row)}
            className="p-1 text-emerald-600 hover:text-emerald-800"
          >
            <FiEdit2 size={18} />
          </button>
          <button
            onClick={() => handleDelete(row)}
            className="p-1 text-red-600 hover:text-red-800"
          >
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

  const chefCount = utilisateurs.filter(u => u.role === 'CHEF_RESPONSABLE').length
  const pharmacienCount = utilisateurs.filter(u => u.role === 'PHARMACIEN').length

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
            Gestion des utilisateurs
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            👑 Chef: {chefCount}/1 | 💊 Pharmaciens: {pharmacienCount}/3 max
          </p>
        </div>
        <div className="flex space-x-3">
          <button onClick={fetchUtilisateurs} className="btn-secondary">
            <FiRefreshCw size={18} className="mr-2" />
            Actualiser
          </button>
          <Button
            variant="primary"
            icon={FiUserPlus}
            onClick={() => {
              setEditingUser(null)
              setFormData({ nom: '', prenom: '', email: '', role: 'PHARMACIEN', matricule: '', telephone: '', password: '' })
              setShowModal(true)
            }}
          >
            Nouvel utilisateur
          </Button>
        </div>
      </div>

      <DataTable columns={columns} data={utilisateurs} itemsPerPage={10} />

      {/* Modal Création/Modification */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingUser ? 'Modifier utilisateur' : 'Nouvel utilisateur'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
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
            <div>
              <label className="label">Prénom *</label>
              <input
                type="text"
                value={formData.prenom}
                onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
                className="input"
                required
              />
            </div>
          </div>

          <div>
            <label className="label">Email *</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="input"
              required
            />
          </div>

          <div>
            <label className="label">Rôle *</label>
            <select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              className="input"
              required
            >
              <option value="PHARMACIEN">Pharmacien(ne)</option>
              <option 
                value="CHEF_RESPONSABLE" 
                disabled={chefCount >= 1 && !editingUser?.role === 'CHEF_RESPONSABLE'}
              >
                Chef Responsable {chefCount >= 1 && '(déjà existant)'}
              </option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Matricule</label>
              <input
                type="text"
                value={formData.matricule}
                onChange={(e) => setFormData({ ...formData, matricule: e.target.value })}
                className="input"
                placeholder="Optionnel"
              />
            </div>
            <div>
              <label className="label">Téléphone</label>
              <input
                type="tel"
                value={formData.telephone}
                onChange={(e) => setFormData({ ...formData, telephone: e.target.value })}
                className="input"
                placeholder="Optionnel"
              />
            </div>
          </div>

          <div>
            <label className="label">
              {editingUser ? 'Nouveau mot de passe (laisser vide pour conserver)' : 'Mot de passe *'}
            </label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="input"
              required={!editingUser}
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">
              Annuler
            </button>
            <button type="submit" className="btn-primary">
              {editingUser ? 'Modifier' : 'Créer'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default UtilisateursPage