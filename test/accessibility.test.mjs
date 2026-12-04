import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { auditHtml } from "../src/accessibility/audit.mjs";
import { RULES, summarizeAudit } from "../src/accessibility/policy.mjs";
const read = name=>readFile(new URL("../examples/"+name,import.meta.url),"utf8");
test("detects structural accessibility violations", async()=>{
  const result=await auditHtml(await read("accessibility-invalid.html"));
  assert.equal(result.pass,false);
  for(const id of ["document-title","html-has-lang","button-name","link-name","label","image-alt","heading-order"])
    assert.ok(result.violations.some(rule=>rule.id===id),id+" missing");
  assert.ok(result.violations.every(rule=>rule.suggestion&&rule.nodes.length));
  for (const rule of result.violations) {
    assert.equal(Object.getPrototypeOf(rule.nodes),Array.prototype);
    for (const node of rule.nodes) assert.equal(Object.getPrototypeOf(node.target),Array.prototype);
  }
  assert.equal(result.scope,"static-dom-only");
});
test("valid fixture has no known structural violations",async()=>{
  const result=await auditHtml(await read("accessibility-valid.html"));
  assert.deepEqual(result.violations,[]);
  for (const key of ["violations","incomplete","passedRules","inapplicableRules","missingRules","manualChecks"]) {
    assert.equal(Object.getPrototypeOf(result[key]), Array.prototype, key+" must use the Node realm");
  }
  assert.deepEqual(result.missingRules,[]);
  assert.ok(result.manualChecks.length>0);
});
test("input scripts and event handlers do not execute",async()=>{
  const html='<!doctype html><html lang="en"><head><title>Example</title></head><body><main><h1>Example</h1><button id="b" onclick="this.textContent=\'Injected\'"></button><script>document.getElementById("b").textContent="Injected";</script></main></body></html>';
  const result=await auditHtml(html);
  assert.ok(result.violations.some(rule=>rule.id==="button-name"));
});
test("rejects blank and oversized HTML",async()=>{
  await assert.rejects(auditHtml(" "),/nonempty/);
  await assert.rejects(auditHtml("x".repeat(1024*1024+1)),/limit/);
});
test("incomplete or missing rules cannot pass",()=>{
  const blank={violations:[],incomplete:[],passes:[],inapplicable:[]};
  assert.equal(summarizeAudit(blank).status,"needs-review");
  assert.equal(summarizeAudit(blank).pass,false);
  const clean={...blank,passes:RULES.map(id=>({id}))};
  assert.equal(summarizeAudit(clean).pass,true);
  const uncertain={...clean,passes:clean.passes.slice(1),incomplete:[{id:RULES[0],nodes:[],help:"Review"}]};
  assert.equal(summarizeAudit(uncertain).status,"needs-review");
  assert.equal(summarizeAudit(uncertain).pass,false);
});
