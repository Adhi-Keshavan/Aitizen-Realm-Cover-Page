import { useEffect, useState } from 'react'
import './LoadingScreen.css'

const duration = 1800
const stages = ['Mapping the world', 'Synchronizing citizens', 'Opening the realm']

export default function LoadingScreen({ onEnter }) {
  const [progress, setProgress] = useState(() => (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 0
  ))
  const [signalAligned, setSignalAligned] = useState(false)

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = event => {
      if (event.key === 'Escape') onEnter()
    }
    window.addEventListener('keydown', handleKeyDown)

    let frame
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!reduceMotion) {
      const startedAt = performance.now()
      const update = now => {
        const nextProgress = Math.min(100, ((now - startedAt) / duration) * 100)
        setProgress(nextProgress)
        if (nextProgress < 100) frame = requestAnimationFrame(update)
      }
      frame = requestAnimationFrame(update)
    }

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [onEnter])

  const activeStage = Math.min(stages.length - 1, Math.floor(progress / (100 / stages.length)))

  return (
    <section className="realm-loader" role="dialog" aria-modal="true" aria-labelledby="realm-loader-title">
      <div className="realm-loader__topline">
        <span className="realm-loader__wordmark">AITIZEN <i>REALM</i></span>
        <span className="realm-loader__edition">A LIVING CIVILIZATION</span>
      </div>

      <div className="realm-loader__content">
        <div className="realm-loader__visual">
          <button
            className={`realm-loader__signal${signalAligned ? ' realm-loader__signal--aligned' : ''}`}
            onClick={() => setSignalAligned(!signalAligned)}
            aria-label={signalAligned ? 'Signal aligned. Click to recalibrate.' : 'Calibrate the realm signal'}
            aria-pressed={signalAligned}
          >
            <span className="realm-loader__orbit realm-loader__orbit--outer" />
            <span className="realm-loader__orbit realm-loader__orbit--inner" />
            <span className="realm-loader__core" />
            <span className="realm-loader__signal-label">{signalAligned ? 'SIGNAL LOCKED' : 'TAP TO CALIBRATE'}</span>
          </button>
        </div>

        <div className="realm-loader__intro">
          <p className="realm-loader__eyebrow">A WORLD THAT THINKS FOR ITSELF</p>
          <h1 id="realm-loader-title">The realm<br />is taking shape.</h1>
          <p className="realm-loader__description">A civilization that lives, learns and evolves. Step inside and witness it unfold.</p>

          <div className="realm-loader__status">
            <div className="realm-loader__status-heading">
              <span>{progress === 100 ? 'REALM INITIALIZED' : 'INITIALIZING THE REALM'}</span>
              <span>{Math.floor(progress).toString().padStart(2, '0')}%</span>
            </div>
            <div className="realm-loader__track" role="progressbar" aria-label="Realm initialization" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.floor(progress)}>
              <span style={{ transform: `scaleX(${progress / 100})` }} />
            </div>
            <ol className="realm-loader__stages">
              {stages.map((stage, index) => (
                <li key={stage} className={index < activeStage ? 'is-complete' : index === activeStage ? 'is-active' : ''}>
                  <span>{index < activeStage ? '✓' : `0${index + 1}`}</span>{stage}
                </li>
              ))}
            </ol>
          </div>

          <div className="realm-loader__actions">
            <button className="realm-loader__enter" onClick={onEnter} disabled={progress < 100}>
              {progress === 100 ? 'Enter the realm' : 'Preparing the realm'}
              <span aria-hidden="true">→</span>
            </button>
            {progress < 100 && <button className="realm-loader__skip" onClick={onEnter}>Skip introduction</button>}
          </div>
        </div>
      </div>

      <div className="realm-loader__footer">
        <span>AN EXPERIMENT IN AUTONOMOUS CIVILIZATION</span>
        <span>EST. <b>001</b></span>
      </div>
    </section>
  )
}
