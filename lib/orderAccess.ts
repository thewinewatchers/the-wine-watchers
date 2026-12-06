import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "@/lib/adminAuth";

export function orderDb() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {auth:{persistSession:false,autoRefreshToken:false}});
}
export async function orderAccess(request: Request) {
  const db = orderDb();
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (token) {
    const {data,error} = await db.auth.getUser(token);
    return !error && data.user ? {admin:false,userId:data.user.id} : null;
  }
  const cookie = (await cookies()).get(ADMIN_COOKIE_NAME)?.value;
  if (cookie && await verifyAdminSession(cookie)) return {admin:true,userId:null};
  return null;
}
