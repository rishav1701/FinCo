
"use client";

import { useUserProfile } from "@/hooks/use-user-profile";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Landmark, LineChart, Wallet, ArrowRightLeft, Lightbulb, Coins, AreaChart } from "lucide-react";

const tools = [
  {
    icon: Coins,
    href: "/budget",
    title: "Total Budget",
    description: "Manage your income, EMIs, and expenses to see your remaining balance.",
  },
  {
    icon: Wallet,
    href: "/savings-plan",
    title: "Savings Planner",
    description: "Figure out how much you need to save to reach your financial goals.",
  },
   {
    icon: Lightbulb,
    href: "/savings-advice",
    title: "Savings Advice",
    description: "Get AI-powered tips and a visual breakdown of your finances.",
  },
  {
    icon: AreaChart,
    href: "/monthly-reports",
    title: "Monthly Reports",
    description: "View a chart of your monthly income, expenses, and savings.",
  },
  {
    icon: Landmark,
    href: "/loans",
    title: "Loan Calculator",
    description: "Plan your loan repayments by calculating your EMI or loan tenure.",
  },
  {
    icon: LineChart,
    href: "/sip-calculator",
    title: "SIP Calculator",
    description: "Learn about SIPs and see your potential returns on investments.",
  },
  {
    icon: ArrowRightLeft,
    href: "/exchange",
    title: "Currency Exchange",
    description: "Get real-time exchange rates and convert currencies using AI.",
  },
];


export default function DashboardPage() {
  const { profile } = useUserProfile();

  const greeting = profile?.firstName ? `Welcome, ${profile.firstName}!` : "Welcome to finCo";

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold font-headline tracking-tight">{greeting}</h1>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool) => (
          <Card key={tool.href} className="flex flex-col shadow-lg hover:shadow-xl transition-shadow duration-300">
            <CardHeader className="flex-row items-center gap-4 space-y-0 pb-2">
              <div className="p-2 bg-primary/10 rounded-lg">
                <tool.icon className="w-6 h-6 text-primary" />
              </div>
              <CardTitle className="font-headline text-lg">{tool.title}</CardTitle>
            </CardHeader>
            <CardContent className="flex-1">
              <p className="text-sm text-muted-foreground">{tool.description}</p>
            </CardContent>
            <CardContent>
              <Button asChild className="w-full">
                <Link href={tool.href}>Open Tool</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
