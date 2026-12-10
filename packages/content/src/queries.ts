// Public views exclude hidden collection records, including featured projects.
const visible = 'coalesce(visible, true) == true'
const ordered = (type:string)=>`*[_type == "${type}" && ${visible}] | order(coalesce(order, 9999) asc, _id asc)`
export const portfolioQuery = `{
 "profile": *[_type=="profile" && _id=="profile"][0],
 "homepage": *[_type=="homepage" && _id=="homepage"][0],
 "settings": *[_type=="siteSettings" && _id=="siteSettings"][0],
 "projects": ${ordered('project')},
 "featuredProjects": coalesce((*[_type=="homepage" && _id=="homepage"][0].featuredProjects[]->)[defined(_id) && ${visible}], []),
 "experience": ${ordered('experience')},
 "education": ${ordered('education')},
 "skills": ${ordered('skillCategory')},
 "certifications": ${ordered('certification')},
 "achievements": ${ordered('achievement')},
 "activities": ${ordered('activity')},
 "services": ${ordered('service')},
 "posts": *[_type=="post" && ${visible} && defined(publishedAt) && dateTime(publishedAt) <= dateTime(now())] | order(publishedAt desc)
}`
export const projectBySlugQuery=`*[_type=="project" && ${visible} && slug.current==$slug][0]`
export const postBySlugQuery=`*[_type=="post" && ${visible} && slug.current==$slug && defined(publishedAt) && dateTime(publishedAt) <= dateTime(now())][0]`
