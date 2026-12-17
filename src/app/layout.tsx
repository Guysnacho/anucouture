import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import { DESCRIPTION, ORIGIN, SITE_NAME } from "@/lib/seo";
import "./globals.css";

const serif = Cormorant_Garamond({
  variable: "--font-serif-display",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

const sans = Jost({
  variable: "--font-sans-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(ORIGIN),
  applicationName: SITE_NAME,
  title: { default: `${SITE_NAME} | Modern Ankara, ready to wear`, template: `%s | ${SITE_NAME}` },
  description: DESCRIPTION,
};

export const viewport: Viewport = { themeColor: "#0c0b0a", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {children}
      </body>
    </html>
  );
}
