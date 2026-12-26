import {strict as a} from "node:assert";
import {aggregate} from "./usage.mjs";
const r=(id,model,patch={})=>({id,model,input:1,output:2,cost:.000000006,status:"completed",...patch});
let pages=[[r("a","z"),r("b","__proto__"),r("c","z",{cost:NaN}),r("d","z",{status:"failed"})],[r("a","z"),r("e","z"),r("d","z"),r("f","z",{input:-1}),r("g","",{cost:1})]];
a.deepEqual(aggregate(pages),[{model:"__proto__",requests:1,input:1,output:2,cost:.00000001},{model:"z",requests:2,input:2,output:4,cost:.00000001}]);
a.deepEqual(aggregate([[r("", "z"),r(null,"y"),r("s","x",{cost:"0.1"})]]),[]);
a.deepEqual(aggregate([]),[]);
