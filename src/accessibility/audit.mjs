import axe from "axe-core";
import { JSDOM } from "jsdom";
import { RULES, summarizeAudit } from "./policy.mjs";

export async function auditHtml(html) {
  if (typeof html !== "string" || !html.trim()) throw new Error("Expected nonempty HTML");
  if (Buffer.byteLength(html,"utf8") > 1024 * 1024) throw new Error("HTML exceeds the 1 MiB audit limit");
  // Static input only: never run input scripts or enable resource loading.
  const dom = new JSDOM(html, { runScripts:"outside-only", pretendToBeVisual:true });
  try {
    const { window } = dom;
    // Only execute the installed, trusted axe library.
    window.eval(axe.source);
    const results = await window.axe.run(window.document, {
      runOnly:{ type:"rule", values:[...RULES] },
      resultTypes:["violations","incomplete","passes","inapplicable"],
      iframes:false
    });
    // axe results belong to the jsdom realm. Clone the report into Node's realm.
    return structuredClone({ ...summarizeAudit(results), axeVersion:window.axe.version });
  } finally {
    dom.window.close();
  }
}
