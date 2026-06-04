/* ============================================================
   variant.js - FONCTIONNALITE : bouton "Variante"
   Repart du HTML deja genere et demande au modele une
   declinaison de style (palette, bordures, densite) en
   gardant le meme contenu et la meme structure de tableaux.
   ============================================================ */

window.App = window.App || {};

function buildVariantPrompt(html){
  return `Voici un document HTML deja genere. Propose une VARIANTE de style : change la palette de couleurs, l'epaisseur des bordures et la densite/espacement, tout en gardant EXACTEMENT le meme contenu et la meme structure de tableaux.

REGLES STRICTES :
- Reponds UNIQUEMENT avec du code HTML. Aucune explication, aucune balise de bloc de code.
- Garde tout le style dans une unique balise <style>.

DOCUMENT HTML EXISTANT :
${html}`;
}

App.els.variantBtn.addEventListener("click", () => {
  if(!App.state.generatedHTML) return;
  App.runGeneration(
    buildVariantPrompt(App.state.generatedHTML),
    { variant: true }
  );
});