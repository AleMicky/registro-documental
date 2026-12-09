import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function NotFoundPage() {
  return (
    <Card className="mx-auto max-w-md text-center">
      <CardHeader>
        <CardTitle className="text-2xl">Página no encontrada</CardTitle>
        <CardDescription>
          La ruta solicitada no existe en la plataforma.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button asChild>
          <Link to="/">Volver al panel principal</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
