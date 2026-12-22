export interface RepoCmmProperty {
  name: string;
  prefixedName?: string;
  title?: string;
  dataType: string;
  multiValued: boolean;
  mandatory: boolean;
}

export interface RepoCmmClass {
  name: string;
  prefixedName?: string;
  title?: string;
  parentName?: string;
  properties: RepoCmmProperty[];
}

export interface RepoCmmModel {
  name: string;
  author?: string;
  description?: string;
  namespaceUri: string;
  namespacePrefix: string;
  status: "ACTIVE" | "DRAFT" | string;
}

export interface RepoCmmModelDetail extends RepoCmmModel {
  types: RepoCmmClass[];
  aspects: RepoCmmClass[];
}

export interface RepoDictionaryClass {
  id: string;
  title?: string;
  description?: string;
  parentId?: string;
  model?: {
    id: string;
    namespacePrefix?: string;
  };
  properties: Array<{
    id: string;
    title?: string;
    dataType?: string;
    isMandatory?: boolean;
    isMultiValued?: boolean;
  }>;
}
