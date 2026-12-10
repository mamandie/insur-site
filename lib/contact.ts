export type Env = { RESEND_API_KEY?: string; CONTACT_TO?: string; CONTACT_FROM?: string };
const recent=new Map<string,number>();
const allowed=['securite-cynophile','securite-industrielle-miniere','gardiennage-surveillance-humaine','surete-aeroportuaire-portuaire','securite-prevention-incendie','protection-rapprochee','transport-fonds-valeurs','conseil'];
const json=(message:string,status:number)=>Response.json({message},{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function contact(request:Pick<Request,'method'|'headers'|'url'|'text'>,env:Env){
 if(request.method!=='POST')return json('Méthode non autorisée.',405);
 const origin=request.headers.get('Origin');if(origin!==new URL(request.url).origin)return json('Origine de la demande non autorisée.',403);
 if(!request.headers.get('Content-Type')?.includes('application/json'))return json('Format de demande non reconnu.',415);
 const text=await request.text();if(text.length>14000)return json('La demande est trop volumineuse.',413);
 let data:Record<string,unknown>;try{data=JSON.parse(text);if(!data||typeof data!=='object'||Array.isArray(data))throw Error();}catch{return json('La demande est illisible. Veuillez réessayer.',400)}
 if(data.website)return json('La demande n’a pas pu être traitée.',400);
 const val=(key:string,max:number)=>typeof data[key]==='string'&&(data[key] as string).trim().length<=max?(data[key] as string).trim():'';
 const nom=val('nom',120),email=val('email',200),telephone=val('telephone',25),expertise=val('expertise',100),message=val('message',5000),entreprise=val('entreprise',160),localisation=val('localisation',200);
 if(nom.length<2||!/^\S+@\S+\.\S+$/.test(email)||!/^[-+0-9 ().]{7,25}$/.test(telephone)||!allowed.includes(expertise)||message.length<15||data.consent!=='on'||!['contact','devis'].includes(String(data.type))||(data.type==='devis'&&!localisation))return json('Veuillez vérifier les champs obligatoires, votre e-mail et votre consentement.',400);
 if(typeof data.started!=='number'||Date.now()-data.started<2500||Date.now()-data.started>86400000)return json('Veuillez patienter quelques secondes avant l’envoi, ou actualiser la page.',400);
 if(!env.RESEND_API_KEY||!env.CONTACT_TO||!env.CONTACT_FROM)return json('Le service d’envoi n’est pas encore activé. Votre demande n’a pas été transmise. Vous pouvez l’enregistrer sur votre appareil.',503);
 const key=request.headers.get('CF-Connecting-IP')||'local';const now=Date.now();if(now-(recent.get(key)||0)<60000)return json('Merci de patienter une minute avant une nouvelle demande.',429);
 recent.set(key,now);if(recent.size>2000)for(const[k,t]of recent)if(now-t>120000)recent.delete(k);
 try{
 const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:env.CONTACT_FROM,to:[env.CONTACT_TO],reply_to:email,subject:'INSÛR — '+(data.type==='devis'?'Demande de devis':'Contact'),text:['Nom : '+nom,'Entreprise : '+entreprise,'E-mail : '+email,'Téléphone : '+telephone,'Expertise : '+expertise,'Localisation : '+localisation,'Consentement : accepté','Message :\n'+message].join('\n\n')})});
 if(!response.ok)return json('L’envoi n’a pas abouti. Veuillez réessayer ultérieurement.',502);
 return json('Votre demande a bien été envoyée à INSÛR. Merci pour votre confiance.',200);
 }catch{return json('L’envoi est temporairement indisponible. Veuillez réessayer ultérieurement.',502)}
}
