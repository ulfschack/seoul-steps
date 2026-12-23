// MediaPipe 1.x sends usage metrics on close and periodically. Input processing
// stays local; block that optional telemetry too, before any task is created.
const nativeFetch=globalThis.fetch.bind(globalThis);
globalThis.fetch=(input,init)=>{
  const url=new URL(input instanceof Request?input.url:String(input),location.href);
  if(url.hostname==='odml.pa.googleapis.com')return Promise.reject(new TypeError('Optional usage telemetry is disabled in this local game.'));
  return nativeFetch(input,init);
};
