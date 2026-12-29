import type {Metadata} from 'next';
import {Inter, JetBrains_Mono} from 'next/font/google';
import './globals.css'; // Global styles
import { FirebaseProvider } from '../components/FirebaseProvider';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'LUMINA-X Aegis Nexus',
  description: 'Sistema de Blindaje Cuántico y Confinamiento de Frecuencias de Baja Resonancia',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body suppressHydrationWarning className="font-sans antialiased text-gray-900 bg-gray-50">
        <FirebaseProvider>
            {children}
        </FirebaseProvider>
      </body>
    </html>
  );
}
