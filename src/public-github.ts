// Public metadata: anonymous first, then existing read-only token if anonymous requests are restricted.
export async function publicGithub(repo:string,path:string,token?:string){
 if(!/^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_.-]{1,100}$/.test(repo)||[".",".."].includes(repo.split("/")[1])||(path!==""&&!path.startsWith("/")))throw Error("Invalid public repository");
 const base="https://api.github.com/repos/"+repo;
 const headers:Record<string,string>={Accept:"application/vnd.github+json","User-Agent":"RepoVault","X-GitHub-Api-Version":"2022-11-28"};
 const get=(url:string,h:Record<string,string>)=>fetch(url,{headers:h,redirect:"manual",signal:AbortSignal.timeout(10000)});
 const first=await get(base+path,headers);
 if(![403,429].includes(first.status)||!token)return first;
 token=token.trim();if(!/^[A-Za-z0-9_-]{20,1024}$/.test(token))return first;
 const auth={...headers,Authorization:"Bearer "+token};
 const identity=await get(base,auth);
 if(!identity.ok)return first;
 const reader=identity.body?.getReader();if(!reader)return first;
 const decoder=new TextDecoder();let bytes=0,body="";
 try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>512000){await reader.cancel();return first;}body+=decoder.decode(value,{stream:true});}body+=decoder.decode();}
 finally{reader.releaseLock();}
 let data;try{data=JSON.parse(body);}catch{return first;}
 if(data?.private!==false||typeof data.full_name!=="string"||data.full_name.toLowerCase()!==repo)return first;
 return get(base+path,auth);
}
export function githubFailure(response:Response){
 const status="HTTP "+response.status;
 if(response.status===429||response.headers.get("X-RateLimit-Remaining")==="0"||response.headers.has("Retry-After"))return status+" · GitHub 请求受限，请稍后重试";
 return status+" · 无权访问、接口受限或资源不存在，不能推断已删除";
}
