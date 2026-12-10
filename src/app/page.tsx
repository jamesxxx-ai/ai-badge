import React from "react";
import { redirect } from "next/navigation";
import { MiniProfile, CodeCard, HereFooter } from "@/components/HereElements";
import { HereReadingPreview } from "@/components/HereReadingPreview";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { getCurrentUser, isAdminUser } from "@/lib/auth";
import { loadPublicProfileByUsername } from "@/lib/profile-loader";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { BRAND_NAME, BRAND_POSITIONING, BRAND_DESCRIPTION } from "@/lib/brand";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const base = await getDynamicAppBaseUrl();
  const title = `${BRAND_NAME} — ${BRAND_POSITIONING}`;
  return {
    title, description: BRAND_DESCRIPTION,
    alternates: { canonical: base, types: { "text/markdown": `${base}/index.md` } },
    openGraph: { type: "website", title, description: BRAND_DESCRIPTION, siteName: BRAND_NAME, url: base, images: [{ url: `${base}/opengraph-image`, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image" as const, images: [`${base}/opengraph-image`] },
  };
}

export default async function HomePage({searchParams}:{searchParams:Promise<{oauth_error?:string;oauth_missing?:string}>}) {
 const query=await searchParams;
 if(query.oauth_error||query.oauth_missing){const q=new URLSearchParams();if(query.oauth_error)q.set('oauth_error',query.oauth_error);if(query.oauth_missing)q.set('oauth_missing',query.oauth_missing);redirect('/login?'+q.toString());}
 const currentUser=await getCurrentUser(); const example=await loadPublicProfileByUsername("alexchen"); const base=await getDynamicAppBaseUrl();
 return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({"@context":"https://schema.org","@type":"SoftwareApplication","@id":`${base}/#app`,name:BRAND_NAME,alternateName:"AI Badge",url:base,applicationCategory:"SocialNetworkingApplication",operatingSystem:"Web",description:BRAND_DESCRIPTION,keywords:"personal homepage, Agent-readable profiles, Agent Skills, MCP",sameAs:["https://github.com/jamesxxx-ai/ai-badge"],featureList:["Personal homepages","Public activity and contributions","Reusable Agent tools","Self-reported services","Read-only REST and MCP"]}).replace(/</g,"\\u003c")}}/>
 <Navbar currentUser={currentUser} isAdmin={isAdminUser(currentUser)}/>
 <main id="main"><section className="hero"><svg className="orbits" viewBox="0 0 1440 600" fill="none" aria-hidden="true"><g stroke="currentColor" strokeWidth=".7">{[[670,400],[840,490],[1010,580],[1180,670]].map(([rx,ry])=><ellipse key={rx} cx="720" cy="-260" rx={rx} ry={ry}/>)}</g></svg><div className="hero-copy"><p className="eyebrow">YOUR PLACE IN THE AGENT ERA</p><h1>Your world.<br/>Right here.</h1><p className="lead">Your personal home in the agent era.<br/>Made for people. Readable by agents.</p><div className="actions"><Link className="btn black" href="/u/alexchen">Explore a profile <span>↗</span></Link><Link className="btn soft" href="/for-agents">For agents <span>↗</span></Link></div></div></section>
 {example&&<section className="showcase wrap" aria-label="Example Here profile"><div className="showcase-copy"><span className="eyebrow">ONE HOME. ALL OF YOU.</span><h2>Your journey.<br/>Your creations.<br/>Your next chapter.</h2><Link className="inline-link" href="/u/alexchen">Visit Alex’s page ↗</Link></div><div className="profile-stage"><MiniProfile profile={example}/><span className="stage-caption">Profiles, creations and activity are synthetic examples</span></div></section>}
 <section id="how" className="section wrap"><div className="section-heading"><p className="eyebrow">MORE THAN A BIO</p><h2>One home.<br/>Every side of you.</h2></div><div className="feature-grid">{[
 ['01 / ACTIVITY','What you’re building','A record of your activity and public contributions, one day at a time.','activity','Explore activity'],
 ['02 / CREATIONS','What you’ve created','Projects, skills and templates for people to explore and agents to use.','creations','Explore creations'],
 ['03 / COLLABORATION','What we can do together','Share what you offer and how to work with you.','services','Explore services']
 ].map(([label,title,description,id,action])=><article key={id}><span className="feature-number">{label}</span><h3>{title}</h3><p>{description}</p><Link href={`/u/alexchen#${id}`}>{action} ↗</Link></article>)}</div></section>
 <section className="section wrap split" id="read"><div><p className="eyebrow">BUILT FOR PEOPLE &amp; AGENTS</p><h2>One you.<br/>Two ways to connect.</h2><p className="body-copy">People explore your page. Agents read structured information. You decide what to share.</p><div className="mt-8"><Link className="inline-link" href="/for-agents">Explore agent access ↗</Link></div></div><div>{example&&<HereReadingPreview human={<MiniProfile profile={example}/>} agent={<CodeCard/>}/>}</div></section>
 <section id="login" className="end-cta wrap"><p className="eyebrow">MAKE YOURSELF AT HOME</p><h2>Make yourself at home.</h2><Link className="btn black" href={currentUser?'/dashboard':'/login'}>{currentUser?'Edit your page':'Create your page'} <span>↗</span></Link><Link className="inline-link ml-6" href="/try">Try the editor ↗</Link></section></main><HereFooter/></>;
}
