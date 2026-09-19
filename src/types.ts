export interface Dars {
  /** Identifiant unique et stable du cours (ne pas réutiliser). */
  id: string
  /** Titre du cours. */
  titre: string
  /** URL directe du fichier audio (mp3, m4a…) hébergé où vous voulez. */
  audioUrl: string
  /** Thème / matière (ex: "Fiqh", "Tafsir", "Sira"). Optionnel. */
  theme?: string
  /** Durée en secondes, si connue (sinon calculée au chargement de l'audio). */
  dureeSecondes?: number
  /** Date du cours au format ISO (ex: "2024-03-12"). Optionnel. */
  date?: string
  /** Courte description. Optionnel. */
  description?: string
}

export interface Oustaz {
  /** Identifiant unique et stable de l'oustaz. */
  id: string
  /** Nom affiché. */
  nom: string
  /** URL d'une photo (optionnel) — sinon des initiales sont affichées. */
  photoUrl?: string
  /** Courte biographie / spécialité. Optionnel. */
  bio?: string
  /** Liste des cours (dars) de cet oustaz. */
  dars: Dars[]
}

/** Un cours accompagné de son oustaz — pratique pour la lecture. */
export interface DarsAvecOustaz extends Dars {
  oustazId: string
  oustazNom: string
}
