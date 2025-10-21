
'use client';

import { collection, doc, setDoc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { useFirebase, useUser, errorEmitter, FirestorePermissionError, useMemoFirebase } from '@/firebase';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useMemo } from 'react';

export interface EMI {
  name: string;
  amount: number;
}

export interface DailyExpense {
    name: string;
    amount: number;
    date: string; // ISO 8601 string
}

export interface Budget {
  id?: string;
  monthlyIncome: number;
  emis: EMI[];
  dailyExpenses?: DailyExpense[];
}

export function useBudget() {
  const { firestore } = useFirebase();
  const { user, isUserLoading } = useUser();

  const budgetCollectionRef = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return collection(firestore, 'users', user.uid, 'budgets');
  }, [user, firestore]);
  
  const { data: budgets, isLoading: isBudgetLoading, error, ...rest } = useCollection<Budget>(budgetCollectionRef);

  const budget = useMemo(() => {
    if (!budgets || budgets.length === 0) return undefined;
    const rawBudget = budgets[0];
    // Ensure dailyExpenses is always an array
    return {
      ...rawBudget,
      dailyExpenses: Array.isArray(rawBudget.dailyExpenses) ? rawBudget.dailyExpenses : [],
    };
  }, [budgets]);

  const updateBudget = (newBudgetData: Partial<Omit<Budget, 'id' | 'dailyExpenses'>>) => {
    if (!budgetCollectionRef) {
      throw new Error("User budget reference is not available.");
    }

    // If a budget already exists, update it. Otherwise, create a new one.
    const docRef = budget?.id ? doc(budgetCollectionRef, budget.id) : doc(budgetCollectionRef);
    
    // Ensure dailyExpenses is initialized if creating a new budget
    const dataToSet = budget?.id 
        ? newBudgetData 
        : { ...newBudgetData, dailyExpenses: [] };


    setDoc(docRef, dataToSet, { merge: true }).catch(err => {
      const permissionError = new FirestorePermissionError({
          path: docRef.path,
          operation: budget?.id ? 'update' : 'create',
          requestResourceData: newBudgetData,
      });
      errorEmitter.emit('permission-error', permissionError);
    });
  };
  
  const addDailyExpense = (expense: DailyExpense) => {
    if (!budget?.id || !budgetCollectionRef) {
        throw new Error("Budget must be created before adding expenses.");
    }
    const docRef = doc(budgetCollectionRef, budget.id);
    updateDoc(docRef, {
        dailyExpenses: arrayUnion(expense)
    }).catch(err => {
        const permissionError = new FirestorePermissionError({
            path: docRef.path,
            operation: 'update',
            requestResourceData: { dailyExpenses: arrayUnion(expense) },
        });
        errorEmitter.emit('permission-error', permissionError);
    });
  };

  const removeDailyExpense = (expense: DailyExpense) => {
     if (!budget?.id || !budgetCollectionRef) {
        throw new Error("Budget not found.");
    }
    const docRef = doc(budgetCollectionRef, budget.id);
    updateDoc(docRef, {
        dailyExpenses: arrayRemove(expense)
    }).catch(err => {
        const permissionError = new FirestorePermissionError({
            path: docRef.path,
            operation: 'update',
            requestResourceData: { dailyExpenses: arrayRemove(expense) },
        });
        errorEmitter.emit('permission-error', permissionError);
    });
  }


  return {
    budget,
    loading: isUserLoading || isBudgetLoading,
    error,
    updateBudget,
    addDailyExpense,
    removeDailyExpense,
    ...rest
  };
}
