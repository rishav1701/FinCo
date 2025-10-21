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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Calculator } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { currencies } from "@/lib/currencies";

const formSchema = z.object({
  principal: z.coerce.number().positive("Principal must be positive."),
  rate: z.coerce.number().positive("Interest rate must be positive.").max(100),
  term: z.coerce.number().positive("Term must be positive.").int(),
  compoundFrequency: z.coerce.number().positive().int().default(12),
  currency: z.string().default("USD"),
});

type DepositResult = {
  futureValue: number;
  totalInterest: number;
  schedule: {
    year: number;
    interest: number;
    endBalance: number;
  }[];
};

export function DepositCalculator() {
  const [result, setResult] = useState<DepositResult | null>(null);
  const [currency, setCurrency] = useState("USD");
  const [numberingSystem, setNumberingSystem] = useState("en-US");

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      principal: 10000,
      rate: 4,
      term: 5,
      currency: "USD",
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    const { principal, rate, term, compoundFrequency } = values;
    setCurrency(values.currency);
    const annualRate = rate / 100;
    
    const futureValue = principal * Math.pow(1 + annualRate / compoundFrequency, compoundFrequency * term);
    const totalInterest = futureValue - principal;

    let balance = principal;
    const schedule = [];
    for (let i = 1; i <= term; i++) {
        const yearStartBalance = balance;
        balance = balance * Math.pow(1 + annualRate / compoundFrequency, compoundFrequency);
        const interestForYear = balance - yearStartBalance;
        schedule.push({
            year: i,
            interest: interestForYear,
            endBalance: balance,
        });
    }

    setResult({
      futureValue,
      totalInterest,
      schedule,
    });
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
        <CardTitle className="font-headline">Deposit Calculator</CardTitle>
        <CardDescription>
          See how your savings can grow over time with compound interest.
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
            <div className="md:col-span-2 grid gap-6 md:grid-cols-2">
              <FormField
                control={form.control}
                name="principal"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Initial Deposit</FormLabel>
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
            </div>
            <FormField
              control={form.control}
              name="rate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Annual Interest Rate (%)</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.01" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="term"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Investment Term (Years)</FormLabel>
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
              <Calculator className="mr-2 h-4 w-4" /> Calculate Growth
            </Button>
          </CardFooter>
        </form>
      </Form>
      {result && (
        <CardContent className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-medium">Future Value</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{formatCurrency(result.futureValue)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-medium">Total Interest Earned</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{formatCurrency(result.totalInterest)}</p>
              </CardContent>
            </Card>
          </div>
          <div>
            <h3 className="text-lg font-semibold mb-2 font-headline">Year-by-Year Growth</h3>
            <ScrollArea className="h-72 rounded-md border">
              <Table>
                <TableHeader className="sticky top-0 bg-muted">
                  <TableRow>
                    <TableHead className="w-[100px]">Year</TableHead>
                    <TableHead>Interest Earned</TableHead>
                    <TableHead>End of Year Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.schedule.map((row) => (
                    <TableRow key={row.year}>
                      <TableCell>{row.year}</TableCell>
                      <TableCell>{formatCurrency(row.interest)}</TableCell>
                      <TableCell>{formatCurrency(row.endBalance)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
