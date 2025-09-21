
// src/app/driver/page.tsx
"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { auth, firestore } from '@/lib/firebase'; // Assuming firebase is initialized in @/lib/firebase
import { GoogleAuthProvider, signInWithPopup, onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore'; // Import Firestore functions
import { DriverPanel } from '@/components/driver/driver-panel';
import { mockRoutes, mockBuses } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from '@/hooks/use-toast';

// Function to check driver authorization against Firestore
async function checkDriverAuthorization(user: User | null): Promise<boolean> {
  if (!user) return false;

  console.log("Checking authorization for user:", user.uid, user.email);

  try {
    // Document ID in 'drivers' collection is expected to be the user's UID
    const driverDocRef = doc(firestore, "drivers", user.uid);
    const driverDocSnap = await getDoc(driverDocRef);

    if (driverDocSnap.exists()) {
      // The document exists, meaning the UID is in our 'drivers' collection.
      // Optionally, check a specific field like: driverDocSnap.data().isAuthorized === true
      console.log("User is authorized as a driver.");
      return true;
    } else {
      // Document does not exist for this UID.
      console.log("User is NOT an authorized driver.");
      return false;
    }
  } catch (error) {
    console.error("Error checking driver authorization:", error);
    return false; // Deny authorization on error
  }
}


export default function DriverPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setIsLoading(true);
      if (user) {
        setCurrentUser(user);
        const authorized = await checkDriverAuthorization(user);
        setIsAuthorized(authorized);
        // Redirection or specific UI for unauthorized users will be handled in the render logic
      } else {
        setCurrentUser(null);
        setIsAuthorized(false);
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []); // Removed router from dependency array as it's stable

  const handleSignIn = async () => {
    setIsLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      // onAuthStateChanged will handle setting the user and re-checking authorization.
    } catch (error: any) {
      console.error("Error during sign-in:", error);
      if (error.code === 'auth/popup-closed-by-user') {
        toast({
            title: "Sign-in Cancelled",
            description: "You closed the sign-in window. Please try again when you're ready.",
        });
      } else {
        toast({
            title: "Authentication Error",
            description: `Sign-in failed: ${error.message || "Unknown error"}`,
            variant: "destructive"
        });
      }
      setIsLoading(false); // Ensure loading stops if sign-in fails before onAuthStateChanged triggers
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen py-8">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="mt-4 text-muted-foreground">Loading driver session...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen py-8 space-y-4">
        <h1 className="text-3xl font-bold font-headline">Driver Sign-In</h1>
        <p className="text-muted-foreground">Please sign in to start tracking.</p>
        <Button onClick={handleSignIn} size="lg" disabled={isLoading}>
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
            Sign In with Google
        </Button>
      </div>
    );
  }

  // User is authenticated, check if authorized
  if (!isAuthorized) {
     return (
      <div className="flex flex-col items-center justify-center min-h-screen py-8 space-y-4">
        <Alert variant="destructive" className="max-w-lg text-center">
          <AlertTitle>Access Denied</AlertTitle>
          <AlertDescription>
            You are not authorized to view the driver panel.
          </AlertDescription>
        </Alert>
        <Button onClick={() => router.push('/student')} variant="outline">Go to Student View</Button>
      </div>
    );
  }

  // User is authenticated and authorized
  return (
    <div className="flex flex-col w-full py-8">
      {/* Pass the authenticated user to DriverPanel */}
      <DriverPanel routes={mockRoutes} initialBuses={mockBuses} user={currentUser} />
    </div>
  );
}
