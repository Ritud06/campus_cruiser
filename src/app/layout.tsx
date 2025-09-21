
import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';
import 'leaflet/dist/leaflet.css'; // Import Leaflet CSS
import { Toaster } from "@/components/ui/toaster";
import { Button } from '@/components/ui/button';
import { Home, Users, Map as MapIcon } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Campus Cruiser',
  description: 'Real-time bus tracking for your campus',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=PT+Sans:wght@400;700&display=swap" rel="stylesheet" />
        <style>{`
          .leaflet-popup-content-wrapper {
            background-color: hsl(var(--popover));
            color: hsl(var(--popover-foreground));
            border-radius: var(--radius);
          }
          .leaflet-popup-tip {
            background-color: hsl(var(--popover));
          }
          .leaflet-tooltip {
            background-color: hsl(var(--popover));
            color: hsl(var(--popover-foreground));
            border-radius: var(--radius);
            border: 1px solid hsl(var(--border));
          }
          .leaflet-div-icon {
            background: transparent;
            border: none;
          }
        `}</style>
      </head>
      <body className="font-body antialiased min-h-screen flex flex-col">
        <header className="bg-primary text-primary-foreground shadow-md">
          <nav className="container mx-auto px-4 py-3 flex justify-between items-center">
            <Link href="/" legacyBehavior>
              <a className="text-2xl font-bold font-headline hover:opacity-80 transition-opacity">Campus Cruiser</a>
            </Link>
            <div className="space-x-2">
              <Button variant="ghost" asChild>
                <Link href="/student">
                  <MapIcon className="mr-2 h-4 w-4" /> Student View
                </Link>
              </Button>
              <Button variant="ghost" asChild>
                <Link href="/driver">
                  <Users className="mr-2 h-4 w-4" /> Driver View
                </Link>
              </Button>
            </div>
          </nav>
        </header>
        <main className="flex-grow container mx-auto px-4 py-8">
          {children}
        </main>
        <footer className="bg-secondary text-secondary-foreground py-4 text-center text-sm">
          <p>&copy; {new Date().getFullYear()} Campus Cruiser. All rights reserved.</p>
        </footer>
        <Toaster />
      </body>
    </html>
  );
}
