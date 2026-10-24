import { ThemeProvider } from "@/components/theme-provider"
import type { Metadata, Viewport } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "Words and Words",
  description: "A minimal, distraction-free text editor",
}

// resizes-content: on Android, the on-screen keyboard shrinks the layout
// viewport, so the bottom sheet (sized in dvh) stays above the keyboard.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}
