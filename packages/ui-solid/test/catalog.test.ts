import { resolve } from 'node:path'
import { testCatalog } from '../../../scripts/ui/test-catalog'
testCatalog(resolve(import.meta.dirname, '..'))
