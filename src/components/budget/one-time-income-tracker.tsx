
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
import { useBudget, type OtherIncome } from '@/hooks/use-budget';
import { useUserProfile } from '@/hooks/use-user-profile';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { ScrollArea } from '../ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

const incomeFormSchema = z.object({
  name: z.string().min(1, 'Income source name is required.'),
  amount: z.coerce.number().min(0.01, 'Amount must be greater than 0.'),
});

type IncomeFormValues = z.infer<typeof incomeFormSchema>;

export function OneTimeIncomeTracker() {
  const { budget, addOtherIncome, removeOtherIncome } = useBudget();
  const { profile } = useUserProfile();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<IncomeFormValues>({
    resolver: zodResolver(incomeFormSchema),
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

  const currentMonthIncomes = React.useMemo(() => {
    return budget?.otherIncome
      ?.filter(income => {
          if (income.type !== 'one-time' || !income.date) return false;
          const incomeDate = new Date(income.date);
          return incomeDate.getFullYear() === today.getFullYear() && incomeDate.getMonth() === today.getMonth();
      })
      .sort((a, b) => new Date(b.date!).getTime() - new Date(a.date!).getTime()) || [];
  }, [budget?.otherIncome, today]);

  async function onSubmit(data: IncomeFormValues) {
    setIsSubmitting(true);
    try {
      const newIncome: OtherIncome = {
        ...data,
        type: 'one-time',
        date: new Date().toISOString(),
      };
      await addOtherIncome(newIncome);
      toast({
        title: 'Income Added',
        description: `${data.name} has been added to your income for this month.`,
      });
      form.reset();
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to add income. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }
  
  async function handleDelete(income: OtherIncome) {
    try {
        await removeOtherIncome(income);
        toast({
            title: "Income Removed",
            description: `${income.name} has been removed.`,
        });
    } catch (error) {
         toast({
            variant: "destructive",
            title: "Error",
            description: "Failed to remove income.",
        });
    }
  }


  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline">One-Time Income (This Month)</CardTitle>
        <CardDescription>Log any extra, non-recurring income for this month.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex items-start gap-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem className="flex-grow">
                  <FormLabel className="sr-only">Income Source</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Bonus, Gift" {...field} />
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
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="animate-spin" /> : <Plus />}
            </Button>
          </form>
        </Form>
      </CardContent>
       <CardContent>
        <h3 className="font-semibold mb-2">This Month's One-Time Incomes</h3>
         <ScrollArea className="h-48 rounded-md border">
            {currentMonthIncomes.length === 0 ? (
                <div className="text-center text-muted-foreground p-8">No one-time income logged for this month yet.</div>
            ) : (
                <Table>
                    <TableHeader>
                        <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Source</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead className="w-10"></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {currentMonthIncomes.map((income, index) => (
                        <TableRow key={index}>
                            <TableCell>{format(new Date(income.date!), 'MMM d')}</TableCell>
                            <TableCell>{income.name}</TableCell>
                            <TableCell className="text-right">{formatCurrency(income.amount)}</TableCell>
                            <TableCell>
                                <Button variant="ghost" size="icon" onClick={() => handleDelete(income)}>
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
