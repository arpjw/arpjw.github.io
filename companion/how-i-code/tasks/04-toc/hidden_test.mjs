import {strict as a} from "node:assert";
import {headingIds} from "./headings.mjs";
a.deepEqual(headingIds(["A","A-2","A","A-2","a","A!!!"]),["a","a-2","a-3","a-2-2","a-4","a-5"]);
a.deepEqual(headingIds(["  Déjà  Vu  ","Ｆｏｏ", "ß", "☃", "Section"]),["deja-vu","foo","section","section-2","section-3"]);
const input=Object.freeze(["----","--3--", "3", "x_y", "x—y"]);
a.deepEqual(headingIds(input),["section","3","3-2","x-y","x-y-2"]);
a.deepEqual(headingIds([]),[]);
