// Connexion Telegram unique → produit une "chaîne de session" à coller dans .env
// Usage : npm run login
import 'dotenv/config'
import { TelegramClient } from 'telegram'
import { StringSession } from 'telegram/sessions/index.js'
import input from 'input'

const apiId = Number(process.env.TG_API_ID)
const apiHash = process.env.TG_API_HASH

if (!apiId || !apiHash) {
  console.error('❌ Renseignez TG_API_ID et TG_API_HASH dans .env (voir .env.example).')
  process.exit(1)
}

const client = new TelegramClient(new StringSession(''), apiId, apiHash, {
  connectionRetries: 5,
})

await client.start({
  phoneNumber: async () => await input.text('📱 Numéro de téléphone (format international, ex +221…) : '),
  password: async () => await input.text('🔑 Mot de passe (vérification en deux étapes, si activée) : '),
  phoneCode: async () => await input.text('💬 Code reçu sur Telegram : '),
  onError: (err) => console.error(err),
})

console.log('\n✅ Connecté. Copiez cette ligne dans votre fichier .env :\n')
console.log('TG_SESSION=' + client.session.save())
console.log('\n(Gardez cette valeur secrète : elle donne accès à votre compte.)')
await client.disconnect()
process.exit(0)
