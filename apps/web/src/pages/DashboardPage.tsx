import { FileText, FolderOpen, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function DashboardPage() {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Panel principal
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Bienvenido a la plataforma de gestión documental institucional.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <DashboardCard
          to="/expedientes"
          icon={<FolderOpen className="size-6" />}
          title="Expedientes"
          description="Administración de expedientes institucionales."
        />

        <DashboardCard
          to="/documentos"
          icon={<FileText className="size-6" />}
          title="Documentos"
          description="Consulta y administración documental."
        />

        <DashboardCard
          to="/seguridad"
          icon={<ShieldCheck className="size-6" />}
          title="Seguridad"
          description="Acceso institucional y permisos."
        />
      </div>
    </section>
  );
}

function DashboardCard({
  to,
  icon,
  title,
  description,
}: {
  to: string;
  icon: ReactNode;
  title: string;
  description: string;
}) {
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
