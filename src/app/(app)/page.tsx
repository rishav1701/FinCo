import { AdviceGenerator } from "@/components/savings/advice-generator";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Welcome to FinEasy</h1>
        <p className="text-muted-foreground">Your personal guide to financial freedom. Start by exploring our tools.</p>
      </div>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="font-headline">Personalized Savings Advice</CardTitle>
          <CardDescription>Get AI-powered tips to reach your savings goals faster.</CardDescription>
        </CardHeader>
        <AdviceGenerator />
      </Card>
    </div>
  );
}
