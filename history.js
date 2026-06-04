/* ============================================================
   history.js - FONCTIONNALITE : historique (localStorage)
   Sauvegarde chaque generation, l'affiche en liste, permet
   de rouvrir un rendu (avec ses options) ou de tout vider.
   Persiste meme apres fermeture du navigateur.
   ============================================================ */

window.App = window.App || {};

App.HISTORY_KEY = "mdpdf_history";   // cle de stockage
App.HISTORY_MAX = 12;                // nb max d'entrees conservees

function loadHistory(){
  try{ return JSON.parse(localStorage.getItem(App.HISTORY_KEY)) || []; }
  catch(e){ return []; }
}

function persistHistory(list){
  try{ localStorage.setItem(App.HISTORY_KEY, JSON.stringify(list)); }
  catch(e){ console.error("localStorage plein ?", e); }
}

/* Appelee par core.js apres chaque generation reussie */
App.addToHistory = function(entry){
  const list = loadHistory();
  list.unshift(entry);                          // le plus recent en premier
  if(list.length > App.HISTORY_MAX) list.length = App.HISTORY_MAX;
  persistHistory(list);
  renderHistory();
};

function deleteHistory(id){
  persistHistory(loadHistory().filter(e => e.id !== id));
  renderHistory();
}

/* Rouvre une entree : recharge le rendu ET restaure les options choisies */
function openHistory(id){
  const entry = loadHistory().find(e => e.id === id);
  if(!entry) return;

  // --- restauration des options ---
  if(entry.model) App.els.modelSelect.value = entry.model;                    // modele
  App.els.customStyle.value = entry.custom || "";                             // instructions de style
  if(!entry.variant && !entry.edited && entry.theme) App.setTheme(entry.theme); // theme (sauf variante/edition)

  // --- rechargement du rendu ---
  App.state.generatedHTML = entry.html;
  App.renderPreview(App.state.generatedHTML);
  App.setActionsEnabled(true);
  App.setStatus("RECHARGE DEPUIS L'HISTORIQUE", "ok");
}

function renderHistory(){
  const list = loadHistory();

  if(list.length === 0){
    App.els.historyList.innerHTML = `<div class="empty-hist">Aucune generation pour l'instant</div>`;
    return;
  }

  App.els.historyList.innerHTML = "";
  list.forEach(entry => {
    let tag;
    if(entry.variant)     tag = `<span class="tag variant">VARIANTE</span>`;
    else if(entry.edited) tag = `<span class="tag edit">EDITION</span>`;
    else                  tag = `<span class="tag">${entry.theme}</span>`;

    const item = document.createElement("div");
    item.className = "hist-item";
    item.innerHTML = `
      <div class="hist-left">
        <div class="hist-name">${entry.name}</div>
        <div class="hist-date">${entry.date} &middot; ${entry.latency}s</div>
      </div>
      <div class="hist-right">
        ${tag}
        <span class="tag model">${entry.model}</span>
        <button class="hist-del" title="Supprimer">&times;</button>
      </div>`;

    item.addEventListener("click", () => openHistory(entry.id));
    item.querySelector(".hist-del").addEventListener("click", e => {
      e.stopPropagation();
      deleteHistory(entry.id);
    });

    App.els.historyList.appendChild(item);
  });
}

/* Bouton VIDER */
App.els.clearBtn.addEventListener("click", () => {
  if(loadHistory().length === 0) return;
  if(confirm("Vider tout l'historique ?")){
    persistHistory([]);
    renderHistory();
  }
});

/* Affichage initial au chargement de la page */
renderHistory();