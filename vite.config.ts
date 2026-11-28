import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ and builds a standalone play.html that works
      // directly via file:// when downloaded and opened in a browser.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        async closeBundle(error?: Error): Promise<void> {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          const distAssetsDir = path.resolve(distDir, 'assets');
          let cssBundle = '';
          if (fs.existsSync(distAssetsDir)) {
            for (const file of fs.readdirSync(distAssetsDir)) {
              if (file.endsWith('.css')) {
                cssBundle += fs.readFileSync(path.join(distAssetsDir, file), 'utf8') + '\n';
              }
            }
          }

          const jsResult = await esbuild.build({
            entryPoints: [path.resolve(__dirname, 'src/main.tsx')],
            bundle: true,
            minify: true,
            format: 'iife',
            write: false,
            jsx: 'automatic',
            define: {
              'process.env.NODE_ENV': '"production"',
            },
            plugins: [
              {
                name: 'skip-css-import',
                setup(build) {
                  build.onLoad({filter: /\.css$/}, () => ({contents: '', loader: 'js'}));
                },
              },
            ],
          });

          const jsCode = jsResult.outputFiles?.[0]?.text ?? '';
          if (jsCode) {
            const safeCss = cssBundle.replace(/<\/style/gi, '<\\/style');
            const safeJs = jsCode.replace(/<\/script/gi, '<\\/script');
            const indexHtml = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf8');
            const headMatch = indexHtml.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
            const headInner = headMatch ? headMatch[1] : '<meta charset="UTF-8" /><title>Kremlin Command</title>';

            const standaloneHtml = `<!doctype html>
<html lang="en" class="dark">
  <head>
${headInner}
    <style>${safeCss}</style>
  </head>
  <body class="bg-[#121316] text-[#F1EFEA] antialiased selection:bg-[#C82829] selection:text-white">
    <div id="root"></div>
    <script>${safeJs}</script>
  </body>
</html>
`;
            fs.writeFileSync(path.resolve(__dirname, 'play.html'), standaloneHtml, 'utf8');
            if (fs.existsSync(distDir)) {
              fs.writeFileSync(path.join(distDir, 'play.html'), standaloneHtml, 'utf8');
            }
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
