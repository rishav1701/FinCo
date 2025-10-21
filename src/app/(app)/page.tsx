"use client";

import { useUserProfile } from "@/hooks/use-user-profile";
import { AdviceGenerator } from "@/components/savings/advice-generator";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Landmark, LineChart, Wallet, ArrowRightLeft } from "lucide-react";

const tools = [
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
    icon: Wallet,
    href: "/savings-plan",
    title: "Savings Planner",
    description: "Figure out how much you need to save to reach your financial goals.",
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
        <p className="text-muted-foreground max-w-2xl">Your personal guide to financial freedom. Start by exploring our powerful, easy-to-use financial tools designed to help you make smarter decisions.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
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

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="font-headline">Personalized Savings Advice & Analysis</CardTitle>
          <CardDescription>Get AI-powered tips and a visual breakdown of your finances to help you reach your savings goals faster.</CardDescription>
        </CardHeader>
        <AdviceGenerator />
      </Card>
    </div>
  );
}
