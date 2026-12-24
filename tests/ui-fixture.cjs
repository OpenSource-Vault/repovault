const fs=require("node:fs"),path=require("node:path");
const RELEASE_VERSION=JSON.parse(fs.readFileSync(path.join(__dirname,"../package.json"),"utf8")).version;
function fragment(name,key){
 const src=fs.readFileSync(path.join(__dirname,"../src/ui",name+".ts"),"utf8").replaceAll("\r\n","\n").replace('import {RELEASE_VERSION} from "../version";\n',"");
 return new Function("RELEASE_VERSION",src.replaceAll("export const ","const ")+"\nreturn "+key+";")(RELEASE_VERSION);
}
module.exports={HTML:fragment("html","HTML"),CSS:fragment("styles","CSS"),JS:["core","overview","library","operations","automation","discovery","knowledge","recovery"].map(n=>fragment(n,n.toUpperCase())).join("")};
