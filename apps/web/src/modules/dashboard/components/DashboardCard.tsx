import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface DashboardCardProps {
  to: string;
  icon: ReactNode;
  title: string;
  description: string;
}

export function DashboardCard({
  to,
  icon,
  title,
  description,
}: DashboardCardProps) {
  return (
    <Link to={to} className="group block">
      <Card className="h-full transition-colors group-hover:border-primary/40">
        <CardHeader>
          <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
            {icon}
          </div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
      </Card>
    </Link>
  );
}
