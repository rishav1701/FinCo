
'use client';

import { collection, doc, setDoc, updateDoc, arrayUnion, arrayRemove, addDoc } from 'firebase/firestore';
import { useFirebase, useUser, errorEmitter, FirestorePermissionError, useMemoFirebase } from '@/firebase';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useMemo, useEffect } from 'react';

export interface EMI {
  name: string;
  amount: number;
}

export interface OtherIncome {
    name: string;
    amount: number;
    type: 'monthly' | 'one-time';
    date?: string; // ISO string, only for one-time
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
  otherIncome?: OtherIncome[];
  dailyExpenses?: DailyExpense[];
  lastRolloverDate?: string;
  lastMonthCarryOver?: number;
}

export interface MonthlySummary {
    year: number;
    month: number;
    totalIncome: number;
    totalExpenses: number;
    amountSaved: number;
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
    return {
      ...rawBudget,
      otherIncome: Array.isArray(rawBudget.otherIncome) ? rawBudget.otherIncome : [],
      dailyExpenses: Array.isArray(rawBudget.dailyExpenses) ? rawBudget.dailyExpenses : [],
      lastMonthCarryOver: rawBudget.lastMonthCarryOver || 0,
    };
  }, [budgets]);

  useEffect(() => {
    if (!budget || !budget.id || !budgetCollectionRef || !user || !firestore) return;

    const today = new Date();
    const lastRollover = budget.lastRolloverDate ? new Date(budget.lastRolloverDate) : new Date(0);
    
    // Check if it's a new month since the last rollover
    if (today.getFullYear() > lastRollover.getFullYear() || today.getMonth() > lastRollover.getMonth()) {
        const prevMonth = new Date(today.getFullYear(), today.getMonth(), 0); // Last day of previous month
        const prevMonthYear = prevMonth.getFullYear();
        const prevMonthMonth = prevMonth.getMonth();

        const totalEmis = budget.emis?.reduce((acc, emi) => acc + emi.amount, 0) || 0;

        const prevMonthDailyExpenses = budget.dailyExpenses
            ?.filter(expense => {
                const expenseDate = new Date(expense.date);
                return expenseDate.getFullYear() === prevMonthYear && expenseDate.getMonth() === prevMonthMonth;
            })
            .reduce((acc, expense) => acc + expense.amount, 0) || 0;
        
        const prevMonthTotalExpenses = totalEmis + prevMonthDailyExpenses;

        const monthlyRecurringIncome = budget.otherIncome
            ?.filter(income => income.type === 'monthly')
            .reduce((acc, income) => acc + income.amount, 0) || 0;

        const oneTimeIncomePrevMonth = budget.otherIncome
            ?.filter(income => {
                if (income.type !== 'one-time' || !income.date) return false;
                const incomeDate = new Date(income.date);
                return incomeDate.getFullYear() === prevMonthYear && incomeDate.getMonth() === prevMonthMonth;
            })
            .reduce((acc, income) => acc + income.amount, 0) || 0;
        
        const previousMonthTotalIncome = (budget.monthlyIncome || 0) + (budget.lastMonthCarryOver || 0) + monthlyRecurringIncome + oneTimeIncomePrevMonth;

        const prevMonthRemaining = previousMonthTotalIncome - prevMonthTotalExpenses;
        
        // --- Create and save monthly summary ---
        const summary: MonthlySummary = {
            year: prevMonthYear,
            month: prevMonthMonth,
            totalIncome: previousMonthTotalIncome,
            totalExpenses: prevMonthTotalExpenses,
            amountSaved: prevMonthRemaining
        };

        const summariesColRef = collection(firestore, 'users', user.uid, 'monthlySummaries');
        addDoc(summariesColRef, summary).catch(err => {
             const permissionError = new FirestorePermissionError({
                path: summariesColRef.path,
                operation: 'create',
                requestResourceData: summary,
            });
            errorEmitter.emit('permission-error', permissionError);
        });
        // --- End of summary logic ---


        const docRef = doc(budgetCollectionRef, budget.id);
        const updateData = {
            lastMonthCarryOver: prevMonthRemaining,
            lastRolloverDate: today.toISOString(),
        };

        updateDoc(docRef, updateData).catch(err => {
            const permissionError = new FirestorePermissionError({
                path: docRef.path,
                operation: 'update',
                requestResourceData: updateData,
            });
            errorEmitter.emit('permission-error', permissionError);
        });
    }

  }, [budget, budgetCollectionRef, user, firestore]);

  const updateBudget = (newBudgetData: Partial<Omit<Budget, 'id' | 'dailyExpenses' | 'lastRolloverDate' | 'lastMonthCarryOver'>>) => {
    if (!budgetCollectionRef) {
      throw new Error("User budget reference is not available.");
    }

    const docRef = budget?.id ? doc(budgetCollectionRef, budget.id) : doc(budgetCollectionRef);
    
    const dataToSet = budget?.id 
        ? newBudgetData 
        : { 
            ...newBudgetData,
            otherIncome: [],
            dailyExpenses: [], 
            lastMonthCarryOver: 0,
            lastRolloverDate: new Date().toISOString()
          };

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
  
  const addOtherIncome = (income: OtherIncome) => {
    if (!budget?.id || !budgetCollectionRef) {
        throw new Error("Budget must be created before adding income.");
    }
    const docRef = doc(budgetCollectionRef, budget.id);
    updateDoc(docRef, {
        otherIncome: arrayUnion(income)
    }).catch(err => {
        const permissionError = new FirestorePermissionError({
            path: docRef.path,
            operation: 'update',
            requestResourceData: { otherIncome: arrayUnion(income) },
        });
        errorEmitter.emit('permission-error', permissionError);
    });
  };

  const removeOtherIncome = (income: OtherIncome) => {
     if (!budget?.id || !budgetCollectionRef) {
        throw new Error("Budget not found.");
    }
    const docRef = doc(budgetCollectionRef, budget.id);
    updateDoc(docRef, {
        otherIncome: arrayRemove(income)
    }).catch(err => {
        const permissionError = new FirestorePermissionError({
            path: docRef.path,
            operation: 'update',
            requestResourceData: { otherIncome: arrayRemove(income) },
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
    addOtherIncome,
    removeOtherIncome,
    ...rest
  };
}
