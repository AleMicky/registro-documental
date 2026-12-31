import { describe, expect, test } from "bun:test";
import type { AlfrescoNode, AlfrescoUserSite } from "@/modules/alfresco";
import {
  toContainingFolder,
  toFolderUrl,
  toLinkedFolder,
} from "./folder-navigation.utils";

const sites = [{ id: "obras", title: "Obras" }] as AlfrescoUserSite[];
const site = { id: "s1", name: "obras", nodeType: "st:site" };
const library = { id: "lib", name: "documentLibrary", nodeType: "cm:folder" };
const parent = { id: "f1", name: "Planos", nodeType: "cm:folder" };

const node = (
  id: string,
  name: string,
  elements: NonNullable<AlfrescoNode["path"]>["elements"],
  isFolder = true,
): AlfrescoNode => ({
  id,
  name,
  nodeType: isFolder ? "cm:folder" : "cm:content",
  isFolder,
  isFile: !isFolder,
  path: { elements },
});

describe("enlace a una carpeta", () => {
  test("abre la propia carpeta con su ruta", () => {
    const folder = toLinkedFolder(
      node("f2", "2026", [site, library, parent]),
      sites,
    );
    expect(folder?.folderId).toBe("f2");
    expect(folder?.rootFolderId).toBe("lib");
    expect(folder?.ancestors).toEqual([
      { folderId: "f1", folderName: "Planos" },
    ]);
    expect(folder?.displayPath).toBe("Obras / Planos / 2026");
  });

  test("abre la biblioteca del sitio", () => {
    const folder = toLinkedFolder(
      node("lib", "documentLibrary", [site]),
      sites,
    );
    expect(folder?.folderId).toBe("lib");
    expect(folder?.ancestors).toEqual([]);
  });

  test("rechaza archivos y carpetas fuera de un sitio", () => {
    expect(
      toLinkedFolder(node("a", "a.pdf", [site, library], false), sites),
    ).toBeNull();
    expect(toLinkedFolder(node("x", "Suelta", []), sites)).toBeNull();
  });

  test("un archivo lleva a la carpeta que lo contiene", () => {
    const file = node("a", "a.pdf", [site, library, parent], false);
    expect(toContainingFolder(file, sites)?.folderId).toBe("f1");
  });

  test("genera la URL", () => {
    expect(toFolderUrl("f2")).toBe("/documentos?view=espacios&carpeta=f2");
  });
});
