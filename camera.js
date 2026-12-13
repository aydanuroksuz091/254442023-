let videoStream=null,torchOn=false,scanningInterval=null,isProcessing=false,threeStepEnabled=true,verificationReadings=[];
let activeVideo=null,lastScanNotice='';
async function startCamera(videoElement){
 if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){showPopup('Kamera için HTTPS bağlantısı gerekir. GitHub Pages bağlantısını kullanın.','error',0);return false;}
 try{stopCamera();activeVideo=videoElement;videoStream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1600},height:{ideal:1200}}});videoElement.srcObject=videoStream;await videoElement.play();verificationReadings=[];isProcessing=false;checkTorchSupport();showPopup('Kamera açıldı. Formun tamamını kadraja alın.','success');
  scanningInterval=setInterval(scanFrame,650);return true;
 }catch(err){console.error(err);let msg='Kamera açılamadı. Kamera iznini kontrol edin.';if(err.name==='NotAllowedError')msg='Kamera izni verilmedi. Tarayıcı ayarlarından kameraya izin verin.';if(err.name==='NotFoundError')msg='Cihazda kamera bulunamadı.';showPopup(msg,'error',0);return false;}
}
function scanFrame(){if(isProcessing||!activeVideo||!videoStream||activeVideo.readyState<2||!activeVideo.videoWidth)return;const tab=document.querySelector('.tab.active')?.dataset.tab;if(!['anahtar','tarama'].includes(tab))return;const canvas=document.getElementById('scan-work-canvas');if(!canvas)return;canvas.width=activeVideo.videoWidth;canvas.height=activeVideo.videoHeight;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(activeVideo,0,0,canvas.width,canvas.height);
 try{const result=simulateFormRead(ctx);const status=document.getElementById('camera-status');if(status)status.textContent=result?'Form algılandı. Okuma doğrulanıyor…':(window.lastScanMessage||'Formu kameraya gösterin.');if(result){delete result.rectifiedCanvas;if(threeStepEnabled)handleVerification(result);else finalizeReading(result);}}catch(e){console.error('Okuma hatası',e);if(status)status.textContent='Görüntü işlenirken hata oluştu: '+(e.message||'bilinmeyen hata');}}
function stopCamera(){if(scanningInterval){clearInterval(scanningInterval);scanningInterval=null;}if(videoStream){videoStream.getTracks().forEach(t=>t.stop());videoStream=null;}if(activeVideo){activeVideo.srcObject=null;activeVideo=null;}torchOn=false;verificationReadings=[];}
function checkTorchSupport(){const track=videoStream?.getVideoTracks()[0];const supported=!!track?.getCapabilities?.().torch;const el=document.getElementById('torch-button');if(el)el.disabled=false;if(!supported){const status=document.getElementById('camera-status');if(status)status.textContent='Kamera açık. Bu cihazda fener kontrolü desteklenmiyor; ortam ışığını artırın.';}}
async function toggleTorch(){const track=videoStream?.getVideoTracks()[0];if(!track){showPopup('Önce kamerayı açın.','info');return;}if(!track.getCapabilities?.().torch){showPopup('Bu cihazın tarayıcısı fener kontrolünü desteklemiyor.','info');return;}try{torchOn=!torchOn;await track.applyConstraints({advanced:[{torch:torchOn} ]});showPopup(torchOn?'Fener açıldı.':'Fener kapatıldı.','success');}catch(e){torchOn=false;showPopup('Fener açılamadı.','error');}}
function sameReading(a,b){return a.studentId===b.studentId&&JSON.stringify(a.answers)===JSON.stringify(b.answers);}
function handleVerification(result){if(!verificationReadings.length){verificationReadings=[result];showTickIndicator('1/3');return;}if(sameReading(verificationReadings[0],result)){verificationReadings.push(result);if(verificationReadings.length>=3){showTickIndicator('3/3');verificationReadings=[];finalizeReading(result);}else showTickIndicator(`${verificationReadings.length}/3`);}else{verificationReadings=[result];showTickIndicator('1/3');}}
function showTickIndicator(text){let el=document.getElementById('tick-indicator');if(!el){el=document.createElement('div');el.id='tick-indicator';el.className='tick-indicator';document.body.appendChild(el);}el.textContent='✓ '+text;el.hidden=false;clearTimeout(el.timer);el.timer=setTimeout(()=>el.hidden=true,1000);}
function finalizeReading(result){if(isProcessing)return;isProcessing=true;const tab=document.querySelector('.tab.active')?.dataset.tab;
 if(tab==='anahtar'){
  if(result.studentId!=='000000000'){showPopup('Cevap anahtarı için öğrenci numarası 000000000 olmalı.','error',0);stopCamera();isProcessing=false;return;}
  if(result.answers.some(a=>Array.isArray(a))){showPopup('Cevap anahtarında her soru için yalnızca tek seçenek işaretleyin.','error',0);stopCamera();isProcessing=false;return;}
  if(!result.answers.some(a=>a)){showPopup('Cevap anahtarında en az bir cevap işaretlenmeli.','error',0);stopCamera();isProcessing=false;return;}
  saveAnswerKey(result.answers);showPopup('Cevap anahtarı başarıyla kaydedildi.','success');renderAnswerKey();stopCamera();
 }else if(tab==='tarama'){
  const key=getAnswerKey();if(!key){showPopup('Önce cevap anahtarını okutmalısınız.','error',0);stopCamera();isProcessing=false;return;}
  if(result.studentId==='000000000'){showPopup('Bu numara yalnızca cevap anahtarı içindir.','error',0);stopCamera();isProcessing=false;return;}
  let name=findStudentName(result.studentId);if(!name){name=prompt(`${result.studentId} numaralı öğrenci kayıtlı değil. Adı ve soyadını girin:`)||'';if(name.trim())addStudent(result.studentId,name.trim());}
  const evaluation=evaluateForm(result.answers,key);const rows=getResults();rows.push({no:result.studentId,name:name||'Sistemde Kayıtlı Değil',...evaluation,date:new Date().toLocaleString('tr-TR')});saveResults(rows);showPopup(`${result.studentId} okundu · ${evaluation.score.toFixed(1)} puan`,'success');renderResults();stopCamera();
 }
 isProcessing=false;
}
