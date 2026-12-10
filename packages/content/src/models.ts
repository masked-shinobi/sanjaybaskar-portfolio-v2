export interface DocumentBase { _id: string; _type: string; order?: number; visible?: boolean; }
export interface ImageAsset { _type:'image'; asset?: {_type:'reference';_ref:string}; alt?:string; hotspot?:{x:number;y:number;width:number;height:number}; crop?:{top:number;bottom:number;left:number;right:number} }
export interface Reference { _type:'reference'; _ref:string; _key?:string }
export interface SEO { title?:string; description?:string; image?:ImageAsset }
export interface Profile extends DocumentBase { _type:'profile'; name:string; headline:string; availability?:string; bio:string; portrait?:ImageAsset; resume?:{asset?:Reference}; leetcodeSolved?:number; leetcodeUrl?:string; scholarshipYears?:number }
export interface Homepage extends DocumentBase { _type:'homepage'; title:string; intro:string; eyebrow?:string; primaryCta?:string; secondaryCta?:string; featuredProjects?:Reference[]; seo?:SEO }
export interface SiteSettings extends DocumentBase { _type:'siteSettings'; title:string; siteUrl?:string; github?:string; linkedin?:string; email?:string; sections?:{_key:string;key:string;enabled:boolean}[]; seo?:SEO }
export interface Project extends DocumentBase { _type:'project'; title:string; slug:{current:string}; category:string; summary:string; technologies?:string[]; cover?:ImageAsset; gallery?:ImageAsset[]; repositoryUrl?:string; demoUrl?:string; challenge?:string; approach?:string; outcome?:string; body?:unknown[]; seo?:SEO }
export interface Experience extends DocumentBase { _type:'experience'; title:string; organization:string; kind?:string; start:string; end?:string; ongoing?:boolean; highlights?:string[]; organizationUrl?:string; logo?:ImageAsset }
export interface Education extends DocumentBase { _type:'education'; title:string; institution:string; location?:string; graduationYear?:number; cgpa?:number; cgpaScale?:number; highlights?:string[]; logo?:ImageAsset }
export interface SkillCategory extends DocumentBase { _type:'skillCategory'; title:string; skills?:string[] }
export interface Certification extends DocumentBase { _type:'certification'; title:string; issuer:string; year?:number; credentialUrl?:string; certificate?:ImageAsset }
export interface Achievement extends DocumentBase { _type:'achievement'; title:string; organization:string; year?:number; summary?:string; proof?:ImageAsset; proofUrl?:string }
export interface Activity extends DocumentBase { _type:'activity'; title:string; role:string; dateLabel?:string; summary?:string; photo?:ImageAsset }
export interface Service extends DocumentBase { _type:'service'; title:string; kind:'service'|'researchInterest'; summary:string }
export interface Post extends DocumentBase { _type:'post'; title:string; slug:{current:string}; summary:string; publishedAt?:string; cover?:ImageAsset; body?:unknown[]; seo?:SEO }
export type PortfolioDocument=Profile|Homepage|SiteSettings|Project|Experience|Education|SkillCategory|Certification|Achievement|Activity|Service|Post
export interface PortfolioContent {
  profile:Profile|null; homepage:Homepage|null; settings:SiteSettings|null;
  projects:Project[]; featuredProjects:Project[]; experience:Experience[]; education:Education[]; skills:SkillCategory[];
  certifications:Certification[]; achievements:Achievement[]; activities:Activity[]; services:Service[]; posts:Post[];
}
