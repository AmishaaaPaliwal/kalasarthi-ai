import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { navItems } from "@/lib/nav";

export default function Dashboard() {
  const features = navItems.filter((item) => item.path !== "/");

  return (
    <div className="flex flex-col gap-4 sm:gap-6 lg:gap-8">
      <div className="px-2 sm:px-0">
        <h1 className="font-headline text-2xl font-bold leading-tight sm:text-3xl lg:text-4xl">
          Namaste! <span lang="hi" className="text-primary">नमस्ते</span>
        </h1>
        <p className="mt-1 text-sm text-muted-foreground sm:mt-2 sm:text-base">
          Welcome to KalaSarthi. Here are your tools to empower your craft.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 lg:gap-6 xl:grid-cols-4">
        {features.map((feature) => (
          <Card key={feature.path} className="flex flex-col transition-shadow hover:shadow-lg">
            <CardHeader className="pb-3 sm:pb-4">
              <div className="flex items-center gap-3 sm:gap-4">
                <feature.icon className={`size-6 shrink-0 sm:size-8 ${feature.color}`} />
                <CardTitle className="font-headline text-sm leading-tight sm:text-base">
                  {feature.label}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="flex-1 pb-3 pt-0 sm:pb-4">
              <CardDescription className="text-xs leading-relaxed sm:text-sm">{feature.description}</CardDescription>
            </CardContent>
            <div className="p-3 pt-0 sm:p-4 lg:p-6">
              <Button asChild variant="outline" className="h-8 w-full text-xs sm:h-9 sm:text-sm">
                <Link href={feature.path}>
                  <span className="truncate">Open</span>
                  <ArrowRight className="ml-1 h-3 w-3 shrink-0 sm:ml-2 sm:h-4 sm:w-4" />
                </Link>
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
