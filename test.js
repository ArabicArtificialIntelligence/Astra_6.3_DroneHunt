const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    p.on("pageerror", console.log);
    p.on("console", (msg) => console.log(msg.text().slice(0, 180)));
    await p.goto("http://127.0.0.1:5173");
    await p.waitForSelector("#qr[src]", { timeout: 7000 });
    await p.waitForTimeout(1000);
    await p.screenshot({ path: "preview.png" });
    const { url } = await (
      await p.request.get("http://127.0.0.1:5173/pair")
    ).json();
    const phone = await browser.newPage({
      ignoreHTTPSErrors: true,
      viewport: { width: 780, height: 360 },
      hasTouch: true,
    });
    phone.on("pageerror", console.log);
    const packets=[]
 phone.on('websocket',ws=>ws.on('framesent',({payload})=>packets.push(JSON.parse(payload))))
 await phone.goto(url);
    await phone.click("#start", { timeout: 5000 });
    const tilt = (beta, gamma) =>
      phone.evaluate(
        ([beta, gamma]) =>
          window.dispatchEvent(
            new DeviceOrientationEvent("deviceorientation", { beta, gamma }),
          ),
        [beta, gamma],
      );
    await tilt(15, 0);
    await p.waitForSelector("#pair", { state: "hidden", timeout: 5000 });
    await phone.screenshot({path:"preview-phone.png"})
 await p.screenshot({path:"preview-game.png"})
 await phone.locator("#fire").hover()
 await phone.mouse.down()
 await p.waitForFunction(()=>document.querySelector("#kills").textContent==="1",null,{timeout:5000})
 await phone.mouse.up()
 await phone.waitForTimeout(200)
 assert(packets.some(a=>a[3]===1))
 assert.equal(packets.at(-1)[3],0)
 assert(Number(await p.innerText("#points"))>=100)
 await p.keyboard.press("r")
 for (let i = 0; i < 14; i++) {
      await tilt(35, 25);
      await phone.waitForTimeout(125);
    }
    console.log(await p.locator("body").innerText());
    assert(Number(await p.innerText("#alt")) > 120);
    assert(!(await p.innerText("#heading")).includes("000°"));
    await phone.close();
    await p.waitForSelector("#notice:not([hidden])", { timeout: 5000 });
    console.log(await p.innerText("#notice"));
    await p.click("#connect");
    await p.click("#play");
    await p.keyboard.down("Space")
 await p.waitForFunction(()=>document.querySelector("#kills").textContent==="1",null,{timeout:5000})
 await p.keyboard.up("Space")
 await p.keyboard.down("ArrowDown");
    await p.waitForTimeout(1500);
    assert(Number(await p.innerText("#alt")) < 120);
    console.log("Passed");
  } finally {
    await browser.close();
  }
})();
