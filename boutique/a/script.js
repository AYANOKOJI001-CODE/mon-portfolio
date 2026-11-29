// Met un prix au format "12 000 FCFA"
function formatPrix(prix) {
    return prix.toLocaleString("fr-FR") + " FCFA";
}

// Construit la carte d'un produit
function creerCarte(produit) {
    const carte = document.createElement("article");
    carte.className = "produit";

    const image = document.createElement("div");
    image.className = "produit-image";
    image.textContent = "Photo à venir";

    const corps = document.createElement("div");
    corps.className = "produit-corps";

    const nom = document.createElement("h3");
    nom.textContent = produit.nom;

    const prix = document.createElement("p");
    prix.className = "prix";
    prix.textContent = formatPrix(produit.prix);

    const lien = document.createElement("a");
    lien.className = "bouton-voir";
    if (produit.disponible) {
        lien.href = "https://wa.me/" + BOUTIQUE.whatsapp + "?text=" + encodeURIComponent("Bonjour, je voudrais commander : " + produit.nom);
        lien.textContent = "Commander";
        lien.setAttribute("aria-label", "Commander : " + produit.nom);
    } else {
        lien.textContent = "Indisponible";
        lien.setAttribute("aria-disabled", "true");
    }

    corps.append(nom, prix, lien);
    carte.append(image, corps);

    if (!produit.disponible) {
        const badge = document.createElement("span");
        badge.className = "badge";
        badge.textContent = "Épuisé";
        carte.append(badge);
    }
    return carte;
}

// Affiche les produits d'une catégorie (ou tous)
function afficherCatalogue(categorie) {
    const grille = document.getElementById("grille");
    grille.replaceChildren();

    const liste = PRODUITS.filter(function (produit) {
        return categorie === "Tous" || produit.categorie === categorie;
    });
    liste.forEach(function (produit) {
        grille.append(creerCarte(produit));
    });

    const compteur = document.getElementById("compteur");
    compteur.textContent = liste.length + (liste.length > 1 ? " articles" : " article");
}

// Crée les boutons de filtre à partir des catégories des produits
function creerFiltres() {
    const barre = document.getElementById("filtres");
    const categories = ["Tous"];
    PRODUITS.forEach(function (produit) {
        if (!categories.includes(produit.categorie)) {
            categories.push(produit.categorie);
        }
    });

    categories.forEach(function (categorie) {
        const bouton = document.createElement("button");
        bouton.type = "button";
        bouton.className = "filtre";
        bouton.textContent = categorie;
        bouton.setAttribute("aria-pressed", categorie === "Tous" ? "true" : "false");

        bouton.addEventListener("click", function () {
            barre.querySelectorAll(".filtre").forEach(function (autre) {
                autre.setAttribute("aria-pressed", "false");
            });
            bouton.setAttribute("aria-pressed", "true");
            afficherCatalogue(categorie);
        });
        barre.append(bouton);
    });
}

// Démarrage : seulement si la page contient le catalogue
if (document.getElementById("grille")) {
    creerFiltres();
    afficherCatalogue("Tous");
}