import { displayFlyer, nunito, agilera, averia, gritor, retroDream } from "../fonts";
import SplashScreen from '@/components/splash/SplashScreen';
import WhatsAppButton from '@/components/whatsapp/WhatsAppButton';
import FacebookPixel from '@/components/FacebookPixel';
import PromoterTracker from '@/components/promoter/PromoterTracker';
import { SpeedInsights } from "@vercel/speed-insights/next";

import type { Metadata } from "next";
import { Geist, Geist_Mono} from "next/font/google";
import "../globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

import { Providers } from "@/app/providers";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  if (locale === "en") {
    return {
      title: "Celebrating music and mindful encounters 40 minutes from Medellín. | Boho sunday",
      description: "Enjoy Boho Sunday Colombiamoda Edition, an Afrobeat party in Sopetrán held at Casa Candela hotel. Book here.",
      keywords: ["Boho Sunday", "Colombia fashion", "Casa Candela", "Boho party", "Afrobeat party"]
    };
  }

  return {
    title: "Celebrating music and mindful encounters 40 minutes from Medellín. | Boho sunday",
    description: "Disfruta el Boho Sunday White Edition III una fiesta de afrobeats en Sopetrán que se realiza en el hotel Casa Candela. Reserva aquí.",
    keywords: ["Boho Sunday", "Colombia moda", "Casa Candela", "Fiesta boho"]
  };
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  return (
    <html
      lang={locale || "es"}
      className={`${displayFlyer.variable} ${nunito.variable} ${agilera.variable} ${averia.variable} ${gritor.variable} ${retroDream.variable}`}
      suppressHydrationWarning
    >
      <body>
        <FacebookPixel />
        <PromoterTracker />
        {/* Se oculta la animación de precarga (SplashScreen) al iniciar la web */}
        <SplashScreen />
        <Providers>
          <main>{children}</main>
        </Providers>
        <WhatsAppButton />
        <SpeedInsights />
      </body>
    </html>
  );
}
