"use client";

import { useState, useEffect } from "react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { currencies } from "@/lib/currencies";

const formSchema = z.object({
  amount: z.coerce.number().positive("Loan amount must be positive."),
  rate: z.coerce.number().positive("Interest rate must be positive.").max(100),
  term: z.coerce.number().positive("Loan term must be positive.").int().optional(),
  currency: z.string().default("USD"),
  loanType: z.string().default("personal"),
  moratorium: z.coerce.number().min(0).int().optional(),
  courseDuration: z.coerce.number().min(0).int().optional(),
  monthlyPayment: z.coerce.number().positive("Monthly payment must be positive.").optional(),
});

type LoanResult = {
  monthlyPayment?: number;
  totalPayment: number;
  totalInterest: number;
  schedule: {
    month: number;
    principal: number;
    interest: number;
    remainingBalance: number;
  }[];
  termInMonths?: number;
};

export function LoanCalculator() {
  const [result, setResult] = useState<LoanResult | null>(null);
  const [currency, setCurrency] = useState("USD");
  const [calculationMode, setCalculationMode] = useState<"term" | "payment">("term");
  const [numberingSystem, setNumberingSystem] = useState("en-US");

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      amount: 100000,
      rate: 5,
      term: 10,
      currency: "USD",
      loanType: "personal",
      moratorium: 0,
      courseDuration: 0,
    },
  });

  const loanType = form.watch("loanType");
  const courseDuration = form.watch("courseDuration");

  useEffect(() => {
    if (loanType === 'educational' && courseDuration && courseDuration > 0) {
      form.setValue('moratorium', courseDuration * 12);
    }
  }, [courseDuration, loanType, form]);


  const handleTabChange = (value: string) => {
    setCalculationMode(value as "term" | "payment");
    setResult(null);
    if (value === "term") {
      form.reset({ ...form.getValues(), monthlyPayment: undefined, term: form.getValues().term || 10 });
    } else {
      form.reset({ ...form.getValues(), term: undefined, monthlyPayment: form.getValues().monthlyPayment || undefined});
    }
  };

  function onSubmit(values: z.infer<typeof formSchema>) {
    setCurrency(values.currency);

    let principal = values.amount;
    const annualRate = values.rate / 100;
    const monthlyRate = annualRate / 12;
    
    // Educational Loan Moratorium Logic
    let moratoriumPeriod = 0;
    if (values.loanType === "educational") {
        moratoriumPeriod = values.moratorium || 0;
        if (moratoriumPeriod > 0) {
            const moratoriumInterest = principal * annualRate * (moratoriumPeriod / 12);
            principal += moratoriumInterest;
        }
    }

    if (calculationMode === 'term' && values.term) {
        const numberOfPayments = values.term * 12;
        const monthlyPayment =
        (principal * monthlyRate) /
        (1 - Math.pow(1 + monthlyRate, -numberOfPayments));

        const totalPayment = monthlyPayment * numberOfPayments;
        const totalInterest = totalPayment - principal;

        let balance = principal;
        const schedule = [];
        for (let i = 1; i <= numberOfPayments; i++) {
            const interestForMonth = balance * monthlyRate;
            const principalForMonth = monthlyPayment - interestForMonth;
            balance -= principalForMonth;
            schedule.push({
                month: i,
                principal: principalForMonth,
                interest: interestForMonth,
                remainingBalance: balance > 0 ? balance : 0,
            });
        }
        setResult({ monthlyPayment, totalPayment, totalInterest, schedule });

    } else if (calculationMode === 'payment' && values.monthlyPayment) {
        if (values.monthlyPayment <= principal * monthlyRate) {
            form.setError("monthlyPayment", { message: "Payment must be > monthly interest."});
            setResult(null);
            return;
        }

        const numberOfPayments = -(Math.log(1 - (principal * monthlyRate) / values.monthlyPayment) / Math.log(1 + monthlyRate));
        const termInMonths = Math.ceil(numberOfPayments);

        const totalPayment = values.monthlyPayment * termInMonths;
        const totalInterest = totalPayment - principal;
        
        let balance = principal;
        const schedule = [];
        for (let i = 1; i <= termInMonths; i++) {
            const interestForMonth = balance * monthlyRate;
            let principalForMonth = values.monthlyPayment - interestForMonth;
            balance -= principalForMonth;

            if (balance < 0) {
                principalForMonth += balance;
                balance = 0;
            }

            schedule.push({
                month: i,
                principal: principalForMonth,
                interest: interestForMonth,
                remainingBalance: balance,
            });

             if (balance <= 0) {
                break;
            }
        }
        const finalTotalPayment = schedule.reduce((acc, row) => acc + row.principal + row.interest, 0);

        setResult({ termInMonths: schedule.length, totalPayment: finalTotalPayment, totalInterest: finalTotalPayment - values.amount, schedule });
    }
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
        <CardTitle className="font-headline">Advanced Loan Calculator</CardTitle>
        <CardDescription>
          Plan your loan repayment by calculating your EMI or loan tenure.
        </CardDescription>
      </CardHeader>
      <Tabs value={calculationMode} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="term">Calculate Monthly Payment</TabsTrigger>
            <TabsTrigger value="payment">Calculate Loan Term</TabsTrigger>
        </TabsList>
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
                name="amount"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Loan Amount</FormLabel>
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
                    name="loanType"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Loan Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Select a loan type" />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                            <SelectItem value="personal">Personal Loan</SelectItem>
                            <SelectItem value="home">Home Loan</SelectItem>
                            <SelectItem value="car">Car Loan</SelectItem>
                            <SelectItem value="educational">Educational Loan</SelectItem>
                            </SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                />

                {calculationMode === 'term' ? (
                     <FormField
                        control={form.control}
                        name="term"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Loan Term (Years)</FormLabel>
                            <FormControl>
                                <Input type="number" {...field} value={field.value || ''} />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                ) : (
                    <FormField
                        control={form.control}
                        name="monthlyPayment"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Desired Monthly Payment</FormLabel>
                            <FormControl>
                                <Input type="number" {...field} value={field.value || ''} />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                )}
               
                {loanType === "educational" && (
                    <>
                    <FormField
                        control={form.control}
                        name="courseDuration"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Course Duration (Years)</FormLabel>
                            <FormControl>
                            <Input type="number" placeholder="e.g., 4" {...field} value={field.value || ''} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="moratorium"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Moratorium Period (Months)</FormLabel>
                            <FormControl>
                            <Input type="number" placeholder="e.g., 48" {...field} value={field.value || ''} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                    </>
                )}
            </CardContent>
            <CardFooter>
                <Button type="submit">
                <Calculator className="mr-2 h-4 w-4" /> Calculate
                </Button>
            </CardFooter>
            </form>
        </Form>
      </Tabs>
      {result && (
        <CardContent className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            {calculationMode === 'term' && result.monthlyPayment ? (
                 <Card>
                    <CardHeader>
                        <CardTitle className="text-base font-medium">Monthly Payment</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold">{formatCurrency(result.monthlyPayment)}</p>
                    </CardContent>
                </Card>
            ) : result.termInMonths ? (
                 <Card>
                    <CardHeader>
                        <CardTitle className="text-base font-medium">Loan Term</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold">{Math.floor(result.termInMonths / 12)} years, {result.termInMonths % 12} months</p>
                    </CardContent>
                </Card>
            ) : null}
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-medium">Total Interest</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{formatCurrency(result.totalInterest)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-medium">Total Payment</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{formatCurrency(result.totalPayment)}</p>
              </CardContent>
            </Card>
          </div>
          {loanType === 'educational' && form.getValues('moratorium') > 0 && (
             <Alert>
                <AlertTitle>Educational Loan Details</AlertTitle>
                <AlertDescription>
                    A moratorium period of {form.getValues('moratorium')} months was applied. Simple interest accrued during this time has been added to your principal amount. Your EMI payments begin after this period.
                </AlertDescription>
            </Alert>
          )}
          <div>
            <h3 className="text-lg font-semibold mb-2 font-headline">Amortization Schedule</h3>
            <ScrollArea className="h-72 rounded-md border">
              <Table>
                <TableHeader className="sticky top-0 bg-muted">
                  <TableRow>
                    <TableHead className="w-[100px]">Month</TableHead>
                    <TableHead>Principal</TableHead>
                    <TableHead>Interest</TableHead>
                    <TableHead>Remaining Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.schedule.map((row) => (
                    <TableRow key={row.month}>
                      <TableCell>{row.month}</TableCell>
                      <TableCell>{formatCurrency(row.principal)}</TableCell>
                      <TableCell>{formatCurrency(row.interest)}</TableCell>
                      <TableCell>{formatCurrency(row.remainingBalance)}</TableCell>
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
