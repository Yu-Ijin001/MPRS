import React from 'react';
import Script from 'next/script';

export const metadata = {
  title: "Michael's Private Resort — Booking Management System (Next.js + React)",
  description:
    'Full-stack Next.js & React Edition of Michael’s Private Resort Booking Management System with built-in SMS Gateway API and TiDB Cloud synchronization.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href="/css/style.css" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;1,400&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <Script src="/js/api.js" strategy="beforeInteractive" />
        <Script src="/js/data.js" strategy="beforeInteractive" />
        <Script src="/js/ocr-scanner.js" strategy="beforeInteractive" />
        <Script src="/js/social-auth.js" strategy="beforeInteractive" />
        {children}
      </body>
    </html>
  );
}

