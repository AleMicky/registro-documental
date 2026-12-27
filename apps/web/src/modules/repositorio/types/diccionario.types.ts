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
