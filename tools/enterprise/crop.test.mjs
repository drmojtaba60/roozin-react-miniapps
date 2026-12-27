import test from 'node:test'
import assert from 'node:assert/strict'
import {crop,start} from '../../libs/enterprise/ui/crop.ts'
test('default center crop keeps shorter side',()=>{
assert.equal(crop(800,600,start).left,100)
assert.equal(crop(600,800,start).top,100)
})
test('drag and zoom never reveal space beyond source image',()=>{
for(const [width,height] of [[1080,1920],[800,600],[512,512]])for(const zoom of [0,1,2.25,8])for(const x of [-5000,50,5000]){
const c=crop(width,height,{x,y:-x,zoom})
assert.ok(c.left>=0&&c.top>=0&&c.size+c.left<=width+1e-8&&c.top+c.size<=height+1e-8)
assert.ok(c.zoom<=5&&c.zoom>=1)
}
})
