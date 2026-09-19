import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * État persistant dans localStorage, robuste aux navigations privées / stockage
 * bloqué (chaque accès est protégé par try/catch).
 */
export function usePersistentState<T>(cle: string, valeurInitiale: T) {
  const [valeur, setValeur] = useState<T>(() => {
    try {
      const brut = localStorage.getItem(cle)
      return brut != null ? (JSON.parse(brut) as T) : valeurInitiale
    } catch {
      return valeurInitiale
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(cle, JSON.stringify(valeur))
    } catch {
      /* stockage indisponible — on ignore */
    }
  }, [cle, valeur])

  return [valeur, setValeur] as const
}

/**
 * Écriture "throttlée" dans localStorage — utile pour sauvegarder la position
 * de lecture sans écrire à chaque seconde.
 */
export function useThrottledWriter(delaiMs = 4000) {
  const dernier = useRef(0)
  return useCallback(
    (cle: string, valeur: unknown, forcer = false) => {
      const maintenant = Date.now()
      if (!forcer && maintenant - dernier.current < delaiMs) return
      dernier.current = maintenant
      try {
        localStorage.setItem(cle, JSON.stringify(valeur))
      } catch {
        /* ignore */
      }
    },
    [delaiMs],
  )
}
