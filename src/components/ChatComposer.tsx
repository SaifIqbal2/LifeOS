import { useEffect, useRef, useState } from 'react'
import { Mic, Send, Square, X } from 'lucide-react'

export function ChatComposer({ onSend, onSendVoice, disabled = false, sending = false }: {
  onSend: (message: string) => boolean | Promise<boolean>
  onSendVoice: (voice: File) => boolean | Promise<boolean>
  disabled?: boolean
  sending?: boolean
}) {
  const [text, setText] = useState('')
  const [recording, setRecording] = useState(false)
  const [voiceNote, setVoiceNote] = useState<{ file: File; url: string } | null>(null)
  const [recordingError, setRecordingError] = useState('')
  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<BlobPart[]>([])

  useEffect(() => () => {
    if (voiceNote) URL.revokeObjectURL(voiceNote.url)
  }, [voiceNote])

  useEffect(() => () => {
    const recorder = recorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      recorder.ondataavailable = null
      recorder.onstop = null
      recorder.stop()
    }
    streamRef.current?.getTracks().forEach(track => track.stop())
  }, [])

  const startRecording = async () => {
    setRecordingError('')
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setRecordingError('Voice recording is not supported by this browser.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      chunksRef.current = []
      const mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4']
        .find(type => MediaRecorder.isTypeSupported(type))
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream)
      recorderRef.current = recorder
      recorder.ondataavailable = event => {
        if (event.data.size > 0) chunksRef.current.push(event.data)
      }
      recorder.onerror = () => {
        setRecordingError('Voice recording failed. Please try again.')
        stream.getTracks().forEach(track => track.stop())
        streamRef.current = null
        setRecording(false)
      }
      recorder.onstop = () => {
        const type = recorder.mimeType || 'audio/webm'
        if (chunksRef.current.length > 0) {
          const extension = type.includes('mp4') ? 'm4a' : 'webm'
          const file = new File(chunksRef.current, `voice-note-${Date.now()}.${extension}`, { type })
          setVoiceNote({ file, url: URL.createObjectURL(file) })
        } else {
          setRecordingError('No audio was recorded. Please try again.')
        }
        stream.getTracks().forEach(track => track.stop())
        streamRef.current = null
        setRecording(false)
      }
      recorder.start(250)
      setRecording(true)
    } catch (error) {
      streamRef.current?.getTracks().forEach(track => track.stop())
      streamRef.current = null
      setRecordingError(error instanceof Error ? error.message : String(error))
    }
  }

  const stopRecording = () => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
  }

  const submit = async () => {
    if (disabled || sending || recording) return
    if (voiceNote) {
      if (await onSendVoice(voiceNote.file)) setVoiceNote(null)
      return
    }
    if (!text.trim()) return
    if (await onSend(text.trim())) setText('')
  }

  return (
    <div className="border-t border-zinc-800 p-3">
      {recordingError && <p role="alert" className="mb-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-300">{recordingError}</p>}
      {recording && <p className="mb-2 text-xs text-red-300">Recording… Click the microphone to stop.</p>}
      {voiceNote && <div className="mb-2 flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 p-2"><audio controls src={voiceNote.url} className="h-9 min-w-0 flex-1"/><button type="button" onClick={() => setVoiceNote(null)} disabled={sending} aria-label="Discard voice recording" className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-zinc-400 hover:bg-zinc-800"><X size={15}/></button></div>}
      <div className="flex items-end gap-2 rounded-xl border border-zinc-800 bg-zinc-950 p-2 focus-within:border-violet-500/50">
        <button type="button" title={recording ? 'Stop recording' : 'Record voice note'} aria-label={recording ? 'Stop recording' : 'Record voice note'} onClick={() => recording ? stopRecording() : void startRecording()} disabled={disabled || sending || Boolean(voiceNote)} className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg disabled:opacity-40 ${recording ? 'bg-red-500/15 text-red-400' : 'text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200'}`}>{recording ? <Square size={15}/> : <Mic size={16}/>}</button>
        <textarea value={text} onChange={event => setText(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void submit() } }} rows={1} disabled={disabled || sending || recording || Boolean(voiceNote)} placeholder={voiceNote ? 'Voice note ready to send' : 'Write a reply…'} className="max-h-28 flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none placeholder:text-zinc-600 disabled:opacity-50"/>
        <button type="button" onClick={() => void submit()} disabled={disabled || sending || recording || (!text.trim() && !voiceNote)} aria-label={voiceNote ? 'Send voice note' : 'Send message'} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-violet-600 text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"><Send size={15}/></button>
      </div>
    </div>
  )
}
