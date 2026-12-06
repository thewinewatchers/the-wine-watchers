import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "@/lib/adminAuth";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply = (body: object, status = 200) => NextResponse.json(body, {status, headers:{"Cache-Control":"private, no-store"}});
const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {auth:{persistSession:false,autoRefreshToken:false}});
type Profile = {user_id:string; first_name:string|null; last_name:string|null};
type Order = {user_id:string|null; total_amount:number|string; payment_status:string; status:string; currency:string};
type Wish = {user_id:string};
async function readAll<T>(client: ReturnType<typeof db>, table:string, columns:string): Promise<T[]> {
  const rows:T[]=[];
  for(let offset=0;;offset+=500){
    const {data,error}=await client.from(table).select(columns).order("id").range(offset,offset+499);
    if(error) throw error;
    rows.push(...(data as unknown as T[]));
    if(data.length<500) return rows;
  }
}
export async function GET(req:NextRequest){
  if(!verifyAdminSession(req.cookies.get(ADMIN_COOKIE_NAME)?.value)) return reply({error:"Authentification requise."},401);
  try {
    const client=db();
    const [profiles,orders,wishes]=await Promise.all([
      readAll<Profile>(client,"profiles","user_id,first_name,last_name"),
      readAll<Order>(client,"orders","user_id,total_amount,payment_status,status,currency"),
      readAll<Wish>(client,"wishlist_items","user_id")
    ]);
    const profileMap=new Map(profiles.map(p=>[p.user_id,p]));
    const totals=new Map<string,{count:number;paid:number;wish:number}>();
    function stats(id:string){let s=totals.get(id);if(!s){s={count:0,paid:0,wish:0};totals.set(id,s);}return s;}
    for(const o of orders){if(!o.user_id || o.status==="cancelled") continue; const s=stats(o.user_id);s.count++;if(o.payment_status==="paid" && o.currency==="EUR") s.paid+=Number(o.total_amount)||0;}
    for(const w of wishes) stats(w.user_id).wish++;
    const clients=[];
    for(let page=1;;page++){
      const {data,error}=await client.auth.admin.listUsers({page,perPage:500});
      if(error) throw error;
      for(const u of data.users){
        if(u.is_anonymous) continue;
        const p=profileMap.get(u.id); const m=u.user_metadata||{};
        const name=(v:unknown)=>typeof v==="string"?v:"";
        clients.push({id:u.id,email:u.email||"",firstName:p?.first_name||name(m.first_name),lastName:p?.last_name||name(m.last_name),createdAt:u.created_at,lastLogin:u.last_sign_in_at||null,confirmed:!!u.email_confirmed_at,...stats(u.id)});
      }
      if(data.users.length<500) break;
    }
    clients.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
    return reply({clients});
  }catch{return reply({error:"Impossible de charger les comptes clients."},500);}
}
