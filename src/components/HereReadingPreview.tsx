"use client";
import { useState } from "react";
import type { ReactNode } from "react";
export function HereReadingPreview({human,agent}:{human:ReactNode;agent:ReactNode}){const [mode,setMode]=useState('human');return <><div className="switch-list"><button type="button" onClick={()=>setMode('human')} aria-pressed={mode==='human'}>For people <span>{mode==='human'?'−':'+'}</span></button><button type="button" onClick={()=>setMode('agent')} aria-pressed={mode==='agent'}>For agents <span>{mode==='agent'?'−':'+'}</span></button></div><div className="reading-preview">{mode==='human'?human:agent}</div></>}
