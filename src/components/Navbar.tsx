"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandWordmark } from "./BrandWordmark";
export function Navbar({ currentUser, isAdmin = false }: { currentUser?: { username: string; displayName: string } | null; isAdmin?: boolean }) {
 const router = useRouter(); const [error,setError]=useState("");
 async function logout(){try{const r=await fetch('/api/auth/logout',{method:'POST'});if(!r.ok)throw Error();router.push('/');router.refresh();}catch{setError('Could not sign out. Please try again.');}}
 return <header className="nav-wrap"><nav className="nav" aria-label="Main navigation"><Link className="brand" href="/" aria-label="Here home"><BrandWordmark /></Link><div className="nav-links"><Link href={currentUser?`/u/${currentUser.username}`:'/u/alexchen'}>{currentUser?'My page':'Profile'}</Link><Link href="/for-agents">For agents</Link><Link href="/#layer">About Here</Link></div><div className="nav-end">{currentUser&&<div className="signed-links flex items-center gap-3 text-xs">{isAdmin&&<Link href="/admin">Admin</Link>}<button type="button" onClick={logout}>Sign out</button></div>}<Link className="btn black" href={currentUser?'/dashboard':'/login'}>{currentUser?'Edit page':'Create your page'} <span aria-hidden="true">↗</span></Link></div></nav>{currentUser&&<details className="sm:hidden mx-5 mt-2 text-right text-xs"><summary>Account</summary><div className="bg-white p-3 flex justify-end gap-4">{isAdmin&&<Link href="/admin">Admin</Link>}<button type="button" onClick={logout}>Sign out</button></div></details>}{error&&<p role="alert" className="text-center bg-white p-2">{error}</p>}</header>;
}
