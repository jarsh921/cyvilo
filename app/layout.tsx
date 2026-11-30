import type { Metadata } from "next";
import Script from "next/script";
import {
  Big_Shoulders,
  Inter,
  IBM_Plex_Mono,
  Fraunces,
  Work_Sans,
  Caveat,
  Space_Mono,
  Cormorant,
  Jost,
  JetBrains_Mono,
  Orbitron,
  Space_Grotesk,
  Playfair_Display,
  EB_Garamond,
  Zilla_Slab,
  Nunito_Sans,
  Anton,
  Archivo,
  Cinzel,
  Righteous,
  Manrope,
  DM_Serif_Display,
  DM_Sans,
  Bitter,
  Quicksand,
  Poppins,
  Spectral,
  Fredoka,
  Yeseva_One,
} from "next/font/google";
import "./globals.css";

// Every theme's fonts are declared here via next/font (static, self-hosted);
// which one actually renders is chosen per-page by aliasing
// --font-display/etc to the right *-family variable in
// lib/themes/registry.ts. Keep `preload: false` on every font: this is the
// root layout, so preloading would make every page view download every
// theme's files (each one a billed CDN request). Without it the browser
// fetches only the fonts the page actually uses.
// --font-display-family/--font-body-family/
// --font-mono-family are also the platform's own global default fonts
// (dashboard, marketing, login) -- do not repurpose those three.
const bigShoulders = Big_Shoulders({
  variable: "--font-display-family",
  weight: ["700", "800"],
  subsets: ["latin"],
  preload: false,
});

const inter = Inter({
  variable: "--font-body-family",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  preload: false,
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-mono-family",
  weight: ["500"],
  subsets: ["latin"],
  preload: false,
});

// Sweetheart theme
const fraunces = Fraunces({
  variable: "--font-sweetheart-display-family",
  weight: ["600", "700"],
  subsets: ["latin"],
  preload: false,
});

const workSans = Work_Sans({
  variable: "--font-sweetheart-body-family",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  preload: false,
});

const caveat = Caveat({
  variable: "--font-caveat-family",
  weight: ["500", "600"],
  subsets: ["latin"],
  preload: false,
});

const spaceMono = Space_Mono({
  variable: "--font-space-mono-family",
  weight: ["400", "700"],
  subsets: ["latin"],
  preload: false,
});

// Noir
const cormorant = Cormorant({
  variable: "--font-cormorant-family",
  weight: ["500", "600"],
  subsets: ["latin"],
  preload: false,
});

const jost = Jost({
  variable: "--font-jost-family",
  weight: ["400", "500"],
  subsets: ["latin"],
  preload: false,
});

const jetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono-family",
  weight: ["500"],
  subsets: ["latin"],
  preload: false,
});

// Neon Nights
const orbitron = Orbitron({
  variable: "--font-orbitron-family",
  weight: ["700", "800"],
  subsets: ["latin"],
  preload: false,
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk-family",
  weight: ["400", "500"],
  subsets: ["latin"],
  preload: false,
});

// Golden Hour
const playfairDisplay = Playfair_Display({
  variable: "--font-playfair-display-family",
  weight: ["600", "700"],
  subsets: ["latin"],
  preload: false,
});

const ebGaramond = EB_Garamond({
  variable: "--font-eb-garamond-family",
  weight: ["400", "500"],
  subsets: ["latin"],
  preload: false,
});

// Terra
const zillaSlab = Zilla_Slab({
  variable: "--font-zilla-slab-family",
  weight: ["600", "700"],
  subsets: ["latin"],
  preload: false,
});

const nunitoSans = Nunito_Sans({
  variable: "--font-nunito-sans-family",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  preload: false,
});

// Bold Type
const anton = Anton({
  variable: "--font-anton-family",
  weight: ["400"],
  subsets: ["latin"],
  preload: false,
});

// Bold Type (body) + Blueprint (display + body, different weights)
const archivo = Archivo({
  variable: "--font-archivo-family",
  weight: ["400", "500"],
  subsets: ["latin"],
  preload: false,
});

const archivoBlack = Archivo({
  variable: "--font-archivo-black-family",
  weight: ["900"],
  subsets: ["latin"],
  preload: false,
});

// Velvet
const cinzel = Cinzel({
  variable: "--font-cinzel-family",
  weight: ["600", "700"],
  subsets: ["latin"],
  preload: false,
});

// Sunbeam
const righteous = Righteous({
  variable: "--font-righteous-family",
  weight: ["400"],
  subsets: ["latin"],
  preload: false,
});

// Monochrome
const manrope = Manrope({
  variable: "--font-manrope-family",
  weight: ["400", "500"],
  subsets: ["latin"],
  preload: false,
});

const manropeBold = Manrope({
  variable: "--font-manrope-bold-family",
  weight: ["800"],
  subsets: ["latin"],
  preload: false,
});

// Coastal
const dmSerifDisplay = DM_Serif_Display({
  variable: "--font-dm-serif-display-family",
  weight: ["400"],
  subsets: ["latin"],
  preload: false,
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans-family",
  weight: ["400", "500"],
  subsets: ["latin"],
  preload: false,
});

// Linen
const bitter = Bitter({
  variable: "--font-bitter-family",
  weight: ["500", "700"],
  subsets: ["latin"],
  preload: false,
});

// Sky
const quicksand = Quicksand({
  variable: "--font-quicksand-family",
  weight: ["500", "700"],
  subsets: ["latin"],
  preload: false,
});

const poppins = Poppins({
  variable: "--font-poppins-family",
  weight: ["400", "500"],
  subsets: ["latin"],
  preload: false,
});

// Meadow
const spectral = Spectral({
  variable: "--font-spectral-family",
  weight: ["400", "500"],
  subsets: ["latin"],
  preload: false,
});

// Sunwashed
const fredoka = Fredoka({
  variable: "--font-fredoka-family",
  weight: ["500", "600"],
  subsets: ["latin"],
  preload: false,
});

// Sandstone
const yesevaOne = Yeseva_One({
  variable: "--font-yeseva-one-family",
  weight: ["400"],
  subsets: ["latin"],
  preload: false,
});

export const metadata: Metadata = {
  title: "Cyvilo — Link in bio, built to survive",
  description:
    "The link-in-bio platform for creators with something exclusive to protect.",
};

const fontVariables = [
  bigShoulders,
  inter,
  plexMono,
  fraunces,
  workSans,
  caveat,
  spaceMono,
  cormorant,
  jost,
  jetBrainsMono,
  orbitron,
  spaceGrotesk,
  playfairDisplay,
  ebGaramond,
  zillaSlab,
  nunitoSans,
  anton,
  archivo,
  archivoBlack,
  cinzel,
  righteous,
  manrope,
  manropeBold,
  dmSerifDisplay,
  dmSans,
  bitter,
  quicksand,
  poppins,
  spectral,
  fredoka,
  yesevaOne,
]
  .map((f) => f.variable)
  .join(" ");

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const redditPixelId = process.env.NEXT_PUBLIC_REDDIT_PIXEL_ID;

  return (
    <html lang="en" className={fontVariables}>
      <body>
        {redditPixelId ? (
          <Script id="reddit-pixel" strategy="afterInteractive">
            {`!function(w,d){if(!w.rdt){var p=w.rdt=function(){p.sendEvent?p.sendEvent.apply(p,arguments):p.callQueue.push(arguments)};p.callQueue=[];var t=d.createElement("script");t.src="https://www.redditstatic.com/ads/pixel.js?pixel_id=${redditPixelId}",t.async=!0;var s=d.getElementsByTagName("script")[0];s.parentNode.insertBefore(t,s)}}(window,document);rdt('init','${redditPixelId}');rdt('track', 'PageVisit');`}
          </Script>
        ) : null}
        {children}
      </body>
    </html>
  );
}
