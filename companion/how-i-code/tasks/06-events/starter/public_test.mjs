import {strict as a} from "node:assert";
import {aggregate} from "./usage.mjs";
const r={id:"a",model:"x",input:5,output:2,cost:.1,status:"completed"};
a.deepEqual(aggregate([[r],[r]]),[{model:"x",requests:1,input:5,output:2,cost:.1}]);
a.deepEqual(aggregate([[{...r,status:"failed"}]]),[]);
