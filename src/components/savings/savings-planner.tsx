"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calculator, Target } from "lucide-react";
import { currencies } from "@/lib/currencies";

const formSchema = z.object({
  goalAmount: z.coerce.number().positive("Goal amount must be positive."),
  currentSavings: z.coerce.number().min(0, "Current savings cannot be negative.").default(0),
  years: z.coerce.number().positive("Number of years must be positive.").int(),
  currency: z.string().default("USD"),
});

type SavingsResult = {
  requiredMonthly: number;
  requiredWeekly: number;
  requiredDaily: number;
};

export function SavingsPlanner() {
  const [result, setResult] = useState<SavingsResult | null>(null);
  const [currency, setCurrency] = useState("USD");
  const [numberingSystem, setNumberingSystem] = useState("en-US");

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      goalAmount: 20000,
      currentSavings: 1000,
      years: 3,
      currency: "USD",
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    setCurrency(values.currency);
    const amountToSave = values.goalAmount - values.currentSavings;
    if (amountToSave <= 0) {
        setResult({ requiredMonthly: 0, requiredWeekly: 0, requiredDaily: 0 });
        return;
    }
    const totalMonths = values.years * 12;
    const totalDays = values.years * 365.25;

    const requiredMonthly = amountToSave / totalMonths;
    const requiredDaily = amountToSave / totalDays;
    const requiredWeekly = requiredDaily * 7;
    
    setResult({ requiredMonthly, requiredWeekly, requiredDaily });
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat(numberingSystem, { 
      style: 'currency', 
      currency: currency,
      currencyDisplay: 'symbol'
    }).format(value);
  }

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline">Savings Goal Planner</CardTitle>
        <CardDescription>
          Figure out how much you need to save to reach your financial goals.
        </CardDescription>
      </CardHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
                <FormLabel>Numbering System</FormLabel>
                <Select value={numberingSystem} onValueChange={setNumberingSystem}>
                    <SelectTrigger>
                        <SelectValue placeholder="Select numbering system" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="en-US">International (Millions)</SelectItem>
                        <SelectItem value="en-IN">Indian (Lakhs, Crores)</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div></div>
            <FormField
              control={form.control}
              name="goalAmount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Savings Goal</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="currency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Currency</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a currency" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {currencies.map((c) => (
                        <SelectItem key={c.code} value={c.code}>{c.code} - {c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="currentSavings"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Current Savings</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="years"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>In how many years?</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
          <CardFooter>
            <Button type="submit">
              <Calculator className="mr-2 h-4 w-4" /> Create Plan
            </Button>
          </CardFooter>
        </form>
      </Form>
      {result && (
        <CardContent>
            <Card className="bg-muted/50">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 font-headline">
                        <Target />
                        Your Savings Plan
                    </CardTitle>
                    <CardDescription>To reach your goal, you need to save:</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-3">
                    <div className="p-4 rounded-lg bg-background text-center">
                        <p className="text-3xl font-bold">{formatCurrency(result.requiredDaily)}</p>
                        <p className="text-muted-foreground">Per Day</p>
                    </div>
                    <div className="p-4 rounded-lg bg-background text-center">
                        <p className="text-3xl font-bold">{formatCurrency(result.requiredWeekly)}</p>
                        <p className="text-muted-foreground">Per Week</p>
                    </div>
                    <div className="p-4 rounded-lg bg-background text-center">
                        <p className="text-3xl font-bold">{formatCurrency(result.requiredMonthly)}</p>
                        <p className="text-muted-foreground">Per Month</p>
                    </div>
                </CardContent>
            </Card>
        </CardContent>
      )}
    </Card>
  );
}
