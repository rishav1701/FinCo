
'use client';

import { collection, doc, setDoc, getDocs } from 'firebase/firestore';
import { useFirebase, useUser, errorEmitter, FirestorePermissionError, useMemoFirebase } from '@/firebase';
import { useCollection } from '@/firebase/firestore/use-collection';

export interface EMI {
  name: string;
  amount: number;
}

export interface Budget {
  id?: string;
  monthlyIncome: number;
  dailyExpenses: number;
  emis: EMI[];
}

export function useBudget() {
  const { firestore } = useFirebase();
  const { user, isUserLoading } = useUser();

  const budgetCollectionRef = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return collection(firestore, 'users', user.uid, 'budgets');
  }, [user, firestore]);
  
  const { data: budgets, isLoading: isBudgetLoading, error, ...rest } = useCollection<Budget>(budgetCollectionRef);

  const budget = budgets?.[0]; // Assuming one budget document per user for now

  const updateBudget = async (newBudgetData: Omit<Budget, 'id'>) => {
    if (!budgetCollectionRef) {
      throw new Error("User budget reference is not available.");
    }

    // If a budget already exists, update it. Otherwise, create a new one.
    const docRef = budget?.id ? doc(budgetCollectionRef, budget.id) : doc(budgetCollectionRef);

    // Non-blocking update with contextual error handling
    setDoc(docRef, newBudgetData, { merge: true }).catch(err => {
      const permissionError = new FirestorePermissionError({
          path: docRef.path,
          operation: budget?.id ? 'update' : 'create',
          requestResourceData: newBudgetData,
      });
      errorEmitter.emit('permission-error', permissionError);
    });
  };

  return {
    budget,
    loading: isUserLoading || isBudgetLoading,
    error,
    updateBudget,
    ...rest
  };
}
