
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useToast } from '@/hooks/use-toast';
import { useBudget, type Budget } from '@/hooks/use-budget';
import { useUserProfile } from '@/hooks/use-user-profile';
import { Loader2, Save, Plus, Trash2 } from 'lucide-react';
import { DailyExpenseTracker } from './daily-expense-tracker';

const emiSchema = z.object({
  name: z.string().min(1, 'EMI name is required.'),
  amount: z.coerce.number().min(0, 'EMI amount must be a positive number.'),
});

const otherIncomeSchema = z.object({
  name: z.string().min(1, 'Income source name is required.'),
  amount: z.coerce.number().min(0, 'Amount must be a positive number.'),
  type: z.enum(['monthly', 'one-time']),
  date: z.string().optional(),
});

const budgetFormSchema = z.object({
  monthlyIncome: z.coerce.number().min(0, 'Monthly income must be a positive number.'),
  emis: z.array(emiSchema),
  otherIncome: z.array(otherIncomeSchema),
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
      emis: [],
      otherIncome: [],
    },
  });

  const { fields: emiFields, append: appendEmi, remove: removeEmi } = useFieldArray({
    control: form.control,
    name: 'emis',
  });
  
  const { fields: otherIncomeFields, append: appendOtherIncome, remove: removeOtherIncome } = useFieldArray({
    control: form.control,
    name: 'otherIncome',
  });

  React.useEffect(() => {
    if (budget) {
      form.reset({
        monthlyIncome: budget.monthlyIncome || 0,
        emis: budget.emis || [],
        otherIncome: budget.otherIncome?.map(inc => ({...inc, date: inc.date || new Date().toISOString()})) || [],
      });
    }
  }, [budget, form]);

  const currency = profile?.preferredCurrency || 'USD';

  async function onSubmit(data: BudgetFormValues) {
    setIsSubmitting(true);
    try {
      const processedOtherIncome = data.otherIncome.map(income => {
        if (income.type === 'one-time') {
          return {...income, date: new Date().toISOString() };
        }
        return income;
      });

      await updateBudget({
        monthlyIncome: data.monthlyIncome,
        emis: data.emis,
        otherIncome: processedOtherIncome,
      });
      toast({
        title: 'Budget Saved',
        description: 'Your income, EMIs and other income have been saved successfully.',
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
       <div className="flex flex-col gap-8">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="font-headline">Income & EMIs</CardTitle>
            <CardDescription>Manage your fixed monthly income and installment payments.</CardDescription>
          </CardHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <CardContent className="space-y-6">
                <FormField
                  control={form.control}
                  name="monthlyIncome"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Main Monthly Income ({currency})</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="Enter your total monthly income" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div>
                  <FormLabel>Equated Monthly Installments (EMIs)</FormLabel>
                  <div className="space-y-4 pt-2">
                    {emiFields.map((field, index) => (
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
                        <Button type="button" variant="ghost" size="icon" onClick={() => removeEmi(index)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => appendEmi({ name: '', amount: 0 })}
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
        
        <Card className="shadow-lg">
            <CardHeader>
                <CardTitle className="font-headline">Other Income Sources</CardTitle>
                <CardDescription>Add recurring or one-time income you receive.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                 {otherIncomeFields.map((field, index) => (
                    <div key={field.id} className="p-4 border rounded-md space-y-4">
                        <div className="flex items-center gap-2">
                             <FormField
                                control={form.control}
                                name={`otherIncome.${index}.name`}
                                render={({ field }) => (
                                    <FormItem className="flex-grow">
                                        <FormLabel className="sr-only">Income Source</FormLabel>
                                        <FormControl><Input placeholder="e.g., Freelance Work" {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                                />
                            <FormField
                                control={form.control}
                                name={`otherIncome.${index}.amount`}
                                render={({ field }) => (
                                    <FormItem>
                                         <FormLabel className="sr-only">Amount</FormLabel>
                                        <FormControl><Input type="number" placeholder="Amount" {...field} className="w-32" /></FormControl>
                                         <FormMessage />
                                    </FormItem>
                                )}
                                />
                            <Button type="button" variant="ghost" size="icon" onClick={() => removeOtherIncome(index)}>
                                <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                        </div>
                        <FormField
                            control={form.control}
                            name={`otherIncome.${index}.type`}
                            render={({ field }) => (
                                <FormItem className="space-y-2">
                                     <FormLabel className="text-sm">Income Type</FormLabel>
                                    <FormControl>
                                        <RadioGroup
                                            onValueChange={field.onChange}
                                            defaultValue={field.value}
                                            className="flex gap-4"
                                            >
                                            <FormItem className="flex items-center space-x-2">
                                                <FormControl><RadioGroupItem value="monthly" id={`monthly-${index}`} /></FormControl>
                                                <FormLabel htmlFor={`monthly-${index}`} className="font-normal">Monthly Recurring</FormLabel>
                                            </FormItem>
                                            <FormItem className="flex items-center space-x-2">
                                                <FormControl><RadioGroupItem value="one-time" id={`one-time-${index}`} /></FormControl>
                                                <FormLabel htmlFor={`one-time-${index}`} className="font-normal">One-Time (This Month)</FormLabel>
                                            </FormItem>
                                        </RadioGroup>
                                    </FormControl>
                                </FormItem>
                            )}
                            />
                    </div>
                 ))}
                 <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => appendOtherIncome({ name: '', amount: 0, type: 'monthly' })}
                    >
                    <Plus className="mr-2 h-4 w-4" /> Add Income Source
                </Button>
            </CardContent>
             <CardFooter>
                <Button type="button" onClick={form.handleSubmit(onSubmit)} disabled={isSubmitting}>
                  {isSubmitting ? <Loader2 className="animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  Save Budget
                </Button>
              </CardFooter>
        </Card>
      </div>

      <DailyExpenseTracker />
    </div>
  );
}
