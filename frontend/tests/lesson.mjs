import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch()
try{
const p=await b.newPage({viewport:{width:1366,height:768}})
p.on('pageerror',console.error)
await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/simple.html')
const click=name=>p.getByRole('button',{name,exact:true}).click()
await p.locator('.host').first().waitFor()
for(let i=0;i<3;i++){
 if(i)await p.locator('.heading select').selectOption(String(i))
 await p.locator('.host').first().waitFor()
 assert.equal(await p.locator('.host').count(),6)
 const steps=i?12:8
 for(let j=0;j<=steps;j++){
 await p.getByText('Étape '+j+' / '+steps,{exact:true}).waitFor()
 if(!i&&j===1){
 for(const [width,height] of [[1366,768],[390,844],[1024,768]]){
 await p.setViewportSize({width,height})
 await p.screenshot({path:'test-results/lesson'+width+'.png',animations:'disabled'})
 console.log(width,await p.evaluate(()=>[document.body.scrollWidth,document.querySelector('.primary').getBoundingClientRect().bottom]))
 }
 await p.setViewportSize({width:1366,height:768})
 await click('État réel')
 assert.equal(await p.locator('.host.bad').count(),0)
 await click('Alertes des agents')
 await click('Précédent')
 await click('Premier pas')
 }
 if(j<steps)await click(j?'Suivant':'Premier pas')
 }
 await p.getByText('Autre scénario',{exact:true}).waitFor()
 console.log(i,await p.locator('.lesson').innerText())
}
await click('Recommencer')
await click('Lecture auto')
await click('Pause')
}finally{await b.close()}
