import { useEffect, useRef, useState } from 'react'
import type { DarsAvecOustaz } from '../types'
import { formatTemps } from '../lib/format'
import { IconNext, IconPause, IconPlay, IconPrev } from './icons'

const VITESSES = [1, 1.25, 1.5, 1.75, 2, 0.75]

interface Props {
  courant: DarsAvecOustaz | null
  onFinPiste: () => void
  onPrecedent: () => void
  onSuivant: () => void
  aPrecedent: boolean
  aSuivant: boolean
  /** Positions de reprise (id -> secondes), remontées pour l'affichage ailleurs. */
  onPositionMaj: (id: string, secondes: number, duree: number) => void
  positionInitiale?: number
}

export function Player({
  courant,
  onFinPiste,
  onPrecedent,
  onSuivant,
  aPrecedent,
  aSuivant,
  onPositionMaj,
  positionInitiale,
}: Props) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [enLecture, setEnLecture] = useState(false)
  const [position, setPosition] = useState(0)
  const [duree, setDuree] = useState(0)
  const [vitesse, setVitesse] = useState(1)
  const [erreur, setErreur] = useState<string | null>(null)

  // Chargement d'une nouvelle piste.
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !courant) return
    setErreur(null)
    setPosition(0)
    setDuree(courant.dureeSecondes ?? 0)
    audio.src = courant.audioUrl
    audio.load()
    if (positionInitiale && positionInitiale > 2) {
      const appliquer = () => {
        audio.currentTime = positionInitiale
        audio.removeEventListener('loadedmetadata', appliquer)
      }
      audio.addEventListener('loadedmetadata', appliquer)
    }
    audio.playbackRate = vitesse
    audio.play().then(
      () => setEnLecture(true),
      () => setEnLecture(false),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courant?.id])

  useEffect(() => {
    const audio = audioRef.current
    if (audio) audio.playbackRate = vitesse
  }, [vitesse])

  function basculer() {
    const audio = audioRef.current
    if (!audio || !courant) return
    if (audio.paused) {
      audio.play().then(
        () => setEnLecture(true),
        () => setErreur("Lecture impossible — vérifiez l'URL de l'audio."),
      )
    } else {
      audio.pause()
      setEnLecture(false)
    }
  }

  function chercher(sec: number) {
    const audio = audioRef.current
    if (!audio) return
    audio.currentTime = Math.max(0, Math.min(sec, audio.duration || sec))
    setPosition(audio.currentTime)
  }

  function sauter(delta: number) {
    const audio = audioRef.current
    if (!audio) return
    chercher(audio.currentTime + delta)
  }

  function cyclerVitesse() {
    const idx = VITESSES.indexOf(vitesse)
    setVitesse(VITESSES[(idx + 1) % VITESSES.length])
  }

  if (!courant) {
    return (
      <div className="lecteur lecteur--vide" role="region" aria-label="Lecteur audio">
        Choisissez un cours pour lancer l'écoute.
      </div>
    )
  }

  return (
    <div className="lecteur" role="region" aria-label="Lecteur audio">
      <audio
        ref={audioRef}
        preload="metadata"
        onTimeUpdate={(e) => {
          const a = e.currentTarget
          setPosition(a.currentTime)
          if (courant) onPositionMaj(courant.id, a.currentTime, a.duration || duree)
        }}
        onLoadedMetadata={(e) => setDuree(e.currentTarget.duration || 0)}
        onPlay={() => setEnLecture(true)}
        onPause={() => setEnLecture(false)}
        onEnded={() => {
          setEnLecture(false)
          if (courant) onPositionMaj(courant.id, 0, duree)
          onFinPiste()
        }}
        onError={() => setErreur("Impossible de charger cet audio — vérifiez l'URL / l'hébergement.")}
      />

      <div className="lecteur__interne">
        <div className="lecteur__infos">
          <div className="lecteur__titre">{courant.titre}</div>
          <div className="lecteur__sous">{courant.oustazNom}</div>
        </div>

        <div className="lecteur__commandes">
          <button className="cmd" onClick={onPrecedent} disabled={!aPrecedent} aria-label="Cours précédent">
            <IconPrev />
          </button>
          <button className="cmd" onClick={() => sauter(-15)} aria-label="Reculer de 15 secondes">
            <IconPrev width={18} height={18} />
            <span className="cmd__saut">15</span>
          </button>
          <button
            className="cmd cmd--play"
            onClick={basculer}
            aria-label={enLecture ? 'Pause' : 'Lecture'}
          >
            {enLecture ? <IconPause /> : <IconPlay />}
          </button>
          <button className="cmd" onClick={() => sauter(30)} aria-label="Avancer de 30 secondes">
            <IconNext width={18} height={18} />
            <span className="cmd__saut">30</span>
          </button>
          <button className="cmd" onClick={onSuivant} disabled={!aSuivant} aria-label="Cours suivant">
            <IconNext />
          </button>
          <button className="vitesse" onClick={cyclerVitesse} aria-label="Vitesse de lecture">
            ×{vitesse}
          </button>
        </div>

        <div className="lecteur__progression">
          <span>{formatTemps(position)}</span>
          <input
            type="range"
            min={0}
            max={duree || 0}
            step={1}
            value={position}
            onChange={(e) => chercher(Number(e.target.value))}
            aria-label="Position dans le cours"
          />
          <span>{formatTemps(duree)}</span>
        </div>

        {erreur && <div className="lecteur__erreur">{erreur}</div>}
      </div>
    </div>
  )
}
