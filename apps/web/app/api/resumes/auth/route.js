import {createResumeAuthHandler} from '../../../../lib/resume-auth.mjs'
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
const handler = createResumeAuthHandler()
export const GET = handler
export const POST = handler
export const DELETE = handler
