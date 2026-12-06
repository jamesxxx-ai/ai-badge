import type { PublicProfile } from "./profile-loader";
import { projectService } from "./services-input";
export function profileJsonLd(p:PublicProfile,base:string) {
  const url=`${base}/u/${encodeURIComponent(p.user.username)}`;
  const sameAs=[...(p.github?.verification.isOAuthVerified?[p.github.profileUrl]:[]),...(p.huggingFace?.verification.isOAuthVerified?[p.huggingFace.profileUrl]:[]),...p.socials.filter(a=>a.provider!=='LINKEDIN'&&a.verification.isOAuthVerified&&a.profileUrl).map(a=>a.profileUrl!)];
  return {'@context':'https://schema.org','@type':'ProfilePage',url,mainEntity:{'@type':'Person',name:p.user.displayName,url,
    ...(p.user.avatarUrl?{image:new URL(p.user.avatarUrl,base).href}:{}),...(p.selfReported.bio?{description:p.selfReported.bio}:{}),
    knowsAbout:p.selfReported.specialties,sameAs,
    makesOffer:p.services.map(service=>{const s=projectService(service);return {'@type':'Offer',itemOffered:{'@type':'Service',name:s.title,description:s.description},
      ...(s.price.min!==null?{priceSpecification:{'@type':'PriceSpecification',minPrice:s.price.min,maxPrice:s.price.max,priceCurrency:s.price.currency}}:{}),
      ...(s.deliveryDays.min!==null?{deliveryLeadTime:{'@type':'QuantitativeValue',minValue:s.deliveryDays.min,maxValue:s.deliveryDays.max,unitCode:'DAY'}}:{}),
      ...(s.contact.url?{url:s.contact.url}:{}),description:'Author-declared service terms; not independently verified.'};}),
  }};
}
