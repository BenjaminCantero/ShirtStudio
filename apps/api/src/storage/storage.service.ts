/**
 * Puerto de almacenamiento de objetos. El resto de la api depende de esta
 * abstracción, no de un proveedor S3 concreto (RustFS local, sustituible).
 */
export abstract class StorageService {
  /** Lanza si el bucket configurado no es accesible. */
  abstract ping(): Promise<void>;
}
