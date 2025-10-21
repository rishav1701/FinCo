
'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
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
import { useBudget, type DailyExpense } from '@/hooks/use-budget';
import { useUserProfile } from '@/hooks/use-user-profile';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { ScrollArea } from '../ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

const expenseFormSchema = z.object({
  name: z.string().min(1, 'Expense name is required.'),
  amount: z.coerce.number().min(0.01, 'Amount must be greater than 0.'),
});

type ExpenseFormValues = z.infer<typeof expenseFormSchema>;

export function DailyExpenseTracker() {
  const { budget, addDailyExpense, removeDailyExpense } = useBudget();
  const { profile } = useUserProfile();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      name: '',
      amount: 0,
    },
  });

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
  
  const today = new Date();
  const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const currentMonthExpenses = React.useMemo(() => {
    return budget?.dailyExpenses
      ?.filter(expense => new Date(expense.date) >= firstDayOfMonth)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()) || [];
  }, [budget?.dailyExpenses, firstDayOfMonth]);

  async function onSubmit(data: ExpenseFormValues) {
    setIsSubmitting(true);
    try {
      const newExpense: DailyExpense = {
        ...data,
        date: new Date().toISOString(),
      };
      await addDailyExpense(newExpense);
      toast({
        title: 'Expense Added',
        description: `${data.name} has been added to your daily expenses.`,
      });
      form.reset();
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to add expense. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }
  
  async function handleDelete(expense: DailyExpense) {
    try {
        await removeDailyExpense(expense);
        toast({
            title: "Expense Removed",
            description: `${expense.name} has been removed.`,
        });
    } catch (error) {
         toast({
            variant: "destructive",
            title: "Error",
            description: "Failed to remove expense.",
        });
    }
  }


  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline">Daily Expenses</CardTitle>
        <CardDescription>Log your expenses for this month as they happen.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex items-start gap-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem className="flex-grow">
                  <FormLabel className="sr-only">Expense Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Coffee, Lunch" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="sr-only">Amount</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="Amount" {...field} className="w-32" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" disabled={isSubmitting} className='self-start mt-2'>
              {isSubmitting ? <Loader2 className="animate-spin" /> : <Plus />}
            </Button>
          </form>
        </Form>
      </CardContent>
       <CardContent>
        <h3 className="font-semibold mb-2">This Month's Expenses</h3>
         <ScrollArea className="h-72 rounded-md border">
            {currentMonthExpenses.length === 0 ? (
                <div className="text-center text-muted-foreground p-8">No expenses logged for this month yet.</div>
            ) : (
                <Table>
                    <TableHeader>
                        <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Expense</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead className="w-10"></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {currentMonthExpenses.map((expense, index) => (
                        <TableRow key={index}>
                            <TableCell>{format(new Date(expense.date), 'MMM d')}</TableCell>
                            <TableCell>{expense.name}</TableCell>
                            <TableCell className="text-right">{formatCurrency(expense.amount)}</TableCell>
                            <TableCell>
                                <Button variant="ghost" size="icon" onClick={() => handleDelete(expense)}>
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                            </TableCell>
                        </TableRow>
                        ))}
                    </TableBody>
                </Table>
            )}
         </ScrollArea>
       </CardContent>
    </Card>
  );
}
