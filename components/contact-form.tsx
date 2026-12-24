'use client';
import {useState,type FormEvent} from 'react';
import {text,tr,type Locale} from '@/lib/content';

export default function ContactForm({lang}:{lang:Locale}){
 const [state,setState]=useState<'idle'|'sending'|'sent'|'error'|'invalid'|'limited'|'unavailable'>('idle');
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(state==='sending')return;
  const form=e.currentTarget;setState('sending');
  try{
   const r=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...Object.fromEntries(new FormData(form)),lang}),signal:AbortSignal.timeout(10000)});
   if(!r.ok){
     setState(r.status===429?'limited':r.status===400?'invalid':r.status===503?'unavailable':'error');
     return;
   }
   form.reset();
   setState('sent');
  }catch{setState('error')}
 }
 const errors={error:text.formError,invalid:text.formInvalid,limited:text.formLimited,unavailable:text.formUnavailable};
 return <form action="/api/contact" method="post" onSubmit={submit}
  onInput={()=>{if(state!=='sending')setState('idle')}} className="contact-form">
  <input type="hidden" name="lang" value={lang}/>
  <h2>{tr(text.formTitle,lang)}</h2>
  <div className="fields"><label>{tr(text.formName,lang)} *<input name="name" readOnly={state==='sending'} autoComplete="name" required minLength={2} maxLength={100}/></label><label>{tr(text.formEmail,lang)} *<input name="email" readOnly={state==='sending'} autoComplete="email" type="email" required maxLength={180}/></label></div>
  <label>{tr(text.formCompany,lang)}<input name="company" readOnly={state==='sending'} autoComplete="organization" maxLength={150}/></label>
  <label>{tr(text.formMessage,lang)} *<textarea readOnly={state==='sending'} name="message" required minLength={10} maxLength={3000} rows={6}/></label>
  <label className="honeypot" aria-hidden="true">Website<input name="website" tabIndex={-1} readOnly={state==='sending'} autoComplete="off"/></label>
  {state==='sent'&&<p role="status" className="notice success">{tr(text.formSuccess,lang)}</p>}
  {state!=='idle'&&state!=='sending'&&state!=='sent'&&<p role="alert" className="notice error">{tr(errors[state],lang)}</p>}
  <button type="submit" className="btn btn-primary" disabled={state==='sending'}>{tr(state==='sending'?text.formSending:text.formSubmit,lang)}<span aria-hidden="true">↗</span></button>
  <small>{tr(text.formPrivacy,lang)}</small>
 </form>
}
