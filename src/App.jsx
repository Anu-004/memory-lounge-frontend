import { BrowserRouter, Routes, Route, Navigate, NavLink, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Login from './pages/Login'
import Home from './pages/Home'
import MemoryDetail from './pages/MemoryDetail'
import Snap from './pages/Snap'
import Playlist from './pages/Playlist'

function PrivateRoute({ children }) {
  const { user } = useAuth()
  return user ? children : <Navigate to="/login" />
}

function BottomNav() {
  const { user } = useAuth()
  const location = useLocation()
  if (!user || location.pathname === '/login') return null
  const linkCls = ({ isActive }) => `flex flex-col items-center text-xs py-2 flex-1 ${isActive ? 'text-purple-600 font-bold' : 'text-gray-500'}`
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-[0_-2px_10px_rgba(0,0,0,0.05)] z-20">
      <div className="max-w-md mx-auto flex sm:max-w-lg lg:max-w-xl">
        <NavLink to="/" className={linkCls}>🏠 Home</NavLink>
        <NavLink to="/snap" className={linkCls}>📸 Snap</NavLink>
        <NavLink to="/playlist" className={linkCls}>🎵 Playlist</NavLink>
        <NavLink to="/map" className={linkCls}>📍 Map</NavLink>
        <NavLink to="/settings" className={linkCls}>⚙️ Settings</NavLink>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-[#EDE9FE]">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<PrivateRoute><Home /></PrivateRoute>} />
            <Route path="/memory/:id" element={<PrivateRoute><MemoryDetail /></PrivateRoute>} />
            {/* <Route path="/snap" element={<PrivateRoute><div className="max-w-md mx-auto p-4 text-center pt-20">Snap - Coming soon 📸</div></PrivateRoute>} /> */}
            <Route path="/playlist" element={<PrivateRoute><Playlist/></PrivateRoute>} />
            <Route path="/map" element={<PrivateRoute><div className="max-w-md mx-auto p-4 text-center pt-20">Map - Coming soon 📍</div></PrivateRoute>} />
            <Route path="/settings" element={<PrivateRoute><div className="max-w-md mx-auto p-4 text-center pt-20">Settings - Coming soon ⚙️</div></PrivateRoute>} />
          <Route path="/snap" element={<PrivateRoute><Snap /></PrivateRoute>} />
          </Routes>
          <BottomNav />
        </div>
      </BrowserRouter>
    </AuthProvider>
  )
}