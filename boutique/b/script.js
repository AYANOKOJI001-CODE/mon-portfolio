function formatPrix(prix) {
    return prix.toLocaleString("fr-FR") + " FCFA";
}

function creerLigne(produit) {
    const ligne = document.createElement("li");
    ligne.className = "ligne-produit";

    const image = document.createElement("div");
    image.className = "ligne-image";
    image.textContent = "Photo";

    const texte = document.createElement("div");
    texte.className = "ligne-texte";
    const nom = document.createElement("h3");
    nom.textContent = produit.nom;
    const description = document.createElement("p");
    description.textContent = produit.description;
    texte.append(nom, description);

    const droite = document.createElement("div");
    droite.className = "ligne-droite";
    const prix = document.createElement("p");
    prix.className = "prix";
    prix.textContent = formatPrix(produit.prix);

    const bouton = document.createElement("a");
    bouton.className = "commander";
    if (produit.disponible) {
        bouton.href = "https://wa.me/" + BOUTIQUE.whatsapp + "?text=" + encodeURIComponent("Bonjour, je voudrais commander : " + produit.nom);
        bouton.textContent = "Commander";
        bouton.setAttribute("aria-label", "Commander : " + produit.nom);
    } else {
        bouton.textContent = "Épuisé";
        bouton.setAttribute("aria-disabled", "true");
    }
    droite.append(prix, bouton);

    ligne.append(image, texte, droite);
    return ligne;
}

const liste = document.getElementById("liste");
if (liste) {
    PRODUITS.forEach(function (produit) {
        liste.append(creerLigne(produit));
    });
}