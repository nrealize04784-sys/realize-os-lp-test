const {JSDOM}=require(process.env.JSDOM_PATH||'jsdom');
const fs=require('node:fs'),assert=require('node:assert/strict');
const paths=['01_life_and_work.html','02_life_benefits.html','03_ceo_voice.html','04_retention.html','rp/01/index.html','rp/02/index.html','rp/03/index.html'];
const tracking=fs.readFileSync('lp-tracking.js','utf8'),lead=fs.readFileSync('lp-lead.js','utf8');
async function scenario(path,mode){
 const dom=new JSDOM(fs.readFileSync(path,'utf8'),{url:'https://nrealize04784-sys.github.io/realize-os-lp-test/'+path+'?utm_source=meta&utm_medium=paid_social&utm_campaign=lp_test_e2e&utm_content=creative_a&ad_id=123456789',runScripts:'outside-only'});
 const w=dom.window,calls=[],requests=[];w.fbq=(...args)=>calls.push(args);w.AbortSignal=AbortSignal;
 let resolve;w.fetch=async(url,options)=>{requests.push({url,body:JSON.parse(options.body)});return new Promise(r=>resolve=r);};
 w.eval(tracking);w.eval(tracking);w.eval(lead);w.eval(lead);
 const form=w.document.querySelector('form[data-lp]'),source=form.dataset.lp;
 form.querySelector('[data-test-fill]').click();form.elements.namedItem('test_code').value='synthetic_mock_test_code_12345678';
 const consent=form.elements.namedItem('consent')||form.elements.namedItem('agree');if(consent)consent.checked=true;
 const submit=()=>form.dispatchEvent(new w.Event('submit',{cancelable:true}));
 submit();submit();assert.equal(requests.length,1,'double submit');assert.equal(calls.filter(x=>x[2]==='Lead').length,0,'no Lead before save');
 const receipt={ok:true,saved:true,source,event_id:requests[0].body.event_id};
 resolve({ok:mode!=='failure',json:async()=>mode==='failure'?{ok:false,reason:'database_write_failed'}:mode==='mismatch'?{...receipt,event_id:w.crypto.randomUUID()}:receipt});
 await new Promise(r=>setImmediate(r));
 assert.equal(calls.filter(x=>x[2]==='PageView').length,1);assert.equal(calls.filter(x=>x[2]==='Lead').length,mode==='success'?1:0);
 assert.equal(requests[0].body.source,source);assert.equal(requests[0].body.attribution.utm_content,'creative_a');assert.ok(requests[0].url.endsWith('/lp-lead-test'));
 if(mode==='success'){
  assert.equal(w.LPTracking.lead(receipt,requests[0].body.kind),false);submit();assert.equal(requests.length,1);
  const event=calls.find(x=>x[2]==='Lead');assert.equal(event[4].eventID,receipt.event_id);assert.equal(event[1],'1431125817444550');assert.ok(!JSON.stringify(event).includes('test@example.com'));
  form.dataset.connected='';w.eval(lead);form.querySelector('[data-test-fill]').click();form.elements.namedItem('test_code').value='synthetic_mock_test_code_12345678';submit();assert.equal(requests.length,1,'reload');
 }else{
  submit();assert.equal(requests.length,2);assert.equal(requests[0].body.event_id,requests[1].body.event_id,'retry UUID');resolve({ok:true,json:async()=>receipt});await new Promise(r=>setImmediate(r));assert.equal(calls.filter(x=>x[2]==='Lead').length,1);
 }
 console.log(source,mode,'PASS');w.close();
}
(async()=>{for(const path of paths)for(const mode of ['success','failure','mismatch'])await scenario(path,mode);})().catch(e=>{console.error(e);process.exit(1)});
