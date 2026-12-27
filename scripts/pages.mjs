// Node is used only to check, stage and preview the files. The browser runs the site.
import {readFileSync, writeFileSync, lstatSync, mkdirSync, readdirSync} from 'node:fs'
import {createServer} from 'node:http'
import {extname, join, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {Script} from 'node:vm'

const root = fileURLToPath(new URL('../', import.meta.url))
const entry = ['index.html', 'style.css', 'sites.js', 'sky-effects.js', 'stars.js',
  'clay.js', 'gallery.js', 'solo.js', 'wolf-files.html', 'stellar-survivor.html', 'portfolio.js', 'music.css', 'music-demo.js', 'music.js', 'collection.js', 'favorites.js', 'favorites.css']
const licenses = ['art/OFL.txt', 'art/Kanit-OFL.txt']
const mime = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.txt':'text/plain; charset=utf-8',
  '.woff2':'font/woff2', '.jpg':'image/jpeg', '.webp':'image/webp', '.svg':'image/svg+xml'
}

function requireFile(path) {
  const info = lstatSync(path)
  if (!info.isFile() || info.nlink !== 1) throw Error('Expected an ordinary, unlinked file: ' + path)
}

// The published set consists of the fixed entry points and their local artwork.
// No environment variables, hidden files or other directories are copied.
export function publicFiles(from) {
  if (!lstatSync(join(from, 'art')).isDirectory()) throw Error('Invalid art directory')
  const files = new Map()
  const art = new Set(licenses)
  const add = name => {
    const path = join(from, name)
    requireFile(path)
    const bytes = readFileSync(path)
    if (!bytes.length) throw Error('Empty file: ' + name)
    files.set(name, bytes)
    const text = bytes.toString('utf8')
    if (/(?:-----BEGIN [\w ]*PRIVATE KEY-----|gh[pousr]_[a-z0-9]{30,}|github_pat_[a-z0-9_]{30,}|sk-[a-z0-9_-]{24,}|(?:AKIA|ASIA)[A-Z0-9]{16})/i.test(text) ||
        /(?:api[_-]?key|access[_-]?token|client[_-]?secret|password)["']?\s*[:=]\s*["'][^"']{6,}/i.test(text)) {
      throw Error('Possible credential in ' + name + '. Review before publishing.')
    }
    return text
  }
  for (const name of entry) {
    const text = add(name)
    if (name.endsWith('.js')) new Script(text, {filename:name})
    if (/(?:src|href)\s*=\s*["']\/|url\(\s*["']?\/|<base\b/i.test(text)) {
      throw Error('Use relative asset paths in ' + name)
    }
    for (const [path] of text.matchAll(/art\/[\p{L}\p{N}_-]+\.(?:webp|svg|woff2|jpg)\b/gu)) art.add(path)
  }
  for (const name of [...art].sort()) add(name)
  const html = files.get('index.html').toString('utf8')
  for (const [, target] of html.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)) {
    if (target.startsWith('#') && html.includes('id="' + target.slice(1) + '"')) continue
    if (!files.has(target)) throw Error('Missing local target: ' + target)
  }
  const games = files.get('sites.js').toString('utf8')
  for (const id of ['werewolf','mahjong','jewel-voyage','wolf-files','stellar-survivor','rift-detectives']) {
    if (!games.includes("id: '" + id + "'")) throw Error('Missing game: ' + id)
  }
  if ([...games.matchAll(/\burl:\s*['"]https:\/\/[^'"]+['"]/g)].length < 4) throw Error('Missing game URLs')
  const solo = files.get('wolf-files.html').toString('utf8')
  if (!games.includes("url: '#wolf-files'") || !html.includes('src="solo.js"') ||
      !solo.includes('狼人推理档案') || !solo.includes('两名守夜人')) throw Error('Incomplete Wolf Files entry')
  const gameCode = solo.match(/<script>([\s\S]+?)<\/script>/)
  if (!gameCode) throw Error('Missing Wolf Files code')
  new Script(gameCode[1], {filename:'wolf-files.html'})
  const flight = files.get('stellar-survivor.html').toString('utf8')
  if (!games.includes("url: '#stellar-survivor'") || !flight.includes('星际幸存者') ||
      !flight.includes('苍蓝星环') || !files.get('solo.js').toString('utf8').includes('#stellar-survivor')) {
    throw Error('Incomplete Stellar Survivor entry')
  }
  const flightCode = flight.match(/<script>([\s\S]+?)<\/script>/)
  if (!flightCode) throw Error('Missing Stellar Survivor code')
  new Script(flightCode[1], {filename:'stellar-survivor.html'})
  return files
}

function build(files) {
  const dir = join(root,'dist')
  const exists = path => lstatSync(path, {throwIfNoEntry:false})
  if (exists(dir)) {
    if (!lstatSync(dir).isDirectory()) throw Error('Invalid dist directory')
    // Do not publish leftovers, delete user data or write through links.
    for (const item of readdirSync(dir,{recursive:true})) {
      const path = join(dir,item)
      if (item === 'art' && lstatSync(path).isDirectory()) continue
      if (!files.has(item.replaceAll('\\','/'))) throw Error('Unexpected file in dist: ' + item)
      requireFile(path)
    }
  }
  mkdirSync(join(dir,'art'), {recursive:true})
  for (const [name,bytes] of files) writeFileSync(join(dir,name),bytes)
  console.log('Verified and staged ' + files.size + ' files in dist/')
}

function preview(files, port='8814', prefix='/daniel/') {
  if (!/^\/(?:[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\/)?$/.test(prefix)) throw Error('Use / or /repo-name/')
  const host = '127.0.0.1'
  createServer((req,res) => {
    try {
      const path = decodeURIComponent(req.url.split('?')[0])
      if (prefix !== '/' && (path === '/' || path === prefix.slice(0,-1))) {
        res.writeHead(302, {Location:prefix}).end()
        return
      }
      const name = path.slice(prefix.length) || 'index.html'
      if (!path.startsWith(prefix) || !files.has(name)) throw Error()
      res.writeHead(200, {'Content-Type':mime[extname(name)], 'Cache-Control':'no-store',
        'X-Content-Type-Options':'nosniff'})
      res.end(files.get(name))
    } catch {
      res.writeHead(404).end()
    }
  }).listen(Number(port),host,()=>console.log('http://' + host + ':' + port + prefix))
}

if (resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) {
  const files = publicFiles(root)
  build(files)
  if (process.argv[2] === '--preview') preview(publicFiles(join(root,'dist')), process.argv[3], process.argv[4])
}
