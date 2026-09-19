import type { Oustaz } from '../types'

/**
 * ────────────────────────────────────────────────────────────────────────
 *  VOS DONNÉES — c'est ICI que vous ajoutez vos oustaz et leurs cours (dars).
 * ────────────────────────────────────────────────────────────────────────
 *
 *  Chaque cours a simplement une `audioUrl` : un lien direct vers un fichier
 *  audio (.mp3, .m4a, .ogg…). Peu importe où le fichier est hébergé :
 *
 *    • archive.org         → gratuit, illimité, contenu public
 *    • Cloudflare R2       → pas de frais de bande passante, idéal si ça grandit
 *    • Supabase Storage    → simple, tout-en-un
 *    • votre propre serveur
 *
 *  Pour ajouter un cours : copiez un bloc, changez `id`, `titre`, `audioUrl`.
 *  Les `id` doivent être uniques et ne jamais changer (ils servent aux favoris
 *  et à la reprise de lecture).
 *
 *  ⚠️ Les audios ci-dessous sont des PISTES DE DÉMONSTRATION (musique libre de
 *     droits) juste pour que le lecteur fonctionne. Remplacez-les par vos dars.
 */

export const OUSTAZ: Oustaz[] = [
  {
    id: 'oustaz-1',
    nom: 'Oustaz Exemple 1',
    bio: 'Cours de Fiqh et de jurisprudence — remplacez par la vraie biographie.',
    dars: [
      {
        id: 'd1-1',
        titre: 'Introduction au Fiqh',
        theme: 'Fiqh',
        date: '2024-01-10',
        description: 'Premier cours — les fondements. (audio de démonstration)',
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
      },
      {
        id: 'd1-2',
        titre: 'Les piliers de la prière',
        theme: 'Fiqh',
        date: '2024-01-17',
        description: 'Deuxième cours de la série. (audio de démonstration)',
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
      },
      {
        id: 'd1-3',
        titre: 'La purification (Tahara)',
        theme: 'Fiqh',
        date: '2024-01-24',
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
      },
    ],
  },
  {
    id: 'oustaz-2',
    nom: 'Oustaz Exemple 2',
    bio: 'Tafsir du Saint Coran — remplacez par la vraie biographie.',
    dars: [
      {
        id: 'd2-1',
        titre: 'Tafsir de Sourate Al-Fatiha',
        theme: 'Tafsir',
        date: '2024-02-05',
        description: 'Explication verset par verset. (audio de démonstration)',
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
      },
      {
        id: 'd2-2',
        titre: 'Tafsir de Sourate Al-Baqara (1)',
        theme: 'Tafsir',
        date: '2024-02-12',
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
      },
    ],
  },
  {
    id: 'oustaz-3',
    nom: 'Oustaz Exemple 3',
    bio: 'Sira du Prophète (ﷺ) — remplacez par la vraie biographie.',
    dars: [
      {
        id: 'd3-1',
        titre: 'La naissance du Prophète (ﷺ)',
        theme: 'Sira',
        date: '2024-03-01',
        description: 'La série sur la biographie prophétique. (audio de démonstration)',
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
      },
      {
        id: 'd3-2',
        titre: 'La révélation',
        theme: 'Sira',
        date: '2024-03-08',
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3',
      },
      {
        id: 'd3-3',
        titre: "L'appel à La Mecque",
        theme: 'Sira',
        date: '2024-03-15',
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
      },
    ],
  },
]
