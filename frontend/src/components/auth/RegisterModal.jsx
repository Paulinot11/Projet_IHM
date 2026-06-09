import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { FiX, FiMail, FiLock, FiUser, FiBriefcase, FiUserCheck, FiEye, FiEyeOff } from 'react-icons/fi'

const RegisterModal = () => {
  const { showRegisterModal, closeModals, register, openLoginModal } = useAuth()
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [formData, setFormData] = useState({
    role: 'PHARMACIEN',
    nom: '',
    prenom: '',
    email: '',
    password: '',
    confirmPassword: ''
  })
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})

  if (!showRegisterModal) return null

  const validateForm = () => {
    const newErrors = {}
    if (!formData.nom) newErrors.nom = 'Nom requis'
    if (!formData.prenom) newErrors.prenom = 'Prénom requis'
    if (!formData.email) newErrors.email = 'Email requis'
    if (!formData.password) newErrors.password = 'Mot de passe requis'
    if (formData.password.length < 6) newErrors.password = 'Mot de passe trop court (min 6 caractères)'
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Les mots de passe ne correspondent pas'
    return newErrors
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const newErrors = validateForm()
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }
    
    setLoading(true)
    const { confirmPassword, ...registerData } = formData
    await register(registerData)
    setLoading(false)
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }))
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b dark:border-gray-700 sticky top-0 bg-white dark:bg-gray-800">
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
            Créer un compte
          </h2>
          <button
            onClick={closeModals}
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            <FiX size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="label">Rôle</label>
            <div className="relative">
              <FiBriefcase className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="input pl-10 appearance-none"
              >
                <option value="PHARMACIEN">Pharmacien(ne)</option>
                <option value="CHEF_RESPONSABLE">
                  Chef Responsable
                </option>
              </select>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {formData.role === 'CHEF_RESPONSABLE' 
                ? 'Rôle avec tous les accès (validation commandes, gestion utilisateurs)' 
                : 'Rôle pour la gestion quotidienne des stocks'}
            </p>
          </div>

          <div>
            <label className="label">Nom</label>
            <div className="relative">
              <FiUser className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                name="nom"
                value={formData.nom}
                onChange={handleChange}
                className={`input pl-10 ${errors.nom ? 'border-red-500' : ''}`}
                placeholder="Dupont"
              />
            </div>
            {errors.nom && <p className="text-red-500 text-xs mt-1">{errors.nom}</p>}
          </div>

          <div>
            <label className="label">Prénom</label>
            <div className="relative">
              <FiUserCheck className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                name="prenom"
                value={formData.prenom}
                onChange={handleChange}
                className={`input pl-10 ${errors.prenom ? 'border-red-500' : ''}`}
                placeholder="Jean"
              />
            </div>
            {errors.prenom && <p className="text-red-500 text-xs mt-1">{errors.prenom}</p>}
          </div>

          <div>
            <label className="label">Email</label>
            <div className="relative">
              <FiMail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className={`input pl-10 ${errors.email ? 'border-red-500' : ''}`}
                placeholder="jean.dupont@pharma.com"
              />
            </div>
            {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
          </div>

          <div>
            <label className="label">Mot de passe</label>
            <div className="relative">
              <FiLock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                className={`input pl-10 pr-10 ${errors.password ? 'border-red-500' : ''}`}
                placeholder="••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
              </button>
            </div>
            {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
          </div>

          <div>
            <label className="label">Confirmer mot de passe</label>
            <div className="relative">
              <FiLock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                className={`input pl-10 pr-10 ${errors.confirmPassword ? 'border-red-500' : ''}`}
                placeholder="••••••"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showConfirmPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
              </button>
            </div>
            {errors.confirmPassword && <p className="text-red-500 text-xs mt-1">{errors.confirmPassword}</p>}
          </div>

          <div className="flex space-x-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 btn-primary"
            >
              {loading ? 'Création...' : "S'inscrire"}
            </button>
            <button
              type="button"
              onClick={closeModals}
              className="flex-1 btn-secondary"
            >
              Annuler
            </button>
          </div>
        </form>

        <div className="p-6 pt-0 text-center border-t dark:border-gray-700">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Déjà un compte ?{' '}
            <button
              onClick={openLoginModal}
              className="text-emerald-600 hover:text-emerald-700 font-semibold"
            >
              Se connecter
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}

export default RegisterModal