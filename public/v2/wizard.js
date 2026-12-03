// Reusable multi-step wizard with accessible stepper, validation and zero-orphan cancel.
export function createWizard({root,steps,initialState={},toast,isDirty,onStepChange,onComplete,onCancel,completeLabel='Tamamla'}){
 const doc=root.ownerDocument;
 const el=(tag,txt,cls)=>{const n=doc.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;};
 const cleanClone=v=>structuredClone(v);

 let index=0,busy=false,confirmingCancel=false,state=cleanClone(initialState);
 let cleanSnapshot=JSON.stringify(initialState);

 const shell=el('section',undefined,'wizard');
 const nav=el('nav');nav.setAttribute('aria-label','Kurulum adımları');
 const stepper=el('ol',undefined,'wizard-steps');nav.append(stepper);

 const card=el('div',undefined,'wizard-panel admin-card');
 const heading=el('h3',undefined,'wizard-heading');heading.tabIndex=-1;
 const errorBox=el('p',undefined,'wizard-error');errorBox.setAttribute('role','alert');errorBox.hidden=true;
 const content=el('div',undefined,'wizard-content');
 const advWrap=el('details',undefined,'wizard-advanced');
 const advSummary=el('summary','Gelişmiş ayarlar');
 const advBody=el('div',undefined,'wizard-advanced-body');
 advWrap.append(advSummary,advBody);advWrap.hidden=true;

 const cancelPrompt=el('div',undefined,'wizard-cancel-confirm');cancelPrompt.hidden=true;
 const cancelMsg=el('span','Girilen veriler sıfırlanacak ve sunucuya kayıt yapılmayacak. İptal edilsin mi?');
 const cancelYes=el('button','İptali onayla','danger');cancelYes.type='button';
 const cancelNo=el('button','Vazgeç','secondary');cancelNo.type='button';
 cancelPrompt.append(cancelMsg,cancelYes,cancelNo);

 const actions=el('div',undefined,'wizard-actions');
 const backBtn=el('button','Geri','secondary');backBtn.type='button';
 const cancelBtn=el('button','İptal','secondary');cancelBtn.type='button';
 const nextBtn=el('button','İleri');nextBtn.type='button';
 actions.append(backBtn,cancelBtn,nextBtn);

 card.append(heading,errorBox,content,advWrap,cancelPrompt,actions);
 shell.append(nav,card);
 root.replaceChildren(shell);

 const stepItems=steps.map((s,i)=>{
  const li=el('li');li.dataset.step=s.id;
  const num=el('span',String(i+1),'wizard-step-index');
  const label=el('span',s.title,'wizard-step-title');
  li.append(num,label);stepper.append(li);return li;
 });

 function setError(msg=''){
  const text=String(msg||'').trim();
  errorBox.textContent=text;
  errorBox.hidden=!text;
 }

 function syncControls(){
  backBtn.disabled=busy||index===0;
  cancelBtn.disabled=busy;
  nextBtn.disabled=busy;
  nextBtn.textContent=index===steps.length-1?completeLabel:'İleri';
  cancelPrompt.hidden=!confirmingCancel;
  cancelYes.disabled=busy;
  cancelNo.disabled=busy;
  stepItems.forEach((li,i)=>{
   const status=i<index?'done':i===index?'active':'upcoming';
   li.dataset.state=status;
   if(i===index)li.setAttribute('aria-current','step');
   else li.removeAttribute('aria-current');
  });
 }

 const api={
  get state(){return state;},
  get index(){return index;},
  toast,
  setError,
  clearError:()=>setError(''),
  setBusy:flag=>{busy=Boolean(flag);syncControls();},
  markClean:()=>{cleanSnapshot=JSON.stringify(state);},
  rerender:()=>renderStep(false),
  next:()=>handleNext(),
  back:()=>handleBack(),
  cancel:()=>handleCancel(),
  goTo:(target,focus=true)=>{if(target<0||target>=steps.length||busy)return;confirmingCancel=false;index=target;renderStep(focus);}
 };

 function renderStep(moveFocus=false){
  const step=steps[index];
  setError('');
  confirmingCancel=false;
  heading.textContent=(index+1)+'. '+step.title;
  content.replaceChildren();
  advBody.replaceChildren();
  step.render(content,state,api);
  if(typeof step.advanced==='function'){
   const shown=step.advanced(advBody,state,api);
   advWrap.hidden=shown===false||!advBody.childNodes.length;
  }else{
   advWrap.hidden=true;
  }
  syncControls();
  onStepChange?.(index,step,state);
  if(moveFocus)heading.focus();
 }

 async function validateCurrent(){
  const step=steps[index];
  if(typeof step.validate!=='function')return true;
  const res=await step.validate(state);
  if(res?.valid!==false)return true;
  const msg=res.message||'Lütfen bu adımı eksiksiz doldurun.';
  setError(msg);
  toast?.warning(msg);
  return false;
 }

 async function handleNext(){
  if(busy)return;
  confirmingCancel=false;
  setError('');
  if(!(await validateCurrent()))return;
  if(index===steps.length-1){
   busy=true;syncControls();
   try{
    await onComplete?.(state,api);
   }catch(err){
    const msg=err?.message||'İşlem tamamlanamadı.';
    setError(msg);
    toast?.error(msg);
   }finally{
    busy=false;syncControls();
   }
   return;
  }
  const target=index+1,nextStep=steps[target];
  if(typeof nextStep.onEnter==='function'){
   busy=true;syncControls();
   try{
    await nextStep.onEnter(state,'forward',api);
   }catch(err){
    const msg=err?.message||'Sonraki adım açılamadı.';
    setError(msg);
    toast?.warning(msg);
    busy=false;syncControls();
    return;
   }
   busy=false;
  }
  index=target;
  renderStep(true);
 }

 function handleBack(){
  if(busy||index===0)return;
  confirmingCancel=false;
  index--;
  renderStep(true);
 }

 function performCancel(){
  confirmingCancel=false;
  state=cleanClone(initialState);
  cleanSnapshot=JSON.stringify(state);
  index=0;
  renderStep(true);
  onCancel?.(state);
 }

 function handleCancel(){
  if(busy)return;
  const dirty=typeof isDirty==='function'?Boolean(isDirty(state)):JSON.stringify(state)!==cleanSnapshot;
  if(dirty&&!confirmingCancel){
   confirmingCancel=true;
   syncControls();
   cancelYes.focus();
   return;
  }
  performCancel();
 }

 backBtn.addEventListener('click',handleBack);
 nextBtn.addEventListener('click',handleNext);
 cancelBtn.addEventListener('click',handleCancel);
 cancelYes.addEventListener('click',performCancel);
 cancelNo.addEventListener('click',()=>{confirmingCancel=false;syncControls();cancelBtn.focus();});

 renderStep(false);
 return api;
}
