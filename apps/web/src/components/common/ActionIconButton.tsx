import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface ActionIconButtonProps {
  label: string;
  icon: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
  destructive?: boolean;
}

export function ActionIconButton({
  label,
  icon,
  onClick,
  disabled = false,
  loading = false,
  destructive = false,
}: ActionIconButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={onClick}
      disabled={disabled || loading}
      title={label}
      aria-label={label}
      className={destructive ? "text-destructive hover:text-destructive" : undefined}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
    </Button>
  );
}
