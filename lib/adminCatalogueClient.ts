type Result = { data: any; error: { message: string } | null };
async function call(body: object): Promise<Result> {
  try {
    const res = await fetch('/api/admin/catalogue-data', { method: 'POST', credentials: 'same-origin', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body), cache: 'no-store' });
    const result = await res.json();
    if (!res.ok) return {data:null,error:{message:result.error || 'Requête impossible'}};
    return {data:result.data,error:null};
  } catch { return {data:null,error:{message:'Connexion impossible'}}; }
}
export function adminRead(action: string, ...args: unknown[]) { return call({action,args}); }
export function adminWrite(action: string, payload: unknown) { return call({action,payload}); }
