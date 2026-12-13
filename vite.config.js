import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react-swc'
import seo from './seo.plugin.js'

// seo.plugin.js بيعمل sitemap.xml و robots.txt وصفحة HTML لكل منتج وقت الـ build
export default defineConfig(({ mode }) => ({ plugins: [react(), seo(loadEnv(mode, process.cwd(), ''))] }))
