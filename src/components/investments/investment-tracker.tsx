"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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

import {
  Card,
  CardContent,
  CardDescription,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TrendingUp } from "lucide-react";

// Mock historical data. In a real app, this would be fetched from an API.
const historicalData = {
  gold: `Date,Price
2014-01-01,1200
2015-01-01,1180
2016-01-01,1100
2017-01-01,1250
2018-01-01,1300
2019-01-01,1400
2020-01-01,1800
2021-01-01,1750
2022-01-01,1850
2023-01-01,2000
2024-01-01,2100`,
  silver: `Date,Price
2014-01-01,20
2015-01-01,16
2016-01-01,14
2017-01-01,17
2018-01-01,16
2019-01-01,15
2020-01-01,25
2021-01-01,24
2022-01-01,23
2023-01-01,24
2024-01-01,28`,
};

const formSchema = z.object({
  assetType: z.string().default("gold"),
});

type ChartData = { date: string; price: number };

function parseCSV(csv: string): ChartData[] {
  if (!csv) return [];
  const lines = csv.split('\n').filter(line => line.trim() !== '');
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map(h => h.trim());
  const dateIndex = headers.indexOf('Date');
  const priceIndex = headers.indexOf('Price');

  if (dateIndex === -1 || priceIndex === -1) return [];

  return lines.slice(1).map(line => {
    const values = line.split(',').map(v => v.trim());
    const date = values[dateIndex];
    const price = parseFloat(values[priceIndex]);
    if (date && !isNaN(price)) {
      return { date, price };
    }
    return null;
  }).filter((d): d is ChartData => d !== null);
}


export function InvestmentTracker() {
  const [chartData, setChartData] = useState<ChartData[]>([]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      assetType: "gold",
    },
  });

  const assetType = form.watch("assetType");

  useEffect(() => {
    const data = historicalData[assetType as keyof typeof historicalData];
    const parsedData = parseCSV(data);
    setChartData(parsedData);
  }, [assetType]);

  const chartConfig = {
    price: {
      label: `Price (USD)`,
      color: "hsl(var(--primary))",
    },
  };

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline flex items-center gap-2"><TrendingUp/> Historical Investment Trends</CardTitle>
        <CardDescription>
          Track the historical performance of different assets.
        </CardDescription>
      </CardHeader>
      <Form {...form}>
        <form>
          <CardContent className="grid gap-6 md:grid-cols-3">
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
          </CardContent>
        </form>
      </Form>
      <CardContent className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="font-headline">Historical Price for {form.getValues("assetType")}</CardTitle>
            </CardHeader>
            <CardContent>
              {chartData.length > 0 ? (
                <ChartContainer config={chartConfig} className="h-72 w-full">
                  <LineChart data={chartData}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} tickFormatter={(value) => new Date(value).getFullYear().toString()}/>
                    <YAxis
                      tickFormatter={(value) => `$${value}`}
                      tickLine={false}
      axisLine={false}
                      tickMargin={8}
                    />
                    <Tooltip content={<ChartTooltipContent />} />
                    <Legend content={<ChartLegend />} />
                    <Line type="monotone" dataKey="price" stroke="var(--color-price)" strokeWidth={2} dot={false} name="Price" />
                  </LineChart>
                </ChartContainer>
              ) : <p>Could not load chart data.</p>}
            </CardContent>
          </Card>
        </CardContent>
    </Card>
  );
}
