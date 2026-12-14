import test from "node:test";
import assert from "node:assert/strict";
import { T, V } from "../src/kit.js";
import { expedition, guidance, temperature } from "../src/expedition.js";

test("guidance brakes to a stable standoff at both thrust limits", () => {
  for (const limit of [5,80]) {
    const delta = V(-3,8,-limit*18), v = V();
    for (let i=0; i<1400; i++){
      const a = guidance(delta,v,limit);
      assert.ok(a.length() <= limit+1e-8);
      delta.addScaledVector(v,-1/60).addScaledVector(a,-.5/3600);
      v.addScaledVector(a,1/60);
    }
    assert.ok(delta.length()<.01 && v.length()<.01);
  }
});

test("leaving the relay cools the shield", () => {
  assert.ok(temperature(45,1500,1)>45);
  assert.ok(temperature(45,3000,1)<45);
  assert.equal(temperature(0,3000,1),0);
});

test("impact and overheating pause play and support sector retries", () => {
  const elements = new Map();
  const get = (id) => {
    if (!elements.has(id)) elements.set(id,{style:{},classList:{toggle(){}}});
    return elements.get(id);
  };
  globalThis.document = {getElementById:get,querySelector:get,body:get("body")};
  try {
    const scenes = [0,1,2].map(()=>({scene:new T.Scene()}));
    const pilot = {pos:V(),vel:V()};
    const cam = new T.PerspectiveCamera();
    let site;
    const game = expedition(scenes,pilot,i=>{site=i;pilot.pos.setScalar(0)},()=>true);
    game.begin(0);
    pilot.impact={speed:40};
    game.tick(.05,cam);
    assert.equal(get("storyTitle").textContent,"Contact lost");
    assert.ok(game.paused);
    pilot.impact=null;
    game.action("Enter");
    assert.equal(site,0);
    assert.equal(game.paused,false);
    game.begin(2);
    pilot.pos.set(-340,110,-1491);
    for(let i=0;i<700;i++) game.tick(.1,cam);
    assert.equal(game.paused,true);
    assert.match(get("storyText").textContent,/overheated/);
    game.action("Enter");
    assert.equal(site,2);
    assert.equal(game.paused,false);
  } finally {
    delete globalThis.document;
  }
});
