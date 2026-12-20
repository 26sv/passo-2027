import { build } from 'esbuild'
import { cpSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs'
cpSync('public', 'dist', { recursive: true })
const font = 'node_modules/@fontsource-variable/instrument-sans/'
copyFileSync(font + 'files/instrument-sans-latin-wght-normal.woff2', 'dist/sans.woff2')
const result = await build({
  entryPoints: { app: 'src/main.jsx' },
  external: ['./sans.woff2', './vetta.webp'],
  bundle: true,
  format: 'esm',
  splitting: true,
  minify: true,
  jsx: 'automatic',
  outdir: 'dist',
  metafile: true,
  target: ['safari16', 'chrome110'],
  define: { 'process.env.NODE_ENV': '"production"' },
  legalComments: 'eof',
})
const modules = new Set(
  Object.keys(result.metafile.inputs)
    .map((s) => s.match(/^node_modules\/(?:@[^/]+\/)?[^/]+/)?.[0])
    .filter(Boolean),
)
modules.add(font.slice(0, -1))
let notices = ''
for (const pkg of modules)
  for (const file of ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'LICENSE-MIT.txt']) {
    try {
      notices += pkg + '\n' + readFileSync(pkg + '/' + file, 'utf8') + '\n\n'
      break
    } catch {}
  }
writeFileSync('dist/licenze.txt', notices)
