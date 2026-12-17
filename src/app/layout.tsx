import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { PersonalOSProvider } from "@/lib/data/os-store";
import { AppShell } from "@/components/shell/AppShell";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "PERSONAL OS — Student, Developer, Career & Fitness Command Center",
  description:
    "Integrated personal operating system for college academics, DSA & LeetCode, technical skills, courses, projects, career prep, workouts, diet & daily productivity.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "PERSONAL OS",
  },
};

export const viewport: Viewport = {
  themeColor: "#08080b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-app text-primary font-sans antialiased selection:bg-[#a3e635]/30 selection:text-[#bef264]">
        <PersonalOSProvider>
          <AppShell>{children}</AppShell>
        </PersonalOSProvider>
      </body>
    </html>
  );
}
