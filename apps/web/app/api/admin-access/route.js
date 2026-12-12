import {createAdminHandler} from '../../../lib/admin-access.mjs'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const POST = createAdminHandler()
