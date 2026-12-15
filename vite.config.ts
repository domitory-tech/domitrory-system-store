import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

function readBase64(relPath: string) {
  return fs.readFileSync(path.resolve(__dirname, relPath)).toString('base64');
}

export default defineConfig(() => {
  const icon192DataUri = `data:image/png;base64,${readBase64('public/pwa-192x192.png')}`;
  const icon512DataUri = `data:image/png;base64,${readBase64('public/pwa-512x512.png')}`;
  const iconMaskable512DataUri = `data:image/png;base64,${readBase64('public/pwa-maskable-512x512.png')}`;
  const iconSvgDataUri = `data:image/svg+xml;base64,${readBase64('public/icon.svg')}`;

  const icon32DataUri = `data:image/png;base64,${readBase64('public/favicon-32x32.png')}`;

  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'inline-chrome-app-icons',
        transformIndexHtml(html) {
          return html
            .replace('href="./pwa-512x512.png"', `href="${icon512DataUri}"`)
            .replace('href="./pwa-192x192.png"', `href="${icon192DataUri}"`)
            .replace('href="./favicon-32x32.png"', `href="${icon32DataUri}"`)
            .replace('href="./icon.svg"', `href="${iconSvgDataUri}"`);
        },
      },
      VitePWA({
        registerType: 'autoUpdate',
        useCredentials: true,
        includeAssets: [
          'favicon.ico',
          'favicon-32x32.png',
          'apple-touch-icon.png',
          'icon.svg',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: './',
          name: 'ระบบบริหารจัดการสโตร์หอพัก',
          short_name: 'สโตร์หอพัก',
          description: 'ระบบจัดการเบิก-นำเข้า-จ่ายสินค้า และแจ้งเตือนสต็อกขั้นต่ำ เชื่อมต่อ Google Sheets และ Google Drive',
          theme_color: '#4f46e5',
          background_color: '#f8fafc',
          display: 'standalone',
          start_url: './',
          scope: './',
          lang: 'th',
          icons: [
            {
              src: icon192DataUri,
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: icon512DataUri,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: iconMaskable512DataUri,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
