
"use client";

import React from 'react';
import { useRouter } from 'next/navigation';
import { mockRoutes } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Map as MapIcon } from 'lucide-react';

function StudentDashboard() {
  const router = useRouter();

  const handleRouteSelect = (routeId: string) => {
    // Navigate to the new map page for the selected route
    if (routeId) {
      router.push(`/student/map/${routeId}`);
    }
  };

  return (
    <>
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="font-headline text-3xl">Campus Bus Tracker</CardTitle>
          <CardDescription>Select a route to view the live map and bus locations.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div>
              <Label htmlFor="route-select-student" className="text-sm font-medium">Select Route</Label>
              <Select onValueChange={handleRouteSelect}>
                <SelectTrigger id="route-select-student" className="w-full">
                  <SelectValue placeholder="Choose a route to track..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">View All Routes</SelectItem>
                  {mockRoutes.map(route => (
                    <SelectItem key={route.id} value={route.id}>
                      <div className="flex items-center">
                        <span
                          className="w-3 h-3 rounded-full mr-2 inline-block"
                          style={{ backgroundColor: route.color }}
                        ></span>
                        {route.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="text-right">
                <Button onClick={() => router.push('/student/map/all')}>
                    <MapIcon className="mr-2 h-4 w-4"/>
                    View Full Map
                </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  );
}


export default function StudentPage() {
  return (
    <div className="flex flex-col space-y-6">
      <StudentDashboard />
    </div>
  );
}
