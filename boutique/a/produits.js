// Informations de la boutique (démo fictive)
const BOUTIQUE = {
    nom: "Adjoua Mode",
    whatsapp: "2250105548456"
};

// La liste des produits : un bloc entre accolades par article
const PRODUITS = [
    { id: 1, nom: "Pantalon en laine", categorie: "Pantalons", prix: 12000,
      description: "Pantalon taille haute en laine épaisse, chaud et confortable pour la saison fraîche.",
      tailles: ["S", "M", "L", "XL"], couleurs: ["Noir", "Gris"], disponible: true },
    { id: 2, nom: "Pantalon jean droit", categorie: "Pantalons", prix: 9500,
      description: "Jean coupe droite en tissu souple, à porter au quotidien.",
      tailles: ["36", "38", "40", "42"], couleurs: ["Bleu", "Noir"], disponible: true },
    { id: 3, nom: "T-shirt col roulé", categorie: "Hauts", prix: 6000,
      description: "T-shirt à col roulé en coton extensible, facile à associer.",
      tailles: ["S", "M", "L"], couleurs: ["Blanc", "Noir", "Beige"], disponible: true },
    { id: 4, nom: "Chemise en lin", categorie: "Hauts", prix: 8000,
      description: "Chemise légère en lin, parfaite pour les journées chaudes.",
      tailles: ["S", "M", "L", "XL"], couleurs: ["Blanc", "Bleu ciel"], disponible: true },
    { id: 5, nom: "Débardeur côtelé", categorie: "Débardeurs", prix: 3500,
      description: "Débardeur côtelé près du corps, à porter seul ou sous une veste.",
      tailles: ["S", "M", "L"], couleurs: ["Noir", "Blanc", "Rouge"], disponible: true },
    { id: 6, nom: "Débardeur à bretelles fines", categorie: "Débardeurs", prix: 3000,
      description: "Débardeur léger à bretelles fines, idéal pour les fortes chaleurs.",
      tailles: ["S", "M", "L"], couleurs: ["Blanc", "Beige"], disponible: true },
    { id: 7, nom: "Chapeau de paille", categorie: "Accessoires", prix: 4500,
      description: "Chapeau de paille à large bord, il protège du soleil.",
      tailles: ["Taille unique"], couleurs: ["Naturel"], disponible: true },
    { id: 8, nom: "Cagoule en maille", categorie: "Accessoires", prix: 2500,
      description: "Cagoule en maille douce pour les soirées fraîches.",
      tailles: ["Taille unique"], couleurs: ["Noir", "Gris"], disponible: false }
];