import { useEffect, useMemo, useRef, useState } from 'react'
import { OUSTAZ } from './data/oustaz'
import type { DarsAvecOustaz, Oustaz } from './types'
import { usePersistentState } from './hooks/usePersistentState'
import { formatDate, formatTemps, initiales } from './lib/format'
import { Player } from './components/Player'
import {
  IconBack,
  IconMic,
  IconMoon,
  IconPlay,
  IconSearch,
  IconStar,
  IconStarFill,
  IconSun,
} from './components/icons'

type Positions = Record<string, { s: number; d: number }>
type Onglet = 'oustaz' | 'favoris'

/** Détecte le contenu de démonstration (audios de test) pour le bandeau d'aide. */
function estDemo(data: Oustaz[]): boolean {
  return data.some((o) => o.dars.some((d) => d.audioUrl.includes('soundhelix.com')))
}

/**
 * Charge le contenu depuis /dars.json (généré par le pont Telegram) s'il existe,
 * sinon utilise les données de démonstration de src/data/oustaz.ts.
 */
function useContenu(): { data: Oustaz[]; pret: boolean } {
  const [data, setData] = useState<Oustaz[]>(OUSTAZ)
  const [pret, setPret] = useState(false)
  useEffect(() => {
    let annule = false
    fetch(`${import.meta.env.BASE_URL}dars.json`, { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('absent'))))
      .then((json: unknown) => {
        if (annule) return
        if (Array.isArray(json) && json.length > 0) setData(json as Oustaz[])
      })
      .catch(() => {
        /* pas de dars.json → on garde les données de démo */
      })
      .finally(() => !annule && setPret(true))
    return () => {
      annule = true
    }
  }, [])
  return { data, pret }
}

export default function App() {
  const { data: OUSTAZ_DATA } = useContenu()
  const [theme, setTheme] = usePersistentState<'clair' | 'sombre' | null>('dars:theme', null)
  const [favoris, setFavoris] = usePersistentState<string[]>('dars:favoris', [])
  const [positions, setPositions] = usePersistentState<Positions>('dars:positions', {})
  const [recherche, setRecherche] = useState('')
  const [onglet, setOnglet] = useState<Onglet>('oustaz')
  const [oustazOuvert, setOustazOuvert] = useState<string | null>(null)
  const [fileAttente, setFileAttente] = useState<DarsAvecOustaz[]>([])
  const [indexCourant, setIndexCourant] = useState(-1)

  const dernierEcritPosition = useRef(0)

  // Applique le thème choisi (sinon on suit le système).
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'clair') root.setAttribute('data-theme', 'light')
    else if (theme === 'sombre') root.setAttribute('data-theme', 'dark')
    else root.removeAttribute('data-theme')
  }, [theme])

  const tousLesDars: DarsAvecOustaz[] = useMemo(
    () =>
      OUSTAZ_DATA.flatMap((o) =>
        o.dars.map((d) => ({ ...d, oustazId: o.id, oustazNom: o.nom })),
      ),
    [OUSTAZ_DATA],
  )

  const q = recherche.trim().toLowerCase()

  const oustazFiltres: Oustaz[] = useMemo(() => {
    if (!q) return OUSTAZ_DATA
    return OUSTAZ_DATA.filter(
      (o) =>
        o.nom.toLowerCase().includes(q) ||
        o.bio?.toLowerCase().includes(q) ||
        o.dars.some((d) => d.titre.toLowerCase().includes(q) || d.theme?.toLowerCase().includes(q)),
    )
  }, [q, OUSTAZ_DATA])

  const darsFiltres: DarsAvecOustaz[] = useMemo(() => {
    if (!q) return []
    return tousLesDars.filter(
      (d) =>
        d.titre.toLowerCase().includes(q) ||
        d.theme?.toLowerCase().includes(q) ||
        d.oustazNom.toLowerCase().includes(q),
    )
  }, [q, tousLesDars])

  const darsFavoris: DarsAvecOustaz[] = useMemo(
    () => tousLesDars.filter((d) => favoris.includes(d.id)),
    [tousLesDars, favoris],
  )

  const oustazCourant = OUSTAZ_DATA.find((o) => o.id === oustazOuvert) ?? null
  const courant = indexCourant >= 0 ? fileAttente[indexCourant] ?? null : null

  function lire(liste: DarsAvecOustaz[], index: number) {
    setFileAttente(liste)
    setIndexCourant(index)
  }

  function basculerFavori(id: string) {
    setFavoris((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  function majPosition(id: string, s: number, d: number) {
    const maintenant = Date.now()
    if (maintenant - dernierEcritPosition.current < 5000 && s > 1) return
    dernierEcritPosition.current = maintenant
    setPositions((prev) => {
      if (s < 2) {
        if (!prev[id]) return prev
        const copie = { ...prev }
        delete copie[id]
        return copie
      }
      return { ...prev, [id]: { s, d } }
    })
  }

  const listeAffichee = onglet === 'favoris' ? darsFavoris : []

  return (
    <div className="app">
      <header className="entete">
        <div className="entete__interne">
          <button
            className="logo"
            onClick={() => {
              setOustazOuvert(null)
              setRecherche('')
            }}
            aria-label="Accueil"
          >
            <svg viewBox="0 0 64 64" aria-hidden="true">
              <rect width="64" height="64" rx="14" fill="var(--vert-700)" />
              <path d="M40 20a13 13 0 1 0 0 24 15 15 0 1 1 0-24z" fill="var(--or-400)" />
              <circle cx="46" cy="24" r="3.2" fill="var(--or-400)" />
            </svg>
            <span>
              Dars
              <small>Cours audio des oustaz</small>
            </span>
          </button>

          <div className="entete__actions">
            <button
              className="icone-btn"
              onClick={() => setTheme(estSombre(theme) ? 'clair' : 'sombre')}
              aria-label="Changer le thème"
            >
              {estSombre(theme) ? <IconSun /> : <IconMoon />}
            </button>
          </div>
        </div>
      </header>

      <main className="contenu">
        {!oustazCourant && (
          <div className="recherche">
            <IconSearch />
            <input
              type="search"
              placeholder="Rechercher un oustaz, un cours, un thème…"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              aria-label="Rechercher"
            />
          </div>
        )}

        {estDemo(OUSTAZ_DATA) && !oustazCourant && !q && (
          <p className="bandeau-demo" style={{ marginTop: 16 }}>
            <span>ⓘ</span>
            <span>
              <b>Contenu de démonstration.</b> Les audios sont des pistes de test. Remplacez-les par
              vos vrais dars dans le fichier <code>src/data/oustaz.ts</code> (une simple URL par
              cours).
            </span>
          </p>
        )}

        {/* ---- Résultats de recherche ---- */}
        {q && !oustazCourant && (
          <>
            <h2 className="section-titre">Résultats pour « {recherche} »</h2>
            {oustazFiltres.length > 0 && (
              <>
                <div className="section-eyebrow">Oustaz</div>
                <GrilleOustaz oustaz={oustazFiltres} onOuvrir={setOustazOuvert} positions={positions} />
              </>
            )}
            {darsFiltres.length > 0 && (
              <>
                <div className="section-eyebrow" style={{ marginTop: 20 }}>
                  Cours
                </div>
                <ListeDars
                  liste={darsFiltres}
                  courantId={courant?.id}
                  favoris={favoris}
                  positions={positions}
                  onLire={(i) => lire(darsFiltres, i)}
                  onFavori={basculerFavori}
                  montrerOustaz
                />
              </>
            )}
            {oustazFiltres.length === 0 && darsFiltres.length === 0 && (
              <EtatVide message="Aucun résultat. Essayez un autre mot." />
            )}
          </>
        )}

        {/* ---- Accueil : liste des oustaz + favoris ---- */}
        {!q && !oustazCourant && (
          <>
            <div className="onglets" role="tablist">
              <button
                className="onglet"
                data-actif={onglet === 'oustaz'}
                onClick={() => setOnglet('oustaz')}
                role="tab"
                aria-selected={onglet === 'oustaz'}
              >
                Oustaz
              </button>
              <button
                className="onglet"
                data-actif={onglet === 'favoris'}
                onClick={() => setOnglet('favoris')}
                role="tab"
                aria-selected={onglet === 'favoris'}
              >
                Favoris {favoris.length > 0 && `(${favoris.length})`}
              </button>
            </div>

            {onglet === 'oustaz' && (
              <>
                <h2 className="section-titre">Les oustaz</h2>
                <GrilleOustaz oustaz={OUSTAZ_DATA} onOuvrir={setOustazOuvert} positions={positions} />
              </>
            )}

            {onglet === 'favoris' && (
              <>
                <h2 className="section-titre">Mes favoris</h2>
                {listeAffichee.length > 0 ? (
                  <ListeDars
                    liste={listeAffichee}
                    courantId={courant?.id}
                    favoris={favoris}
                    positions={positions}
                    onLire={(i) => lire(listeAffichee, i)}
                    onFavori={basculerFavori}
                    montrerOustaz
                  />
                ) : (
                  <EtatVide message="Aucun favori pour l'instant. Touchez l'étoile sur un cours." />
                )}
              </>
            )}
          </>
        )}

        {/* ---- Vue d'un oustaz ---- */}
        {oustazCourant && (
          <>
            <button className="retour" onClick={() => setOustazOuvert(null)}>
              <IconBack width={18} height={18} /> Retour
            </button>
            <div className="oustaz-hero">
              <Avatar oustaz={oustazCourant} />
              <div>
                <h1>{oustazCourant.nom}</h1>
                {oustazCourant.bio && <p>{oustazCourant.bio}</p>}
              </div>
            </div>
            <div className="section-eyebrow" style={{ marginTop: 12 }}>
              {oustazCourant.dars.length} cours
            </div>
            <ListeDars
              liste={oustazCourant.dars.map((d) => ({
                ...d,
                oustazId: oustazCourant.id,
                oustazNom: oustazCourant.nom,
              }))}
              courantId={courant?.id}
              favoris={favoris}
              positions={positions}
              onLire={(i) =>
                lire(
                  oustazCourant.dars.map((d) => ({
                    ...d,
                    oustazId: oustazCourant.id,
                    oustazNom: oustazCourant.nom,
                  })),
                  i,
                )
              }
              onFavori={basculerFavori}
            />
          </>
        )}
      </main>

      <Player
        courant={courant}
        positionInitiale={courant ? positions[courant.id]?.s : undefined}
        aPrecedent={indexCourant > 0}
        aSuivant={indexCourant >= 0 && indexCourant < fileAttente.length - 1}
        onPrecedent={() => setIndexCourant((i) => Math.max(0, i - 1))}
        onSuivant={() => setIndexCourant((i) => Math.min(fileAttente.length - 1, i + 1))}
        onFinPiste={() =>
          setIndexCourant((i) => (i < fileAttente.length - 1 ? i + 1 : i))
        }
        onPositionMaj={majPosition}
      />
    </div>
  )
}

function estSombre(theme: 'clair' | 'sombre' | null): boolean {
  if (theme === 'sombre') return true
  if (theme === 'clair') return false
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
}

function Avatar({ oustaz }: { oustaz: Oustaz }) {
  if (oustaz.photoUrl) {
    return <img className="avatar" src={oustaz.photoUrl} alt={oustaz.nom} />
  }
  return <div className="avatar" aria-hidden="true">{initiales(oustaz.nom)}</div>
}

function GrilleOustaz({
  oustaz,
  onOuvrir,
  positions,
}: {
  oustaz: Oustaz[]
  onOuvrir: (id: string) => void
  positions: Positions
}) {
  return (
    <div className="grille-oustaz">
      {oustaz.map((o) => {
        const nbReprise = o.dars.filter((d) => positions[d.id]).length
        return (
          <button key={o.id} className="carte-oustaz" onClick={() => onOuvrir(o.id)}>
            <Avatar oustaz={o} />
            <div className="carte-oustaz__nom">{o.nom}</div>
            <div className="carte-oustaz__meta">
              {o.dars.length} cours{nbReprise > 0 ? ` · ${nbReprise} en cours` : ''}
            </div>
          </button>
        )
      })}
    </div>
  )
}

function ListeDars({
  liste,
  courantId,
  favoris,
  positions,
  onLire,
  onFavori,
  montrerOustaz,
}: {
  liste: DarsAvecOustaz[]
  courantId?: string
  favoris: string[]
  positions: Positions
  onLire: (index: number) => void
  onFavori: (id: string) => void
  montrerOustaz?: boolean
}) {
  return (
    <div className="liste-dars">
      {liste.map((d, i) => {
        const pos = positions[d.id]
        const pct = pos && pos.d ? Math.min(100, (pos.s / pos.d) * 100) : 0
        return (
          <div key={d.id} className="ligne-dars" data-actif={courantId === d.id}>
            <button className="ligne-dars__play" onClick={() => onLire(i)} aria-label={`Lire ${d.titre}`}>
              <IconPlay width={20} height={20} />
            </button>
            <button className="ligne-dars__corps" onClick={() => onLire(i)}>
              <div className="ligne-dars__titre">{d.titre}</div>
              <div className="ligne-dars__meta">
                {montrerOustaz && <span>{d.oustazNom}</span>}
                {d.theme && <span className="puce">{d.theme}</span>}
                {d.date && <span>{formatDate(d.date)}</span>}
                {pos && <span>Reprendre à {formatTemps(pos.s)}</span>}
              </div>
              {pct > 0 && (
                <div className="barre-reprise" aria-hidden="true">
                  <span style={{ width: `${pct}%` }} />
                </div>
              )}
            </button>
            <button
              className="ligne-dars__fav"
              data-fav={favoris.includes(d.id)}
              onClick={() => onFavori(d.id)}
              aria-label={favoris.includes(d.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}
              aria-pressed={favoris.includes(d.id)}
            >
              {favoris.includes(d.id) ? <IconStarFill width={20} height={20} /> : <IconStar width={20} height={20} />}
            </button>
          </div>
        )
      })}
    </div>
  )
}

function EtatVide({ message }: { message: string }) {
  return (
    <div className="vide">
      <IconMic />
      <p>{message}</p>
    </div>
  )
}
