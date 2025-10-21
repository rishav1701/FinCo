
'use client';

import * as React from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useBudget, type Budget } from '@/hooks/use-budget';
import { useUserProfile } from '@/hooks/use-user-profile';
import { Loader2, Save, Plus, Trash2, Wallet } from 'lucide-react';

const emiSchema = z.object({
  name: z.string().min(1, 'EMI name is required.'),
  amount: z.coerce.number().min(0, 'EMI amount must be a positive number.'),
});

const budgetFormSchema = z.object({
  monthlyIncome: z.coerce.number().min(0, 'Monthly income must be a positive number.'),
  dailyExpenses: z.coerce.number().min(0, 'Daily expenses must be a positive number.'),
  emis: z.array(emiSchema),
});

type BudgetFormValues = z.infer<typeof budgetFormSchema>;

export function BudgetTracker() {
  const { budget, loading: isBudgetLoading, updateBudget } = useBudget();
  const { profile, loading: isProfileLoading } = useUserProfile();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetFormSchema),
    defaultValues: {
      monthlyIncome: 0,
      dailyExpenses: 0,
      emis: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'emis',
  });

  React.useEffect(() => {
    if (budget) {
      form.reset({
        monthlyIncome: budget.monthlyIncome || 0,
        dailyExpenses: budget.dailyExpenses || 0,
        emis: budget.emis || [],
      });
    }
  }, [budget, form]);

  const currency = profile?.preferredCurrency || 'USD';
  const numberingSystem = profile?.preferredNumberSystem === 'Indian' ? 'en-IN' : 'en-US';

  const formatCurrency = (value: number) => {
    if (isNaN(value)) return '';
    return new Intl.NumberFormat(numberingSystem, {
      style: 'currency',
      currency: currency,
      currencyDisplay: 'symbol',
    }).format(value);
  };

  async function onSubmit(data: BudgetFormValues) {
    setIsSubmitting(true);
    try {
      await updateBudget(data as Budget);
      toast({
        title: 'Budget Saved',
        description: 'Your budget has been saved successfully.',
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to save budget. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  const watchAllFields = form.watch();
  const totalEmis = watchAllFields.emis?.reduce((acc, emi) => acc + (Number(emi.amount) || 0), 0) ?? 0;
  const totalMonthlyExpenses = totalEmis + ((watchAllFields.dailyExpenses || 0) * 30);
  const remainingAmount = (watchAllFields.monthlyIncome || 0) - totalMonthlyExpenses;

  const isLoading = isBudgetLoading || isProfileLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-primary" size={48} />
      </div>
    );
  }

  return (
    <div className="grid md:grid-cols-2 gap-8">
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="font-headline">Budget Tracker</CardTitle>
          <CardDescription>Log your income and expenses to see your financial health.</CardDescription>
        </CardHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardContent className="space-y-6">
              <FormField
                control={form.control}
                name="monthlyIncome"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Monthly Income ({currency})</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="Enter your total monthly income" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="dailyExpenses"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Average Daily Expenses ({currency})</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="Enter your average daily spending" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div>
                <FormLabel>Equated Monthly Installments (EMIs)</FormLabel>
                <div className="space-y-4 pt-2">
                  {fields.map((field, index) => (
                    <div key={field.id} className="flex items-center gap-2">
                      <FormField
                        control={form.control}
                        name={`emis.${index}.name`}
                        render={({ field }) => (
                          <FormItem className="flex-grow">
                            <FormControl>
                              <Input placeholder="EMI Name (e.g., Car Loan)" {...field} />
                            </FormControl>
                             <FormMessage />
                          </FormItem>
                        )}
                      />
                       <FormField
                        control={form.control}
                        name={`emis.${index}.amount`}
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input type="number" placeholder="Amount" {...field} className="w-32" />
                            </FormControl>
                             <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => append({ name: '', amount: 0 })}
                  >
                    <Plus className="mr-2 h-4 w-4" /> Add EMI
                  </Button>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Save Budget
              </Button>
            </CardFooter>
          </form>
        </Form>
      </Card>
      
      <Card className="shadow-lg sticky top-24">
         <CardHeader>
            <CardTitle className="flex items-center gap-2 font-headline">
                <Wallet />
                Your Financial Summary
            </CardTitle>
            <CardDescription>Here's a breakdown of your monthly finances based on the data provided.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
             <div className="p-4 rounded-lg bg-background border">
                <p className="text-sm text-muted-foreground">Monthly Income</p>
                <p className="text-2xl font-bold">{formatCurrency(watchAllFields.monthlyIncome || 0)}</p>
            </div>
             <div className="p-4 rounded-lg bg-background border">
                <p className="text-sm text-muted-foreground">Total Monthly Expenses</p>
                <p className="text-2xl font-bold">{formatCurrency(totalMonthlyExpenses)}</p>
                 <div className="text-xs text-muted-foreground pt-1">
                    (EMIs: {formatCurrency(totalEmis)} + Daily: {formatCurrency((watchAllFields.dailyExpenses || 0) * 30)})
                </div>
            </div>
             <div className="p-4 rounded-lg bg-primary/10 border border-primary">
                <p className="text-sm text-primary/80">Amount Left</p>
                <p className="text-3xl font-bold text-primary">{formatCurrency(remainingAmount)}</p>
                 <p className="text-xs text-primary/70 pt-1">This is your potential monthly saving.</p>
            </div>
        </CardContent>
      </Card>
    </div>
  );
}
