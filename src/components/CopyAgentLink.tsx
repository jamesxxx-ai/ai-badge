"use client";
import { useState } from "react";
export function CopyAgentLink({url}:{url:string}){const[status,setStatus]=useState('');return <><div className="url-box"><code>{url}</code><button type="button" className="btn black" onClick={async()=>{try{await navigator.clipboard.writeText(url);setStatus('Copied.');}catch{setStatus('Please select and copy the link manually.');}}}>Copy link</button></div><p role="status" className="fine">{status}</p></>}
