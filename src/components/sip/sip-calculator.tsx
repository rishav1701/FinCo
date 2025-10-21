"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  explainSipAndCalculateReturns,
  SipExplanationAndCalculationOutput,
} from "@/ai/flows/sip-explanation-and-calculation";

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
import { Loader2, Sparkles } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { currencies } from "@/lib/currencies";

const formSchema = z.object({
  investmentAmount: z.coerce.number().positive("Amount must be positive."),
  investmentFrequency: z.string().default("monthly"),
  expectedRateOfReturn: z.coerce.number().positive("Rate must be positive.").max(100),
  investmentDuration: z.coerce.number().positive("Duration must be positive.").int(),
  currency: z.string().default("USD"),
});

export function SIPCalculator() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SipExplanationAndCalculationOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [currency, setCurrency] = useState("USD");
  const [numberingSystem, setNumberingSystem] = useState("en-US");

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      investmentAmount: 500,
      investmentFrequency: "monthly",
      expectedRateOfReturn: 12,
      investmentDuration: 10,
      currency: "USD",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setLoading(true);
    setResult(null);
    setError(null);
    setCurrency(values.currency);
    try {
      const response = await explainSipAndCalculateReturns(values);
      setResult(response);
    } catch (e) {
      console.error(e);
      setError("Sorry, an error occurred while calculating. Please try again.");
    } finally {
      setLoading(false);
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
        <CardTitle className="font-headline">SIP Calculator & Explainer</CardTitle>
        <CardDescription>
          Learn about Systematic Investment Plans (SIPs) and see your potential returns.
        </CardDescription>
      </CardHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
                <FormLabel>Numbering System</FormLabel>
                <Select value={numberingSystem} onValueChange={setNumberingSystem}>
                    <SelectTrigger className="md:w-1/2">
                        <SelectValue placeholder="Select numbering system" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="en-US">International (Millions)</SelectItem>
                        <SelectItem value="en-IN">Indian (Lakhs, Crores)</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="investmentAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Investment Amount</FormLabel>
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
                            <SelectValue placeholder="Select currency" />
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
                name="investmentFrequency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Frequency</FormLabel>
                     <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select frequency" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="monthly">Monthly</SelectItem>
                          <SelectItem value="quarterly">Quarterly</SelectItem>
                        </SelectContent>
                      </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="expectedRateOfReturn"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Expected Return Rate (% p.a.)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.1" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="investmentDuration"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Investment Duration (Years)</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="animate-spin" /> Calculating...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" /> Explain & Calculate
                </>
              )}
            </Button>
          </CardFooter>
        </form>
      </Form>
      {error && <CardContent><p className="text-destructive">{error}</p></CardContent>}
      {result && (
        <CardContent className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-medium">Total Investment</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{formatCurrency(result.totalInvestment)}</p>
              </CardContent>
            </Card>
            <Card className="bg-primary/10 border-primary">
              <CardHeader>
                <CardTitle className="text-base font-medium">Potential Returns</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-primary">{formatCurrency(result.potentialReturns)}</p>
              </CardContent>
            </Card>
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="font-headline">How SIPs Work</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-sm max-w-none">
              <p className="whitespace-pre-wrap">{result.sipExplanation}</p>
            </CardContent>
          </Card>
        </CardContent>
      )}
    </Card>
  );
}
