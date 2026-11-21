export const consentKey = 'aventais:privacidade:v1';
export const productionHost = 'mundodacostura.vercel.app';
export function storedChoice() {
  try { return JSON.parse(localStorage.getItem(consentKey)) || {}; } catch { return {}; }
}
export async function api(action, data, keepalive=false) {
  const res = await fetch('https://compras-wiapy-production.up.railway.app/tracking/' + action,{
    method:'POST', headers:{'Content-Type':'text/plain;charset=UTF-8'}, body:JSON.stringify(data),
    credentials:'omit', referrerPolicy:'no-referrer', keepalive, signal:AbortSignal.timeout(7000)
  });
  if (!res.ok) throw new Error('Falha na comunicação');
  return res.json();
}
export async function finishRevocation(choice) {
  if (choice.state !== 'revoking') return;
  await api('revoke',{secret:choice.secret});
  const current = storedChoice();
  if (current.state === 'revoking' && current.secret === choice.secret)
    localStorage.setItem(consentKey,JSON.stringify({state:'deny'}));
}
