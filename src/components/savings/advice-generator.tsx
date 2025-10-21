"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { getPersonalizedSavingsAdvice, PersonalizedSavingsAdviceInput } from "@/ai/flows/personalized-savings-advice";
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
import { Loader2, Sparkles } from "lucide-react";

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

export function AdviceGenerator() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [chartData, setChartData] = useState<ChartData[] | null>(null);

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
    try {
      const adviceInput: PersonalizedSavingsAdviceInput = values;
      const response = await getPersonalizedSavingsAdvice(adviceInput);
      setResult(response.advice);

      const savings = values.income - values.expenses;
      setChartData([
        { name: "Expenses", value: values.expenses, fill: "hsl(var(--muted))" },
        { name: "Savings", value: savings, fill: "hsl(var(--primary))" },
      ]);

    } catch (error) {
      console.error(error);
      setResult("Sorry, I couldn't generate advice at the moment. Please try again later.");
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
    <>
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
          <CardFooter className="flex-col items-start gap-4">
            <Button type="submit" disabled={loading}>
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
            {chartData && (
                <div className="w-full grid md:grid-cols-2 gap-4">
                    <Card>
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
                    <Card>
                        <CardHeader>
                            <CardTitle className="font-headline text-lg">Savings Rate</CardTitle>
                            <CardDescription>The percentage of your income you are saving.</CardDescription>
                        </CardHeader>
                        <CardContent>
                             <p className="text-4xl font-bold text-primary">{savingsRate.toFixed(1)}%</p>
                        </CardContent>
                    </Card>
                </div>
            )}
            {result && (
              <div className="p-4 bg-muted/50 rounded-lg border w-full">
                <h3 className="font-semibold mb-2 font-headline">Your Personalized Advice:</h3>
                <p className="text-sm whitespace-pre-wrap">{result}</p>
              </div>
            )}
          </CardFooter>
        </form>
      </Form>
    </>
  );
}
