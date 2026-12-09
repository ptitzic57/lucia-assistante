const $ = (id) => document.getElementById(id);
const conversation = $("conversation");
const commandInput = $("command");
const orb = $("orb");
let recognition = null;

function addBubble(text, who="lucia") {
  const div = document.createElement("div");
  div.className = `bubble ${who}`;
  div.textContent = text;
  conversation.appendChild(div);
  conversation.scrollTop = conversation.scrollHeight;
}
function speak(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "fr-FR";
  utterance.rate = 0.96;
  utterance.pitch = 1.08;
  const voices = window.speechSynthesis.getVoices();
  const french = voices.find(v => v.lang.toLowerCase().startsWith("fr") && /female|audrey|amelie|marie|julie/i.test(v.name))
    || voices.find(v => v.lang.toLowerCase().startsWith("fr"));
  if (french) utterance.voice = french;
  window.speechSynthesis.speak(utterance);
}
function reply(text, say=true) { addBubble(text); if (say) speak(text); }

function parsePhoneAndMessage(text) {
  // Format simple volontairement explicite : "sms +33612345678 message ..."
  const m = text.match(/(?:sms|message)\s+(?:au\s+)?(\+?\d[\d\s.-]{7,})\s+(?:pour\s+dire\s+|:)?(.+)/i);
  if (!m) return null;
  return { phone: m[1].replace(/[^\d+]/g,""), message: m[2].trim() };
}
function parseCall(text) {
  const m = text.match(/(?:appelle|appeler|appel)\s+(?:le\s+)?(\+?\d[\d\s.-]{7,})/i);
  return m ? m[1].replace(/[^\d+]/g,"") : null;
}
function handle(text) {
  const t = text.trim();
  if (!t) return;
  addBubble(t, "user");
  const lower = t.toLowerCase();

  const sms = parsePhoneAndMessage(t);
  if (sms) {
    const body = encodeURIComponent(sms.message);
    const number = encodeURIComponent(sms.phone);
    reply("Je prépare le SMS. Vérifiez le destinataire et touchez Envoyer dans l’application Messages de votre iPhone.");
    window.location.href = `sms:${number}&body=${body}`;
    return;
  }
  const phone = parseCall(t);
  if (phone) {
    reply("J’ouvre le téléphone avec ce numéro. Vérifiez-le puis touchez Appeler.");
    window.location.href = `tel:${phone}`;
    return;
  }
  if (/^(aide|help)$/i.test(t) || lower.includes("que peux-tu faire")) {
    reply("Pour un SMS, écrivez : « SMS +33612345678 pour dire Bonjour, j’arrive ». Pour appeler, écrivez : « Appelle le +33612345678 ». Vous pouvez aussi utiliser la dictée de votre clavier. Les actions s’ouvrent dans les applications Apple et restent à confirmer.");
    return;
  }
  if (lower.includes("sms") || lower.includes("message")) {
    reply("Bien sûr. Pour préparer un SMS, indiquez le numéro puis le texte, par exemple : « SMS +33612345678 pour dire Je rentre bientôt ». Je ne peux pas encore rechercher vos contacts directement.");
    return;
  }
  if (lower.includes("appel") || lower.includes("appelle") || lower.includes("téléphone")) {
    reply("Qui souhaitez-vous appeler ? Dans cette première version, indiquez son numéro : « Appelle le +33612345678 ».");
    return;
  }
  if (lower.includes("bonjour") || lower.includes("salut")) {
    reply("Bonjour ! Je suis ravie de vous retrouver. Que puis-je faire pour vous ?");
    return;
  }
  reply("J’ai bien entendu votre demande. Cette première version sait préparer des SMS et lancer des appels avec un numéro. La connexion à une intelligence artificielle complète sera ajoutée dans une prochaine étape.");
}

$("commandForm").addEventListener("submit", e => {
  e.preventDefault();
  const value = commandInput.value;
  commandInput.value = "";
  handle(value);
});
$("mic").addEventListener("click", () => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    reply("La reconnaissance vocale directe n’est pas disponible dans ce navigateur. Utilisez la dictée du clavier iPhone : touchez le micro du clavier, dictez votre demande, puis appuyez sur Envoyer.");
    return;
  }
  try {
    recognition = new SpeechRecognition();
    recognition.lang = "fr-FR";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    $("status").textContent = "Écoute…";
    orb.classList.add("listening");
    recognition.onresult = e => handle(e.results[0][0].transcript);
    recognition.onerror = () => reply("Je n’ai pas réussi à entendre. Vous pouvez réessayer ou utiliser la dictée du clavier.", false);
    recognition.onend = () => { $("status").textContent = "Prête"; orb.classList.remove("listening"); };
    recognition.start();
  } catch(e) {
    $("status").textContent = "Prête";
    orb.classList.remove("listening");
    reply("Le microphone n’a pas pu démarrer. Vérifiez l’autorisation du navigateur.");
  }
});
document.querySelectorAll(".quick-actions button").forEach(b => b.addEventListener("click", () => {
  if (b.dataset.command === "Aide") handle("Aide"); else handle(b.dataset.command);
}));
if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(()=>{}));
