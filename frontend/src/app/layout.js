import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata = {
  title: "Appzeon — Project & Team Management Platform",
  description:
    "Modern role-based Project & Team Management Platform with real-time task tracking, analytics, and team collaboration.",
  icons: {
    icon: "/appzeon-small-logo.png",
    shortcut: "/appzeon-small-logo.png",
    apple: "/appzeon-small-logo.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning className={plusJakarta.variable}>
      <body className="font-sans antialiased min-h-screen">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
