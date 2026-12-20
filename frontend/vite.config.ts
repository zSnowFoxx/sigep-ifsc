import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'
import path from 'node:path'
import { copyFileSync } from 'node:fs'

// Hospedagens estáticas (Vercel, Netlify, GitHub Pages, Cloudflare Pages) respondem a
// caminhos inexistentes com o 404.html, com status 404. Como ele é uma cópia do
// index.html, o app carrega e mostra a página "Página não encontrada".
function pagina404(): Plugin {
  let saida = 'dist'
  return {
    name: 'sigep-pagina-404',
    apply: 'build',
    configResolved(config) {
      saida = path.resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      copyFileSync(path.join(saida, 'index.html'), path.join(saida, '404.html'))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    pagina404(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
      'lucide-react': path.resolve(import.meta.dirname, './src/app/components/ui/FontAwesomeIcons.tsx'),
    },
  },
})
