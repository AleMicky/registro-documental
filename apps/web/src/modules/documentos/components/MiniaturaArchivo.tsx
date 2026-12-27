import { type ReactNode, useEffect, useState } from "react";
import { useMiniaturaQuery } from "@/modules/documentos/hooks/useMiniatura";

interface MiniaturaArchivoProps {
  nodeId: string;
  mimeType?: string | null;
  version?: string | null;
  fallback: ReactNode;
}

export function MiniaturaArchivo({
  nodeId,
  mimeType,
  version,
  fallback,
}: MiniaturaArchivoProps) {
  const supported =
    mimeType === "application/pdf" || Boolean(mimeType?.startsWith("image/"));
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
    <img
      src={url}
      alt=""
      onLoad={(event) => setIsLarge(event.currentTarget.naturalWidth > 200)}
      className={
        isLarge
          ? "size-full bg-white object-cover object-top"
          : "max-h-24 max-w-[85%] rounded border border-border/70 bg-white object-contain shadow-sm"
      }
    />
  );
}
