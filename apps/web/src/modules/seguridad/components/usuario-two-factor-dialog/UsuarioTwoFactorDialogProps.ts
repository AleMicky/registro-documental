import type { SeguridadUsuario } from "@/modules/seguridad/types/usuarios.types";

export interface UsuarioTwoFactorDialogProps {
  usuario: SeguridadUsuario | null;
  onClose: () => void;
}
