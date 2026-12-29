import test from "node:test";
import assert from "node:assert/strict";
import {localDay} from "../../libs/enterprise/data/conversations.ts";
test("history includes the entire last local date across month boundaries",()=>{
 assert.equal(localDay(""),undefined);
 assert.equal(localDay("2028-02-29"),new Date(2028,1,29).getTime());
 assert.equal(localDay("2028-02-29",true),new Date(2028,2,1).getTime());
});
