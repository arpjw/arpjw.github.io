export const records = [
 {kind:'constraint',value:'Half-to-even rounding',detail:'Ties round to the nearest even integer.'},
 {kind:'decision',value:'i64 basis points',detail:'Use a fixed-point integer representation.'},
 {kind:'negative',value:'rust_decimal rejected',detail:'A rejected path in this synthetic fixture.'},
 {kind:'checkpoint',value:'Implement the next function',detail:'half_to_even_div_bps()'},
];
export const steps = [
 {title:'Discover the constraint',copy:'Session A records the rounding rule. An acknowledged write makes it durable.',event:'memory.create → constraint',count:1},
 {title:'Record the chosen representation',copy:'The decision to use i64 basis points joins the same scoped store.',event:'memory.create → decision',count:2},
 {title:'Preserve the rejected approach',copy:'Negative knowledge records the path this synthetic scenario ruled out.',event:'memory.create → negative',count:3},
 {title:'Leave a checkpoint',copy:'The next action is named explicitly so a fresh process knows where to resume.',event:'checkpoint → half_to_even_div_bps()',count:4},
 {title:'Terminate Session A',copy:'The process exits after acknowledged writes and explicit evidence ingestion. Its conversation does not transfer.',event:'process A → terminated',count:4},
 {title:'Start an independent process',copy:'Session B opens the same SQLite file and Git-derived scope with no transferred transcript.',event:'process B → initialized',count:4},
 {title:'Reconstruct engineering context',copy:'Scoped context returns the constraint, decision, rejected path, and next action.',event:'context → four structured facts',count:4},
 {title:'Inspect the recorded evidence',copy:'A separate event query recovers the authored 410 / 1,560 ns comparison. These are fixture values.',event:'event query → test.executed',count:4},
];
