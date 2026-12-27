import type { Metadata } from 'next';
import { Inter, Playfair_Display } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import { getSeoSettings, getSiteSettings } from '@/lib/data';
import { validateAnalyticsId } from '@/lib/security';
import { ToastProvider } from '@/components/providers/ToastProvider';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { CartProvider } from '@/components/providers/CartProvider';
import { WishlistProvider } from '@/components/providers/WishlistProvider';
import { SiteSettingsProvider } from '@/components/providers/SiteSettingsProvider';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const [settings, seo] = await Promise.all([getSiteSettings(), getSeoSettings()]);
  const safeGaId = validateAnalyticsId(seo.ga_tracking_id, 'ga');
  const safeFbPixelId = validateAnalyticsId(seo.fb_pixel_id, 'fb');
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: `${settings.site_name} — ${settings.tagline}`,
      template: seo.meta_title_template
        .replace('{Page Title}', '%s')
        .replace('{Site Name}', settings.site_name),
    },
    description: seo.default_meta_description,
    icons: settings.favicon_url ? { icon: settings.favicon_url } : undefined,
    openGraph: {
      siteName: settings.site_name,
      description: seo.default_meta_description,
      images: seo.og_default_image_url ? [seo.og_default_image_url] : undefined,
      type: 'website',
    },
    verification: seo.search_console_meta
      ? { google: seo.search_console_meta }
      : undefined,
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, seo] = await Promise.all([getSiteSettings(), getSeoSettings()]);
  const safeGaId = validateAnalyticsId(seo.ga_tracking_id, 'ga');
  const safeFbPixelId = validateAnalyticsId(seo.fb_pixel_id, 'fb');

  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body className="min-h-screen bg-bg-primary text-ink-primary font-sans antialiased">
        <SiteSettingsProvider settings={settings}>
          <ToastProvider>
            <AuthProvider>
              <CartProvider>
                <WishlistProvider>{children}</WishlistProvider>
              </CartProvider>
            </AuthProvider>
          </ToastProvider>
        </SiteSettingsProvider>

        {safeGaId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${safeGaId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', ${JSON.stringify(safeGaId)});`}
            </Script>
          </>
        )}

        {safeFbPixelId && (
          <Script id="fb-pixel" strategy="afterInteractive">
            {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window, document,'script','https://connect.facebook.net/en_US/fbevents.js'); fbq('init', ${JSON.stringify(safeFbPixelId)}); fbq('track', 'PageView');`}
          </Script>
        )}
      </body>
    </html>
  );
}
