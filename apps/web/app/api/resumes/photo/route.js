import {photoResponse} from '../../../../lib/resumes.mjs'
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const GET = request => photoResponse(request)
