
"use client";

import React, { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import type { Route, Bus, Point } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { CheckCircle, PlayCircle, StopCircle, Truck, Map as MapIconLucide, Loader2, AlertTriangle } from 'lucide-react';
import type { MapViewProps } from '@/components/map/map-view';
import type { User } from 'firebase/auth'; // Import User type
import { CommentCard } from '@/components/shared/comment-card';
import { firestore } from '@/lib/firebase';
import { doc, setDoc } from 'firebase/firestore';

const MapView = dynamic(() => import('@/components/map/map-view').then(mod => mod.MapView) as Promise<React.FC<MapViewProps>>, {
  ssr: false,
  loading: () => <div className="h-[500px] flex items-center justify-center bg-muted rounded-md text-muted-foreground"><p>Loading map...</p></div>
});

interface DriverPanelProps {
  routes: Route[];
  initialBuses: Bus[];
  user: User | null; 
}

export function DriverPanel({ routes, initialBuses, user }: DriverPanelProps) {
  const [selectedRouteId, setSelectedRouteId] = useState<string | undefined>(undefined);
  const [selectedBusId, setSelectedBusId] = useState<string | undefined>(undefined);
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const { toast } = useToast();
  
  const locationWatchIdRef = useRef<number | null>(null);

  const [mapBuses, setMapBuses] = useState<Bus[]>([]);

  useEffect(() => {
    // When the selected route changes, filter the buses for the map
    if (selectedRouteId) {
      const busesForRoute = initialBuses.filter(bus => bus.routeId === selectedRouteId);
      setMapBuses(busesForRoute);
      // If there's only one bus for the selected route, auto-select it.
      if (busesForRoute.length === 1) {
        setSelectedBusId(busesForRoute[0].id);
      } else {
        setSelectedBusId(undefined); // Reset if multiple buses or none
      }
    } else {
      setMapBuses([]);
      setSelectedBusId(undefined);
    }
  }, [selectedRouteId, initialBuses]);

  // Function to update bus location in Firestore
  const updateBusLocationInFirestore = async (busId: string, position: Point, bearing: number, driverEmail: string | null) => {
    if (!busId) return;

    const busDetails = initialBuses.find(b => b.id === busId);
    if (!busDetails) return;

    try {
      const busLocationRef = doc(firestore, 'bus_locations', busId);
      await setDoc(busLocationRef, {
        position,
        bearing,
        lastUpdate: Date.now(),
        driverEmail: driverEmail || 'unknown',
        routeId: busDetails.routeId,
        label: busDetails.label,
        speed: null, // Speed is not being tracked yet, setting to null.
      }, { merge: true });
    } catch (error) {
      console.error("Failed to update bus location in Firestore:", error);
      // Optionally, show a toast to the driver if updates fail
      toast({
          title: "Firestore Sync Failed",
          description: "Could not sync location. Check console for details.",
          variant: "destructive"
      });
    }
  };

  const handleStartBroadcast = () => {
    if (!selectedRouteId || !selectedBusId || !user) {
      toast({
        title: "Error",
        description: "Please select a route and a bus, and ensure you are signed in.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setLocationError(null);

    if (navigator.geolocation) {
      // Start watching location
      locationWatchIdRef.current = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude, heading } = position.coords;
          const newPosition: Point = { lat: latitude, lng: longitude };
          const newBearing = heading ?? 0;
          
          setMapBuses(prevBuses => 
            prevBuses.map(bus => 
              bus.id === selectedBusId 
                ? { ...bus, position: newPosition, bearing: newBearing } 
                : bus
            )
          );

          updateBusLocationInFirestore(selectedBusId, newPosition, newBearing, user.email);
          
          if (isLoading) {
             setIsLoading(false);
             setIsBroadcasting(true);
             toast({
                title: "Broadcasting Started",
                description: `Live location is being shared for bus: ${initialBuses.find(b => b.id === selectedBusId)?.label}.`,
                className: "bg-accent text-accent-foreground border-accent",
             });
          }
        },
        (error) => {
          console.error("Geolocation error:", error);
          let description = "Could not get location. This can happen on insecure (HTTP) connections or if you have previously denied location permissions for this site. Please check your browser settings.";
          if (error.code === 1) { // PERMISSION_DENIED
            description = "Location access was denied. Please enable location permissions for this site in your browser settings to start broadcasting.";
          } else if (error.code === 2) { // POSITION_UNAVAILABLE
            description = "Location information is unavailable. Please check your device's location services.";
          } else if (error.code === 3) { // TIMEOUT
            description = "Getting location timed out. Please try again in a moment.";
          }
          
          setLocationError(description);
          setIsLoading(false);
          setIsBroadcasting(false);
          handleStopBroadcast(); // Stop trying if there's an error
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      setIsLoading(false);
      setLocationError("Your browser does not support geolocation.");
    }
  };

  const handleStopBroadcast = () => {
    if (locationWatchIdRef.current !== null) {
      navigator.geolocation.clearWatch(locationWatchIdRef.current);
      locationWatchIdRef.current = null;
    }
    setIsBroadcasting(false);
    setIsLoading(false);
    if (!locationError) {
      toast({
        title: "Broadcasting Stopped",
        description: "Location sharing has been stopped.",
      });
    }
  };
  
  useEffect(() => {
    // Cleanup on component unmount
    return () => {
      if (locationWatchIdRef.current !== null) {
        navigator.geolocation.clearWatch(locationWatchIdRef.current);
      }
    };
  }, []);

  const selectedRouteObject = routes.find(r => r.id === selectedRouteId);
  const availableBusesForRoute = initialBuses.filter(bus => bus.routeId === selectedRouteId);

  return (
    <div className="space-y-6">
      <Card className="w-full mx-auto shadow-xl">
        <CardHeader>
          <CardTitle className="font-headline text-2xl flex items-center">
            <Truck className="mr-2 h-6 w-6 text-primary" /> Driver Control Panel
          </CardTitle>
          <CardDescription>Select your route and bus, then start broadcasting your location.</CardDescription>
          {user && <p className="text-sm text-muted-foreground">Welcome, {user.displayName || user.email}!</p>}
        </CardHeader>
        <CardContent className="space-y-6">
          {locationError && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Location Error</AlertTitle>
              <AlertDescription>{locationError}</AlertDescription>
            </Alert>
          )}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              {/* Route Selection */}
              <div className="space-y-2">
                <Label htmlFor="route-select-driver">Select Route</Label>
                <Select value={selectedRouteId} onValueChange={(value) => { setSelectedRouteId(value); setLocationError(null); }} disabled={isBroadcasting || isLoading}>
                  <SelectTrigger id="route-select-driver">
                    <SelectValue placeholder="Choose a route..." />
                  </SelectTrigger>
                  <SelectContent>
                    {routes.map(route => (
                      <SelectItem key={route.id} value={route.id}>
                        <div className="flex items-center">
                          <span className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: route.color }}></span>
                          {route.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Bus Selection */}
              {selectedRouteId && availableBusesForRoute.length > 0 && (
                <div className="space-y-2">
                  <Label htmlFor="bus-select-driver">Select Your Bus</Label>
                  <Select value={selectedBusId} onValueChange={setSelectedBusId} disabled={isBroadcasting || isLoading}>
                    <SelectTrigger id="bus-select-driver">
                      <SelectValue placeholder="Choose your bus..." />
                    </SelectTrigger>
                    <SelectContent>
                      {availableBusesForRoute.map(bus => (
                        <SelectItem key={bus.id} value={bus.id}>{bus.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            {/* Map Preview */}
            <div className="space-y-2">
              <Label className="flex items-center"><MapIconLucide className="mr-2 h-4 w-4 text-muted-foreground" /> Route Preview</Label>
              {selectedRouteId && selectedRouteObject ? (
                <MapView
                  key={`driver-map-${selectedRouteId}`}
                  routes={[selectedRouteObject]}
                  initialBuses={mapBuses}
                  poorConnectivity={false}
                  selectedRouteId={selectedRouteId}
                  isInteractive={true}
                  showUserLocation={true}
                  center={selectedRouteObject.stops[0]?.position}
                  zoom={14}
                  style={{ height: '500px', width: '100%' }}
                />
              ) : (
                <div className="h-[500px] flex items-center justify-center bg-muted rounded-md text-muted-foreground border">
                  <p>Select a route to preview it on the map.</p>
                </div>
              )}
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col sm:flex-row justify-between items-center space-y-2 sm:space-y-0 sm:space-x-3 pt-6 border-t">
          <div className="text-xs text-muted-foreground">
            Status: {isLoading ? "Starting..." : isBroadcasting ? "Broadcasting Live" : "Inactive"}
          </div>
          {isBroadcasting || isLoading ? (
            <Button onClick={handleStopBroadcast} variant="destructive" className="w-full sm:w-auto" disabled={!isBroadcasting && isLoading}>
              {isLoading ? <Loader2 className="animate-spin" /> : <StopCircle className="mr-2 h-5 w-5" />}
              {isLoading ? "Starting..." : "Stop Broadcasting"}
            </Button>
          ) : (
            <Button onClick={handleStartBroadcast} disabled={!selectedRouteId || !selectedBusId || !user} className="w-full sm:w-auto bg-accent hover:bg-accent/90 text-accent-foreground">
              <PlayCircle className="mr-2 h-5 w-5" /> Start Busing
            </Button>
          )}
        </CardFooter>
        {isBroadcasting && selectedRouteObject && (
          <div className="p-4 border-t text-sm text-center text-green-600 bg-green-50/50 rounded-b-md">
            <CheckCircle className="inline-block mr-2 h-5 w-5" />
            Broadcasting live location for: <strong>{initialBuses.find(b => b.id === selectedBusId)?.label}</strong> on <strong>{selectedRouteObject.name}</strong>
          </div>
        )}
      </Card>
      <CommentCard />
    </div>
  );
}

    