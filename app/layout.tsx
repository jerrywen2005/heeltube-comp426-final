import type { Metadata } from "next";
import { ThemeProvider } from "@/components/theme/theme-provider";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "HeelTube",
  description: "Video sharing for the UNC Chapel Hill community.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // `suppressHydrationWarning` is required by `next-themes`, which sets the
    // theme class on <html> before React hydrates.
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
