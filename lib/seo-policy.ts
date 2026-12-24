// Indexing is opt-in, even for HTTPS preview/staging sites.
export function seoPolicy(rawUrl='http://localhost:3000', allowIndex?:string){
 const url=new URL(rawUrl);
 if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.pathname!=='/'||url.search||url.hash){
  throw new Error('SITE_URL must be an HTTP(S) origin without path, credentials, query or fragment');
 }
 const host=url.hostname.toLowerCase().replace(/\.$/,'');
 const reserved=host==='localhost'||host==='[::1]'||host.endsWith('.localhost')||host.endsWith('.test')||host.endsWith('.example')||host.endsWith('.invalid')||host.endsWith('.local')||host==='example.com'||host.endsWith('.example.com')||host==='example.org'||host.endsWith('.example.org')||host==='example.net'||host.endsWith('.example.net')||/^\d+\.\d+\.\d+\.\d+$/.test(host)||host.startsWith('[');
 return {origin:url.origin,indexable:allowIndex==='true'&&url.protocol==='https:'&&!reserved&&host.includes('.')};
}
