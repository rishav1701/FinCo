
'use client';

import { collection } from 'firebase/firestore';
import { useFirebase, useUser, useMemoFirebase } from '@/firebase';
import { useCollection } from '@/firebase/firestore/use-collection';
import type { MonthlySummary } from './use-budget';

export function useMonthlySummaries() {
    const { firestore } = useFirebase();
    const { user, isUserLoading } = useUser();

    const summariesCollectionRef = useMemoFirebase(() => {
        if (!user || !firestore) return null;
        return collection(firestore, 'users', user.uid, 'monthlySummaries');
    }, [user, firestore]);

    const { data: summaries, isLoading: isSummariesLoading, error } = useCollection<MonthlySummary>(summariesCollectionRef);

    return {
        summaries,
        loading: isUserLoading || isSummariesLoading,
        error,
    };
}
