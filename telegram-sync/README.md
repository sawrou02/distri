# Pont Telegram → App Dars

Vos oustaz publient les dars **chaque jour sur Telegram**. Un fichier audio Telegram
ne peut pas être lu directement par un lecteur web (pas d'URL publique stable). Cet
outil fait le pont :

```
Canal Telegram  ──►  ce script  ──►  Cloudflare R2 (stockage)  ──►  public/dars.json  ──►  App
```

À chaque exécution, il récupère les **nouveaux** audios des canaux configurés, les
envoie sur R2 (qui fournit des URLs `.mp3` publiques et stables), et met à jour
`public/dars.json` que l'application lit. Les audios déjà traités sont ignorés.

> Pourquoi un **compte** Telegram (et pas un bot) ? Parce que les bots ne peuvent pas
> télécharger les fichiers de plus de 20 Mo — ce qui est fréquent pour de longs cours.
> Le script se connecte avec votre compte (en lecture seule des canaux).

---

## Installation (une fois)

```bash
cd telegram-sync
npm install
cp .env.example .env
```

1. **Identifiants Telegram** : allez sur https://my.telegram.org → *API development
   tools*, créez une application, puis mettez `TG_API_ID` et `TG_API_HASH` dans `.env`.

2. **Connexion** (génère la session) :
   ```bash
   npm run login
   ```
   Suivez les invites (téléphone, code reçu sur Telegram, éventuel mot de passe 2FA),
   puis copiez la ligne `TG_SESSION=...` affichée dans votre `.env`.

3. **Canaux** : dans `.env`, listez vos canaux (un canal = un oustaz) :
   ```
   TG_CHANNELS=@dars_cheikh_diop=Oustaz Cheikh Diop, -1001234567890=Oustaz Sow
   ```
   - Canal public → `@nom_du_canal`
   - Canal privé → son ID numérique (ex. `-1001234567890`). Votre compte doit être
     membre du canal.

4. **Stockage Cloudflare R2** (recommandé, pas de frais de bande passante) :
   - Créez un bucket R2 et un token API (Access Key / Secret) sur le dashboard Cloudflare.
   - Activez l'accès public du bucket (domaine `r2.dev`) ou branchez un domaine perso.
   - Renseignez `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`,
     `R2_BUCKET`, `R2_PUBLIC_BASE` dans `.env`.

> Vous préférez un autre stockage (Supabase, S3…) ? Tout stockage compatible S3
> fonctionne : changez `endpoint` dans `sync.mjs`. Pour Supabase Storage, on peut
> remplacer l'upload par son SDK — demandez et je l'ajoute.

---

## Utilisation (chaque jour / à la demande)

```bash
cd telegram-sync
npm run sync
```

Le script écrit `../public/dars.json`. Ensuite :

```bash
git add public/dars.json && git commit -m "maj dars" && git push
```

Le déploiement (Vercel/Netlify) se met à jour tout seul.

### Automatiser (facultatif)

- **Cron** sur un serveur : `0 20 * * * cd /chemin/telegram-sync && npm run sync`
- **GitHub Actions** planifié : mêmes étapes, avec les secrets dans le dépôt, et un
  commit automatique de `public/dars.json`. Demandez et je fournis le workflow.

---

## Ce que le script détecte

- Messages contenant un **audio**, une **note vocale**, ou un **document audio**.
- Titre du dars : la légende du message (1re ligne), sinon le titre de la piste,
  sinon le nom de fichier, sinon « Dars du AAAA-MM-JJ ».
- Date et durée récupérées depuis Telegram.

Chaque cours reçoit un `id` stable `oustaz:idMessage` — garantit qu'un même dars
n'est jamais dupliqué et préserve favoris / reprise de lecture côté app.
