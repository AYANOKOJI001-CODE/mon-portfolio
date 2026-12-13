// Connexion à Supabase avec les informations de config.js
const client = supabase.createClient(SUPABASE_URL, SUPABASE_CLE_PUBLIQUE);

// Les éléments de la page
const vueConnexion = document.getElementById("vue-connexion");
const vueTableau = document.getElementById("vue-tableau");
const formulaire = document.getElementById("formulaire-connexion");
const champEmail = document.getElementById("email");
const champMotDePasse = document.getElementById("mot-de-passe");
const zoneMessage = document.getElementById("message");
const boutonConnexion = document.getElementById("bouton-connexion");
const boutonDeconnexion = document.getElementById("bouton-deconnexion");
const infoCompte = document.getElementById("info-compte");
const infoBoutique = document.getElementById("info-boutique");
const titreBoutique = document.getElementById("titre-boutique");

// Affiche un message d'erreur sous le formulaire
function afficherMessage(texte) {
    zoneMessage.textContent = texte;
    zoneMessage.hidden = false;
}

// Efface le message
function effacerMessage() {
    zoneMessage.textContent = "";
    zoneMessage.hidden = true;
}

// Traduit les erreurs de Supabase en messages clairs, sans détails techniques
function messagePourErreur(erreur) {
    const texte = (erreur && erreur.message ? erreur.message : "").toLowerCase();
    if (texte.includes("invalid login credentials")) {
        return "Adresse e-mail ou mot de passe incorrect.";
    }
    if (texte.includes("email not confirmed")) {
        return "Votre adresse e-mail n'est pas encore confirmée. Contactez Jada.";
    }
    if (texte.includes("rate limit") || texte.includes("too many")) {
        return "Trop d'essais. Patientez quelques minutes avant de réessayer.";
    }
    return "Connexion impossible pour le moment. Réessayez dans un instant.";
}

// Affiche la vue « connecté » avec le nom de la boutique de la commerçant
async function afficherTableau(session) {
    vueConnexion.hidden = true;
    vueTableau.hidden = false;
    infoCompte.textContent = "Connectée avec : " + session.user.email;
    infoBoutique.textContent = "Redirection vers votre boutique...";
    titreBoutique.textContent = "Mon espace";

    // La base ne renvoie QUE la boutique de cette commerçant grâce aux règles de sécurité
    const { data, error } = await client
        .from("boutiques")
        .select("slug")
        .eq("proprietaire_id", session.user.id);

    if (error) {
        infoBoutique.textContent = "Impossible de charger votre boutique pour le moment.";
    } else if (data.length === 0) {
        infoBoutique.textContent = "Aucune boutique n'est encore liée à ce compte. Contactez Jada.";
    } else {
        window.location.href = "../vitrine/?shop=" + encodeURIComponent(data[0].slug);
    }
}

// Affiche la vue « formulaire »
function afficherConnexion() {
    vueTableau.hidden = true;
    vueConnexion.hidden = false;
    champMotDePasse.value = "";
}

// Envoi du formulaire : tentative de connexion
formulaire.addEventListener("submit", async function (e) {
    e.preventDefault();
    effacerMessage();

    const email = champEmail.value.trim();
    const motDePasse = champMotDePasse.value;
    if (!email || !motDePasse) {
        afficherMessage("Veuillez remplir l'adresse e-mail et le mot de passe.");
        return;
    }

    boutonConnexion.disabled = true;
    boutonConnexion.textContent = "Connexion...";

    const { data, error } = await client.auth.signInWithPassword({
        email: email,
        password: motDePasse
    });

    boutonConnexion.disabled = false;
    boutonConnexion.textContent = "Se connecter";

    if (error) {
        afficherMessage(messagePourErreur(error));
        return;
    }
    champMotDePasse.value = "";
    afficherTableau(data.session);
});

// Bouton de déconnexion
boutonDeconnexion.addEventListener("click", async function () {
    await client.auth.signOut();
    afficherConnexion();
});

// Au chargement : si la personne est déjà connectée, on lui montre directement son espace
client.auth.getSession().then(function (reponse) {
    if (reponse.data.session) {
        afficherTableau(reponse.data.session);
    }
});