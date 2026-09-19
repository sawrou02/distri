# Dars — Cours audio des oustaz

Application web pour écouter les **dars** (cours audio) de plusieurs **oustaz**.
Navigation par oustaz, recherche, favoris, reprise de lecture, thème clair/sombre,
lecteur audio complet (lecture, pause, avance/recul, vitesse, cours précédent/suivant).

Construit avec **React + Vite + TypeScript**, sans backend : chaque cours est
simplement une **URL audio**, donc vous hébergez vos fichiers où vous voulez.

---

## 🚀 Démarrer

```bash
npm install
npm run dev      # développement → http://localhost:5173
npm run build    # build de production → dossier dist/
npm run preview  # prévisualiser le build
```

---

## 🎧 Ajouter vos oustaz et vos cours

Tout se passe dans **un seul fichier** : [`src/data/oustaz.ts`](src/data/oustaz.ts).

```ts
export const OUSTAZ: Oustaz[] = [
  {
    id: 'cheikh-diop',              // identifiant unique, ne jamais changer
    nom: 'Oustaz Cheikh Diop',
    bio: 'Spécialiste du Tafsir',
    photoUrl: 'https://…/photo.jpg', // optionnel (sinon : initiales)
    dars: [
      {
        id: 'diop-tafsir-01',        // identifiant unique du cours
        titre: 'Tafsir Sourate Al-Fatiha',
        theme: 'Tafsir',             // optionnel
        date: '2024-03-12',          // optionnel (format AAAA-MM-JJ)
        description: 'Verset par verset', // optionnel
        audioUrl: 'https://…/cours-01.mp3', // ← le lien direct de l'audio
      },
    ],
  },
]
```

> ⚠️ Les `id` servent aux favoris et à la reprise de lecture : ils doivent être
> **uniques** et **stables** (ne les réutilisez pas, ne les modifiez pas).
> Les cours de démonstration livrés utilisent des pistes de test ; remplacez-les.

---

## 📥 Vos audios sont sur Telegram ?

Un dossier [`telegram-sync/`](telegram-sync/) contient un **pont** qui récupère
automatiquement les dars publiés sur vos canaux Telegram, les héberge sur un
stockage (Cloudflare R2) et génère `public/dars.json` que l'app lit :

```
Canal Telegram  ──►  telegram-sync  ──►  R2  ──►  public/dars.json  ──►  App
```

Voir [`telegram-sync/README.md`](telegram-sync/README.md) pour la configuration.
Sans `dars.json`, l'app affiche les données de démonstration de `src/data/oustaz.ts`.

## 🗄️ Où héberger les fichiers audio ?

L'app ne stocke rien : elle lit chaque `audioUrl`. Choisissez selon votre besoin :

| Besoin | Solution recommandée | Pourquoi |
|---|---|---|
| Lancer vite, contenu **public**, budget zéro | **[archive.org](https://archive.org)** | Gratuit, illimité, donne des URLs `.mp3` directes |
| Vraie app qui va **grossir** (beaucoup d'écoutes) | **[Cloudflare R2](https://developers.cloudflare.com/r2/)** | **Pas de frais de bande passante** (crucial pour l'audio) |
| Le plus **simple**, tout-en-un | **[Supabase Storage](https://supabase.com/storage)** | Fichiers + base + comptes intégrés |
| Gros volumes, prix mini | **[Backblaze B2](https://www.backblaze.com/cloud-storage)** | Très bon marché |

**Conseil :** commencez sur archive.org (gratuit), puis migrez vers R2 plus tard
— il suffit de changer les `audioUrl`, **rien d'autre à toucher** dans l'app.

L'important pour l'hébergeur : servir les fichiers en **HTTPS**, autoriser le
**CORS** (`Access-Control-Allow-Origin`) et idéalement supporter les requêtes
`Range` (pour l'avance rapide dans l'audio).

---

## ☁️ Déployer gratuitement

Le build produit un site statique (dossier `dist/`), déployable partout :

- **Vercel** ou **Netlify** : importez le dépôt, ils détectent Vite automatiquement
  (build : `npm run build`, dossier de sortie : `dist`).
- **GitHub Pages**, **Cloudflare Pages**, etc. fonctionnent aussi.

---

## 🧭 Fonctionnalités

- **Par oustaz** — parcourez les oustaz puis leurs cours.
- **Recherche** — par nom d'oustaz, titre de cours ou thème.
- **Favoris** — étoile sur chaque cours, retrouvés dans l'onglet « Favoris ».
- **Reprise de lecture** — l'app mémorise où vous en étiez (barre de progression).
- **Lecteur** — lecture/pause, ‑15 s / +30 s, vitesse (0.75× à 2×), cours précédent/suivant, enchaînement automatique.
- **Thème** clair / sombre (suit le système par défaut).

Les préférences (favoris, reprise, thème) sont stockées **localement dans le
navigateur** (localStorage) — aucun compte requis. Pour synchroniser entre
appareils, il faudrait ajouter un backend (ex. Supabase) ultérieurement.

---

## 📁 Structure

```
src/
├── data/oustaz.ts        ← VOS données (oustaz + cours)
├── types.ts              types Oustaz / Dars
├── App.tsx               écrans (accueil, oustaz, recherche, favoris)
├── components/
│   ├── Player.tsx        lecteur audio (barre fixe en bas)
│   └── icons.tsx         icônes SVG inline
├── hooks/                état persistant (localStorage)
└── lib/format.ts         formatage durée / date / initiales
```
