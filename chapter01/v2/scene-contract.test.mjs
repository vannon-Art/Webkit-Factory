import test from 'node:test'; import assert from 'node:assert';
import { validateScene } from './scene-contract.mjs';
const panel=(id,h,a)=>({id,height:h,camera:'augenhoehe',light:'warm links',floorLine:'0.82',occlusion:'tisch vor figur',layers:[{role:'room',asset:a+'-bg'},{role:'figure',asset:a+'-fig',floor:0.82}],texts:[{kind:'dialog',text:'x'}]});
test('variable Panels ok',()=>{assert.ok(validateScene({id:'a',panels:[panel('p1',900,'a'),panel('p2',420,'b'),panel('p3',1200,'c'),panel('p4',300,'d')]}).ok)});
test('Wiederholung und fehlender Boden rot',()=>{const s={id:'a',panels:[panel('p1',900,'a'),panel('p2',420,'a')]};s.panels[1].layers[1].floor=null;const r=validateScene(s);assert.ok(!r.ok&&r.fehler.length>=2)});
