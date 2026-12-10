import {createClient} from '@sanity/client'
import type {PortfolioContent,Project,Post} from './models'
import {portfolioQuery,projectBySlugQuery,postBySlugQuery} from './queries'
export const apiVersion='2025-02-19'
export const projectId='m85wpxjx'
export const dataset='production'
export function publicClient(){return createClient({projectId,dataset,apiVersion,useCdn:true,perspective:'published'})}
/** SERVER ONLY: pass a securely stored Viewer token; never bundle it in browser code. */
export function draftClient(token:string){
 if(!token.trim()) throw new Error('A server-side Sanity read token is required for drafts')
 return createClient({projectId,dataset,apiVersion,useCdn:false,perspective:'drafts',token})
}
export async function getPortfolio(client=publicClient()){return client.fetch<PortfolioContent>(portfolioQuery)}
export async function getProject(slug:string,client=publicClient()){return client.fetch<Project|null>(projectBySlugQuery,{slug})}
export async function getPost(slug:string,client=publicClient()){return client.fetch<Post|null>(postBySlugQuery,{slug})}
