
'use client';

import { doc, setDoc } from 'firebase/firestore';
import { useDoc, useFirebase, useUser } from '@/firebase';
import { useMemo } from 'react';

export interface UserProfile {
  firstName: string;
  lastName: string;
  preferredNumberSystem: 'International' | 'Indian';
  preferredCurrency: string;
}

export function useUserProfile() {
  const { firestore } = useFirebase();
  const { user, isUserLoading } = useUser();

  const profileRef = useMemo(() => {
    if (!user || !firestore) return null;
    return doc(firestore, 'users', user.uid);
  }, [user, firestore]);

  const { data: profile, isLoading: isProfileLoading, error } = useDoc<UserProfile>(profileRef);

  const updateProfile = async (newProfileData: Partial<UserProfile>) => {
    if (!profileRef) {
      throw new Error("User profile reference is not available.");
    }
    // Non-blocking update
    setDoc(profileRef, newProfileData, { merge: true }).catch(err => {
      console.error("Failed to update profile", err);
      // Here you could emit a global error or show a toast
    });
  };

  return {
    profile,
    loading: isUserLoading || isProfileLoading,
    error,
    updateProfile,
  };
}
