import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ToasterClient from "@/components/ToasterClient";
import Navbar from "@/components/ui/Navbar";
import ThemeProviderClient from "@/components/ThemeProviderClient";
import Footer from "@/components/ui/Footer";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "RGX Lab — Visual Regex Builder",
  description: "Build, test, and learn regular expressions visually with drag-and-drop blocks and live results.",
  applicationName: "RGX Lab",
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
    apple: "/apple-icon.png",
  },
  metadataBase: new URL("https://rgxlab.com"),
  openGraph: {
    title: "RGX Lab — Visual Regex Builder",
    description: "Build, test, and learn regular expressions visually.",
    url: "https://rgxlab.com",
    siteName: "RGX Lab",
    images: [
      { url: "/logo_light.svg", width: 512, height: 512, alt: "RGX Lab" },
    ],
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "RGX Lab — Visual Regex Builder",
    description: "Build, test, and learn regular expressions visually.",
    images: ["/logo_light.svg"],
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased pt-15`}>
        <ThemeProviderClient>
          <Navbar />
          {children}
          <Footer />
          <ToasterClient />
        </ThemeProviderClient>
      </body>
    </html>
  );
}
