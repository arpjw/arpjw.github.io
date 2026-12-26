import {strict as a} from "node:assert";
import {headingIds} from "./headings.mjs";
a.deepEqual(headingIds(["Hello, World!", "Hello World"]),["hello-world","hello-world-2"]);
a.deepEqual(headingIds(["Café", "!!!"]),["cafe","section"]);
