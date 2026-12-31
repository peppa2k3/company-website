'use client';
import {useState,type ReactNode} from 'react';
type Result={url?:string;error?:string};
export function SettingsForm({children,action}:{children:ReactNode;action:(data:FormData)=>Promise<Result>}){
 const [pending,setPending]=useState(false),[error,setError]=useState('');
 return <form onSubmit={async e=>{
   e.preventDefault();if(pending)return;
   const data=new FormData(e.currentTarget);
   setError('');setPending(true);
   try{const result=await action(data);if(result.url){location.replace(result.url);return;}setError(result.error||'Không lưu được.');}
   catch{setError('Không lưu được. Kiểm tra kết nối hoặc dung lượng ảnh.');}
   setPending(false);
 }}>
   <fieldset disabled={pending}>{children}</fieldset>
   {pending&&<p role="status">Đang lưu…</p>}{error&&<p role="alert">{error}</p>}
 </form>;
}
