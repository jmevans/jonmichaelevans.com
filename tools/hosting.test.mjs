import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

// Run against the real Hosting emulator. A missing asset must never return the book HTML.
const { hosting, emulators } = JSON.parse(readFileSync('firebase.json'))
assert.equal(hosting.public, 'dist/site')
assert.deepEqual(hosting.predeploy, ['bun run build'])
const { host, port } = emulators.hosting
assert.equal(host, '127.0.0.1')
const get = path => fetch(`http://${host}:${port}${path}`, { redirect: 'manual' })

async function checkFile(path, file) {
  const response = await get(path)
  assert.equal(response.status, 200, path)
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff', path)
  assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin', path)
  const revalidate = path === '/' || /\.(html|js|pdf)$/.test(path)
  assert.equal(response.headers.get('cache-control'), revalidate ? 'no-cache' : 'public, max-age=3600', path)
  const bytes = Buffer.from(await response.arrayBuffer())
  assert.ok(bytes.equals(readFileSync(file)), `Unexpected response for ${path}`)
}

await checkFile('/', join(hosting.public, 'index.html'))
const files = readdirSync(hosting.public, { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile())
for (const entry of files) {
  const file = join(entry.parentPath, entry.name)
  const path = relative(hosting.public, file).split(sep).map(encodeURIComponent).join('/')
  await checkFile('/' + path, file)
}
for (const path of ['/firebase.json', '/.firebaserc', '/content/site.json', '/src/main.ts', '/assets/missing.webp']) {
  const response = await get(path)
  assert.equal(response.status, 404, path)
  await response.body.cancel()
}
console.log(`Firebase Hosting served the homepage and all ${files.length} files with the expected headers. Missing and private paths returned 404.`)
