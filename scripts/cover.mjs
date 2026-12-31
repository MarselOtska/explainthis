import { chromium } from "playwright";
import { readFileSync } from "node:fs";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1280, height: 640 } });
await p.setContent(
  `<style>body{margin:0;background:radial-gradient(#25303a 1px,transparent 1px) 0 0/24px 24px,#0b0d10;color:#eff3f8;font:28px Arial;padding:88px}svg{width:80px}h1{font-size:108px;letter-spacing:-7px;margin:32px 0 12px}p{color:#b4bfce;font-size:38px;letter-spacing:-1px;margin:0}section{display:flex;align-items:center;margin-top:68px;gap:20px;font:22px monospace;color:#718096}span{background:#171d24;border:2px solid #354050;border-radius:12px;padding:22px 26px;color:#dce7f1}span:first-child{color:#a3e635;border-color:#a3e635}span:last-child{color:#c084fc}</style>${readFileSync("docs/logo.svg")}<h1>ExplainThis</h1><p>See how your code actually works.</p><section><span>POST /bookings</span>→<span>Controller</span>→<span>Service</span>→<span>Database</span></section>`,
);
await p.screenshot({ path: "docs/social.png" });
await b.close();
