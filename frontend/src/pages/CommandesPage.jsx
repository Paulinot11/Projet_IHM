import { useState, useEffect } from 'react'
import { commandeService } from '../services/commandeService'
import { fournisseurService } from '../services/fournisseurService'
import { medicamentService } from '../services/medicamentService'
import { useAuth } from '../hooks/useAuth'
import DataTable from '../components/common/DataTable'
import Button from '../components/common/Button'
import Modal from '../components/common/Modal'
import { FiPlus, FiCheck, FiX, FiEye, FiTruck } from 'react-icons/fi'
import toast from 'react-hot-toast'

const CommandesPage = () => {
  const { user } = useAuth()
  const [commandes, setCommandes] = useState([])
  const [fournisseurs, setFournisseurs] = useState([])
  const [medicaments, setMedicaments] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [selectedCommande, setSelectedCommande] = useState(null)
  const [formData, setFormData] = useState({
    idFournisseur: '',
    lignes: []
  })

  const isChef = user?.role === 'CHEF_RESPONSABLE'
  const isPharmacien = user?.role === 'PHARMACIEN'

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [cmdData, fourData, medData] = await Promise.all([
        commandeService.getAll(),
        fournisseurService.getAll(),
        medicamentService.getAll()
      ])
      setCommandes(cmdData.data || cmdData)
      setFournisseurs(fourData.data || fourData)
      setMedicaments(medData.data || medData)
    } catch (error) {
      toast.error('Erreur chargement')
    } finally {
      setLoading(false)
    }
  }

  const handleSoumettre = async (id) => {
    try {
      await commandeService.soumettreValidation(id)
      toast.success('Commande soumise à validation')
      fetchData()
    } catch (error) {
      toast.error('Erreur')
    }
  }

  const handleValider = async (id) => {
    try {
      await commandeService.valider(id, {})
      toast.success('Commande validée')
      fetchData()
    } catch (error) {
      toast.error('Erreur')
    }
  }

  const handleRejeter = async (id) => {
    const motif = prompt('Motif du rejet:')
    if (motif) {
      try {
        await commandeService.rejeter(id, { motifRejet: motif })
        toast.success('Commande rejetée')
        fetchData()
      } catch (error) {
        toast.error('Erreur')
      }
    }
  }

  const getStatutBadge = (statut) => {
    const badges = {
      BROUILLON: 'bg-gray-100 text-gray-800',
      EN_ATTENTE_VALIDATION: 'bg-yellow-100 text-yellow-800',
      VALIDEE: 'bg-blue-100 text-blue-800',
      EN_COURS_LIVRAISON: 'bg-purple-100 text-purple-800',
      LIVREE_PARTIELLE: 'bg-orange-100 text-orange-800',
      LIVREE_COMPLETE: 'bg-green-100 text-green-800',
      ANNULEE: 'bg-red-100 text-red-800',
      REJETEE: 'bg-red-100 text-red-800'
    }
    return badges[statut] || 'bg-gray-100'
  }

  const columns = [
    { header: 'N° Commande', accessor: 'numeroCommande' },
    { header: 'Fournisseur', accessor: 'fournisseur.nom' },
    { 
      header: 'Date', 
      accessor: 'dateCommande',
      cell: (value) => new Date(value).toLocaleDateString()
    },
    { 
      header: 'Montant', 
      accessor: 'montantTotal',
      cell: (value) => value ? `${value.toLocaleString()} €` : '-'
    },
    {
      header: 'Statut',
      accessor: 'statut',
      cell: (value) => (
        <span className={`px-2 py-1 rounded-full text-xs ${getStatutBadge(value)}`}>
          {value.replace(/_/g, ' ')}
        </span>
      )
    },
    {
      header: 'Actions',
      accessor: 'id',
      cell: (id, row) => (
        <div className="flex space-x-2">
          <button onClick={() => {
            setSelectedCommande(row)
            setShowDetailModal(true)
          }} className="p-1 text-blue-600 hover:text-blue-800" title="Détails">
            <FiEye size={18} />
          </button>
          
          {isPharmacien && row.statut === 'BROUILLON' && (
            <button onClick={() => handleSoumettre(id)} className="p-1 text-emerald-600 hover:text-emerald-800" title="Soumettre">
              <FiTruck size={18} />
            </button>
          )}
          
          {isChef && row.statut === 'EN_ATTENTE_VALIDATION' && (
            <>
              <button onClick={() => handleValider(id)} className="p-1 text-green-600 hover:text-green-800" title="Valider">
                <FiCheck size={18} />
              </button>
              <button onClick={() => handleRejeter(id)} className="p-1 text-red-600 hover:text-red-800" title="Rejeter">
                <FiX size={18} />
              </button>
            </>
          )}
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
          Gestion des commandes
        </h1>
        {isPharmacien && (
          <Button variant="primary" icon={FiPlus} onClick={() => setShowModal(true)}>
            Nouvelle commande
          </Button>
        )}
      </div>

      <DataTable columns={columns} data={commandes} itemsPerPage={10} />

      {/* Modal Détails */}
      <Modal
        isOpen={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        title={`Commande ${selectedCommande?.numeroCommande}`}
        size="lg"
      >
        {selectedCommande && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">Fournisseur</p>
                <p className="font-semibold">{selectedCommande.fournisseur?.nom}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Date commande</p>
                <p>{new Date(selectedCommande.dateCommande).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Créée par</p>
                <p>{selectedCommande.createur?.prenom} {selectedCommande.createur?.nom}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Statut</p>
                <span className={`px-2 py-1 rounded-full text-xs ${getStatutBadge(selectedCommande.statut)}`}>
                  {selectedCommande.statut?.replace(/_/g, ' ')}
                </span>
              </div>
            </div>

            <div>
              <p className="text-sm text-gray-500 mb-2">Lignes commande</p>
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                      <th className="px-4 py-2 text-left">Médicament</th>
                      <th className="px-4 py-2 text-right">Qté commandée</th>
                      <th className="px-4 py-2 text-right">Prix unitaire</th>
                      <th className="px-4 py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedCommande.lignes?.map((ligne, idx) => (
                      <tr key={idx} className="border-t">
                        <td className="px-4 py-2">{ligne.medicament?.nom}</td>
                        <td className="px-4 py-2 text-right">{ligne.quantiteCommandee}</td>
                        <td className="px-4 py-2 text-right">{ligne.prixUnitaire} €</td>
                        <td className="px-4 py-2 text-right">{ligne.quantiteCommandee * ligne.prixUnitaire} €</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {selectedCommande.motifRejet && (
              <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                <p className="text-sm text-red-600">Motif de rejet: {selectedCommande.motifRejet}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}

export default CommandesPage