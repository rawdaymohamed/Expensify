import { Wallet } from "lucide-react";
import ThemeSelector from "./ThemeSelector";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const AuthLayout = ({ title, description, children, footer }) => {
  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto flex min-h-screen w-full max-w-lg flex-col px-4 py-8 sm:justify-center sm:px-6 sm:py-12">
        <Card className="w-full border-border py-0 shadow-sm sm:shadow-md">
          <CardHeader className="space-y-6 px-6 pt-6 sm:px-8 sm:pt-8">
            <div className="flex items-center justify-between gap-3 border-b border-border/60 pb-5">
              <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xl font-bold tracking-tight text-foreground">
                  Expensify
                </p>
                <p className="text-sm text-muted-foreground">
                  Track your money simply
                </p>
              </div>
              </div>
              <ThemeSelector />
            </div>

            <div className="space-y-2">
              <CardTitle className="text-2xl font-bold text-foreground">
                {title}
              </CardTitle>
              <CardDescription className="leading-6">
                {description}
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="px-6 pb-6 sm:px-8 sm:pb-8">
            {children}
          </CardContent>

          {footer && (
            <div className="border-t border-border/60 px-6 py-4 sm:px-8">
              {footer}
            </div>
          )}
        </Card>
      </div>
    </main>
  );
};

export default AuthLayout;
