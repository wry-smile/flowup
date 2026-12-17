import { resolve } from 'node:path'
import { testCatalog } from '../../../scripts/ui/test-catalog.mjs'
testCatalog(resolve(import.meta.dirname, '..'))
