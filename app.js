// ===== CONFIGURATION FIREBASE =====
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-app.js";
import { getFirestore, collection, getDocs } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCzPpxaZv4ZcTMT4LAwKtaNXauWyYhzo-I",
  authDomain: "marcheci.firebaseapp.com",
  projectId: "marcheci",
  storageBucket: "marcheci.firebasestorage.app",
  messagingSenderId: "277640490810",
  appId: "1:277640490810:web:6a0a7742330011c82faa03"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// ===== CATÉGORIES =====
const CATEGORIES = [
  { id: "all", nom: "Tous", emoji: "🛍️" },
  { id: "mode", nom: "Mode", emoji: "👗" },
  { id: "alimentation", nom: "Alimentation", emoji: "🍎" },
  { id: "electronique", nom: "Électronique", emoji: "📱" },
  { id: "beaute", nom: "Beauté", emoji: "💄" },
  { id: "maison", nom: "Maison", emoji: "🏠" },
  { id: "autre", nom: "Autre", emoji: "📦" }
];

let categorieActive = "all";
let tousLesArticles = [];
let rechercheTexte = "";

// ===== AFFICHER LES CATÉGORIES =====
function afficherCategories() {
  const container = document.getElementById("categories");
  container.innerHTML = "";
  CATEGORIES.forEach(cat => {
    const btn = document.createElement("button");
    btn.className = "cat-btn" + (categorieActive === cat.id ? " active" : "");
    btn.textContent = `${cat.emoji} ${cat.nom}`;
    btn.addEventListener("click", () => {
      categorieActive = cat.id;
      afficherCategories();
      filtrerEtAfficher();
    });
    container.appendChild(btn);
  });
}

// ===== CHARGER LES ARTICLES =====
async function chargerArticles() {
  const container = document.getElementById("articles");
  try {
    const snap = await getDocs(collection(db, "articles"));
    tousLesArticles = [];
    snap.forEach(doc => {
      tousLesArticles.push({ id: doc.id, ...doc.data() });
    });
    filtrerEtAfficher();
  } catch (e) {
    console.error("Erreur chargement:", e);
    container.innerHTML = `<div class="empty">Erreur: ${e.message}</div>`;
  }
}

function filtrerEtAfficher() {
  let liste = tousLesArticles;
  if (categorieActive !== "all") {
    liste = liste.filter(a => (a.categorie || "autre") === categorieActive);
  }
  if (rechercheTexte) {
    const q = rechercheTexte.toLowerCase();
    liste = liste.filter(a =>
      (a.nom || "").toLowerCase().includes(q) ||
      (a.description || "").toLowerCase().includes(q) ||
      (a.vendeurNom || "").toLowerCase().includes(q)
    );
  }
  afficherArticles(liste);
}

function afficherArticles(liste) {
  const container = document.getElementById("articles");
  if (liste.length === 0) {
    container.innerHTML = `<div class="empty">Aucun article pour l'instant.<br>Les commerçants vont bientôt publier !</div>`;
    return;
  }
  container.innerHTML = "";
  liste.forEach(art => {
    const wa = (art.vendeurWhatsapp || "").replace(/\D/g, "");
    const msgWA = encodeURIComponent(`Bonjour ${art.vendeurNom || ""}, je suis intéressé(e) par "${art.nom}" à ${art.prix} FCFA sur MarchéCI.`);
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <img src="${art.photo}" alt="${art.nom}" onerror="this.src='https://via.placeholder.com/300?text=Photo'" style="cursor:pointer;">
      <div class="info">
        <div class="nom" style="cursor:pointer;">${art.nom}</div>
        <div class="prix" style="cursor:pointer;">${(art.prix || 0).toLocaleString()} FCFA</div>
        <div class="vendeur">🏪 <a href="boutique.html?id=${art.vendeurId}" style="color:#f68b1e;text-decoration:none;font-weight:600;">${art.vendeurNom || "Vendeur"}</a></div>
        <a class="btn-wa" href="https://wa.me/${wa}?text=${msgWA}" target="_blank">
          💬 WhatsApp
        </a>
        <button class="btn-panier" onclick="event.stopPropagation(); ajouterAuPanier('${art.id}')">
          🛒 Ajouter
        </button>
      </div>
    `;
    card.querySelector("img").addEventListener("click", () => {
      window.location.href = `detail.html?id=${art.id}`;
    });
    card.querySelector(".nom").addEventListener("click", () => {
      window.location.href = `detail.html?id=${art.id}`;
    });
    card.querySelector(".prix").addEventListener("click", () => {
      window.location.href = `detail.html?id=${art.id}`;
    });
    container.appendChild(card);
  });
}

// ===== PANIER =====
window.ajouterAuPanier = function(articleId) {
  const art = tousLesArticles.find(a => a.id === articleId);
  if (!art) return;

  let panier = JSON.parse(localStorage.getItem("panier") || "[]");
  const existant = panier.find(p => p.id === articleId);
  if (existant) {
    existant.quantite += 1;
  } else {
    panier.push({
      id: art.id,
      nom: art.nom,
      prix: art.prix,
      vendeurId: art.vendeurId,
      vendeurNom: art.vendeurNom,
      whatsapp: art.vendeurWhatsapp,
      quantite: 1
    });
  }
  localStorage.setItem("panier", JSON.stringify(panier));
  mettreAJourBadge();
  alert(`✅ "${art.nom}" ajouté au panier`);
};

function mettreAJourBadge() {
  const panier = JSON.parse(localStorage.getItem("panier") || "[]");
  const total = panier.reduce((s, a) => s + a.quantite, 0);
  const badge = document.getElementById("badge-panier");
  if (badge) badge.textContent = total;
}

window.voirPanier = function() {
  const panier = JSON.parse(localStorage.getItem("panier") || "[]");
  if (panier.length === 0) {
    alert("Votre panier est vide !");
    return;
  }

  let message = "🛒 Mon panier MarchéCI\n\n";
  let total = 0;
  panier.forEach(a => {
    message += `• ${a.nom} x${a.quantite} = ${(a.prix * a.quantite).toLocaleString()} FCFA\n`;
    total += a.prix * a.quantite;
  });
  message += `\n💰 Total : ${total.toLocaleString()} FCFA`;

  const parVendeur = {};
  panier.forEach(a => {
    const wa = (a.whatsapp || "").replace(/\D/g, "");
    if (!parVendeur[wa]) {
      parVendeur[wa] = { nom: a.vendeurNom, articles: [] };
    }
    parVendeur[wa].articles.push(a);
  });

  const vendeurs = Object.entries(parVendeur);
  if (!confirm(message + "\n\nValider et envoyer sur WhatsApp ?")) return;

  vendeurs.forEach(([waClean, v], i) => {
    let msg = `Bonjour ${v.nom} 👋,\nJe souhaite négocier ces articles depuis MarchéCI :\n\n`;
    let t = 0;
    v.articles.forEach(a => {
      msg += `• ${a.nom} x${a.quantite} = ${(a.prix * a.quantite).toLocaleString()} FCFA\n`;
      t += a.prix * a.quantite;
    });
    msg += `\n💰 Total proposé : ${t.toLocaleString()} FCFA\nPouvons-nous discuter du prix et de la livraison ?`;

    setTimeout(() => {
      window.open(`https://wa.me/${waClean}?text=${encodeURIComponent(msg)}`, "_blank");
    }, i * 700);
  });

  // Message plus clair pour vider le panier
  setTimeout(() => {
    const msgConfirm = "Avez-vous bien envoyé le message sur WhatsApp ?\n\nAppuyez sur OK pour vider le panier.\nAppuyez sur ANNULER pour le garder.";
    if (confirm(msgConfirm)) {
      localStorage.removeItem("panier");
      mettreAJourBadge();
      alert("🛒 Panier vidé !");
    }
  }, vendeurs.length * 900 + 1200);
};

// ===== INITIALISATION =====
document.addEventListener("DOMContentLoaded", () => {
  const search = document.getElementById("search");
  if (search) {
    search.addEventListener("input", (e) => {
      rechercheTexte = e.target.value;
      filtrerEtAfficher();
    });
  }
  afficherCategories();
  chargerArticles();
  mettreAJourBadge();
});
