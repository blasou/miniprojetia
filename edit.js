/* ============================================================
   edit.js - FONCTIONNALITE : edition par instruction
   Apres une generation, on peut decrire un changement en texte.
   On renvoie le document HTML actuel + l'instruction au modele,
   qui applique la modif et garde le reste identique. Le rendu
   est reaffiche et reste exportable en PDF.
   ============================================================ */

window.App = window.App || {};

function buildEditPrompt(html, instruction){
  return `Voici un document HTML. Applique UNIQUEMENT la modification demandee ci-dessous, en gardant tout le reste identique (contenu, structure et styles non concernes).

MODIFICATION DEMANDEE :
${instruction}

REGLES STRICTES :
- Reponds UNIQUEMENT avec le document HTML complet modifie. Aucune explication, aucun texte avant ou apres, aucune balise de bloc de code.
- Garde tout le style dans une unique balise <style>.

DOCUMENT HTML ACTUEL :
${html}`;
}

function applyEdit(){
  const instruction = App.els.editInput.value.trim();
  if(!instruction || !App.state.generatedHTML) return;
  App.runGeneration(
    buildEditPrompt(App.state.generatedHTML, instruction),
    { edit: true, editText: instruction }
  );
  App.els.editInput.value = "";
}

App.els.editBtn.addEventListener("click", applyEdit);

// Entree = appliquer aussi
App.els.editInput.addEventListener("keydown", e => {
  if(e.key === "Enter"){ e.preventDefault(); applyEdit(); }
});