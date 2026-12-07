import { Link } from 'react-router-dom'
export default function Navbar() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t flex justify-around py-3">
      <Link to="/">🏠 Home</Link>
      <Link to="/snap">📸 Snap</Link>
      <Link to="/playlist">🎵 Playlist</Link>
      <Link to="/map">📍 Map</Link>
      <Link to="/settings">⚙️ Settings</Link>
    </nav>
  )
}