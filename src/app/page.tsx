
"use client";

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users, Map as MapIcon } from 'lucide-react';

export default function DashboardPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)] py-8">
      <Card className="w-full max-w-xl shadow-xl">
        <CardHeader className="text-center">
          <CardTitle className="font-headline text-4xl">Welcome to Campus Cruiser</CardTitle>
          <CardDescription className="text-lg">
            Your real-time campus bus tracking solution.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
          <Link href="/student" passHref legacyBehavior>
            <a className="flex flex-col items-center justify-center p-6 bg-secondary/50 hover:bg-secondary rounded-lg transition-colors text-center">
              <MapIcon className="h-12 w-12 text-primary mb-2" />
              <h3 className="font-bold text-xl">Student View</h3>
              <p className="text-muted-foreground mt-1">Track buses and view routes.</p>
            </a>
          </Link>
          <Link href="/driver" passHref legacyBehavior>
            <a className="flex flex-col items-center justify-center p-6 bg-secondary/50 hover:bg-secondary rounded-lg transition-colors text-center">
              <Users className="h-12 w-12 text-primary mb-2" />
              <h3 className="font-bold text-xl">Driver View</h3>
              <p className="text-muted-foreground mt-1">Manage your route and broadcast location.</p>
            </a>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
