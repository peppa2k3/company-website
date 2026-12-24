'use client';
import {useState,type FormEvent} from 'react';
import {text,tr,type Locale} from '@/lib/content';

export default function ContactForm({lang}:{lang:Locale}){
 const [state,setState]=useState<'idle'|'sending'|'sent'|'error'>('idle');
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(state==='sending')return;
  const form=e.currentTarget;setState('sending');
  try{
   const r=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...Object.fromEntries(new FormData(form)),lang}),signal:AbortSignal.timeout(10000)});
   if(!r.ok)throw Error('Submission failed');form.reset();setState('sent');
  }catch{setState('error')}
 }
 return <form onSubmit={submit} className="contact-form">
  <h2>{tr(text.formTitle,lang)}</h2>
  <div className="fields"><label>{tr(text.formName,lang)} *<input name="name" autoComplete="name" required minLength={2} maxLength={100}/></label><label>{tr(text.formEmail,lang)} *<input name="email" autoComplete="email" type="email" required maxLength={180}/></label></div>
  <label>{tr(text.formCompany,lang)}<input name="company" autoComplete="organization" maxLength={150}/></label>
  <label>{tr(text.formMessage,lang)} *<textarea name="message" required minLength={10} maxLength={3000} rows={6}/></label>
  <label className="honeypot" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off"/></label>
  {state==='sent'&&<p role="status" className="notice success">{tr(text.formSuccess,lang)}</p>}
  {state==='error'&&<p role="alert" className="notice error">{tr(text.formError,lang)}</p>}
  <button type="submit" className="btn btn-primary" disabled={state==='sending'}>{tr(state==='sending'?text.formSending:text.formSubmit,lang)}<span aria-hidden="true">↗</span></button>
  <small>{tr(text.formPrivacy,lang)}</small>
 </form>
}
