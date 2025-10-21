"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { getCurrencyExchangeRate } from "@/ai/flows/currency-exchange";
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
import { Loader2, Sparkles, ArrowRightLeft } from "lucide-react";
import { currencies } from "@/lib/currencies";

const formSchema = z.object({
  amount: z.coerce.number().positive("Amount must be positive."),
  fromCurrency: z.string(),
  toCurrency: z.string(),
});

export function CurrencyExchange() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ rate: number; convertedAmount: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [numberingSystem, setNumberingSystem] = useState("en-US");

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      amount: 100,
      fromCurrency: "USD",
      toCurrency: "EUR",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (values.fromCurrency === values.toCurrency) {
      setError("From and To currencies cannot be the same.");
      setResult(null);
      return;
    }
    setLoading(true);
    setResult(null);
    setError(null);
    try {
      const response = await getCurrencyExchangeRate({
        fromCurrency: values.fromCurrency,
        toCurrency: values.toCurrency,
      });
      const convertedAmount = values.amount * response.rate;
      setResult({ rate: response.rate, convertedAmount });
    } catch (e) {
      console.error(e);
      setError("Sorry, an error occurred while fetching the exchange rate.");
    } finally {
      setLoading(false);
    }
  }

  const formatCurrency = (value: number, currencyCode: string) => {
    return new Intl.NumberFormat(numberingSystem, { 
      style: 'currency', 
      currency: currencyCode,
      currencyDisplay: 'symbol' 
    }).format(value);
  }

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline">Currency Exchange</CardTitle>
        <CardDescription>
          Get real-time exchange rates and convert currencies using AI.
        </CardDescription>
      </CardHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent className="grid gap-6">
             <div className="space-y-2">
                <FormLabel>Numbering System</FormLabel>
                <Select value={numberingSystem} onValueChange={setNumberingSystem}>
                    <SelectTrigger className="md:w-1/3">
                        <SelectValue placeholder="Select numbering system" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="en-US">International (Millions)</SelectItem>
                        <SelectItem value="en-IN">Indian (Lakhs, Crores)</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
                 <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="fromCurrency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>From</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a currency" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {currencies.map((c) => (
                            <SelectItem key={c.code} value={c.code}>
                              {c.code} - {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="toCurrency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>To</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a currency" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {currencies.map((c) => (
                            <SelectItem key={c.code} value={c.code}>
                              {c.code} - {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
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
                  <Loader2 className="animate-spin" /> Converting...
                </>
              ) : (
                <>
                  <ArrowRightLeft className="mr-2 h-4 w-4" /> Convert
                </>
              )}
            </Button>
          </CardFooter>
        </form>
      </Form>
      {error && <CardContent><p className="text-destructive">{error}</p></CardContent>}
      {result && (
        <CardContent className="space-y-4">
          <h3 className="text-lg font-semibold font-headline">Conversion Result</h3>
          <div className="p-4 bg-muted/50 rounded-lg border">
            <p className="text-sm text-muted-foreground">
              Exchange Rate: 1 {form.getValues("fromCurrency")} = {result.rate.toFixed(4)} {form.getValues("toCurrency")}
            </p>
            <p className="text-2xl font-bold">
              {formatCurrency(result.convertedAmount, form.getValues("toCurrency"))}
            </p>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
