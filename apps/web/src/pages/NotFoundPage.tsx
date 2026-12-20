import { ArrowLeft, FileQuestion, Home } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-[60vh] items-center justify-center py-8">
      <Card className="mx-auto w-full max-w-md border-border/80 text-center">
        <CardHeader className="items-center gap-3">
          <div className="flex size-14 items-center justify-center rounded-2xl border border-border/80 bg-muted/50 text-muted-foreground">
            <FileQuestion className="size-7" />
          </div>
          <span className="rounded-full border border-border/80 bg-muted/50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
            Error 404
          </span>
          <CardTitle className="text-2xl tracking-tight">
            Página no encontrada
          </CardTitle>
          <CardDescription className="text-sm leading-relaxed">
            La ruta solicitada no existe o fue movida dentro de la plataforma.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col justify-center gap-2 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate(-1)}
            className="gap-2"
          >
            <ArrowLeft className="size-4" />
            Volver atrás
          </Button>
          <Button asChild className="gap-2">
            <Link to="/">
              <Home className="size-4" />
              Panel principal
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
