"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  predictInvestmentTrend,
  InvestmentTrendOutput,
} from "@/ai/flows/investment-trend-prediction";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  ChartContainer,
  ChartTooltipContent,
  ChartLegend,
} from "@/components/ui/chart";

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
import { Loader2, Sparkles, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

// Mock historical data. In a real app, this would be fetched from an API.
const historicalData = {
  gold: `Date,Price\n2014-01-01,1200\n2015-01-01,1180\n2016-01-01,1100\n2017-01-01,1250\n2018-01-01,1300\n2019-01-01,1400\n2020-01-01,1800\n2021-01-01,1750\n2022-01-01,1850\n2023-01-01,2000\n2024-01-01,2100`,
  silver: `Date,Price\n2014-01-01,20\n2015-01-01,16\n2016-01-01,14\n2017-01-01,17\n2018-01-01,16\n2019-01-01,15\n2020-01-01,25\n2021-01-01,24\n2022-01-01,23\n2023-01-01,24\n2024-01-01,28`,
};

const formSchema = z.object({
  assetType: z.string().default("gold"),
  predictionYears: z.coerce.number().min(1).max(20).int(),
});

type ChartData = { date: string; price: number };

export function InvestmentPredictor() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<InvestmentTrendOutput | null>(null);
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      assetType: "gold",
      predictionYears: 5,
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setLoading(true);
    setResult(null);
    setChartData([]);
    setError(null);
    try {
      const response = await predictInvestmentTrend({
        ...values,
        historicalData: historicalData[values.assetType as keyof typeof historicalData],
      });
      setResult(response);
      const parsedGraphData = JSON.parse(response.graphData);
      setChartData(parsedGraphData);
    } catch (e) {
      console.error(e);
      setError("Sorry, an error occurred while generating the prediction. The AI might be unavailable.");
    } finally {
      setLoading(false);
    }
  }

  const chartConfig = {
    price: {
      label: "Price (USD)",
      color: "hsl(var(--primary))",
    },
  };

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline">Investment Trend Prediction</CardTitle>
        <CardDescription>
          Use AI to forecast potential future trends for different assets based on historical data.
        </CardDescription>
      </CardHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent className="grid gap-6 md:grid-cols-2">
            <FormField
              control={form.control}
              name="assetType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Asset Type</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select an asset" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="gold">Gold</SelectItem>
                      <SelectItem value="silver">Silver</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="predictionYears"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Prediction Horizon (Years)</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
          <CardFooter>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="animate-spin" /> Predicting...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" /> Predict Trend
                </>
              )}
            </Button>
          </CardFooter>
        </form>
      </Form>
      {error && <CardContent><p className="text-destructive">{error}</p></CardContent>}
      {result && (
        <CardContent className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="font-headline">Predicted Trend for {form.getValues("assetType")}</CardTitle>
            </CardHeader>
            <CardContent>
              {chartData.length > 0 ? (
                <ChartContainer config={chartConfig} className="h-72 w-full">
                  <LineChart data={chartData}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} />
                    <YAxis
                      tickFormatter={(value) => `$${value}`}
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                    />
                    <Tooltip content={<ChartTooltipContent />} />
                    <Legend content={<ChartLegend />} />
                    <Line type="monotone" dataKey="price" stroke="var(--color-price)" strokeWidth={2} dot={false} />
                  </LineChart>
                </ChartContainer>
              ) : <p>Could not load chart data.</p>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
                <CardTitle className="font-headline">Trend Analysis</CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-sm whitespace-pre-wrap">{result.trendAnalysis}</p>
            </CardContent>
          </Card>
           <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Disclaimer</AlertTitle>
              <AlertDescription>
                {result.disclaimer}
              </AlertDescription>
            </Alert>
        </CardContent>
      )}
    </Card>
  );
}
