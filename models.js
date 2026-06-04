/* ============================================================
   models.js - FONCTIONNALITE : comparateur de modeles
   Possede la liste des modeles, remplit le menu deroulant,
   et expose le modele selectionne au reste de l'application.
   ============================================================ */

window.App = window.App || {};

/* Liste des modeles Ollama proposes a la comparaison.
   Ajoute/retire une ligne ici pour changer les options. */
App.MODELS = ["qwen2.5", "mistral", "llama3.2"];

/* Remplit le <select id="modelSelect"> a partir de la liste */
(function populateModels(){
  const select = App.els.modelSelect;
  select.innerHTML = "";
  App.MODELS.forEach(name => {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    select.appendChild(opt);
  });
})();

/* Expose le modele actuellement choisi (utilise par core.js) */
App.getModel = function(){
  return App.els.modelSelect.value;
};