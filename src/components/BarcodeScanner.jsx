import { useEffect, useRef, useState } from 'react'
import { BrowserMultiFormatReader } from '@zxing/browser'
import { NotFoundException } from '@zxing/library'
import styles from './BarcodeScanner.module.css'

export default function BarcodeScanner({ onDetected, onClose }) {
  const videoRef = useRef(null)
  const controlsRef = useRef(null)
  const fileInputRef = useRef(null)
  const [error, setError] = useState(null)
  const [scanning, setScanning] = useState(true)
  const [imageDecoding, setImageDecoding] = useState(false)

  useEffect(() => {
    const reader = new BrowserMultiFormatReader()

    reader.decodeFromVideoDevice(undefined, videoRef.current, (result, err, controls) => {
      controlsRef.current = controls
      if (result) {
        setScanning(false)
        controls.stop()
        onDetected(result.getText())
      }
      if (err && !(err instanceof NotFoundException)) {
        setError('Camera kon niet worden gestart. Geef camera-toegang in je browserinstellingen.')
        controls?.stop()
      }
    }).catch(err => {
      setError('Geen toegang tot camera: ' + (err.message ?? err))
    })

    return () => {
      controlsRef.current?.stop()
    }
  }, [])

  async function handleImageFile(e) {
    const file = e.target.files?.[0]
    if (!file) return

    setImageDecoding(true)
    const objectUrl = URL.createObjectURL(file)
    try {
      const reader = new BrowserMultiFormatReader()
      const result = await reader.decodeFromImageUrl(objectUrl)
      controlsRef.current?.stop()
      onDetected(result.getText())
    } catch {
      alert('Geen barcode gevonden in deze afbeelding. Probeer een scherpere foto.')
    } finally {
      URL.revokeObjectURL(objectUrl)
      setImageDecoding(false)
      // Reset so same file can be picked again
      e.target.value = ''
    }
  }

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <span>Scan barcode</span>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        {error ? (
          <div className={styles.error}>
            <p>{error}</p>
          </div>
        ) : (
          <div className={styles.viewfinder}>
            <video ref={videoRef} className={styles.video} autoPlay muted playsInline />
            <div className={styles.frame} />
            {scanning && <p className={styles.hint}>Richt op de barcode van het product</p>}
          </div>
        )}

        <div className={styles.footer}>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className={styles.fileInput}
            onChange={handleImageFile}
          />
          <button
            className={styles.photoBtn}
            onClick={() => fileInputRef.current?.click()}
            disabled={imageDecoding}
          >
            {imageDecoding ? 'Barcode zoeken…' : '🖼️ Kies foto uit album'}
          </button>
        </div>
      </div>
    </div>
  )
}
