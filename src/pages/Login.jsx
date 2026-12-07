import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/api'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSignup, setIsSignup] = useState(false)
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const url = isSignup ? '/auth/signup' : '/auth/login'
      const res = await api.post(url, { name, email, password })
      login(res.data.user, res.data.token)
      navigate('/')
    } catch (err) {
      alert(err.response?.data?.error || 'Backend connect aagala - Backend run aagudha check pannu (localhost:5000)')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F0FF] px-4">
      <div className="bg-white w-full max-w-sm rounded-3xl shadow-xl p-6">
        <h1 className="text-3xl font-bold text-center">🔒 Vault</h1>
        <p className="text-center text-gray-500 text-sm mt-1">Our memories, only for us</p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-3">
          {isSignup && (
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Your name - Anu / Partner" className="w-full border rounded-xl px-4 py-3 outline-none focus:border-purple-500" />
          )}
          <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" className="w-full border rounded-xl px-4 py-3 outline-none focus:border-purple-500" />
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" className="w-full border rounded-xl px-4 py-3 outline-none focus:border-purple-500" />
          <button disabled={loading} className="w-full bg-[#7C3AED] hover:bg-[#6D28D9] active:scale-95 text-white py-3 rounded-xl font-bold disabled:opacity-50">
            {loading ? 'Please wait...' : (isSignup ? 'Create Our Vault' : 'Open Vault')}
          </button>
        </form>
        <button onClick={() => setIsSignup(!isSignup)} className="w-full text-center text-sm text-purple-600 mt-4">
          {isSignup ? 'Already have account? Login' : "No account? Create one"}
        </button>
      </div>
    </div>
  )
}