const fs=require("node:fs"),path=require("node:path");
function fragment(name,key){const src=fs.readFileSync(path.join(__dirname,"../src/ui",name+".ts"),"utf8");return new Function(src.replaceAll("export const ","const ")+"\nreturn "+key+";")();}
module.exports={HTML:fragment("html","HTML"),CSS:fragment("styles","CSS"),JS:["core","library","operations","automation","discovery","knowledge","recovery"].map(n=>fragment(n,n.toUpperCase())).join("")};
