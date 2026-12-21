import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

const EARLY_INSTALL_PROMPT_CAPTURE = `
window.__deferredPwaPrompt = null;
window.addEventListener('beforeinstallprompt', function (e) {
  e.preventDefault();
  window.__deferredPwaPrompt = e;
});
`;

export default function RootHtml({ children }: PropsWithChildren) {
  return (
    <html lang="id">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0, viewport-fit=cover"
        />
        {/* Title + description dipasang lewat <Head> di app/_layout.tsx.
            Title statis di sini membuat Expo Router menyisipkan
            <title data-rh> kosong di depannya, dan pratinjau tautan
            WhatsApp menampilkan potongan HTML mentah sebagai judul. */}
        <meta
          name="description"
          content="Jadwal Sholat, Al-Qur'an Per Halaman, Yasin Fadhilah, Tahlil dan Doa, serta Maulid 5 kitab dalam satu aplikasi Aurod An-Nidhomiyyah."
        />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Aurod An-Nidhomiyyah" />
        <meta property="og:title" content="Aurod An-Nidhomiyyah" />
        <meta
          property="og:description"
          content="Jadwal Sholat, Al-Qur'an Per Halaman, Yasin Fadhilah, Tahlil dan Doa, serta Maulid 5 kitab dalam satu aplikasi."
        />
        <meta property="og:url" content="https://aurod-annidhomiyyah.web.id/" />
        <meta
          property="og:image"
          content="https://aurod-annidhomiyyah.web.id/icon-512.png"
        />
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content="Aurod An-Nidhomiyyah" />
        <meta
          name="twitter:description"
          content="Jadwal Sholat, Al-Qur'an Per Halaman, Yasin Fadhilah, Tahlil dan Doa, serta Maulid 5 kitab dalam satu aplikasi."
        />
        <meta
          name="twitter:image"
          content="https://aurod-annidhomiyyah.web.id/icon-512.png"
        />
        <meta name="theme-color" content="#047857" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Aurod" />
        <link rel="icon" type="image/png" href="/icon-192.png" />
        <link rel="apple-touch-icon" sizes="192x192" href="/icon-192.png" />
        <link rel="apple-touch-icon" sizes="512x512" href="/icon-512.png" />
        <link rel="manifest" href="/manifest.json" />
        <script dangerouslySetInnerHTML={{ __html: EARLY_INSTALL_PROMPT_CAPTURE }} />
        <ScrollViewStyleReset />
      </head>
      <body>{children}</body>
    </html>
  );
}
