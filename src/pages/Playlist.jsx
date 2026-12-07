import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import Swal from 'sweetalert2'
import { Music, Trash2, Play, Pause, SkipForward, SkipBack, Shuffle, Repeat, Search, Plus, X, Mic, FolderPlus, Link2, ChevronDown, Folder, MoreVertical, CheckSquare, Square, Move, Copy } from 'lucide-react'
import YouTube from 'react-youtube'
import api from '../api/api'

export default function Playlist() {
  const navigate = useNavigate()
  const [folders, setFolders] = useState([])
  const [activeFolder, setActiveFolder] = useState(null)
  const [songs, setSongs] = useState([])
  const [search, setSearch] = useState('')
  const [results, setResults] = useState([])
  const [suggestions, setSuggestions] = useState([])
  const [showSuggest, setShowSuggest] = useState(false)
  const [searching, setSearching] = useState(false)
  const [listening, setListening] = useState(false)
  const [current, setCurrent] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [hasPlayed, setHasPlayed] = useState(false)
  const [isShuffle, setIsShuffle] = useState(false)
  const [isRepeat, setIsRepeat] = useState(false)
  const [queue, setQueue] = useState([])
  const [showFolderForm, setShowFolderForm] = useState(false)
  const [folderName, setFolderName] = useState('')
  const [showImport, setShowImport] = useState(false)
  const [importUrl, setImportUrl] = useState('')
  const [importing, setImporting] = useState(false)
  const [expandedPlayer, setExpandedPlayer] = useState(false)

  const [selectMode, setSelectMode] = useState(false)
  const [selected, setSelected] = useState([])
  const [showBulkMove, setShowBulkMove] = useState(false)
  const [bulkMode, setBulkMode] = useState('move')
  const [bulkFolder, setBulkFolder] = useState('')
  const [bulkNewFolder, setBulkNewFolder] = useState('')

  const [menuSong, setMenuSong] = useState(null)
  const [moveTarget, setMoveTarget] = useState('')
  const [moveMode, setMoveMode] = useState('move')
  const [newFolderForMove, setNewFolderForMove] = useState('')

  const debounceRef = useRef(null)
  const playerRef = useRef(null)
  const [previewSong, setPreviewSong] = useState(null)
    
  // 👇 loadFolders / loadSongs - INGA, Function-a mattum - Effect la koopida maatom
  const loadFolders = async () => {
    const res = await api.get('/playlists/folders')
    setFolders(res.data || [])
  }
  const loadSongs = async (folderId = activeFolder) => {
    const url = folderId ? `/playlists?folder_id=${folderId}` : '/playlists'
    const res = await api.get(url)
    const list = res.data || []
    setSongs(list)
    setQueue(list.map((_, i) => i))
    setSelected([]); setSelectMode(false)
  }

  // 👇 Single Effect - Folders + Songs - Double call illa
  useEffect(() => {
    let cancelled = false
    const loadAll = async () => {
      try {
        const [folderRes, songRes] = await Promise.all([
          api.get('/playlists/folders'),
          api.get(activeFolder ? `/playlists?folder_id=${activeFolder}` : '/playlists')
        ])
        if (cancelled) return
        setFolders(folderRes.data || [])
        const list = songRes.data || []
        setSongs(list)
        setQueue(list.map((_, i) => i))
        setSelected([])
        setSelectMode(false)
      } catch {}
    }
    loadAll()
    return () => { cancelled = true }
  }, [activeFolder])

  const clearSearch = () => { setSearch(''); setResults([]); setSuggestions([]); setShowSuggest(false) }

  const handleSearchChange = (val) => {
    setSearch(val)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (!val.trim()) { setResults([]); setSuggestions([]); setShowSuggest(false); return }
    setShowSuggest(true)
    debounceRef.current = setTimeout(async () => {
      setSearching(true)
      try {
        const [sugRes, res] = await Promise.all([
          api.get(`/playlists/suggest?q=${encodeURIComponent(val)}`),
          api.get(`/playlists/search?q=${encodeURIComponent(val)}`)
        ])
        setSuggestions(sugRes.data || [])
        setResults(res.data || [])
      } catch {}
      setSearching(false)
    }, 400)
  }

 // ✅ NEW
const pickSuggestion = (s) => {
  setSearch(s)
  setShowSuggest(false) // Close pannidu
  setSuggestions([])
  if (debounceRef.current) clearTimeout(debounceRef.current)
  // handleSearchChange-a koopida vendaam, direct-a search pannu
  debounceRef.current = setTimeout(async () => {
    setSearching(true)
    try {
      const res = await api.get(`/playlists/search?q=${encodeURIComponent(s)}`)
      setResults(res.data || [])
    } catch {}
    setSearching(false)
  }, 100)
}

  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) { Swal.fire({ icon: 'info', title: 'Voice not supported' }); return }
    const rec = new SR()
    rec.lang = 'en-IN'; rec.interimResults = false
    setListening(true)
    rec.onresult = (e) => {
      const text = e.results[0][0].transcript
      setSearch(text); setListening(false)
      handleSearchChange(text)
    }
    rec.onerror = () => setListening(false)
    rec.onend = () => setListening(false)
    rec.start()
  }

 // ✅ addSong - Already correct, idhu apdiye irukatum - Close aagum
const addSong = async (item) => {
  await api.post('/playlists', {
    youtube_id: item.videoId, title: item.title, artist: item.channelTitle,
    thumbnail_url: item.thumbnail, folder_id: activeFolder,
  })
  clearSearch() // 👈 Idhu results + suggestions-a close pannidum
  loadSongs()
  Swal.fire({ icon: 'success', title: 'Added', timer: 1000, showConfirmButton: false })
}

  const createFolder = async () => {
    if (!folderName.trim()) return
    try {
      const res = await api.post('/playlists/folders', { name: folderName, emoji: '🎵' })
      setFolderName(''); setShowFolderForm(false); await loadFolders()
      return res.data
    } catch (err) {
      Swal.fire({ icon: 'warning', title: err.response?.data?.error || 'Folder already exists' })
      return null
    }
  }

  const importPlaylist = async () => {
    if (!importUrl.trim()) return
    setImporting(true)
    try {
      const res = await api.post('/playlists/import', { url: importUrl, folder_id: activeFolder })
      setImportUrl(''); setShowImport(false); loadSongs()
      Swal.fire({ icon: 'success', title: `${res.data.count} songs imported!` })
    } catch { Swal.fire({ icon: 'error', title: 'Invalid YouTube Playlist Link' }) }
    setImporting(false)
  }

  const toggleSelect = (id) => setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  const toggleSelectAll = () => setSelected(selected.length === songs.length ? [] : songs.map(s => s.id))

  const doBulkDelete = async () => {
    if (!selected.length) return
    const r = await Swal.fire({ title: `${selected.length} songs delete?`, icon: 'warning', showCancelButton: true, confirmButtonColor: '#7C3AED', confirmButtonText: 'Yes, delete' })
    if (!r.isConfirmed) return
    await api.post('/playlists/bulk-delete', { ids: selected })
    loadSongs()
  }

  const doBulkMove = async () => {
    let targetId = bulkFolder
    if (bulkNewFolder.trim()) {
      try {
        const f = await api.post('/playlists/folders', { name: bulkNewFolder, emoji: '🎵' })
        targetId = f.data.id
      } catch {
        const all = await api.get('/playlists/folders')
        const found = all.data.find(x => x.name.toLowerCase() === bulkNewFolder.trim().toLowerCase())
        if (found) targetId = found.id
        else { Swal.fire({ icon: 'warning', title: 'Folder already exists' }); return }
      }
      await loadFolders()
    }
    if (!targetId) { Swal.fire({ icon: 'info', title: 'Select a folder or create new' }); return }
    await api.post('/playlists/bulk-move', { ids: selected, target_folder_id: targetId === 'none' ? null : targetId, mode: bulkMode })
    setShowBulkMove(false); setBulkNewFolder(''); setBulkFolder('')
    loadSongs()
    Swal.fire({ icon: 'success', title: bulkMode === 'move' ? 'Moved!' : 'Copied!', timer: 1000, showConfirmButton: false })
  }

  const doSingleMove = async (songId) => {
    let targetId = moveTarget
    if (newFolderForMove.trim()) {
      try {
        const f = await api.post('/playlists/folders', { name: newFolderForMove, emoji: '🎵' })
        targetId = f.data.id
      } catch {
        const all = await api.get('/playlists/folders')
        const found = all.data.find(x => x.name.toLowerCase() === newFolderForMove.trim().toLowerCase())
        if (found) targetId = found.id
        else { Swal.fire({ icon: 'warning', title: 'Folder already exists' }); return }
      }
      await loadFolders()
    }
    if (!targetId && moveMode === 'move' && activeFolder !== null) { Swal.fire({ icon: 'info', title: 'Select a folder' }); return }
    await api.post(`/playlists/${songId}/move`, { target_folder_id: targetId === 'none' ? null : targetId, mode: moveMode })
    setMenuSong(null); setMoveTarget(''); setNewFolderForMove('')
    loadSongs()
    Swal.fire({ icon: 'success', title: moveMode === 'move' ? 'Moved to folder' : 'Added to folder', timer: 1000, showConfirmButton: false })
  }

  // ✅ NEW: YouTube player controls - No audio tag, no stream, no src=""
  const playAll = (shuffle = false) => {
      if (!songs.length) return
       setPreviewSong(null)
    let q = songs.map((_, i) => i)
    if (shuffle) q = [...q].sort(() => Math.random() - 0.5)
    setQueue(q); setCurrent(q[0]); setIsPlaying(true); setHasPlayed(true)
  }

  const playAt = (idx) => {
      if (selectMode) return
       setPreviewSong(null)
    setCurrent(idx); setHasPlayed(true); setIsPlaying(true)
    setQueue([idx, ...songs.map((_, i) => i).filter(i => i !== idx)])
  }

    // ✅ NEW - Search result click panna idhu dhaan play pannum, Playlist la add aagadhu
const playPreview = (item) => {
  setPreviewSong({
    id: 'preview',
    youtube_id: item.videoId,
    title: item.title,
    artist: item.channelTitle,
    thumbnail_url: item.thumbnail,
  })
  setHasPlayed(true)
  setIsPlaying(true)
  setExpandedPlayer(true) // Preview na video-a kaatu
    }
    
  const togglePlay = () => {
    const player = playerRef.current
    if (!player) { setIsPlaying(!isPlaying); return }
    if (isPlaying) { player.pauseVideo(); setIsPlaying(false) }
    else { player.playVideo(); setIsPlaying(true) }
  }

  const next = () => {

       if (previewSong) { // ✅ ADD - Preview na next vendaam, stop pannidu
    setIsPlaying(false)
    setPreviewSong(null)
    return
  }
    const pos = queue.indexOf(current)
    if (pos < queue.length - 1) {
      const nxt = queue[pos + 1]
      setCurrent(nxt); setIsPlaying(true)
    }
    else if (isRepeat) {
      setCurrent(queue[0]); setIsPlaying(true)
    }
    else setIsPlaying(false)
  }
  const prev = () => {
    const pos = queue.indexOf(current)
    if (pos > 0) {
      const prv = queue[pos - 1]
      setCurrent(prv); setIsPlaying(true)
    }
  }

  const deleteSong = async (id) => {
    const r = await Swal.fire({ title: 'Remove?', icon: 'warning', showCancelButton: true, confirmButtonColor: '#7C3AED', confirmButtonText: 'Yes' })
    if (!r.isConfirmed) return
    await api.delete(`/playlists/${id}`)
    setMenuSong(null)
    loadSongs()
  }

    const currentSong = previewSong || songs[current]
    
  // YouTube player options - embed URL correct-a irukum
 const ytOpts = {
  height: '200',
  width: '100%',
  playerVars: { autoplay: 1, controls: 1, rel: 0, modestbranding: 1 },
}
  return (
    <div className="pb-32">
      <div className="bg-white shadow-sm px-4 py-3 flex items-center justify-between">
        <h1 className="text-lg font-bold flex items-center gap-2"><Music size={20} className="text-purple-600" /> Our Playlist</h1>
        <button onClick={() => setShowImport(!showImport)} className="text-xs bg-purple-100 text-purple-700 px-3 py-1.5 rounded-full flex items-center gap-1 font-semibold"><Link2 size={12} /> Import Link</button>
      </div>

      <div className="px-4 pt-4 space-y-4">
        {showImport && (
          <div className="bg-white rounded-2xl p-3 shadow-sm space-y-2">
            <p className="text-sm font-semibold">Import YouTube Playlist Link</p>
            <p className="text-[11px] text-gray-500">Eg: youtube.com/playlist?list=PL...</p>
            <div className="flex gap-2">
              <input value={importUrl} onChange={e => setImportUrl(e.target.value)} placeholder="Paste playlist link here..." className="flex-1 border rounded-xl px-3 py-2 text-sm outline-none" />
              <button onClick={importPlaylist} disabled={importing} className="bg-purple-600 text-white px-4 rounded-xl text-sm font-semibold">{importing ? 'Importing...' : 'Import'}</button>
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-bold">Folders</p>
            <button onClick={() => setShowFolderForm(!showFolderForm)} className="text-xs text-purple-600 font-semibold flex items-center gap-1"><FolderPlus size={14} /> New Folder</button>
          </div>
          {showFolderForm && (
            <div className="flex gap-2 mb-2">
              <input value={folderName} onChange={e => setFolderName(e.target.value)} placeholder="Folder name - Eg: Vibe, Melody..." className="flex-1 border rounded-xl px-3 py-2 text-sm outline-none bg-white" />
              <button onClick={createFolder} className="bg-purple-600 text-white px-4 rounded-xl text-sm">Create</button>
            </div>
          )}
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            <button onClick={() => setActiveFolder(null)} className={`shrink-0 px-4 py-2 rounded-full text-sm font-semibold transition-all ${activeFolder === null ? 'bg-purple-600 text-white shadow-lg scale-105' : 'bg-white text-gray-600'}`}>All Songs</button>
            {folders.map(f => (
              <button key={f.id} onClick={() => setActiveFolder(f.id)} className={`shrink-0 px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-1 transition-all ${activeFolder === f.id ? 'bg-purple-600 text-white shadow-lg scale-105' : 'bg-white text-gray-600'}`}>
                <Folder size={14} /> {f.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          <button onClick={() => playAll(false)} className="flex-1 bg-purple-600 text-white py-3 rounded-2xl font-semibold text-sm flex items-center justify-center gap-1 active:scale-95 transition"><Play size={16} /> Play All</button>
          <button onClick={() => { setIsShuffle(!isShuffle); if (!isShuffle) playAll(true) }} className={`px-4 rounded-2xl ${isShuffle ? 'bg-purple-600 text-white' : 'bg-white'} shadow-sm`}><Shuffle size={18} /></button>
          <button onClick={() => setIsRepeat(!isRepeat)} className={`px-4 rounded-2xl ${isRepeat ? 'bg-purple-600 text-white' : 'bg-white'} shadow-sm`}><Repeat size={18} /></button>
        </div>

        <div className="relative">
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <input value={search} onChange={e => handleSearchChange(e.target.value)} onFocus={() => search && setShowSuggest(true)} placeholder="Search song / Voice... type pannunga" className="w-full border rounded-2xl pl-3 pr-16 py-3 text-sm outline-none focus:border-purple-500 bg-white shadow-sm" />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
                {search && <button onClick={clearSearch} className="w-7 h-7 bg-gray-100 rounded-full flex items-center justify-center"><X size={14} /></button>}
                <button onClick={startVoice} className={`w-7 h-7 rounded-full flex items-center justify-center ${listening ? 'bg-red-500 text-white animate-pulse' : 'bg-purple-100 text-purple-600'}`}><Mic size={14} /></button>
              </div>
            </div>
          </div>
          {listening && <p className="text-center text-xs text-red-500 animate-pulse mt-1">🎤 Listening... Sollunga</p>}
          {showSuggest && search.trim() && (
            <div className="absolute top-full left-0 right-0 z-20 bg-white rounded-2xl shadow-2xl border mt-1 overflow-hidden max-h-64 overflow-y-auto">
              {suggestions.map((s, i) => (
                <button key={i} onClick={() => pickSuggestion(s)} className="w-full px-3 py-2.5 text-left text-sm flex items-center gap-2 hover:bg-purple-50 border-b border-gray-50 last:border-0">
                  <Search size={14} className="text-gray-400 shrink-0" />
                  <span className="truncate">{s}</span>
                </button>
              ))}
              {searching && <p className="px-3 py-2 text-xs text-gray-400">Searching...</p>}
              {!searching && suggestions.length === 0 && <p className="px-3 py-2 text-xs text-gray-400">Full results keezha varum</p>}
            </div>
          )}
        </div>

        {results.length > 0 && (
          <div>
            <div className="flex justify-between items-center mb-2">
              <p className="text-sm font-bold">Results</p>
              <button onClick={clearSearch} className="text-xs text-gray-500 flex items-center gap-1"><X size={12} /> Clear Results</button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {results.map(item => (
                // <div key={item.videoId} className="bg-white rounded-2xl overflow-hidden shadow-sm active:scale-95 transition">
                 
<div
  key={item.videoId}
  onClick={() => playPreview(item)}
  className="bg-white rounded-2xl overflow-hidden shadow-sm active:scale-95 transition cursor-pointer"
>
                 <div className="relative">
                    <img src={item.thumbnail} alt="" className="w-full h-24 object-cover" />
                    <span className="absolute bottom-1 right-1 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded">{item.duration}</span>
                  </div>
                  <div className="p-2">
                    <p className="text-xs font-bold line-clamp-2 min-h-[32px]">{item.title}</p>
                    <p className="text-[11px] text-gray-500 truncate">{item.channelTitle}</p>
                    {/* <button onClick={() => addSong(item)} className="w-full mt-2 bg-purple-600 text-white py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1"><Plus size={14} /> Add to {activeFolder ? folders.find(f => f.id === activeFolder)?.name : 'Playlist'}</button> */}
                  <button
  onClick={(e) => { e.stopPropagation(); addSong(item) }}
  className="w-full mt-2 bg-purple-600 text-white py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1"
>
  <Plus size={14} /> Add to {activeFolder ? folders.find(f => f.id === activeFolder)?.name : 'Playlist'}
</button>
                      </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-bold">{activeFolder ? folders.find(f => f.id === activeFolder)?.name : 'All Songs'} • {songs.length}</p>
            <button onClick={() => { setSelectMode(!selectMode); setSelected([]) }} className="text-xs text-purple-600 font-semibold flex items-center gap-1">
              {selectMode ? <CheckSquare size={14} /> : <Square size={14} />} {selectMode ? 'Done' : 'Select'}
            </button>
          </div>

          {selectMode && (
            <div className="bg-purple-600 text-white rounded-2xl p-3 mb-3 space-y-2">
              <div className="flex items-center justify-between">
                <button onClick={toggleSelectAll} className="text-sm font-semibold flex items-center gap-2">
                  {selected.length === songs.length && songs.length > 0 ? <CheckSquare size={18} /> : <Square size={18} />} Select All ({selected.length}/{songs.length})
                </button>
                <button onClick={() => { setSelectMode(false); setSelected([]) }} className="text-xs bg-white/20 px-2 py-1 rounded-full">Cancel</button>
              </div>
              {selected.length > 0 && (
                <>
                  <div className="flex gap-2">
                    <button onClick={doBulkDelete} className="flex-1 bg-red-500 py-2 rounded-xl text-sm font-semibold flex items-center justify-center gap-1"><Trash2 size={14} /> Delete ({selected.length})</button>
                    <button onClick={() => setShowBulkMove(!showBulkMove)} className="flex-1 bg-white text-purple-700 py-2 rounded-xl text-sm font-semibold flex items-center justify-center gap-1"><Move size={14} /> Move / Copy</button>
                  </div>
                  {showBulkMove && (
                    <div className="bg-white text-gray-800 rounded-xl p-3 space-y-2">
                      <div className="flex gap-2">
                        <button onClick={() => setBulkMode('move')} className={`flex-1 py-2 rounded-lg text-xs font-semibold ${bulkMode === 'move' ? 'bg-purple-600 text-white' : 'bg-gray-100'}`}>Move - Inga irundhu pogum</button>
                        <button onClick={() => setBulkMode('copy')} className={`flex-1 py-2 rounded-lg text-xs font-semibold ${bulkMode === 'copy' ? 'bg-purple-600 text-white' : 'bg-gray-100'}`}>Copy - Rendu idathulayum irukum</button>
                      </div>
                      <select value={bulkFolder} onChange={e => setBulkFolder(e.target.value)} className="w-full border rounded-lg px-2 py-2 text-sm">
                        <option value="">Select existing folder...</option>
                        {folders.filter(f => f.id !== activeFolder).map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                        {activeFolder !== null && <option value="none">All Songs (Remove from folder)</option>}
                      </select>
                      <input value={bulkNewFolder} onChange={e => setBulkNewFolder(e.target.value)} placeholder="Or create new folder - Eg: Melody" className="w-full border rounded-lg px-2 py-2 text-sm" />
                      <button onClick={doBulkMove} className="w-full bg-purple-600 text-white py-2 rounded-lg text-sm font-semibold">{bulkMode === 'move' ? 'Move' : 'Copy'} {selected.length} songs</button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {songs.length === 0 && <div className="bg-white rounded-2xl p-6 text-center"><Music size={32} className="mx-auto text-purple-300 mb-2" /><p className="text-sm text-gray-500">No songs in this folder yet.<br />Search panni add pannunga, illa Playlist link import pannunga.</p></div>}

          <div className="grid grid-cols-2 gap-3">
            {songs.map((s, i) => (
              <div key={s.id} className={`bg-white rounded-2xl overflow-hidden shadow-sm active:scale-95 transition cursor-pointer relative ${current === i && hasPlayed ? 'ring-2 ring-purple-500' : ''} ${selected.includes(s.id) ? 'ring-2 ring-purple-600' : ''}`} onClick={() => selectMode ? toggleSelect(s.id) : playAt(i)}>
                <div className="relative">
                  <img src={s.thumbnail_url} alt="" className="w-full h-28 object-cover" />
                  {selectMode && (
                    <button onClick={(e) => { e.stopPropagation(); toggleSelect(s.id) }} className={`absolute top-2 left-2 w-7 h-7 rounded-full flex items-center justify-center shadow ${selected.includes(s.id) ? 'bg-purple-600 text-white' : 'bg-white text-gray-400'}`}>
                      {selected.includes(s.id) ? <CheckSquare size={16} /> : <Square size={16} />}
                    </button>
                  )}
                  {current === i && hasPlayed && !selectMode && <span className="absolute top-2 left-2 bg-purple-600 text-white text-[10px] px-2 py-0.5 rounded-full animate-pulse">▶ Now Playing</span>}
                  {!selectMode && (
                    <div className="absolute top-2 right-2 flex gap-1.5">
                      <button onClick={(e) => { e.stopPropagation(); deleteSong(s.id) }} className="w-7 h-7 bg-white/95 rounded-full flex items-center justify-center shadow"><Trash2 size={13} className="text-red-500" /></button>
                      <button onClick={(e) => { e.stopPropagation(); setMenuSong(s); setMoveTarget(''); setMoveMode('move'); setNewFolderForMove('') }} className="w-7 h-7 bg-white/95 rounded-full flex items-center justify-center shadow"><MoreVertical size={14} /></button>
                    </div>
                  )}
                </div>
                <div className="p-2.5">
                  <p className="text-[13px] font-bold line-clamp-2 min-h-[36px] leading-tight">{s.title}</p>
                  <p className="text-[11px] text-gray-500 truncate mt-0.5">{s.artist}</p>
                  <p className="text-[11px] text-purple-600 mt-0.5">Added by {typeof s.added_by === 'number' ? `User ${s.added_by}` : (s.added_by || 'Anu')}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {menuSong && (
        <div className="fixed inset-0 z-50 flex items-end justify-center" onClick={() => setMenuSong(null)}>
          <div className="absolute inset-0 bg-black/50" />
          <div className="relative w-full max-w-md bg-white rounded-t-3xl p-4 pb-8 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto" />
            <div className="flex gap-3 items-center">
              <img src={menuSong.thumbnail_url} alt="" className="w-12 h-12 rounded-xl object-cover" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold line-clamp-2">{menuSong.title}</p>
                <p className="text-xs text-gray-500 truncate">{menuSong.artist}</p>
              </div>
              <button onClick={() => setMenuSong(null)} className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center"><X size={16} /></button>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setMoveMode('move')} className={`flex-1 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-1 ${moveMode === 'move' ? 'bg-purple-600 text-white' : 'bg-gray-100'}`}><Move size={14} /> Move</button>
              <button onClick={() => setMoveMode('copy')} className={`flex-1 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-1 ${moveMode === 'copy' ? 'bg-purple-600 text-white' : 'bg-gray-100'}`}><Copy size={14} /> Add Copy</button>
            </div>
            <p className="text-xs text-gray-500">{moveMode === 'move' ? 'Inga irundhu vera folder ku pogum' : 'Inga-yum irukum, anga-yum irukum'}</p>
            <select value={moveTarget} onChange={e => setMoveTarget(e.target.value)} className="w-full border rounded-xl px-3 py-3 text-sm">
              <option value="">Select folder...</option>
              {folders.filter(f => f.id !== menuSong.folder_id).map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
              {menuSong.folder_id && <option value="none">All Songs (Remove from folder)</option>}
            </select>
            <input value={newFolderForMove} onChange={e => setNewFolderForMove(e.target.value)} placeholder="Or new folder name - Eg: Travel" className="w-full border rounded-xl px-3 py-3 text-sm" />
            <button onClick={() => doSingleMove(menuSong.id)} className="w-full bg-purple-600 text-white py-3 rounded-xl text-sm font-semibold">Confirm {moveMode === 'move' ? 'Move' : 'Add Copy'}</button>
            <button onClick={() => deleteSong(menuSong.id)} className="w-full bg-red-50 text-red-600 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2"><Trash2 size={15} /> Delete this song</button>
          </div>
        </div>
      )}

      {hasPlayed && currentSong && (
        <div className="fixed bottom-16 left-0 right-0 z-30 flex justify-center px-2">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border overflow-hidden">
            {/* ✅ YouTube Embed - Audio tag illa, src="" warning varadhu, inspect la disable panna mudiyadhu */}
           <div
  className="overflow-hidden transition-all duration-300"
  style={{ height: expandedPlayer ? '200px' : '0px' }}
>
  <YouTube
    key={currentSong.youtube_id}
    videoId={currentSong.youtube_id}
    opts={ytOpts}
    onReady={(e) => { playerRef.current = e.target; if (isPlaying) e.target.playVideo() }}
    onPlay={() => setIsPlaying(true)}
    onPause={() => setIsPlaying(false)}
    onEnd={() => next()}
    onError={(e) => {
      if (e?.data === 101 || e?.data === 150) Swal.fire({ icon: 'info', title: 'Indha song YouTube la embed allow pannala. Vera song try pannu.' })
      else Swal.fire({ icon: 'error', title: 'Video play aagala. Vera song try pannu.' })
      next()
    }}
  />
</div>
            <button onClick={() => setExpandedPlayer(!expandedPlayer)} className="w-full px-3 pt-2 flex items-center gap-3 text-left">
              <img src={currentSong.thumbnail_url} alt="" className="w-12 h-12 rounded-xl object-cover shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate">{currentSong.title}</p>
                <p className="text-xs text-gray-500 truncate">{currentSong.artist} • Tap to {expandedPlayer ? 'collapse' : 'expand'}</p>
              </div>
              <ChevronDown size={16} className={`transition ${expandedPlayer ? 'rotate-180' : ''}`} />
            </button>
            <div className="p-3 pt-2 flex items-center justify-center gap-5">
              <button onClick={() => setIsShuffle(!isShuffle)} className={isShuffle ? 'text-purple-600' : 'text-gray-400'}><Shuffle size={18} /></button>
              <button onClick={prev}><SkipBack size={22} /></button>
              <button onClick={togglePlay} className="w-12 h-12 bg-purple-600 text-white rounded-full flex items-center justify-center shadow-lg active:scale-90 transition">
                {isPlaying ? <Pause size={20} /> : <Play size={20} className="ml-0.5" />}
              </button>
              <button onClick={next}><SkipForward size={22} /></button>
              <button onClick={() => setIsRepeat(!isRepeat)} className={isRepeat ? 'text-purple-600' : 'text-gray-400'}><Repeat size={18} /></button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}