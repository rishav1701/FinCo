
'use client';

import * as React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useMonthlySummaries } from '@/hooks/use-monthly-summary';
import { useUserProfile } from '@/hooks/use-user-profile';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import { ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function MonthlyReportsChart() {
    const { summaries, loading: isLoadingSummaries } = useMonthlySummaries();
    const { profile, loading: isLoadingProfile } = useUserProfile();

    const chartData = React.useMemo(() => {
        if (!summaries) return [];
        return summaries
            .sort((a, b) => a.year - b.year || a.month - b.month)
            .map(summary => ({
                name: `${monthNames[summary.month]} ${summary.year}`,
                Income: summary.totalIncome,
                Expenses: summary.totalExpenses,
                Saved: summary.amountSaved,
            }));
    }, [summaries]);

    const numberingSystem = profile?.preferredNumberSystem === 'Indian' ? 'en-IN' : 'en-US';
    const currency = profile?.preferredCurrency || 'USD';

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat(numberingSystem, {
            style: 'currency',
            currency: currency,
            currencyDisplay: 'symbol',
            maximumFractionDigits: 0,
        }).format(value);
    };

    const chartConfig = {
      Income: {
        label: "Income",
        color: "hsl(var(--chart-2))",
      },
      Expenses: {
        label: "Expenses",
        color: "hsl(var(--chart-5))",
      },
      Saved: {
        label: "Saved",
        color: "hsl(var(--chart-1))",
      },
    } satisfies ChartConfig;


    if (isLoadingSummaries || isLoadingProfile) {
        return (
            <div className="flex items-center justify-center h-96">
                <Loader2 className="animate-spin text-primary" size={48} />
            </div>
        );
    }

    return (
        <Card className="shadow-lg">
            <CardHeader>
                <CardTitle className="font-headline">Monthly Financial Reports</CardTitle>
                <CardDescription>A summary of your income, expenses, and savings over time.</CardDescription>
            </CardHeader>
            <CardContent>
                {chartData.length > 0 ? (
                  <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
                    <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false}/>
                        <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
                        <YAxis tickFormatter={formatCurrency} width={80} tickLine={false} axisLine={false} />
                        <ChartTooltip 
                            cursor={false}
                            content={<ChartTooltipContent formatter={(value, name) => `${name}: ${formatCurrency(value as number)}`} />} 
                        />
                        <Legend />
                        <Bar dataKey="Income" fill="var(--color-Income)" radius={4} />
                        <Bar dataKey="Expenses" fill="var(--color-Expenses)" radius={4} />
                        <Bar dataKey="Saved" fill="var(--color-Saved)" radius={4} />
                    </BarChart>
                   </ChartContainer>
                ) : (
                    <div className="text-center text-muted-foreground p-8">
                        No monthly summary data is available yet. Your first report will be generated at the end of this month.
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
