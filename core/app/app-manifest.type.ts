export interface AppManifest {
  id: string;
  name: string;
  entry: string;
  version?: string;
  permissions?: string[];
  system?: boolean;
  icon?: string;
  window?: {
    resizable?: boolean;
    maximizable?: boolean;
    minimizable?: boolean;
    width?: number;
    height?: number;
  };
}
