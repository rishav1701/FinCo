
'use client';

import { doc, setDoc } from 'firebase/firestore';
import { useFirebase, useUser, errorEmitter, FirestorePermissionError, useMemoFirebase } from '@/firebase';

export interface UserProfile {
  firstName: string;
  lastName: string;
  preferredNumberSystem: 'International' | 'Indian';
  preferredCurrency: string;
}

export function useUserProfile() {
  const { firestore } = useFirebase();
  const { user, isUserLoading } = useUser();

  const profileRef = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return doc(firestore, 'users', user.uid);
  }, [user, firestore]);

  const { data: profile, isLoading: isProfileLoading, error, ...rest } = useDoc<UserProfile>(profileRef);

  const updateProfile = async (newProfileData: Partial<UserProfile>) => {
    if (!profileRef) {
      throw new Error("User profile reference is not available.");
    }
    // Non-blocking update with contextual error handling
    setDoc(profileRef, newProfileData, { merge: true }).catch(err => {
      const permissionError = new FirestorePermissionError({
          path: profileRef.path,
          operation: 'update',
          requestResourceData: newProfileData,
      });
      errorEmitter.emit('permission-error', permissionError);
    });
  };

  return {
    profile,
    loading: isUserLoading || isProfileLoading,
    error,
    updateProfile,
    ...rest
  };
}


import { useDoc } from '@/firebase';
