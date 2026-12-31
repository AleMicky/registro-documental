import { type ReactNode, useEffect, useState } from "react";
import { useMiniaturaQuery } from "@/modules/documentos/hooks/useMiniatura";

/** Alfresco también convierte los documentos de oficina. */
const CON_MINIATURA =
  /^(image\/|application\/(pdf$|msword|rtf|vnd\.openxmlformats-officedocument|vnd\.ms-(excel|word|powerpoint)|vnd\.oasis\.opendocument))/;

interface MiniaturaArchivoProps {
  nodeId: string;
  mimeType?: string | null;
  version?: string | null;
  fallback: ReactNode;
  /** Solo acompaña a la miniatura; el respaldo ya indica el tipo. */
  etiqueta?: ReactNode;
}

export function MiniaturaArchivo({
  nodeId,
  mimeType,
  version,
  fallback,
  etiqueta,
}: MiniaturaArchivoProps) {
  const supported = CON_MINIATURA.test(mimeType ?? "");
  const { data } = useMiniaturaQuery(nodeId, version, supported);
  const [url, setUrl] = useState<string | null>(null);
  // La API decide el tamaño según la confidencialidad del documento.
  const [isLarge, setIsLarge] = useState(false);

  useEffect(() => {
    if (!data) return;
    const objectUrl = URL.createObjectURL(data);
    setUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
      setUrl(null);
    };
  }, [data]);

  if (!url) return fallback;

  return (
    <>
      <img
        src={url}
        alt=""
        draggable={false}
        onLoad={(event) => setIsLarge(event.currentTarget.naturalWidth > 200)}
        className={
          isLarge
            ? "size-full bg-white object-cover object-top"
            : "max-h-24 max-w-[85%] rounded border border-border/70 bg-white object-contain shadow-sm"
        }
      />
      {etiqueta}
    </>
  );
}
