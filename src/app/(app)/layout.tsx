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
  Coins
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { FirebaseClientProvider, useAuth, useUser } from "@/firebase";
import { initiateAnonymousSignIn } from "@/firebase/non-blocking-login";
import { useEffect } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useUserProfile } from "@/hooks/use-user-profile";
import { Loader2 } from "lucide-react";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/loans", label: "Loan Calculator", icon: Landmark },
  { href: "/deposits", label: "Deposit Calculator", icon: PiggyBank },
  { href: "/sip-calculator", label: "SIP Calculator", icon: LineChart },
  { href: "/savings-plan", label: "Savings Planner", icon: Wallet },
  { href: "/savings-advice", label: "Savings Advice", icon: Lightbulb },
  { href: "/exchange", label: "Currency Exchange", icon: ArrowRightLeft },
  { href: "/budget", label: "Budget Tracker", icon: Coins },
];

const pageTitles: { [key: string]: string } = {
  "/": "Dashboard",
  "/loans": "Loan Calculator",
  "/deposits": "Deposit Calculator",
  "/sip-calculator": "SIP Calculator",
  "/savings-plan": "Savings Planner",
  "/savings-advice": "Savings Advice & Analysis",
  "/exchange": "Currency Exchange",
  "/budget": "Budget Tracker",
  "/profile": "User Profile",
};

function AppLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const title = pageTitles[pathname] || "finCo";
  const { user, isUserLoading } = useUser();
  const { profile, loading: isProfileLoading } = useUserProfile();
  const auth = useAuth();

  useEffect(() => {
    if (!isUserLoading && !user) {
      initiateAnonymousSignIn(auth);
    }
  }, [user, isUserLoading, auth]);

  useEffect(() => {
    // If profile is loaded and user exists but there's no first name,
    // and we are not on the profile page, redirect to profile page.
    if (!isProfileLoading && user && !profile?.firstName && pathname !== '/profile') {
      router.push('/profile');
    }
  }, [isProfileLoading, user, profile, pathname, router]);

  if (isUserLoading || isProfileLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }
  
  // Don't render the main layout if we are about to redirect.
  // This prevents a flash of the old page.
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
