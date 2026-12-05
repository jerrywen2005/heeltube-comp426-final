import type { Metadata } from "next";
import Header from "@/components/header";
import Sidebar from "@/components/sidebar";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { QueryProvider } from "@/utils/api/provider";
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
          <QueryProvider>
            <Header />
            <div className="flex">
              <Sidebar />
              <main className="min-w-0 flex-1 px-4 pb-12">{children}</main>
            </div>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
