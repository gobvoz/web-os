export interface VFS {
  read(path: string): Promise<any>;
  write(path: string, data: any): Promise<void>;
  list(path: string): Promise<any[]>;
}
