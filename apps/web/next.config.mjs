const securityHeaders = [
  {key: 'X-Content-Type-Options', value: 'nosniff'},
  {key: 'X-Frame-Options', value: 'DENY'},
  {key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin'},
  {key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()'},
  {key: 'Cross-Origin-Opener-Policy', value: 'same-origin'}
]

// Vercel serves HTTPS; do not opt unrelated subdomains into HSTS.
if (process.env.VERCEL_ENV === 'production') securityHeaders.push({key: 'Strict-Transport-Security', value: 'max-age=31536000'})
if (process.env.VERCEL_ENV === 'preview') securityHeaders.push({key: 'X-Robots-Tag', value: 'noindex, nofollow'})

export default {
  poweredByHeader: false,
  outputFileTracingIncludes: {'/': ['./public/portfolio.html'], '/resume': ['./lib/resume-template.html']},
  async headers() {
    return [
      {source: '/:path*', headers: securityHeaders},
      {source: '/resume', headers: [{key: 'X-Frame-Options', value: 'SAMEORIGIN'}]},
      {source: '/fonts/bricolage-v9/:path*', headers: [{key: 'Cache-Control', value: 'public, max-age=31536000, immutable'}]}
    ]
  },
  async redirects() {
    // The checked-in HTML still opens directly from disk; avoid a second hosted snapshot.
    return [{source: '/portfolio.html', destination: '/', permanent: true}]
  }
}

