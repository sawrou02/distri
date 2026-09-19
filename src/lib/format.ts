/** Formate une durée en secondes vers "m:ss" ou "h:mm:ss". */
export function formatTemps(secondes: number): string {
  if (!Number.isFinite(secondes) || secondes < 0) return '0:00'
  const s = Math.floor(secondes % 60)
  const m = Math.floor((secondes / 60) % 60)
  const h = Math.floor(secondes / 3600)
  const ss = String(s).padStart(2, '0')
  if (h > 0) {
    const mm = String(m).padStart(2, '0')
    return `${h}:${mm}:${ss}`
  }
  return `${m}:${ss}`
}

/** Initiales à partir d'un nom (ex: "Oustaz Ali Ndiaye" -> "AN"). */
export function initiales(nom: string): string {
  const mots = nom
    .replace(/oustaz/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  const lettres = mots.slice(0, 2).map((m) => m[0]?.toUpperCase() ?? '')
  return lettres.join('') || nom.slice(0, 2).toUpperCase()
}

/** Formate une date ISO vers un format lisible en français. */
export function formatDate(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
}
