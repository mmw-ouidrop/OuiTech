// Compression vidéo côté appareil (avant envoi) : relecture dans <video>, recopie sur un canvas
// ≈720p et ré-encodage MediaRecorder (~1,2 Mbit/s). Temps réel : l'écran doit rester allumé.
// Renvoie le fichier d'origine si la compression est impossible ou ne réduit pas la taille.
export const TARGET_HEIGHT = 720
export const VIDEO_BITRATE = 1_200_000
export const AUDIO_BITRATE = 96_000

export function pickRecorderMime(isSupported = (t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t)) {
  const list = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
  return list.find((t) => { try { return isSupported(t) } catch { return false } }) || ''
}

export const canCompressVideo = () =>
  typeof document !== 'undefined' && typeof MediaRecorder !== 'undefined' && !!pickRecorderMime() &&
  typeof HTMLCanvasElement !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function'

export function targetSize(w, h, maxH = TARGET_HEIGHT) {
  if (!w || !h) return { w: 0, h: 0 }
  const k = h > maxH ? maxH / h : 1
  const even = (n) => Math.max(2, Math.round((n * k) / 2) * 2)
  return { w: even(w), h: even(h) }
}

// → Blob (mp4 ou webm). onProgress(0..1). Rejette si le navigateur ne sait pas lire/encoder.
export function compressVideo(file, { onProgress = () => {}, signal } = {}) {
  return new Promise((resolve, reject) => {
    const mime = pickRecorderMime()
    if (!canCompressVideo()) return reject(new Error('COMPRESSION_UNSUPPORTED'))
    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    video.muted = false; video.playsInline = true; video.preload = 'auto'; video.src = url
    let rec, ctx, raf, done = false
    const chunks = []
    const cleanup = () => { cancelAnimationFrame(raf); URL.revokeObjectURL(url); try { video.pause() } catch { /* */ } }
    const finish = (err, blob) => { if (done) return; done = true; cleanup(); err ? reject(err) : resolve(blob) }
    if (signal) signal.addEventListener('abort', () => { try { rec && rec.stop() } catch { /* */ } finish(new Error('ABORTED')) })
    video.onerror = () => finish(new Error('COMPRESSION_UNSUPPORTED'))
    video.onloadedmetadata = async () => {
      try {
        const { w, h } = targetSize(video.videoWidth, video.videoHeight)
        const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h
        ctx = canvas.getContext('2d')
        const stream = canvas.captureStream(30)
        try {
          const AC = window.AudioContext || window.webkitAudioContext
          if (AC) {
            const ac = new AC(); const src = ac.createMediaElementSource(video); const dest = ac.createMediaStreamDestination()
            src.connect(dest); dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t))
          }
        } catch { /* vidéo sans son : tant pis */ }
        rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: VIDEO_BITRATE, audioBitsPerSecond: AUDIO_BITRATE })
        rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data) }
        rec.onerror = () => finish(new Error('COMPRESSION_UNSUPPORTED'))
        rec.onstop = () => finish(null, new Blob(chunks, { type: mime.split(';')[0] }))
        const draw = () => {
          ctx.drawImage(video, 0, 0, w, h)
          if (video.duration) onProgress(Math.min(1, video.currentTime / video.duration))
          if (!video.ended) raf = requestAnimationFrame(draw)
        }
        video.onended = () => { onProgress(1); try { rec.stop() } catch { /* */ } }
        rec.start(1000)
        await video.play()
        draw()
      } catch (e) { finish(e) }
    }
  })
}
