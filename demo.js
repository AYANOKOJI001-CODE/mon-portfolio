(function () {
    // Le message vit dans la page dès le départ (vide et caché)
    const toast = document.createElement("div");
    toast.className = "demo-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.append(toast);

    let minuteur;

    function cacher() {
        toast.classList.remove("visible");
    }

    function afficher(texte) {
        toast.replaceChildren();

        const titre = document.createElement("strong");
        titre.textContent = "Ceci est une démonstration";
        toast.append(titre);

        const phrase = document.createElement("span");
        if (texte) {
            phrase.textContent = "Dans un vrai site, ce bouton ouvre le WhatsApp du commerçant avec un message déjà écrit :";
            toast.append(phrase);
            const extrait = document.createElement("span");
            extrait.className = "demo-extrait";
            extrait.textContent = "« " + texte + " »";
            toast.append(extrait);
        } else {
            phrase.textContent = "Dans un vrai site, ce bouton ouvre le WhatsApp du commerçant.";
            toast.append(phrase);
        }

        const fin = document.createElement("small");
        fin.textContent = "Aucune commande n'a été envoyée. (Touchez ce message pour le fermer.)";
        toast.append(fin);

        toast.classList.add("visible");
        clearTimeout(minuteur);
        minuteur = setTimeout(cacher, 7000);
    }

    // Un seul écouteur pour tous les boutons WhatsApp de la démo (même ceux créés par JavaScript)
    document.addEventListener("click", function (e) {
        const lien = e.target.closest("a[href^='https://wa.me/']");
                if (!lien || lien.closest(".bandeau-demo, .cta-demo")) { return; }
        e.preventDefault();

        let texte = "";
        try {
            texte = new URL(lien.href).searchParams.get("text") || "";
        } catch (erreur) {
            texte = "";
        }
        afficher(texte);
    });

    toast.addEventListener("click", cacher);
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") { cacher(); }
    });
})();