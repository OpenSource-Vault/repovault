function identity(workflow){
 return {path:".github/workflows/"+workflow+".yml",event:"workflow_dispatch",head_branch:"main",
  repository:{full_name:"OpenSource-Vault/vault-sync"},head_sha:"a".repeat(40)};
}
function publishedJob(run_id,run_attempt,conclusion="success"){
 return {total_count:1,jobs:[{run_id,run_attempt,head_sha:"a".repeat(40),name:"mirror",status:"completed",conclusion:"success",
  steps:[{name:"Verify destination and publish",status:"completed",conclusion}]}]};
}
function publishedRelease(tag_name){
 return {id:916,tag_name,draft:false,assets:[{id:972,name:"manifest.json",size:82,digest:"sha256:"+"a".repeat(64),state:"uploaded"}]};
}
module.exports={identity,publishedJob,publishedRelease};
