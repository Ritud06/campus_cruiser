
"use client";

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useParams, useRouter } from 'next/navigation';
import { mockRoutes, mockBuses } from '@/lib/data';
import { ConnectivityStatus } from '@/components/connectivity-status';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Wifi, WifiOff, Settings2, ArrowLeft, Locate } from 'lucide-react';
import type { MapViewProps } from '@/components/map/map-view';
import { CommentCard } from '@/components/shared/comment-card';
import { firestore } from '@/lib/firebase';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import type { Bus } from '@/lib/types';


const MapView = dynamic(() => import('@/components/map/map-view').then(mod => mod.MapView) as Promise<React.FC<MapViewProps>>, {
  ssr: false,
  loading: () => (
    <div
      style={{ height: '600px', width: '100%' }} // Ensure loading placeholder has dimensions
      className="flex items-center justify-center bg-muted rounded-lg shadow-lg border-2 border-border"
      data-ai-hint="map placeholder"
    >
      <p className="text-muted-foreground">Loading map...</p>
    </div>
  )
});

export default function StudentMapPage() {
  const params = useParams();
  const router = useRouter();
  const routeIdFromUrl = Array.isArray(params.routeId) ? params.routeId[0] : params.routeId;

  const [isOnline, setIsOnline] = useState(true);
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  
  const selectedRouteId = routeIdFromUrl === "all" ? null : routeIdFromUrl;

  // Initialize with an empty array and populate from Firestore.
  const [liveBuses, setLiveBuses] = useState<Bus[]>([]);

  const handleRouteSelect = (newRouteId: string) => {
    router.push(`/student/map/${newRouteId}`);
  };
  
  useEffect(() => {
    setCurrentTime(new Date());
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    if (typeof window !== 'undefined') {
        setIsOnline(navigator.onLine);
        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
    }

    // --- Firestore Real-time Listener ---
    const busLocationCollection = collection(firestore, 'bus_locations');
    
    // Listen to all bus locations. We can filter on the client if needed.
    const unsubscribe = onSnapshot(busLocationCollection, (snapshot) => {
      const updatedBuses = new Map(liveBuses.map(b => [b.id, b]));

      snapshot.docChanges().forEach((change) => {
        const busId = change.doc.id;
        const data = change.doc.data();

        if (change.type === "removed") {
          updatedBuses.delete(busId);
        } else { // "added" or "modified"
          const mockBus = mockBuses.find(b => b.id === busId);
          const newBusData: Bus = {
            id: busId,
            routeId: data.routeId || mockBus?.routeId,
            position: data.position,
            label: data.label || mockBus?.label || "Unknown Bus",
            bearing: data.bearing,
            lastUpdate: data.lastUpdate,
            speed: data.speed ?? null,
          };
          updatedBuses.set(busId, newBusData);
        }
      });
      
      setLiveBuses(Array.from(updatedBuses.values()));

    }, (error) => {
      console.error("Error listening to bus locations:", error);
    });

    return () => {
      clearInterval(timer);
      unsubscribe(); // Detach listener on cleanup
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      }
    };
  }, []); // Note: `liveBuses` is removed from deps to avoid re-subscribing on every update. The Map logic handles updates correctly.
  
  const selectedRouteName = selectedRouteId ? mockRoutes.find(r => r.id === selectedRouteId)?.name : "All Routes";

  return (
    <div className="flex flex-col space-y-6">
        <Card className="shadow-lg">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <Button variant="ghost" size="sm" onClick={() => router.push('/student')} className="mb-2">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Route Selection
                        </Button>
                        <CardTitle className="font-headline text-3xl">Campus Bus Tracker</CardTitle>
                        <CardDescription>
                            Showing live map for: <strong>{selectedRouteName}</strong>
                        </CardDescription>
                    </div>
                    <div className="text-right">
                        {currentTime && <p className="text-lg font-medium">{currentTime.toLocaleTimeString()}</p>}
                        <Button
                            onClick={() => setIsOnline(prev => !prev)}
                            variant="ghost"
                            size="sm"
                            className="mt-1 text-xs text-muted-foreground hover:text-foreground"
                            title="Developer: Toggle connection status"
                        >
                            {isOnline ? <WifiOff className="mr-1 h-3 w-3" /> : <Wifi className="mr-1 h-3 w-3" />}
                            Dev: Sim ({isOnline ? "Online" : "Offline"}) <Settings2 className="ml-1 h-3 w-3"/>
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="flex flex-col md:flex-row gap-4 items-start md:items-end">
                    <div className="flex-1 w-full">
                        <Label htmlFor="route-select-student" className="text-sm font-medium">Change Route</Label>
                        <Select onValueChange={handleRouteSelect} value={selectedRouteId || "all"}>
                            <SelectTrigger id="route-select-student" className="w-full">
                            <SelectValue placeholder="View All Routes" />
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
                </div>
                <ConnectivityStatus isOnline={isOnline} />
            </CardContent>
        </Card>

      <MapView
        key={`student-map-${selectedRouteId || 'all'}`}
        routes={mockRoutes}
        initialBuses={liveBuses}
        poorConnectivity={!isOnline}
        selectedRouteId={selectedRouteId}
        isInteractive={true}
        showUserLocation={false} 
        style={{ height: '600px', width: '100%' }}
      />

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="font-headline text-xl">Route Legend</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {mockRoutes.map(route => (
              <li key={route.id} className="flex items-center">
                <span
                  className="w-4 h-4 rounded-full mr-2 inline-block border border-border"
                  style={{ backgroundColor: route.color }}
                ></span>
                {route.name}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <CommentCard />
    </div>
  );
}
