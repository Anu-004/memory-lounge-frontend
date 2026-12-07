import { useState, useEffect, useRef } from 'react'
import Swal from 'sweetalert2'
import { Camera, Trash2, Clock, X, ImagePlus, Video, Square, SwitchCamera } from 'lucide-react'
import api from '../api/api'

export default function Snap() {
  const [snaps, setSnaps] = useState([])
  const [caption, setCaption] = useState('') // OPTIONAL
  const [preview, setPreview] = useState('') // Base64 / blob URL
  const [mediaType, setMediaType] = useState('image') // image | video
  const [showCamera, setShowCamera] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const recorderRef = useRef(null)
  const chunksRef = useRef([])

  const load = async () => {
    const res = await api.get('/snaps')
    setSnaps(res.data)
  }
  useEffect(() => { load() }, [])

  // ---- 1) GALLERY UPLOAD - Photo + Video ----
  const handleUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const isVideo = file.type.startsWith('video/')
    setMediaType(isVideo ? 'video' : 'image')
    if (isVideo) {
      // Video-va compress panna mudiyadhu, direct-a blob URL
      setPreview(URL.createObjectURL(file))
      // Save panna Base64-ku convert - small video ku okay
      const reader = new FileReader()
      reader.onloadend = () => setPreview(reader.result)
      reader.readAsDataURL(file)
      return
    }
    // Image - compress
    const reader = new FileReader()
    reader.onload = (ev) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const MAX = 800
        let { width, height } = img
        if (width > MAX) { height = (height * MAX) / width; width = MAX }
        canvas.width = width; canvas.height = height
        canvas.getContext('2d').drawImage(img, 0, 0, width, height)
        setPreview(canvas.toDataURL('image/jpeg', 0.7))
      }
      img.src = ev.target.result
    }
    reader.readAsDataURL(file)
  }

  // ---- 2) LIVE CAMERA - Open ----
  const openCamera = async () => {
    try {
      setShowCamera(true)
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      streamRef.current = stream
      setTimeout(() => { if (videoRef.current) videoRef.current.srcObject = stream }, 100)
    } catch {
      Swal.fire({ icon: 'error', title: 'Camera permission kudunga!' })
      setShowCamera(false)
    }
  }
  const closeCamera = () => {
    streamRef.current?.getTracks().forEach(t => t.stop())
    setShowCamera(false); setIsRecording(false)
  }

  // ---- 3) LIVE PHOTO CAPTURE ----
  const capturePhoto = () => {
    const video = videoRef.current
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth; canvas.height = video.videoHeight
    canvas.getContext('2d').drawImage(video, 0, 0)
    setPreview(canvas.toDataURL('image/jpeg', 0.8))
    setMediaType('image')
    closeCamera()
  }

  // ---- 4) LIVE VIDEO RECORD ----
  const startRecording = () => {
    chunksRef.current = []
    const rec = new MediaRecorder(streamRef.current, { mimeType: 'video/webm' })
    recorderRef.current = rec
    rec.ondataavailable = e => chunksRef.current.push(e.data)
    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' })
      const reader = new FileReader()
      reader.onloadend = () => setPreview(reader.result)
      reader.readAsDataURL(blob)
      setMediaType('video')
      closeCamera()
    }
    rec.start()
    setIsRecording(true)
  }
  const stopRecording = () => recorderRef.current?.stop()

  const addSnap = async () => {
    // PHOTO / VIDEO MANDATORY, CAPTION OPTIONAL
    if (!preview) {
      Swal.fire({ icon: 'warning', title: 'Photo / Video mandatory!', text: 'Upload pannunga illa Camera la edunga' })
      return
    }
    await api.post('/snaps', { caption: caption.trim() || null, image_url: preview, media_type: mediaType })
    setCaption(''); setPreview(''); setMediaType('image')
    load()
    Swal.fire({ icon: 'success', title: 'Snap added', timer: 1200, showConfirmButton: false })
  }

  const deleteSnap = async (id) => {
    const r = await Swal.fire({ title: 'Delete snap?', icon: 'warning', showCancelButton: true, confirmButtonColor: '#7C3AED', confirmButtonText: 'Yes, delete' })
    if (!r.isConfirmed) return
    await api.delete(`/snaps/${id}`)
    load()
  }

  return (
    <div className="pb-4">
      <div className="bg-white shadow-sm px-4 py-3 flex items-center gap-2">
        <Camera size={20} className="text-purple-600" />
        <h4 className="text-lg font-bold">Snap <span className="text-xs font-normal text-gray-400">- 24 hrs only</span></h4>
      </div>

      <div className="px-4 pt-4 space-y-3">
        <div className="bg-white rounded-2xl p-3 shadow-sm space-y-3">
          {/* Preview */}
          {preview ? (
            <div className="relative">
              {mediaType === 'video'
                ? <video src={preview} controls className="w-full h-52 object-cover rounded-xl" />
                : <img src={preview} alt="" className="w-full h-52 object-cover rounded-xl" />}
              <button onClick={() => setPreview('')} className="absolute top-2 right-2 w-7 h-7 bg-white rounded-full shadow flex items-center justify-center"><X size={14} /></button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {/* Upload - Photo + Video */}
              <label className="cursor-pointer flex flex-col items-center gap-1 border-2 border-dashed border-purple-200 rounded-xl py-4 text-purple-600">
                <ImagePlus size={22} /><span className="text-xs font-medium">Upload Photo / Video</span>
                <input type="file" accept="image/*,video/*" onChange={handleUpload} className="hidden" />
              </label>
              {/* Live Camera */}
              <button onClick={openCamera} className="flex flex-col items-center gap-1 border-2 border-dashed border-purple-200 rounded-xl py-4 text-purple-600">
                <Camera size={22} /><span className="text-xs font-medium">Live Camera</span>
              </button>
            </div>
          )}

          {/* Live Camera View */}
          {showCamera && (
            <div className="relative rounded-xl overflow-hidden bg-black">
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-56 object-cover" />
              <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-3">
                <button onClick={capturePhoto} className="w-12 h-12 bg-white rounded-full flex items-center justify-center"><Camera size={20} /></button>
                {!isRecording
                  ? <button onClick={startRecording} className="h-12 px-4 bg-red-500 text-white rounded-full text-xs font-semibold flex items-center gap-1"><Video size={16} /> Record</button>
                  : <button onClick={stopRecording} className="h-12 px-4 bg-red-600 text-white rounded-full text-xs font-semibold flex items-center gap-1"><Square size={14} /> Stop</button>}
                <button onClick={closeCamera} className="w-12 h-12 bg-white/90 rounded-full flex items-center justify-center"><X size={18} /></button>
              </div>
            </div>
          )}

          {/* Caption - OPTIONAL */}
          <input value={caption} onChange={e => setCaption(e.target.value)} placeholder="Caption (optional)..." className="w-full border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-purple-500" />
          <button onClick={addSnap} className="w-full bg-purple-600 text-white py-2.5 rounded-xl font-semibold text-sm">Post Snap</button>
          <p className="text-[11px] text-gray-400 text-center">Photo / Video mandatory • Caption optional</p>
        </div>

        {snaps.length === 0 && <p className="text-center text-gray-500 text-sm mt-8">No snaps yet.</p>}

        <div className="grid grid-cols-2 gap-3">
          {snaps.map(s => (
            <div key={s.id} className="bg-white rounded-2xl overflow-hidden shadow-sm relative">
              {s.media_type === 'video'
                ? <video src={s.image_url} controls className="w-full h-44 object-cover" />
                : <img src={s.image_url} alt="" className="w-full h-44 object-cover" />}
              {s.caption && <p className="p-2 text-[13px] font-medium line-clamp-2">{s.caption}</p>}
              <button onClick={() => deleteSnap(s.id)} className="absolute top-2 right-2 w-7 h-7 bg-white/90 rounded-full flex items-center justify-center"><Trash2 size={14} className="text-red-500" /></button>
              <p className="px-2 pb-2 text-[11px] text-gray-400 flex items-center gap-1"><Clock size={11} /> Expires in 24h</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}