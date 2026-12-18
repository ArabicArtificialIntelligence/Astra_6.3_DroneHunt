const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({channel:"chrome"});
  try {
    const phone = await browser.newPage({
      ignoreHTTPSErrors:true, viewport:{ width:780, height:390 },hasTouch:true
    });
    const {url} = await (await phone.request.get("http://127.0.0.1:5173/pair")).json();
    // Isolate sensor tests from the active controller.
    await phone.addInitScript(() => {
      window.WebSocket = class {
        static OPEN=1; constructor(){setTimeout(()=>this.onopen(),0)}
      };
    });
    phone.on("pageerror",console.log); await phone.goto(url);console.log(await phone.innerText("#hint"));
    for (const sign of [1,-1]) {
      await phone.evaluate(s=>Object.defineProperty(screen.orientation,"angle",{
        configurable:true,value:s===1?90:270
      }),sign);
      const check = async (beta,gamma,left,top) => {
        const point = await phone.evaluate(([beta,gamma])=>{
          dispatchEvent(new DeviceOrientationEvent("deviceorientation",{beta,gamma}));
          const dot=document.querySelector("#dot");
          return [dot.style.left,dot.style.top].map(parseFloat).map(Math.round);
        },[beta*sign,gamma*sign]);
        assert.deepEqual(point,[left,top]);
      };
      await phone.locator("#start").evaluate(b=>b.click());
      console.log(await phone.innerText("#hint"));await check(0,-45,50,50);
      await check(25,-45,92,50);
      await check(-25,-45,8,50);
      await check(0,-70,50,8);
      await check(0,-20,50,92);
      await phone.locator("#start").evaluate(b=>b.click());
      await check(0,-89,50,50);
      await check(0,-64,50,92);
      await check(180,66,50,8);
      console.log("Passed landscape",sign===1?90:270);
    }
  } finally { await browser.close(); }
})();
