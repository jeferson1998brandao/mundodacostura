import {api,consentKey,storedChoice,finishRevocation,productionHost} from './consent.js';
const state = document.querySelector('#status');
const allow = document.querySelector('#allow');
const deny = document.querySelector('#deny');
document.querySelector('#back').href = '/' + location.search;
function render() {
  const current = storedChoice().state;
  state.textContent = current === 'allow' ? 'Medição permitida.' :
    current === 'revoking' ? 'Medição desativada neste navegador. Tente novamente para confirmar a retirada no servidor.' : 'Medição desativada.';
  allow.disabled = current === 'allow' || current === 'revoking';
  deny.textContent = current === 'allow' ? 'Retirar autorização' : current === 'revoking' ? 'Confirmar retirada' : 'Manter desativada';
}
async function choose(grant) {
  allow.disabled = deny.disabled = true;
  try {
    const old = storedChoice();
    if (grant) {
      if (location.hostname !== productionHost) throw new Error();
      const {secret} = await api('allow',{});
      localStorage.setItem(consentKey,JSON.stringify({state:'allow',secret}));
    } else if (old.secret) {
      const choice = {state:'revoking',secret:old.secret};
      localStorage.setItem(consentKey,JSON.stringify(choice));
      await finishRevocation(choice);
    } else localStorage.setItem(consentKey,JSON.stringify({state:'deny'}));
    render();
  } catch {
    render();
    if (storedChoice().state !== 'revoking') state.textContent = 'Não foi possível salvar. Tente novamente.';
  } finally {deny.disabled=false;}
}
allow.onclick=()=>choose(true);
deny.onclick=()=>choose(false);
render();
