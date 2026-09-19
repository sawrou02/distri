// Pont Telegram → R2 → dars.json
// Récupère les nouveaux audios des canaux configurés, les envoie vers Cloudflare R2
// (compatible S3), et met à jour le fichier de données lu par l'app.
//
// Usage : npm run sync   (à lancer manuellement ou via une tâche planifiée / cron)
import 'dotenv/config'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { TelegramClient } from 'telegram'
import { StringSession } from 'telegram/sessions/index.js'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'

// ─── Configuration ──────────────────────────────────────────────────────────
const apiId = Number(process.env.TG_API_ID)
const apiHash = process.env.TG_API_HASH
const session = process.env.TG_SESSION
const limit = Number(process.env.TG_LIMIT || 100)
const output = resolve(process.cwd(), process.env.OUTPUT || '../public/dars.json')

const r2 = {
  accountId: process.env.R2_ACCOUNT_ID,
  accessKeyId: process.env.R2_ACCESS_KEY_ID,
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  bucket: process.env.R2_BUCKET,
  publicBase: (process.env.R2_PUBLIC_BASE || '').replace(/\/$/, ''),
}

function exigence(cond, message) {
  if (!cond) {
    console.error('❌ ' + message)
    process.exit(1)
  }
}

exigence(apiId && apiHash, 'TG_API_ID / TG_API_HASH manquants (voir .env.example).')
exigence(session, 'TG_SESSION manquant — lancez d’abord `npm run login`.')
exigence(
  r2.accountId && r2.accessKeyId && r2.secretAccessKey && r2.bucket && r2.publicBase,
  'Configuration R2 incomplète (voir .env.example).',
)

/** Parse "TG_CHANNELS=@a=Oustaz A, -100123=Oustaz B" → [{ref, nom}]. */
function parseCanaux() {
  return (process.env.TG_CHANNELS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((entree) => {
      const i = entree.indexOf('=')
      if (i === -1) return { ref: entree, nom: entree }
      return { ref: entree.slice(0, i).trim(), nom: entree.slice(i + 1).trim() }
    })
}

/** Identifiant stable et lisible à partir d'un texte (pour les id d'oustaz). */
function slug(texte) {
  return (
    texte
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'oustaz'
  )
}

const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${r2.accountId}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: r2.accessKeyId, secretAccessKey: r2.secretAccessKey },
})

// ─── Extraction de l'audio d'un message ─────────────────────────────────────
function infoAudio(msg) {
  const doc = msg.audio || msg.voice || (msg.document && /^audio\//.test(msg.document.mimeType || '') ? msg.document : null)
  if (!doc) return null
  const attrs = doc.attributes || []
  const audioAttr = attrs.find((a) => a.className === 'DocumentAttributeAudio')
  const nomAttr = attrs.find((a) => a.className === 'DocumentAttributeFilename')
  const mime = doc.mimeType || 'audio/mpeg'
  const ext = (nomAttr?.fileName?.split('.').pop() || mime.split('/')[1] || 'mp3').toLowerCase()
  const titreBrut =
    (msg.message && msg.message.trim().split('\n')[0]) ||
    audioAttr?.title ||
    nomAttr?.fileName?.replace(/\.[^.]+$/, '') ||
    null
  return {
    ext,
    mime,
    duree: audioAttr?.duration ? Math.round(audioAttr.duration) : undefined,
    titre: titreBrut,
  }
}

// ─── Données existantes (pour ne pas re-télécharger) ─────────────────────────
async function lireExistant() {
  try {
    const brut = await readFile(output, 'utf8')
    const data = JSON.parse(brut)
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

async function main() {
  const canaux = parseCanaux()
  exigence(canaux.length > 0, 'Aucun canal dans TG_CHANNELS (voir .env.example).')

  const existant = await lireExistant()
  // Index des tgId déjà traités, tous oustaz confondus.
  const dejaVus = new Set()
  for (const o of existant) for (const d of o.dars || []) if (d.tgId) dejaVus.add(String(d.tgId))

  // Repartir des oustaz existants, indexés par id.
  const parId = new Map(existant.map((o) => [o.id, o]))

  const client = new TelegramClient(new StringSession(session), apiId, apiHash, {
    connectionRetries: 5,
  })
  await client.connect()

  let ajouts = 0
  for (const canal of canaux) {
    const oustazId = slug(canal.nom)
    if (!parId.has(oustazId)) parId.set(oustazId, { id: oustazId, nom: canal.nom, dars: [] })
    const oustaz = parId.get(oustazId)

    console.log(`\n📡 Canal ${canal.ref} → ${canal.nom}`)
    let entity
    try {
      entity = await client.getEntity(canal.ref)
    } catch (e) {
      console.error(`   ⚠️  Impossible d'accéder au canal (${e.message}). Ignoré.`)
      continue
    }

    const messages = await client.getMessages(entity, { limit })
    for (const msg of messages) {
      const info = infoAudio(msg)
      if (!info) continue
      const tgId = `${oustazId}:${msg.id}`
      if (dejaVus.has(tgId)) continue

      const date = msg.date ? new Date(msg.date * 1000) : new Date()
      const dateIso = date.toISOString().slice(0, 10)
      const titre = info.titre || `Dars du ${dateIso}`
      const key = `${oustazId}/${msg.id}.${info.ext}`

      process.stdout.write(`   ⬇️  ${titre} … `)
      const buffer = await client.downloadMedia(msg, {})
      if (!buffer || !buffer.length) {
        console.log('vide, ignoré')
        continue
      }

      await s3.send(
        new PutObjectCommand({
          Bucket: r2.bucket,
          Key: key,
          Body: buffer,
          ContentType: info.mime,
        }),
      )
      const audioUrl = `${r2.publicBase}/${key}`

      oustaz.dars.push({
        id: tgId,
        tgId,
        titre,
        audioUrl,
        date: dateIso,
        dureeSecondes: info.duree,
      })
      dejaVus.add(tgId)
      ajouts++
      console.log('✅')
    }
  }

  await client.disconnect()

  // Tri des dars par date décroissante (plus récent en premier) dans chaque oustaz.
  const resultat = [...parId.values()].filter((o) => o.dars.length > 0)
  for (const o of resultat) {
    o.dars.sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  }

  await mkdir(dirname(output), { recursive: true })
  await writeFile(output, JSON.stringify(resultat, null, 2), 'utf8')

  console.log(`\n🎉 Terminé : ${ajouts} nouveau(x) dars. Fichier écrit : ${output}`)
  console.log('   → Déployez / redémarrez l’app pour voir les nouveaux cours.')
  process.exit(0)
}

main().catch((e) => {
  console.error('\n❌ Erreur :', e)
  process.exit(1)
})
