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

// Every theme's fonts load upfront via next/font (static, self-hosted, no
// per-request cost); which one actually renders is chosen per-page by
// aliasing --font-display/etc to the right *-family variable in
// lib/themes/registry.ts. --font-display-family/--font-body-family/
// --font-mono-family are also the platform's own global default fonts
// (dashboard, marketing, login) -- do not repurpose those three.
const bigShoulders = Big_Shoulders({
  variable: "--font-display-family",
  weight: ["700", "800"],
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-body-family",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-mono-family",
  weight: ["500"],
  subsets: ["latin"],
});

// Sweetheart theme
const fraunces = Fraunces({
  variable: "--font-sweetheart-display-family",
  weight: ["600", "700"],
  subsets: ["latin"],
});

const workSans = Work_Sans({
  variable: "--font-sweetheart-body-family",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
});

const caveat = Caveat({
  variable: "--font-caveat-family",
  weight: ["500", "600"],
  subsets: ["latin"],
});

const spaceMono = Space_Mono({
  variable: "--font-space-mono-family",
  weight: ["400", "700"],
  subsets: ["latin"],
});

// Noir
const cormorant = Cormorant({
  variable: "--font-cormorant-family",
  weight: ["500", "600"],
  subsets: ["latin"],
});

const jost = Jost({
  variable: "--font-jost-family",
  weight: ["400", "500"],
  subsets: ["latin"],
});

const jetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono-family",
  weight: ["500"],
  subsets: ["latin"],
});

// Neon Nights
const orbitron = Orbitron({
  variable: "--font-orbitron-family",
  weight: ["700", "800"],
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk-family",
  weight: ["400", "500"],
  subsets: ["latin"],
});

// Golden Hour
const playfairDisplay = Playfair_Display({
  variable: "--font-playfair-display-family",
  weight: ["600", "700"],
  subsets: ["latin"],
});

const ebGaramond = EB_Garamond({
  variable: "--font-eb-garamond-family",
  weight: ["400", "500"],
  subsets: ["latin"],
});

// Terra
const zillaSlab = Zilla_Slab({
  variable: "--font-zilla-slab-family",
  weight: ["600", "700"],
  subsets: ["latin"],
});

const nunitoSans = Nunito_Sans({
  variable: "--font-nunito-sans-family",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
});

// Bold Type
const anton = Anton({
  variable: "--font-anton-family",
  weight: ["400"],
  subsets: ["latin"],
});

// Bold Type (body) + Blueprint (display + body, different weights)
const archivo = Archivo({
  variable: "--font-archivo-family",
  weight: ["400", "500"],
  subsets: ["latin"],
});

const archivoBlack = Archivo({
  variable: "--font-archivo-black-family",
  weight: ["900"],
  subsets: ["latin"],
});

// Velvet
const cinzel = Cinzel({
  variable: "--font-cinzel-family",
  weight: ["600", "700"],
  subsets: ["latin"],
});

// Sunbeam
const righteous = Righteous({
  variable: "--font-righteous-family",
  weight: ["400"],
  subsets: ["latin"],
});

// Monochrome
const manrope = Manrope({
  variable: "--font-manrope-family",
  weight: ["400", "500"],
  subsets: ["latin"],
});

const manropeBold = Manrope({
  variable: "--font-manrope-bold-family",
  weight: ["800"],
  subsets: ["latin"],
});

// Coastal
const dmSerifDisplay = DM_Serif_Display({
  variable: "--font-dm-serif-display-family",
  weight: ["400"],
  subsets: ["latin"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans-family",
  weight: ["400", "500"],
  subsets: ["latin"],
});

// Linen
const bitter = Bitter({
  variable: "--font-bitter-family",
  weight: ["500", "700"],
  subsets: ["latin"],
});

// Sky
const quicksand = Quicksand({
  variable: "--font-quicksand-family",
  weight: ["500", "700"],
  subsets: ["latin"],
});

const poppins = Poppins({
  variable: "--font-poppins-family",
  weight: ["400", "500"],
  subsets: ["latin"],
});

// Meadow
const spectral = Spectral({
  variable: "--font-spectral-family",
  weight: ["400", "500"],
  subsets: ["latin"],
});

// Sunwashed
const fredoka = Fredoka({
  variable: "--font-fredoka-family",
  weight: ["500", "600"],
  subsets: ["latin"],
});

// Sandstone
const yesevaOne = Yeseva_One({
  variable: "--font-yeseva-one-family",
  weight: ["400"],
  subsets: ["latin"],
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
