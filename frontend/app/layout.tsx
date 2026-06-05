import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { Toaster } from '@/components/ui/sonner'
import { AuthProvider } from '@/components/auth-provider'
import { ApiSWRProvider } from '@/components/api-swr-provider'
import { ThemeProvider } from '@/components/theme-provider'
import { LanguageProvider } from '@/components/language-provider'
import { AIAssistant } from '@/components/ai-assistant'
import { PomodoroProvider } from '@/components/pomodoro-context'
import './globals.css'

const _geist = Geist({ subsets: ["latin"] });
const _geistMono = Geist_Mono({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: 'EduPlatform — Plateforme E-Learning',
  description: 'Plateforme d\'apprentissage en ligne — Apprenants, Enseignants et Administrateurs.',
  generator: 'v0.app',
  icons: { icon: '/favicon.svg' },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="fr" suppressHydrationWarning dir="ltr">
      <body className="font-sans antialiased">
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          <AuthProvider>
            <ApiSWRProvider>
              <LanguageProvider>
                <PomodoroProvider>{children}</PomodoroProvider>
              </LanguageProvider>
            </ApiSWRProvider>
          </AuthProvider>
          <Toaster richColors position="top-right" />
          <AIAssistant />
        </ThemeProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
