// Pack the game to play without the internet: docs/until-the-moon-leaves-me.zip, from the same file that is played online.   node .github/pack.mjs
// It is made while publishing and never kept in the repository, so it can never be another version than the page.
import { readFileSync, writeFileSync } from 'node:fs'
import { crc32, deflateRawSync } from 'node:zlib'

const page = readFileSync('docs/play/index.html'), version = page.toString('utf16le').match(/version:"([\d.]+)"/)[1], lines = text => Buffer.from(text.replace(/\r?\n/g, '\r\n'))
const files = [['index.html', page], ['PLAY.txt', lines(readFileSync('.github/PLAY.txt', 'utf8').replaceAll('{version}', version))], ['LICENSES.txt', lines(readFileSync('LICENSES.txt', 'utf8'))]]

const parts = [], index = []; let at = 0
for (const [name, data] of files) {
  const n = Buffer.from(name), z = deflateRawSync(data, { level: 9 }), head = Buffer.alloc(30), entry = Buffer.alloc(46)
  head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(0x800, 6); head.writeUInt16LE(8, 8); head.writeUInt16LE(0x5c21, 12); head.writeUInt32LE(crc32(data), 14); head.writeUInt32LE(z.length, 18); head.writeUInt32LE(data.length, 22); head.writeUInt16LE(n.length, 26)
  entry.writeUInt32LE(0x02014b50, 0); entry.writeUInt16LE(20, 4); head.copy(entry, 6, 4, 30); entry.writeUInt32LE(at, 42)
  parts.push(head, n, z); index.push(entry, n); at += 30 + n.length + z.length
}
const list = Buffer.concat(index), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(list.length, 12); end.writeUInt32LE(at, 16)
const zip = Buffer.concat([...parts, list, end]); writeFileSync('docs/until-the-moon-leaves-me.zip', zip); console.log(`docs/until-the-moon-leaves-me.zip, version ${version}, ${(zip.length / 1e6).toFixed(1)} MB`)
