/* ============================================================
   core.js - tronc commun
   Etat partage, lecture fichier, themes, generation, export.
   Expose tout sur le namespace global "App" que les autres
   fichiers de fonctionnalite viennent completer.
   ============================================================ */

window.App = window.App || {};
console.log("[MD-to-PDF] core.js charge - export = nouvel onglet v6");

/* ---------- CONFIGURATION ---------- */
App.OLLAMA_URL = "http://localhost:11434/api/generate";

/* ---------- ETAT PARTAGE ---------- */
App.state = {
  markdownContent: "",
  currentFileName: "",
  currentTheme:    "corporate",
  generatedHTML:   ""
};

/* Styles envoyes dans le prompt selon le theme choisi */
App.THEMES = {
  corporate: "Style corporate professionnel sur fond blanc. Palette bleu marine (#1f3a5f) et gris, police sans-serif sobre et lisible. Tableaux a lignes alternees (zebrures gris tres clair), en-tetes sur fond bleu marine avec texte blanc, bordures fines. Marges confortables, adapte a une impression A4.",
  minimal:   "Style minimaliste professionnel sur fond blanc. Noir et blanc avec un seul accent discret, beaucoup d'espace, police sans-serif. Tableaux epures sans bordures verticales, uniquement de fins filets horizontaux gris clair, en-tetes en gras. Tres lisible a l'impression.",
  editorial: "Style editorial type magazine sur fond clair. Police serif elegante pour le texte, interlignage et marges genereux. Tableaux sans bordures verticales, filets horizontaux fins, en-tetes en petites capitales. Rendu raffine et imprimable.",
  classique: "Style rapport classique et formel sur fond blanc. Police serif sobre facon document officiel (type Garamond ou Times). Tableaux a bordures fines completes, en-tetes en gras sur fond gris tres clair. Mise en page conservatrice et professionnelle.",
  elegant:   "Style elegant et raffine sur fond ivoire tres clair. Accents anthracite et touches dorees subtiles, police serif distinguee, espacement genereux. Tableaux sobres a filets fins, en-tetes en petites capitales espacees. Soigne et imprimable."
};

/* ---------- REFERENCES DOM (partagees) ---------- */
App.els = {
  dropzone:    document.getElementById("dropzone"),
  fileInput:   document.getElementById("fileInput"),
  themes:      document.getElementById("themes"),
  customStyle: document.getElementById("customStyle"),
  modelSelect: document.getElementById("modelSelect"),
  generateBtn: document.getElementById("generateBtn"),
  variantBtn:  document.getElementById("variantBtn"),
  exportBtn:   document.getElementById("exportBtn"),
  editInput:   document.getElementById("editInput"),
  editBtn:     document.getElementById("editBtn"),
  preview:     document.getElementById("preview"),
  status:      document.getElementById("status"),
  historyList: document.getElementById("historyList"),
  clearBtn:    document.getElementById("clearBtn")
};

/* Active/desactive les actions disponibles apres une generation */
App.setActionsEnabled = function(on){
  App.els.exportBtn.disabled  = !on;
  App.els.variantBtn.disabled = !on;
  App.els.editInput.disabled  = !on;
  App.els.editBtn.disabled    = !on;
};

/* ---------- UTILITAIRES PARTAGES ---------- */
App.setStatus = function(text, type){
  App.els.status.textContent = text;
  App.els.status.className = "status" + (type ? " " + type : "");
};

// Enleve les ``` et le texte parasite, ne garde que le HTML.
App.cleanResponse = function(raw){
  let html = (raw || "").trim();
  html = html.replace(/```html/gi, "").replace(/```/g, "").trim();
  const first = html.indexOf("<");
  const last  = html.lastIndexOf(">");
  if(first !== -1 && last !== -1) html = html.slice(first, last + 1);
  return html;
};

// ETAPE 3 (rendu) - apercu isole dans une iframe (pas de fuite de CSS)
App.renderPreview = function(html){
  App.els.preview.innerHTML = "";
  const iframe = document.createElement("iframe");
  iframe.srcdoc = `<!DOCTYPE html><html><head><meta charset="utf-8">
    <style>body{margin:24px;font-family:sans-serif}</style></head>
    <body>${html}</body></html>`;
  App.els.preview.appendChild(iframe);
};

// Active un theme dans l'UI + met a jour l'etat (utilise aussi par history.js)
App.setTheme = function(name){
  if(!App.THEMES[name]) return;
  App.els.themes.querySelectorAll(".theme-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.theme === name);
  });
  App.state.currentTheme = name;
};

/* ============================================================
   ETAPE 1 - DROPZONE + LECTURE DU FICHIER (FileReader)
   ============================================================ */
App.els.dropzone.addEventListener("click", () => App.els.fileInput.click());
App.els.fileInput.addEventListener("change", e => handleFile(e.target.files[0]));

App.els.dropzone.addEventListener("dragover", e => {
  e.preventDefault();
  App.els.dropzone.classList.add("dragover");
});
App.els.dropzone.addEventListener("dragleave", () => App.els.dropzone.classList.remove("dragover"));
App.els.dropzone.addEventListener("drop", e => {
  e.preventDefault();
  App.els.dropzone.classList.remove("dragover");
  handleFile(e.dataTransfer.files[0]);
});

function handleFile(file){
  if(!file) return;
  if(!/\.(md|markdown)$/i.test(file.name)){
    App.setStatus("FICHIER NON VALIDE (.md REQUIS)", "err");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    App.state.markdownContent = reader.result;
    App.state.currentFileName = file.name;
    App.els.dropzone.classList.add("loaded");
    App.els.dropzone.innerHTML = `
      <div class="file-info">
        <div class="name">${file.name}</div>
        <div class="meta">${App.state.markdownContent.length} caracteres &middot; ${(file.size/1024).toFixed(1)} Ko</div>
      </div>`;
    App.els.generateBtn.disabled = false;
    App.setStatus("FICHIER CHARGE", "ok");
  };
  reader.onerror = () => App.setStatus("ERREUR DE LECTURE", "err");
  reader.readAsText(file);
}

/* ---------- SELECTION DU THEME ---------- */
App.els.themes.addEventListener("click", e => {
  if(!e.target.classList.contains("theme-btn")) return;
  App.setTheme(e.target.dataset.theme);
});

/* ============================================================
   ETAPE 2 - PROMPT NORMAL
   ============================================================ */
function buildNormalPrompt(){
  const styleConsigne = App.THEMES[App.state.currentTheme]
    + (App.els.customStyle.value.trim() ? "\n\nConsignes supplementaires de l'utilisateur : " + App.els.customStyle.value.trim() : "");

  return `Convertis le document Markdown ci-dessous en HTML.

REGLES STRICTES :
- Reponds UNIQUEMENT avec du code HTML. Aucune explication, aucun texte avant ou apres, aucune balise de bloc de code (pas de \`\`\`).
- Utilise du HTML semantique. Pour les tableaux, utilise imperativement <table>, <thead>, <tbody>, <th>, <td>.
- Inclus TOUT le style dans une unique balise <style> placee au debut de ta reponse.
- N'invente aucun contenu : reproduis fidelement le texte et les donnees du Markdown.
- Le document doit etre adapte a une impression A4 : fond clair, contenu qui tient dans la largeur de la page, marges confortables.

STYLE DEMANDE :
${styleConsigne}

DOCUMENT MARKDOWN A CONVERTIR :
${App.state.markdownContent}`;
}

/* ============================================================
   MOTEUR DE GENERATION (mutualise normal / variante / edition)
   meta = { theme, variant, edit, editText } pour l'historique
   ============================================================ */
App.runGeneration = async function(prompt, meta){
  meta = meta || {};
  const model  = App.getModel ? App.getModel() : "qwen2.5";
  const action = meta.variant ? "VARIANTE" : (meta.edit ? "EDITION" : "GENERATION");

  App.els.generateBtn.disabled = true;
  App.setActionsEnabled(false);
  App.els.preview.innerHTML = `<div class="placeholder"><div><div class="spinner"></div>${action} (${model})...</div></div>`;
  App.setStatus(action + "...");

  const start = performance.now();

  try{
    const res = await fetch(App.OLLAMA_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, prompt, stream: false })
    });
    if(!res.ok) throw new Error("HTTP " + res.status);

    const data = await res.json();
    const latency = ((performance.now() - start) / 1000).toFixed(1);

    App.state.generatedHTML = App.cleanResponse(data.response);
    App.renderPreview(App.state.generatedHTML);

    App.els.generateBtn.disabled = false;
    App.setActionsEnabled(true);
    App.setStatus(`${action} EN ${latency}s`, "ok");

    // historique (defini dans history.js) - on memorise aussi les options choisies
    if(App.addToHistory){
      App.addToHistory({
        id:      Date.now(),
        name:    App.state.currentFileName || "(sans fichier)",
        model:   model,
        theme:   meta.variant ? "variante" : (meta.edit ? "edition" : meta.theme),
        custom:  App.els.customStyle.value,   // instructions de style utilisees
        variant: !!meta.variant,
        edited:  !!meta.edit,
        editText: meta.editText || "",
        latency: latency,
        html:    App.state.generatedHTML,
        date:    new Date().toLocaleString("fr-FR")
      });
    }
  }catch(err){
    App.els.preview.innerHTML = `<div class="placeholder">OLLAMA INJOIGNABLE - VERIFIE "ollama serve" ET LE MODELE ${model}</div>`;
    App.setStatus("OLLAMA INJOIGNABLE", "err");
    App.els.generateBtn.disabled = !App.state.markdownContent;
    // si un document existait deja, on garde les actions dispo
    if(App.state.generatedHTML) App.setActionsEnabled(true);
    console.error(err);
  }
};

/* Bouton GENERER (mode normal) */
App.els.generateBtn.addEventListener("click", () => {
  if(!App.state.markdownContent) return;
  App.runGeneration(buildNormalPrompt(), { theme: App.state.currentTheme, variant: false });
});

/* ============================================================
   ETAPE 4 - EXPORT PDF (nouvel onglet + impression navigateur)
   On ouvre le document stylise comme une vraie page (via Blob),
   ce qui declenche un rendu fiable, puis on lance l'impression.
   Destination : "Enregistrer au format PDF". Texte vectoriel,
   identique a l'apercu. Aucun html2canvas implique.
   ============================================================ */
function exportToPDF(html){
  const base = (App.state.currentFileName || "document").replace(/\.(md|markdown)$/i, "");

  const full =
    '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">' +
    '<title>' + base + '</title>' +
    '<style>@page{size:A4;margin:14mm} body{margin:0}</style>' +
    '</head><body>' + html + '</body></html>';

  const url = URL.createObjectURL(new Blob([full], { type: "text/html" }));
  const win = window.open(url, "_blank");

  if(!win){
    App.setStatus("AUTORISE LES POP-UPS POUR EXPORTER", "err");
    return;
  }

  // le Blob se charge comme une vraie page -> l'event load est fiable
  win.addEventListener("load", function(){
    setTimeout(function(){ try{ win.focus(); win.print(); }catch(e){ console.error(e); } }, 300);
    setTimeout(function(){ URL.revokeObjectURL(url); }, 60000);
  });
}

App.els.exportBtn.addEventListener("click", () => {
  if(!App.state.generatedHTML) return;
  exportToPDF(App.state.generatedHTML);
});