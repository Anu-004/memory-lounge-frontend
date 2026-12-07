import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../api/api'

export default function MemoryDetail() {
  const { id } = useParams()
  const [m, setM] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    api.get(`/memories/${id}`).then(res => setM(res.data)).catch(() => navigate('/'))
  }, [id])

  if (!m) return <p className="text-center mt-20">Loading... 💜</p>

  return (
    <div className="min-h-screen bg-[#EDE9FE] pb-24">
      <div className="max-w-md mx-auto px-4 pt-4 sm:max-w-lg lg:max-w-xl">
        <button onClick={() => navigate('/')} className="text-sm text-purple-600 mb-3">← Back to Vault</button>
              <div className="bg-white rounded-3xl p-6 shadow">
                  {m.image_url && <img src={m.image_url} alt="" className="w-full h-64 object-cover rounded-3xl shadow" />}
{/* <div className="bg-white rounded-3xl p-6 shadow"></div> */}
          <span className="text-xs bg-purple-100 text-purple-700 px-3 py-1 rounded-full">{m.phase}</span>
          <h1 className="text-2xl font-bold mt-3">{m.title}</h1>
          <p className="text-gray-600 mt-3 leading-relaxed whitespace-pre-wrap">{m.description}</p>
          <div className="border-t mt-5 pt-4 text-sm text-gray-500 space-y-1">
            <p>📍 {m.location || 'No location'}</p>
            <p>📅 {m.date?.slice(0, 10)}</p>
            <p>🕒 Created: {m.created_at?.slice(0, 10)}</p>
          </div>
        </div>
        <div className="bg-purple-100 rounded-2xl p-4 mt-4 text-center">
          <p className="text-sm text-purple-800">💌 Lounge la idha pathi pesa mudiyum - Next step la chat add pannalam</p>
        </div>
      </div>
    </div>
  )
}