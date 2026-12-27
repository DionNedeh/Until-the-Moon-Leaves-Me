// Before anything goes live: is the game whole, does it stand on its own, and does every link lead somewhere?   node .github/check.mjs
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const wrong = [], HOME = 'https://dionnedeh.github.io/Until-the-Moon-Leaves-Me/', hash = text => createHash('sha256').update(text).digest('base64')
const file = readFileSync('docs/play/index.html'), game = file.toString('utf16le'), front = readFileSync('docs/index.html', 'utf8'), readme = readFileSync('README.md', 'utf8')

// the game: written with two bytes a letter, so its first two bytes have to say so
if (file[0] !== 0xff || file[1] !== 0xfe) wrong.push('the game does not begin with the mark that tells browsers how to read it')
const from = game.indexOf('\n<script>') + 9, script = game.slice(from, game.indexOf('</script>', from)), lock = game.match(/script-src 'sha256-([A-Za-z0-9+/=]+)'/)?.[1]
if (!lock || hash(script) !== lock) wrong.push('the security policy does not fit the script, so the game would be dead')
const blocks = JSON.parse(game.match(/id="block-list">([^<]*)</)?.[1] ?? '[]').length; if (!blocks || !game.includes(`id="block-${blocks - 1}"`) || !game.trimEnd().endsWith('</html>')) wrong.push('the game is cut short')
const outside = game.slice(0, from) + game.slice(from + script.length); if (/<(script|img|link|iframe)[^>]+(src|href)=["']?https?:/i.test(outside)) wrong.push('the game loads something from another site')
if (/__qa\b|Test panel|\/home\/user|\/tmp\/|C:\\Users/.test(game)) wrong.push('something for testing, or a path from somebody\'s computer, is inside the game')
const version = game.match(/version:"([\d.]+)"/)?.[1]; if (!version || !readme.includes(`version ${version} `) || !front.includes(`Version ${version}. `)) wrong.push(`README.md and the front page have to name version ${version}`)

// the front page: nothing from elsewhere, and what a shared link shows
if (/<script/i.test(front)) wrong.push('the front page should hold no script')
if (hash(front.match(/<style>([^]*?)<\/style>/)?.[1] ?? '') !== front.match(/style-src 'sha256-([A-Za-z0-9+/=]+)'/)?.[1]) wrong.push(`the security policy does not fit the style of the front page. It should say 'sha256-${hash(front.match(/<style>([^]*?)<\/style>/)?.[1] ?? '')}'`)
for (const [, link] of front.matchAll(/(?:src|poster)="([^"]+)"/g)) if (/^[a-z]+:/i.test(link)) wrong.push('the front page loads ' + link + ' from elsewhere')
for (const name of ['og:title', 'og:description', 'og:image', 'og:url']) if (!front.includes(`property="${name}"`)) wrong.push('the front page has no ' + name)
if (!front.includes(`content="${HOME}cover.jpg"`)) wrong.push('the picture for shared links is not the one that is here')

// every link to a file. The ZIP is packed after this check
const there = (page, base, text) => { for (const [, a, b] of text.matchAll(/\]\(([^)\s]+)\)|(?:src|href|poster)="([^"]+)"/g)) {
  let f = (a || b).replace(/[?#].*/, ''); if (f.startsWith(HOME)) f = 'docs/' + f.slice(HOME.length); else if (!f || /^[a-z]+:/i.test(f)) continue; else f = join(base, f)
  if (f.endsWith('until-the-moon-leaves-me.zip')) continue; if (f.endsWith('/')) f += 'index.html'; if (!existsSync(f)) wrong.push(`${page} points at ${f}, which is not here`)
} }
there('README.md', '.', readme); there('The front page', 'docs', front)
for (const f of ['docs/cover.jpg', 'docs/cabin.jpg', 'docs/trailer.mp4']) if (!existsSync(f) || statSync(f).size < 2e4) wrong.push(f + ' is missing')
for (const f of readdirSync('.', { recursive: true })) if (!f.startsWith('.git/') && statSync(f).isFile() && statSync(f).size > 95 * 1048576) wrong.push(f + ' is too large for GitHub')

if (wrong.length) { console.error('Not ready:\n- ' + wrong.join('\n- ')); process.exit(1) }
console.log(`Ready: version ${version} is whole, loads nothing from elsewhere, and every link leads somewhere`)
