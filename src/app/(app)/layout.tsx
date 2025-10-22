
"use client";

import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
  SidebarTrigger,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { AppLogo } from "@/components/app-logo";
import {
  LayoutDashboard,
  Landmark,
  PiggyBank,
  LineChart,
  Wallet,
  ArrowRightLeft,
  User,
  Lightbulb,
  Coins,
  AreaChart
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { FirebaseClientProvider, useAuth, useUser } from "@/firebase";
import { initiateAnonymousSignIn } from "@/firebase/non-blocking-login";
import { useEffect, useMemo } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useUserProfile } from "@/hooks/use-user-profile";
import { useBudget } from "@/hooks/use-budget";
import { Loader2 } from "lucide-react";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/budget", label: "Total Budget", icon: Coins },
  { href: "/savings-plan", label: "Savings Planner", icon: Wallet },
  { href: "/savings-advice", label: "Savings Advice", icon: Lightbulb },
  { href: "/monthly-reports", label: "Monthly Reports", icon: AreaChart },
  { href: "/loans", label: "Loan Calculator", icon: Landmark },
  { href: "/deposits", label: "Deposit Calculator", icon: PiggyBank },
  { href: "/sip-calculator", label: "SIP Calculator", icon: LineChart },
  { href: "/exchange", label: "Currency Exchange", icon: ArrowRightLeft },
];

const pageTitles: { [key: string]: string } = {
  "/": "Dashboard",
  "/budget": "Total Budget",
  "/savings-plan": "Savings Planner",
  "/savings-advice": "Savings Advice & Analysis",
  "/monthly-reports": "Monthly Reports",
  "/loans": "Loan Calculator",
  "/deposits": "Deposit Calculator",
  "/sip-calculator": "SIP Calculator",
  "/exchange": "Currency Exchange",
  "/profile": "User Profile",
};

function BalanceDisplay() {
  const { profile } = useUserProfile();
  const { budget } = useBudget();

  const numberingSystem = profile?.preferredNumberSystem === 'Indian' ? 'en-IN' : 'en-US';

  const formatCurrency = (value: number) => {
    if (isNaN(value) || !profile?.preferredCurrency) return '';
    return new Intl.NumberFormat(numberingSystem, {
      style: 'currency',
      currency: profile.preferredCurrency,
      currencyDisplay: 'symbol',
    }).format(value);
  };
  
  const remainingAmount = useMemo(() => {
    if (!budget) return 0;
    
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const totalEmis = budget.emis?.reduce((acc, emi) => acc + emi.amount, 0) || 0;
    
    const currentMonthExpenses = budget.dailyExpenses
        ?.filter(expense => new Date(expense.date) >= firstDayOfMonth)
        .reduce((acc, expense) => acc + expense.amount, 0) || 0;

    const totalMonthlyExpenses = totalEmis + currentMonthExpenses;
    
    const monthlyRecurringIncome = budget.otherIncome
        ?.filter(income => income.type === 'monthly')
        .reduce((acc, income) => acc + income.amount, 0) || 0;

    const oneTimeIncomeThisMonth = budget.otherIncome
        ?.filter(income => {
            if (income.type !== 'one-time' || !income.date) return false;
            const incomeDate = new Date(income.date);
            return incomeDate.getFullYear() === today.getFullYear() && incomeDate.getMonth() === today.getMonth();
        })
        .reduce((acc, income) => acc + income.amount, 0) || 0;
    
    const currentMonthIncome = (budget.monthlyIncome || 0) + (budget.lastMonthCarryOver || 0) + monthlyRecurringIncome + oneTimeIncomeThisMonth;
    
    return currentMonthIncome - totalMonthlyExpenses;
  }, [budget]);

  if (!budget || !profile) return null;

  return (
    <div className="text-right">
       <div className="text-xs text-muted-foreground">Remaining Balance</div>
       <div className="text-lg font-bold text-primary">{formatCurrency(remainingAmount)}</div>
    </div>
  )
}

function AppLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const title = pageTitles[pathname] || "finCo";
  const { user, isUserLoading } = useUser();
  const { profile, loading: isProfileLoading } = useUserProfile();
  const { loading: isBudgetLoading } = useBudget();
  const auth = useAuth();

  useEffect(() => {
    if (!isUserLoading && !user) {
      initiateAnonymousSignIn(auth);
    }
  }, [user, isUserLoading, auth]);

  useEffect(() => {
    if (!isProfileLoading && user && !profile?.firstName && pathname !== '/profile') {
      router.push('/profile');
    }
  }, [isProfileLoading, user, profile, pathname, router]);

  const isLoading = isUserLoading || isProfileLoading || isBudgetLoading;

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }
  
  if (!profile?.firstName && pathname !== '/profile') {
    return (
       <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <SidebarProvider>
      <Sidebar
        collapsible="icon"
        className="border-r border-sidebar-border bg-sidebar text-sidebar-foreground"
      >
        <SidebarHeader>
          <Link href="/">
            <AppLogo className="text-sidebar-foreground" />
          </Link>
        </SidebarHeader>
        <SidebarContent asChild>
          <ScrollArea>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === item.href}
                    tooltip={item.label}
                  >
                    <Link href={item.href}>
                      <item.icon />
                      <span className="font-headline">{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </ScrollArea>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === "/profile"} tooltip="Profile">
                <Link href="/profile">
                  <Avatar className="w-8 h-8">
                     <AvatarFallback>
                        {profile?.firstName ? profile.firstName.charAt(0).toUpperCase() : <User />}
                      </AvatarFallback>
                  </Avatar>
                  <span className="font-headline">Profile</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="md:hidden" />
            <h1 className="text-xl font-semibold font-headline">{title}</h1>
          </div>
          <BalanceDisplay />
        </header>
        <main className="flex-1 overflow-y-auto">
          <div className="p-4 sm:p-6 lg:p-8">{children}</div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}


export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <FirebaseClientProvider>
      <AppLayoutContent>{children}</AppLayoutContent>
    </FirebaseClientProvider>
  );
}
