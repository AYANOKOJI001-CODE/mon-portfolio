// ===== Vitrine d'une boutique : lecture dans Supabase + outils du commerçant =====
const client = supabase.createClient(SUPABASE_URL, SUPABASE_CLE_PUBLIQUE);

// Le lien de la boutique : .../vitrine/?shop=adjoua-mode-test
const slug = (new URLSearchParams(window.location.search).get("shop") || "").trim().toLowerCase();

// Les éléments de la page
const zoneEtat = document.getElementById("etat");
const zoneContenu = document.getElementById("contenu");
const nomEntete = document.getElementById("nom-entete");
const initiales = document.getElementById("initiales");
const sloganBoutique = document.getElementById("slogan");
const nomBoutique = document.getElementById("nom-boutique");
const zoneFiltres = document.getElementById("filtres");
const compteur = document.getElementById("compteur");
const grille = document.getElementById("grille");
const contactPied = document.getElementById("contact-pied");

// L'état de la page
let boutique = null;
let produits = [];
let estProprietaire = false;
let modeClient = false;
let categorieActive = "Tous";
let produitEnEdition = null; // null = on ajoute un nouveau produit

// ----- Petits outils -----
function creerBouton(texte, classe, action, etiquette) {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = classe;
    bouton.textContent = texte;
    if (etiquette) { bouton.setAttribute("aria-label", etiquette); }
    bouton.addEventListener("click", action);
    return bouton;
}
function creerBadge(texte, classe) {
    const badge = document.createElement("span");
    badge.className = classe;
    badge.textContent = texte;
    return badge;
}
function formatPrix(prix) {
    if (prix === null || prix === undefined) { return "Prix sur demande"; }
    return Number(prix).toLocaleString("fr-FR") + " FCFA";
}

// Une promotion existe seulement si l'ancien prix est plus élevé que le prix actuel
function enPromo(produit) {
    return produit.ancien_prix !== null && produit.ancien_prix !== undefined
        && produit.prix !== null && produit.prix !== undefined
        && produit.ancien_prix > produit.prix;
}
function pourcentagePromo(produit) {
    return Math.round((1 - produit.prix / produit.ancien_prix) * 100);
}
function chiffres(texte) {
    return String(texte || "").replace(/\D/g, "");
}
function initialesDe(nom) {
    const mots = String(nom).split(/\s+/).filter(function (mot) { return /^\p{L}/u.test(mot); });
    const lettres = mots.slice(0, 2).map(function (mot) { return mot[0]; }).join("");
    return (lettres || "B").toUpperCase();
}
function listeDepuisTexte(texte) {
    return texte.split(",").map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 20);
}

// ----- Barre d'outils du commerçant (créée ici, visible seulement pour lui ou elle) -----
const barre = document.createElement("div");
barre.className = "barre-edition";
barre.hidden = true;
const barreTexte = document.createElement("p");
barreTexte.className = "barre-texte";
const barreBoutons = document.createElement("div");
barreBoutons.className = "barre-boutons";
const alerte = document.createElement("p");
alerte.className = "barre-alerte";
alerte.setAttribute("role", "alert");
alerte.hidden = true;
barre.append(barreTexte, barreBoutons, alerte);
document.querySelector("main").prepend(barre);

function montrerAlerte(texte) {
    alerte.textContent = texte;
    alerte.hidden = !texte;
}

// ----- Fenêtre du formulaire (ajout et modification) -----
const dialogue = document.createElement("dialog");
dialogue.className = "dialogue-produit";
dialogue.setAttribute("aria-labelledby", "titre-formulaire");
dialogue.innerHTML = `
  <form id="formulaire-produit" novalidate>
    <h2 id="titre-formulaire">Produit</h2>
    <label for="f-nom">Nom du produit</label>
    <input id="f-nom" type="text" maxlength="100" required>
    <label for="f-categorie">Catégorie (par exemple : Pantalons)</label>
    <input id="f-categorie" type="text" maxlength="50" list="liste-categories" required>
    <datalist id="liste-categories"></datalist>
    <label for="f-prix">Prix en FCFA (laisser vide = prix sur demande)</label>
    <input id="f-prix" type="number" min="0" max="10000000" step="1" inputmode="numeric">
    <label for="f-ancien-prix">Ancien prix en FCFA (à remplir seulement pour une promotion)</label>
    <input id="f-ancien-prix" type="number" min="0" max="10000000" step="1" inputmode="numeric">
    <label for="f-description">Description</label>
    <textarea id="f-description" maxlength="1000" rows="4"></textarea>
    <label for="f-tailles">Tailles (séparées par des virgules : S, M, L)</label>
    <input id="f-tailles" type="text" maxlength="200">
    <label for="f-couleurs">Couleurs (séparées par des virgules : Noir, Gris)</label>
    <input id="f-couleurs" type="text" maxlength="200">
    <label for="f-photo">Photo du produit (facultatif)</label>
    <input id="f-photo" type="file" accept="image/jpeg,image/png,image/webp">
    <label class="case"><input id="f-disponible" type="checkbox"> Disponible (décochez si le produit est épuisé)</label>
    <label class="case"><input id="f-publie" type="checkbox"> Publié (visible par les clients)</label>
    <label class="case"><input id="f-nouveau" type="checkbox"> Nouvel arrivage (affiche l'étiquette « Nouveau »)</label>
    <p id="f-erreur" class="barre-alerte" role="alert" hidden></p>
    <div class="formulaire-actions">
    <button type="submit" id="f-envoyer" class="barre-bouton">Enregistrer</button>
    <button type="button" id="f-autre" class="barre-bouton contour">Enregistrer et ajouter un autre</button>
    <button type="button" id="f-annuler" class="barre-bouton contour">Annuler</button>
    </div>
  </form>`;
document.body.append(dialogue);

const formulaire = document.getElementById("formulaire-produit");
const titreFormulaire = document.getElementById("titre-formulaire");
const fNom = document.getElementById("f-nom");
const fCategorie = document.getElementById("f-categorie");
const listeCategories = document.getElementById("liste-categories");
const fPrix = document.getElementById("f-prix");
const fDescription = document.getElementById("f-description");
const fTailles = document.getElementById("f-tailles");
const fCouleurs = document.getElementById("f-couleurs");
const fDisponible = document.getElementById("f-disponible");
const fPublie = document.getElementById("f-publie");
const fAncienPrix = document.getElementById("f-ancien-prix");
const fNouveau = document.getElementById("f-nouveau");

// Lit le champ « Ancien prix » : vide ou invalide = pas de promotion
function lireAncienPrix() {
    const texte = fAncienPrix.value.trim();
    if (texte === "") { return null; }
    const n = Math.round(Number(texte));
    return Number.isFinite(n) && n >= 0 && n <= 10000000 ? n : null;
}
const fErreur = document.getElementById("f-erreur");
const fEnvoyer = document.getElementById("f-envoyer");
const fAutre = document.getElementById("f-autre");
let ajouterUnAutre = false;

// « Enregistrer et ajouter un autre » : même enregistrement, mais le formulaire se rouvre vide
fAutre.addEventListener("click", function () {
    ajouterUnAutre = true;
    fEnvoyer.click();
});

function erreurFormulaire(texte) {
    fErreur.textContent = texte;
    fErreur.hidden = !texte;
}
// ----- Photo du produit : réduction puis envoi -----
const fPhoto = document.getElementById("f-photo");

// Réduit la photo (1200 pixels maximum, JPEG qualité 80 %) pour qu'elle pèse environ 150 Ko
function reduirePhoto(fichier) {
    return new Promise(function (resolve, reject) {
        const adresse = URL.createObjectURL(fichier);
        const image = new Image();
        image.onload = function () {
            const echelle = Math.min(1, 1200 / Math.max(image.width, image.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(image.width * echelle);
            canvas.height = Math.round(image.height * echelle);
            const contexte = canvas.getContext("2d");
            contexte.fillStyle = "#ffffff";
            contexte.fillRect(0, 0, canvas.width, canvas.height);
            contexte.drawImage(image, 0, 0, canvas.width, canvas.height);
            URL.revokeObjectURL(adresse);
            canvas.toBlob(function (blob) {
                if (blob) { resolve(blob); } else { reject(new Error("Réduction impossible")); }
            }, "image/jpeg", 0.8);
        };
        image.onerror = function () {
            URL.revokeObjectURL(adresse);
            reject(new Error("Image illisible"));
        };
        image.src = adresse;
    });
}

// Envoie la photo réduite dans le casier « produits », puis l'enregistre dans la table medias
async function envoyerPhoto(fichier, produitId) {
    const blob = await reduirePhoto(fichier);
    if (blob.size > 500000) { throw new Error("Photo trop lourde"); }

    // Les photos déjà enregistrées pour ce produit (aucune pour un nouveau produit)
    const avant = await client.from("medias").select("id, chemin").eq("produit_id", produitId);
    const anciennes = avant.error ? [] : avant.data;

    const chemin = boutique.id + "/" + produitId + "-" + Date.now() + ".jpg";
    const envoi = await client.storage.from("produits").upload(chemin, blob, {
        contentType: "image/jpeg",
        cacheControl: "31536000"
    });
    if (envoi.error) { throw envoi.error; }

    const adresse = client.storage.from("produits").getPublicUrl(chemin).data.publicUrl;
    const media = await client.from("medias").insert({
        produit_id: produitId,
        type: "photo",
        chemin: chemin,
        lien: adresse,
        ordre: 0
    });
    if (media.error) { throw media.error; }

    // La nouvelle photo est bien enregistrée : on efface les anciennes
    if (anciennes.length) {
        const numeros = anciennes.map(function (m) { return m.id; });
        const retrait = await client.from("medias").delete().in("id", numeros);
        if (retrait.error) { console.error("Anciennes lignes medias :", retrait.error); }

        const chemins = anciennes.map(function (m) { return m.chemin; }).filter(Boolean);
        if (chemins.length) {
            const nettoyage = await client.storage.from("produits").remove(chemins);
            if (nettoyage.error) { console.error("Anciens fichiers :", nettoyage.error); }
        }
    }
}

function ouvrirFormulaire(produit) {
    fAutre.hidden = !!produit;
    produitEnEdition = produit;
    erreurFormulaire("");
    fPhoto.value = "";
    titreFormulaire.textContent = produit ? "Modifier le produit" : "Ajouter un produit";
    fNom.value = produit ? produit.nom : "";
    fCategorie.value = produit ? produit.categorie : (categorieActive !== "Tous" ? categorieActive : "");
    fPrix.value = produit && produit.prix !== null ? produit.prix : "";
    fDescription.value = produit && produit.description ? produit.description : "";
    fTailles.value = produit ? produit.tailles.join(", ") : "";
    fCouleurs.value = produit ? produit.couleurs.join(", ") : "";
    fDisponible.checked = produit ? produit.disponible : true;
    fPublie.checked = produit ? produit.publie : true;
    fAncienPrix.value = produit && produit.ancien_prix !== null && produit.ancien_prix !== undefined ? produit.ancien_prix : "";
    fNouveau.checked = produit ? !!produit.nouveau : false;

    listeCategories.replaceChildren();
    const connues = Array.from(new Set(produits.map(function (x) { return x.categorie; })));
    connues.forEach(function (nom) {
        const option = document.createElement("option");
        option.value = nom;
        listeCategories.append(option);
    });
    dialogue.showModal();
}

document.getElementById("f-annuler").addEventListener("click", function () { dialogue.close(); });
dialogue.addEventListener("click", function (e) { if (e.target === dialogue) { dialogue.close(); } });

formulaire.addEventListener("submit", async function (e) {
    e.preventDefault();
    const enchainer = ajouterUnAutre;
    ajouterUnAutre = false;
    erreurFormulaire("");

    const nom = fNom.value.trim();
    const categorie = fCategorie.value.trim();
    if (!nom) { erreurFormulaire("Le nom du produit est obligatoire."); return; }
    if (!categorie) { erreurFormulaire("La catégorie est obligatoire."); return; }

    let prix = null;
    if (fPrix.value.trim() !== "") {
        prix = Number(fPrix.value);
        if (!Number.isInteger(prix) || prix < 0) {
            erreurFormulaire("Le prix doit être un nombre entier positif.");
            return;
        }
    }

    const champs = {
        
        nom: nom,
        categorie: categorie,
        prix: prix,
        description: fDescription.value.trim() || null,
        tailles: listeDepuisTexte(fTailles.value),
        couleurs: listeDepuisTexte(fCouleurs.value),
        disponible: fDisponible.checked,
        publie: fPublie.checked,
        ancien_prix: lireAncienPrix(),
        nouveau: fNouveau.checked
    };

    fEnvoyer.disabled = true;
    fEnvoyer.textContent = "Enregistrement...";
    let reponse;
    let produitId = null;
    if (produitEnEdition) {
        reponse = await client.from("produits").update(champs).eq("id", produitEnEdition.id);
        produitId = produitEnEdition.id;
    } else {
        champs.boutique_id = boutique.id;
        reponse = await client.from("produits").insert(champs).select("id").single();
        if (!reponse.error) { produitId = reponse.data.id; }
    }

    if (reponse.error) {
        fEnvoyer.disabled = false;
        fEnvoyer.textContent = "Enregistrer";
        erreurFormulaire("L'enregistrement a échoué. Vérifiez les champs puis réessayez.");
        return;
    }

    // Si le commerçant a choisi une photo, on l'envoie maintenant
    let photoEchouee = false;
    if (fPhoto.files.length > 0) {
        try {
            await envoyerPhoto(fPhoto.files[0], produitId);
        } catch (erreur) {
            console.error("Erreur photo :", erreur);
            photoEchouee = true;
        }
    }

    fEnvoyer.disabled = false;
    fEnvoyer.textContent = "Enregistrer";
    dialogue.close();
    await rechargerEtAfficher();
    if (photoEchouee) {
        montrerAlerte("Le produit est enregistré, mais la photo n'a pas pu être envoyée. Modifiez le produit pour réessayer.");
    } else if (enchainer) {
        // On rouvre un formulaire vide, avec la même catégorie
        ouvrirFormulaire(null);
        fCategorie.value = categorie;
        titreFormulaire.textContent = "Produit enregistré ✔ Ajoutez le suivant";
        fNom.focus();
    }
});

// ----- Accès à la base -----
async function chargerProduits() {
    const reponse = await client
        .from("produits")
        .select("id, nom, categorie, prix, ancien_prix, nouveau, description, tailles, couleurs, disponible, publie, medias(id, lien, chemin, ordre, cree_le)")
        .eq("boutique_id", boutique.id)
        .order("cree_le", { ascending: false })
        .order("nom", { ascending: true });
    if (reponse.error) { throw reponse.error; }
    produits = reponse.data.map(function (p) {
        // Les photos de ce produit, la plus récente en premier
        const photos = (p.medias || []).slice().sort(function (a, b) {
            return (a.ordre - b.ordre) || (new Date(b.cree_le) - new Date(a.cree_le));
        });
        return Object.assign({}, p, {
            tailles: p.tailles || [],
            couleurs: p.couleurs || [],
            medias: photos,
            photo: photos.length ? photos[0].lien : null
        });
    });
}
async function rechargerEtAfficher() {
    try {
        await chargerProduits();
    } catch (erreur) {
        montrerAlerte("Impossible d'actualiser la liste. Rechargez la page.");
    }
    afficher();
}
async function mettreAJour(id, champs) {
    montrerAlerte("");
    const reponse = await client.from("produits").update(champs).eq("id", id);
    if (reponse.error) {
        montrerAlerte("La modification a échoué. Réessayez dans un instant.");
        return;
    }
    await rechargerEtAfficher();
}
async function supprimer(produit) {
    if (!window.confirm("Supprimer « " + produit.nom + " » définitivement ?")) { return; }
    montrerAlerte("");
    const reponse = await client.from("produits").delete().eq("id", produit.id);
    if (reponse.error) {
        montrerAlerte("La suppression a échoué. Réessayez dans un instant.");
        return;
    }

    // On efface aussi les fichiers photo de ce produit dans le casier
      const chemins = (produit.medias || []).map(function (m) { return m.chemin; }).filter(Boolean);
    if (chemins.length) {
        const nettoyage = await client.storage.from("produits").remove(chemins);
        if (nettoyage.error) { console.error("Nettoyage des photos :", nettoyage.error); }
    }
    await rechargerEtAfficher();
}
async function deconnexion() {
    await client.auth.signOut();
    window.location.href = "../admin/";
}

// ----- Barre de recherche -----
const SEUIL_RECHERCHE = 6; // la barre apparaît à partir de ce nombre de produits
let termeRecherche = "";

const zoneRecherche = document.createElement("div");
zoneRecherche.className = "recherche";
zoneRecherche.hidden = true;
const champRecherche = document.createElement("input");
champRecherche.type = "search";
champRecherche.placeholder = "Rechercher un produit";
champRecherche.setAttribute("aria-label", "Rechercher un produit");
champRecherche.autocomplete = "off";
champRecherche.maxLength = 60;
zoneRecherche.append(champRecherche);
zoneFiltres.before(zoneRecherche);

// Met le texte en minuscules et retire les accents : « Chaîne » et « chaine » se valent
function normaliser(texte) {
    return String(texte || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}
function viderRecherche() {
    termeRecherche = "";
    champRecherche.value = "";
}
champRecherche.addEventListener("input", function () {
    termeRecherche = champRecherche.value;
    categorieActive = "Tous";
    afficher();
});

// ----- Affichage -----
function creerControles(produit) {
    const zone = document.createElement("div");
    zone.className = "controles";
    zone.append(
        creerBouton("Modifier", "controle", function () { ouvrirFormulaire(produit); }, "Modifier : " + produit.nom),
        creerBouton(
            produit.disponible ? "Marquer épuisé" : "Remettre en stock",
            "controle",
            function () { mettreAJour(produit.id, { disponible: !produit.disponible }); },
            (produit.disponible ? "Marquer épuisé : " : "Remettre en stock : ") + produit.nom
        ),
        creerBouton(
            produit.publie ? "Masquer" : "Publier",
            "controle",
            function () { mettreAJour(produit.id, { publie: !produit.publie }); },
            (produit.publie ? "Masquer : " : "Publier : ") + produit.nom
        ),
        creerBouton("Supprimer", "controle danger", function () { supprimer(produit); }, "Supprimer : " + produit.nom)
    );
    return zone;
}
// Texte du message WhatsApp envoyé pour commander un produit
function messageCommande(produit, choix) {
    const lignes = ["Bonjour, je voudrais commander :", "*" + produit.nom + "*"];
    if (choix && choix.taille) { lignes.push("Taille : " + choix.taille); }
    if (choix && choix.couleur) { lignes.push("Couleur : " + choix.couleur); }
    if (choix && choix.quantite > 1) { lignes.push("Quantité : " + choix.quantite); }
    if (produit.prix !== null && produit.prix !== undefined) {
        lignes.push("Prix : " + formatPrix(produit.prix) + (enPromo(produit) ? " (promo, au lieu de " + formatPrix(produit.ancien_prix) + ")" : ""));
        if (choix && choix.quantite > 1) {
            lignes.push("Total : " + formatPrix(produit.prix * choix.quantite));
        }
    }
    if (produit.description) {
        const court = produit.description.length > 150
            ? produit.description.slice(0, 150).trim() + "…"
            : produit.description;
        lignes.push("Description : " + court);
    }
    if (produit.photo) {
        lignes.push("Photo : " + produit.photo);
    }
    return lignes.join("\n");
}

// Zone « Taille, Couleur, Quantité » affichée sous chaque produit disponible
function creerZoneChoix(produit, choix, quandChange) {
    const zone = document.createElement("div");
    zone.className = "choix";

    function ajouterMenu(libelle, valeurs, cle) {
        const etiquette = document.createElement("label");
        etiquette.className = "choix-champ";
        const texte = document.createElement("span");
        texte.textContent = libelle;
        const liste = document.createElement("select");
        const vide = document.createElement("option");
        vide.value = "";
        vide.textContent = "Choisir";
        liste.append(vide);
        valeurs.forEach(function (valeur) {
            const option = document.createElement("option");
            option.value = valeur;
            option.textContent = valeur;
            liste.append(option);
        });
        liste.addEventListener("change", function () {
            choix[cle] = liste.value;
            quandChange();
        });
        etiquette.append(texte, liste);
        zone.append(etiquette);
    }

    if (produit.tailles.length) { ajouterMenu("Taille", produit.tailles, "taille"); }
    if (produit.couleurs.length) { ajouterMenu("Couleur", produit.couleurs, "couleur"); }

    const etiquetteQuantite = document.createElement("label");
    etiquetteQuantite.className = "choix-champ choix-quantite";
    const texteQuantite = document.createElement("span");
    texteQuantite.textContent = "Quantité";
    const champQuantite = document.createElement("input");
    champQuantite.type = "number";
    champQuantite.min = "1";
    champQuantite.max = "99";
    champQuantite.step = "1";
    champQuantite.value = "1";
    champQuantite.inputMode = "numeric";
    champQuantite.addEventListener("input", function () {
        const n = parseInt(champQuantite.value, 10);
        choix.quantite = (n >= 1 && n <= 99) ? n : 1;
        quandChange();
    });
    etiquetteQuantite.append(texteQuantite, champQuantite);
    zone.append(etiquetteQuantite);

    return zone;
}

function creerCarte(produit, modeEdition) {
    const carte = document.createElement("article");
    carte.className = "produit";

    const image = document.createElement("div");
    image.className = "produit-image";
    if (produit.photo) {
        const photo = document.createElement("img");
        photo.src = produit.photo;
        photo.alt = produit.nom;
        photo.loading = "lazy";
        image.append(photo);
    } else {
        image.textContent = "Photo à venir";
    }
    // Étiquettes « Promo » et « Nouveau », en bas à gauche de l'image
    const pastilles = document.createElement("div");
    pastilles.className = "pastilles-produit";
    if (enPromo(produit)) {
        const pourcent = pourcentagePromo(produit);
        pastilles.append(creerBadge(pourcent >= 1 ? "Promo -" + pourcent + " %" : "Promo", "pastille-produit pastille-promo"));
    }
    if (produit.nouveau) {
        pastilles.append(creerBadge("Nouveau", "pastille-produit pastille-nouveau"));
    }
    if (pastilles.children.length) { image.append(pastilles); }
    const corps = document.createElement("div");
    corps.className = "produit-corps";

    const titre = document.createElement("h3");
    titre.textContent = produit.nom;
    const prix = document.createElement("p");
    prix.className = "prix";
    if (enPromo(produit)) {
        const ancien = document.createElement("del");
        ancien.className = "ancien-prix";
        ancien.textContent = formatPrix(produit.ancien_prix);
        prix.append(ancien, document.createTextNode(formatPrix(produit.prix)));
    } else {
        prix.textContent = formatPrix(produit.prix);
    }
    corps.append(titre, prix);

    if (produit.description) {
        const description = document.createElement("p");
        description.className = "produit-desc";
        description.textContent = produit.description;
        corps.append(description);
    }

    const details = [];
    if (produit.tailles.length) { details.push("Tailles : " + produit.tailles.join(", ")); }
    if (produit.couleurs.length) { details.push("Couleurs : " + produit.couleurs.join(", ")); }
    if (details.length) {
        const ligne = document.createElement("p");
        ligne.className = "produit-details";
        ligne.textContent = details.join(" · ");
        corps.append(ligne);
    }

    const lien = document.createElement("a");
    lien.className = "bouton-voir";
    const numero = chiffres(boutique.whatsapp);
    if (produit.disponible && numero) {
        lien.href = "https://wa.me/" + numero + "?text=" + encodeURIComponent(messageCommande(produit));
        lien.textContent = "Commander";
        lien.setAttribute("aria-label", "Commander : " + produit.nom);
    } else {
        lien.textContent = produit.disponible ? "Commander" : "Indisponible";
        lien.setAttribute("aria-disabled", "true");
    }
        // Choix de la taille, de la couleur et de la quantité (vue client seulement)
    if (!modeEdition && produit.disponible && numero) {
        const choix = { taille: "", couleur: "", quantite: 1 };
        corps.append(creerZoneChoix(produit, choix, function () {
            lien.href = "https://wa.me/" + numero + "?text=" + encodeURIComponent(messageCommande(produit, choix));
        }));
    }
    corps.append(lien);

    if (modeEdition) { corps.append(creerControles(produit)); }

    carte.append(image, corps);
    if (!produit.disponible) { carte.append(creerBadge("Épuisé", "badge")); }
    if (modeEdition && !produit.publie) { carte.append(creerBadge("Masqué", "badge badge-masque")); }
    return carte;
}

function afficherBarre(modeEdition) {
    barre.hidden = !estProprietaire;
    barreBoutons.replaceChildren();
    if (!estProprietaire) { return; }
    if (modeEdition) {
                barreTexte.textContent = "Mode édition : ces outils ne sont visibles que par vous.";
        barreBoutons.append(
            creerBouton("Ajouter un produit", "barre-bouton", function () { ouvrirFormulaire(null); }),
            creerBouton("Voir comme un client", "barre-bouton contour", function () { modeClient = true; afficher(); }),
            creerBouton("Se déconnecter", "barre-bouton contour", deconnexion)
        );
    } else {
        barreTexte.textContent = "Mode client : voici ce que voient vos clients.";
        montrerAlerte("");
        barreBoutons.append(
            creerBouton("Revenir à l'édition", "barre-bouton", function () { modeClient = false; afficher(); }),
            creerBouton("Se déconnecter", "barre-bouton contour", deconnexion)
        );
    }
}

function afficher() {
    const modeEdition = estProprietaire && !modeClient;
    const visibles = produits.filter(function (p) { return modeEdition || p.publie; });

    const categories = ["Tous"];
    visibles.forEach(function (p) {
        if (!categories.includes(p.categorie)) { categories.push(p.categorie); }
    });
    if (!categories.includes(categorieActive)) { categorieActive = "Tous"; }

    zoneFiltres.replaceChildren();
    categories.forEach(function (nom) {
        const bouton = document.createElement("button");
        bouton.type = "button";
        bouton.className = "filtre";
        bouton.textContent = nom;
        bouton.setAttribute("aria-pressed", nom === categorieActive ? "true" : "false");
        bouton.addEventListener("click", function () {
            categorieActive = nom;
            viderRecherche();
            afficher();
        });
        zoneFiltres.append(bouton);
    });
    zoneFiltres.hidden = categories.length <= 2;

    // Recherche : tous les mots tapés doivent se trouver dans le nom, la catégorie ou la description
    const mots = normaliser(termeRecherche).split(/\s+/).filter(Boolean);
    const recherche = mots.length > 0;
    zoneRecherche.hidden = visibles.length < SEUIL_RECHERCHE && !recherche;

    const liste = visibles.filter(function (p) {
        if (recherche) {
            const texte = normaliser(p.nom + " " + p.categorie + " " + (p.description || ""));
            return mots.every(function (mot) { return texte.includes(mot); });
        }
        return categorieActive === "Tous" || p.categorie === categorieActive;
    });

    grille.replaceChildren();
    if (liste.length === 0) {
        const vide = document.createElement("p");
        vide.className = "vide";
        if (recherche) {
            vide.textContent = "Aucun produit ne correspond à votre recherche.";
        } else {
            vide.textContent = modeEdition
                ? "Aucun produit pour l'instant. Cliquez sur « Ajouter un produit »."
                : "Les produits arrivent bientôt.";
        }
        grille.append(vide);
        compteur.textContent = "";
    } else {
        liste.forEach(function (p) { grille.append(creerCarte(p, modeEdition)); });
        compteur.textContent = liste.length + (liste.length > 1 ? " articles" : " article");
    }
    afficherBarre(modeEdition);
}

// ----- Démarrage -----
// ----- Couleurs personnalisées de la boutique (si elle en a) -----
function assombrir(hex, facteur) {
    const n = parseInt(hex.slice(1), 16);
    const rouge = Math.round(((n >> 16) & 255) * facteur);
    const vert = Math.round(((n >> 8) & 255) * facteur);
    const bleu = Math.round((n & 255) * facteur);
    return "#" + [rouge, vert, bleu].map(function (x) { return x.toString(16).padStart(2, "0"); }).join("");
}

function appliquerCouleurs(b) {
    const motif = /^#[0-9a-fA-F]{6}$/;
    const racine = document.documentElement.style;
    if (b.couleur_principale && motif.test(b.couleur_principale)) {
        racine.setProperty("--nuit", b.couleur_principale);
    }
    if (b.couleur_accent && motif.test(b.couleur_accent)) {
        racine.setProperty("--accent", b.couleur_accent);
        racine.setProperty("--accent-fonce", assombrir(b.couleur_accent, 0.8));
    }
}
async function demarrer() {
    if (!slug) {
        zoneEtat.textContent = "Lien de boutique manquant. Vérifiez l'adresse.";
        return;
    }
    try {
        const reponseSession = await client.auth.getSession();
        const session = reponseSession.data.session;

        // Grâce aux règles de sécurité, un visiteur ne reçoit que les boutiques actives
        const reponse = await client
            .from("boutiques")
            .select("id, nom, slug, whatsapp, slogan, proprietaire_id, modele, couleur_principale, couleur_accent, logo_url")
            .eq("slug", slug)
            .maybeSingle();
        if (reponse.error) { throw reponse.error; }
        if (!reponse.data) {
            zoneEtat.textContent = "Cette boutique est introuvable.";
            return;
        }
        boutique = reponse.data;
        estProprietaire = !!session && session.user.id === boutique.proprietaire_id;
        await chargerProduits();
    } catch (erreur) {
        zoneEtat.textContent = "Impossible de charger la boutique pour le moment. Réessayez plus tard.";
        return;
    }

    document.title = boutique.nom;
        document.body.classList.add("modele-" + (boutique.modele || "boutique-a"));
    appliquerCouleurs(boutique);
    nomEntete.textContent = boutique.nom;
    initiales.textContent = initialesDe(boutique.nom);
        // Logo de la boutique, s'il existe : il remplace les initiales
    if (boutique.logo_url && /^https:\/\//.test(boutique.logo_url)) {
        const logo = document.createElement("img");
        logo.alt = "";
        logo.src = boutique.logo_url;
        logo.addEventListener("error", function () {
            initiales.classList.remove("avec-logo");
            initiales.replaceChildren();
            initiales.textContent = initialesDe(boutique.nom);
        });
        initiales.textContent = "";
        initiales.classList.add("avec-logo");
        initiales.append(logo);
    }
    sloganBoutique.textContent = boutique.slogan || "Boutique";
    nomBoutique.textContent = boutique.nom;

    const numero = chiffres(boutique.whatsapp);
    if (numero) {
        const lienContact = document.createElement("a");
        lienContact.href = "https://wa.me/" + numero;
        lienContact.textContent = "Écrire sur WhatsApp";
        contactPied.append("Contact : ", lienContact);
    }

    zoneEtat.hidden = true;
    zoneContenu.hidden = false;
    afficher();
}

demarrer();