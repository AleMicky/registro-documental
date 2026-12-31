import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  CampoOpcionesPanel,
  type CatCampoDocumentoItem,
} from "@/modules/catalogos";
import {
  CATALOGOS_ADMINISTRABLES,
  CATALOGOS_GENERALES,
} from "@/modules/repositorio/components/campo-valores.shared";

interface CampoValoresDrawerProps {
  campo: CatCampoDocumentoItem;
  siteId: string;
  onClose: () => void;
}

export function CampoValoresDrawer({
  campo,
  siteId,
  onClose,
}: CampoValoresDrawerProps) {
  const esSeleccion = campo.tipoControl.startsWith("SELECCION");
  const fuente = campo.catalogoFuente ?? "";
  const Catalogo = CATALOGOS_ADMINISTRABLES[fuente];

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      {/* El ancho sigue al contenido hasta el 96% de la pantalla; luego el texto se ajusta. */}
      <SheetContent
        // Evita que sus formularios envíen el formulario que abre el drawer.
        onSubmit={(e) => e.stopPropagation()}
        className="w-full gap-0 sm:w-fit sm:max-w-[96vw] sm:min-w-[32rem] [&_p]:max-w-xl [&_td]:break-words [&_td]:whitespace-normal [&_th]:whitespace-normal"
      >
        <SheetHeader className="gap-1 border-b border-border/70 px-5 py-4 pr-12">
          <SheetTitle className="text-base">
            Valores de {campo.etiqueta}
          </SheetTitle>
          <SheetDescription className="text-xs">
            {esSeleccion
              ? "Los valores que se pueden elegir en este sitio."
              : CATALOGOS_GENERALES.has(fuente)
                ? "Catálogo general: los cambios se aplican en todos los sitios."
                : "Administra los valores que se pueden elegir en este sitio."}
          </SheetDescription>
        </SheetHeader>
        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto p-5">
          {esSeleccion ? (
            <CampoOpcionesPanel campo={campo} siteId={siteId} />
          ) : (
            Catalogo && <Catalogo siteId={siteId} />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
