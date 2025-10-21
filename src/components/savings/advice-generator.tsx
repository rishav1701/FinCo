"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { getPersonalizedSavingsAdvice, PersonalizedSavingsAdviceInput, PersonalizedSavingsAdviceOutput } from "@/ai/flows/personalized-savings-advice";
import { PieChart, Pie, Cell, Tooltip } from "recharts";
import { ChartContainer, ChartTooltipContent } from "@/components/ui/chart";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Sparkles, Lightbulb, TrendingUp, PiggyBank } from "lucide-react";

const formSchema = z.object({
  income: z.coerce.number().min(0, "Income must be a positive number."),
  expenses: z.coerce.number().min(0, "Expenses must be a positive number."),
  savingsGoals: z.string().min(10, "Please describe your savings goals in a bit more detail."),
}).refine(data => data.income >= data.expenses, {
    message: "Income must be greater than or equal to expenses.",
    path: ["income"],
});


type ChartData = {
    name: string;
    value: number;
    fill: string;
};

const adviceIcons = [Lightbulb, TrendingUp, PiggyBank];

export function AdviceGenerator() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PersonalizedSavingsAdviceOutput | null>(null);
  const [chartData, setChartData] = useState<ChartData[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      income: 5000,
      expenses: 3500,
      savingsGoals: "I want to save for a down payment on a house in 5 years.",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setLoading(true);
    setResult(null);
    setChartData(null);
    setError(null);
    try {
      const adviceInput: PersonalizedSavingsAdviceInput = values;
      const response = await getPersonalizedSavingsAdvice(adviceInput);
      setResult(response);

      const savings = values.income - values.expenses;
      setChartData([
        { name: "Expenses", value: values.expenses, fill: "hsl(var(--muted))" },
        { name: "Savings", value: savings, fill: "hsl(var(--primary))" },
      ]);

    } catch (e) {
      console.error(e);
      setError("Sorry, I couldn't generate advice at the moment. Please try again later.");
    } finally {
      setLoading(false);
    }
  }
  
  const chartConfig = {
      savings: {
        label: "Savings",
        color: "hsl(var(--primary))",
      },
      expenses: {
        label: "Expenses",
        color: "hsl(var(--muted))",
      },
  };

  const savingsRate = form.getValues("income") > 0 
    ? ((form.getValues("income") - form.getValues("expenses")) / form.getValues("income")) * 100
    : 0;

  return (
    <div className="grid md:grid-cols-2 gap-8">
      <Card className="shadow-lg">
        <CardHeader>
            <CardTitle className="font-headline">Your Financial Details</CardTitle>
            <CardDescription>Enter your income, expenses, and goals to get personalized advice.</CardDescription>
        </CardHeader>
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                    control={form.control}
                    name="income"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Monthly Income ($)</FormLabel>
                        <FormControl>
                        <Input type="number" placeholder="e.g., 5000" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="expenses"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Monthly Expenses ($)</FormLabel>
                        <FormControl>
                        <Input type="number" placeholder="e.g., 3500" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                </div>
                <FormField
                control={form.control}
                name="savingsGoals"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Your Savings Goals</FormLabel>
                    <FormControl>
                        <Textarea
                        placeholder="e.g., Save for a car, vacation, or retirement"
                        {...field}
                        />
                    </FormControl>
                    <FormDescription>
                        The more detail you provide, the better the advice.
                    </FormDescription>
                    <FormMessage />
                    </FormItem>
                )}
                />
            </CardContent>
            <CardFooter>
                <Button type="submit" disabled={loading} className="w-full">
                {loading ? (
                    <>
                    <Loader2 className="animate-spin" />
                    Generating Advice...
                    </>
                ) : (
                    <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Get Advice & Analysis
                    </>
                )}
                </Button>
            </CardFooter>
            </form>
        </Form>
      </Card>

      <div className="space-y-8">
        {(result || error || chartData) && (
            <div className="grid grid-cols-2 gap-4">
                {chartData && 
                    <>
                        <Card className="shadow-lg">
                            <CardHeader>
                                <CardTitle className="font-headline text-lg">Financial Breakdown</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <ChartContainer config={chartConfig} className="h-48 w-full">
                                    <PieChart>
                                        <Tooltip content={<ChartTooltipContent hideLabel />} />
                                        <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={40} outerRadius={60} paddingAngle={5}>
                                            {chartData.map((entry) => (
                                                <Cell key={`cell-${entry.name}`} fill={entry.fill} />
                                            ))}
                                        </Pie>
                                    </PieChart>
                                </ChartContainer>
                            </CardContent>
                        </Card>
                        <Card className="shadow-lg">
                            <CardHeader>
                                <CardTitle className="font-headline text-lg">Savings Rate</CardTitle>
                                <CardDescription>The percentage of your income you are saving.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <p className="text-4xl font-bold text-primary">{savingsRate.toFixed(1)}%</p>
                            </CardContent>
                        </Card>
                    </>
                }
            </div>
        )}
        {error && <Card className="shadow-lg"><CardContent><p className="text-destructive pt-6">{error}</p></CardContent></Card>}
        {result?.advicePoints && (
            <div className="space-y-4">
                 <h2 className="text-xl font-bold font-headline">Your Personalized Advice</h2>
                {result.advicePoints.map((point, index) => {
                    const Icon = adviceIcons[index % adviceIcons.length];
                    return (
                        <Card key={index} className="shadow-lg">
                            <CardHeader className="flex-row items-center gap-4 space-y-0">
                                <div className="p-3 bg-primary/10 rounded-lg">
                                    <Icon className="w-6 h-6 text-primary" />
                                 </div>
                                <div>
                                    <CardTitle className="font-headline text-lg">{point.title}</CardTitle>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm text-muted-foreground">{point.advice}</p>
                            </CardContent>
                        </Card>
                    )
                })}
            </div>
        )}
      </div>
    </div>
  );
}