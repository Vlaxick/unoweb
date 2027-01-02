import { createServer } from 'node:http'

import sirv from 'sirv'
import { attach } from './socket'
import { database } from './db'

const dev = process.argv.includes('--dev')
const port = Number(process.env.PORT || 8000)
const host = process.env.HOST || '127.0.0.1'

const db = await database()
const http = createServer()
const vite = dev
  ? await (
      await import('vite')
    ).createServer({
      server: {
        middlewareMode: true,
        hmr: { server: http },
        fs: { deny: ['**/.vzhukh/**', '**/.env*', '**/.git/**', '**/*.{crt,pem}'] },
      },
    })
  : null
http.on('request', vite?.middlewares ?? sirv('dist', { etag: true }))
const close = attach(http, db.repo)
const cleanup = setInterval(() => db.cleanup().catch(console.error), 600000)
http.listen(port, host, () => console.log('ВЖУХ! http://' + host + ':' + port))
async function shutdown() {
  clearInterval(cleanup)
  await close()
  await vite?.close()
  await db.close()
}
process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
