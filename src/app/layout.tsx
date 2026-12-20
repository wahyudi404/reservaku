import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { getSettings } from "@/lib/settings";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
});

export async function generateMetadata(): Promise<Metadata> {
  try {
    const settings = await getSettings();
    return {
      title: `${settings.businessName} — Online Booking`,
      description:
        settings.description ||
        `Book an appointment at ${settings.businessName} online.`,
    };
  } catch {
    return { title: "Reservaku — Online Booking" };
  }
}

const themeInit = `(function(){try{var stored=localStorage.getItem("reservaku-dark");var dark=stored===null?window.matchMedia("(prefers-color-scheme: dark)").matches:stored==="1";document.documentElement.dataset.theme=dark?"dark":"light";}catch(e){document.documentElement.dataset.theme="light";}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <body className={jakarta.variable}>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
        {children}
      </body>
    </html>
  );
}
