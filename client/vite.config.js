import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

function gtmHtmlPlugin(gtmContainerId) {
  const cleanId = String(gtmContainerId || '').trim();
  const isValidGtm = /^GTM-[A-Z0-9]+$/i.test(cleanId);

  return {
    name: 'ace-gtm-html-injector',
    transformIndexHtml(html) {
      if (!isValidGtm) return html;

      const headSnippet = `
    <!-- Google Tag Manager -->
    <script>(function(w,d,s,l,i){if(w.Capacitor&&typeof w.Capacitor.isNativePlatform==='function'&&w.Capacitor.isNativePlatform())return;if(w.__aceGtmLoaded)return;w.__aceGtmLoaded=i;w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${cleanId}');</script>
    <!-- End Google Tag Manager -->`;

      const bodyNoscriptSnippet = `
    <!-- Google Tag Manager (noscript) -->
    <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${cleanId}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
    <!-- End Google Tag Manager (noscript) -->`;

      let updated = html.replace('</head>', `${headSnippet}\n  </head>`);
      updated = updated.replace(/<body([^>]*)>/i, `<body$1>${bodyNoscriptSnippet}`);
      return updated;
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const gtmContainerId = process.env.VITE_GTM_CONTAINER_ID || env.VITE_GTM_CONTAINER_ID || '';

  return {
    plugins: [react(), gtmHtmlPlugin(gtmContainerId)],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://localhost:5000',
          changeOrigin: true,
        },
        '/uploads': {
          target: 'http://localhost:5000',
          changeOrigin: true,
        },
      },
    },
  };
});

