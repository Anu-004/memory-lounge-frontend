import { useState, useEffect } from 'react'
import Swal from 'sweetalert2'
import api from '../api/api'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

export default function Home() {
  const [memories, setMemories] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ title: '', description: '', location: '', date: '', phase: 'dating', image_url: '' })
  const [preview, setPreview] = useState('')
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const load = async () => {
    try {
      const res = await api.get('/memories')
      setMemories(res.data)
    } catch (e) { console.log(e) }
  }
  useEffect(() => { load() }, [])

// Photo select panna - auto compress panni chinna size aakkum
const handleImage = (e) => {
  const file = e.target.files[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = (event) => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const MAX = 800
      let { width, height } = img
      if (width > MAX) {
        height = (height * MAX) / width
        width = MAX
      }
      canvas.width = width
      canvas.height = height
      canvas.getContext('2d').drawImage(img, 0, 0, width, height)
      const compressed = canvas.toDataURL('image/jpeg', 0.7) // 1.9MB -> ~150KB aayidum
      setPreview(compressed)
      setForm((prev) => ({ ...prev, image_url: compressed }))
    }
    img.src = event.target.result
  }
  reader.readAsDataURL(file)
}

  const submit = async (e) => {
    e.preventDefault()
    try {
      await api.post('/memories', form)
      setShowForm(false)
      setForm({ title: '', description: '', location: '', date: '', phase: 'dating', image_url: ''  })
      load()
      Swal.fire({ icon: 'success', title: 'Saved 💜', text: 'Memory saved to your Vault!', timer: 1500, showConfirmButton: false })
    } catch {
      Swal.fire({ icon: 'error', title: 'Oops...', text: 'Could not save memory. Try again!' })
    }
  }

  const deleteMemory = async (id) => {
    const result = await Swal.fire({
      title: 'Delete this memory?',
      text: 'This cannot be undone!',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#7C3AED',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, delete',
      cancelButtonText: 'Cancel'
    })
    if (!result.isConfirmed) return
    await api.delete(`/memories/${id}`)
    load()
    Swal.fire({ icon: 'success', title: 'Deleted', timer: 1200, showConfirmButton: false })
  }

  const handleLogout = async () => {
    const result = await Swal.fire({
      title: 'Logout?',
      text: `Bye ${user?.name} 👋`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#7C3AED',
      confirmButtonText: 'Yes, logout',
      cancelButtonText: 'Stay'
    })
    if (result.isConfirmed) { logout(); navigate('/login') }
  }

  return (
    <div className="min-h-screen bg-[#EDE9FE] pb-24">
      {/* Header - FIX: max-w-md mattum, lg la kooda perusaagaadhu */}
      <div className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-md mx-auto px-4 py-3 flex justify-between items-center">
          <h4 className="text-lg font-bold">🔒 Our Vault</h4>
          <div className="flex gap-2 items-center">
            <span className="text-sm truncate max-w-[90px]">Hi, {user?.name}</span>
            <button onClick={handleLogout} title="Logout" className="w-9 h-9 flex items-center justify-center bg-red-50 rounded-full text-base hover:bg-red-100">🚪</button>
          </div>
        </div>
      </div>

      {/* Content - FIX: Large screen la kooda max-w-md dhaan, oversized aagaadhu */}
      <div className="max-w-md mx-auto px-4 pt-4">
        <button onClick={() => setShowForm(!showForm)} className="w-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white py-3 rounded-2xl font-semibold shadow text-sm">
          + New Memory
        </button>

        {showForm && (
          <form onSubmit={submit} className="bg-white rounded-2xl p-4 mt-3 space-y-3 shadow">
            <input required placeholder="Title - Eg: First Date 💜" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="w-full border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-purple-500" />
            <textarea rows={3} placeholder="What happened?" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="w-full border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-purple-500" />
            
              {/* IMAGE OPTION - INGA DHAAN */}
            <div className="border-2 border-dashed border-purple-200 rounded-xl p-3 text-center">
              {preview ? (
                <div className="relative">
                  <img src={preview} alt="" className="w-full h-40 object-cover rounded-xl" />
                  <button type="button" onClick={() => { setPreview(''); setForm({ ...form, image_url: '' }) }} className="absolute top-2 right-2 w-7 h-7 bg-white rounded-full shadow text-xs">✕</button>
                </div>
              ) : (
                <label className="cursor-pointer block">
                  <p className="text-2xl">📷</p>
                  <p className="text-sm font-medium text-purple-600">Add a Photo</p>
                  <p className="text-[11px] text-gray-400">Click to choose from gallery</p>
                  <input type="file" accept="image/*" onChange={handleImage} className="hidden" />
                </label>
              )}
            </div>

            
            <input placeholder="Location - Eg: Dindigul" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} className="w-full border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-purple-500" />
            <input required type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} className="w-full border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-purple-500" />
            <select value={form.phase} onChange={e => setForm({ ...form, phase: e.target.value })} className="w-full border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-purple-500">
              <option value="dating">💜 Dating</option>
              <option value="engaged">💍 Engaged</option>
              <option value="married">❤️ Married</option>
              <option value="family">👶 Family</option>
            </select>
            <button className="w-full bg-purple-600 text-white py-2.5 rounded-xl font-semibold text-sm">Save Memory</button>
          </form>
        )}

        <div className="mt-4 space-y-3">
          {memories.length === 0 && <p className="text-center text-gray-500 mt-8 text-sm">No memories yet. First memory-a create pannu 🥺</p>}
          {memories.map(m => (
            <div key={m.id} onClick={() => navigate(`/memory/${m.id}`)} className="bg-white rounded-2xl p-4 shadow-sm cursor-pointer hover:shadow-md transition">
             {m.image_url && <img src={m.image_url} alt="" className="w-full h-44 object-cover" />}
              <div className="flex justify-between items-start gap-2">
                <h3 className="font-bold text-sm line-clamp-1">{m.title}</h3>
                <span className="text-[11px] bg-purple-100 text-purple-700 px-2 py-1 rounded-full shrink-0">{m.phase}</span>
              </div>
              <p className="text-[13px] text-gray-600 mt-1 line-clamp-2">{m.description}</p>
              <div className="flex justify-between items-center mt-2">
                <p className="text-xs text-gray-400">📍 {m.location} • 📅 {m.date?.slice(0, 10) || 'No date'}</p>
                <button onClick={(e) => { e.stopPropagation(); deleteMemory(m.id) }} title="Delete" className="w-8 h-8 flex items-center justify-center bg-red-50 rounded-full hover:bg-red-100">🗑️</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}