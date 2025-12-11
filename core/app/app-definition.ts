export interface AppDefinition {
  id: string;
  name: string;
  entry: string;
  permissions?: string[];
  window?: {
    resizable?: boolean;
    maximizable?: boolean;
    minimizable?: boolean;
    width?: number;
    height?: number;
  };
}
