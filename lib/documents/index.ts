export type { Document, DocumentMetadata } from './types'

// Default storage adapter - swap this out later for database
import { localStorageAdapter } from './local-storage'
export const documentStorage = localStorageAdapter
