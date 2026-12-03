import assert from 'node:assert/strict';
import fs from 'node:fs';
const data=JSON.parse(fs.readFileSync('backend/data/results.json','utf8'));
assert.equal(data.images.length,4);
assert.equal(data.images.filter(x=>x.label==='TB').length,2);
let count=0;
for(const item of data.images){
 assert.equal(item.histogram.reduce((a,b)=>a+b,0),item.roi_pixels);
 for(const method of Object.keys(data.configs)){
  const variants=item.variants[method];
  assert.equal(variants.length,data.configs[method].length);
  assert(variants.some(v=>JSON.stringify(v.params)===JSON.stringify(data.defaults[method])));
  for(const v of variants){
   assert(fs.existsSync('frontend/'+v.image));
   assert(Object.values(v.metrics).every(Number.isFinite));
   assert.equal(v.histogram.length,256);
   assert.equal(v.histogram.reduce((a,b)=>a+b,0),item.roi_pixels);
   count++;
  }
 }
 assert(fs.existsSync('frontend/'+item.original));assert(fs.existsSync('frontend/'+item.mask));
}
assert.equal(count,100);
console.log('100 variants, image assets, defaults, finite metrics and ROI histograms verified.');
