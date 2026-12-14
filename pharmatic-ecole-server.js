// ============================================================================
// PHARMATIC — SERVEUR UNIQUE (BASE ÉCOLE RECHERCHE MÉDICAMENTS & PROXIMITÉ)
// ============================================================================

const POSITION_DEFAUT_KEUR_MASSAR = {
  lat: 14.7785,
  lng: -17.3035,
  label: "Keur Massar (position de référence)"
};

// Catalogue école de médicaments courants
const MEDICAMENTS_ECOLE = [
  {
    id: "med-amox-500",
    nom: "Amoxicilline 500 mg",
    dci: "Amoxicilline",
    forme: "Gélules • Boîte de 12",
    motsCles: ["amox", "amoxicilline", "infection", "antibiotique", "angine"],
    prixFcfa: 2400
  },
  {
    id: "med-para-1000",
    nom: "Paracétamol 1000 mg",
    dci: "Paracétamol",
    forme: "Comprimés • Boîte de 8",
    motsCles: ["paracetamol", "doliprane", "efferalgan", "fievre", "douleur", "maux de tete"],
    prixFcfa: 1100
  },
  {
    id: "med-artem-lum",
    nom: "Artéméther 20 mg / Luméfantrine 120 mg",
    dci: "Artéméther + Luméfantrine",
    forme: "Comprimés • Cure adulte",
    motsCles: ["palu", "paludisme", "coartem", "artemether", "fievre"],
    prixFcfa: 3500
  },
  {
    id: "med-ibu-400",
    nom: "Ibuprofène 400 mg",
    dci: "Ibuprofène",
    forme: "Comprimés • Boîte de 20",
    motsCles: ["ibuprofene", "advil", "nurofen", "inflammation", "douleur"],
    prixFcfa: 1850
  },
  {
    id: "med-sro-zinc",
    nom: "SRO + Zinc Pédiatrique",
    dci: "Sels de réhydratation orale + Zinc",
    forme: "Sachets • Coffret",
    motsCles: ["sro", "zinc", "diarrhee", "hydratation", "enfant", "bebe"],
    prixFcfa: 1500
  },
  {
    id: "med-amlod-5",
    nom: "Amlodipine 5 mg",
    dci: "Amlodipine",
    forme: "Comprimés • Boîte de 30",
    motsCles: ["amlodipine", "tension", "hypertension", "coeur"],
    prixFcfa: 3200
  },
  {
    id: "med-metf-850",
    nom: "Metformine 850 mg",
    dci: "Metformine",
    forme: "Comprimés • Boîte de 30",
    motsCles: ["metformine", "glucophage", "diabete", "glycemie"],
    prixFcfa: 2800
  }
];

// Stock école par pharmacie (id à faire correspondre avec tes fiches pharmacies)
// Statuts : "disponible" | "stock_faible" | "rupture"
const STOCK_ECOLE = {
  "pharma-01": {
    "med-amox-500": "disponible",
    "med-para-1000": "disponible",
    "med-artem-lum": "disponible",
    "med-ibu-400": "stock_faible",
    "med-sro-zinc": "disponible",
    "med-amlod-5": "disponible",
    "med-metf-850": "stock_faible"
  },
  "pharma-02": {
    "med-amox-500": "stock_faible",
    "med-para-1000": "disponible",
    "med-artem-lum": "stock_faible",
    "med-ibu-400": "disponible",
    "med-sro-zinc": "rupture",
    "med-amlod-5": "disponible",
    "med-metf-850": "disponible"
  },
  "pharma-03": {
    "med-amox-500": "disponible",
    "med-para-1000": "disponible",
    "med-artem-lum": "disponible",
    "med-ibu-400": "disponible",
    "med-sro-zinc": "disponible",
    "med-amlod-5": "rupture",
    "med-metf-850": "disponible"
  }
};

function normaliserTexte(str = "") {
  return str
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function calculerDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formaterDistance(distKm) {
  if (typeof distKm !== "number" || Number.isNaN(distKm)) return "Distance non disponible";
  if (distKm < 1) return `${Math.round(distKm * 1000)} m`;
  return `${distKm.toFixed(1)} km`;
}

function construireLienWhatsApp(telephone, pharmacieNom, medicamentNom) {
  const digits = (telephone || "").replace(/\D/g, "");
  const texte = encodeURIComponent(
    `Bonjour ${pharmacieNom}, via PharmaTic je souhaite vérifier la disponibilité de : ${medicamentNom}. Merci.`
  );
  return digits ? `https://wa.me/${digits}?text=${texte}` : `https://wa.me/?text=${texte}`;
}

function construireLienMaps(pharmacie) {
  if (pharmacie.mapsUrl) return pharmacie.mapsUrl;
  if (typeof pharmacie.lat === "number" && typeof pharmacie.lng === "number") {
    return `https://www.google.com/maps/search/?api=1&query=${pharmacie.lat},${pharmacie.lng}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${pharmacie.nom} ${pharmacie.quartier || "Keur Massar"} Dakar`
  )}`;
}

const PharmaTicServer = {
  getPositionUtilisateur() {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve({ ...POSITION_DEFAUT_KEUR_MASSAR, estApproximative: true });
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            label: "Votre position GPS",
            estApproximative: false
          });
        },
        () => {
          resolve({ ...POSITION_DEFAUT_KEUR_MASSAR, estApproximative: true });
        },
        { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 }
      );
    });
  },

  trouverMedicament(requete) {
    const q = normaliserTexte(requete);
    if (!q) return null;

    return (
      MEDICAMENTS_ECOLE.find((m) => {
        const nomNorm = normaliserTexte(m.nom);
        const dciNorm = normaliserTexte(m.dci);
        const tags = (m.motsCles || []).map(normaliserTexte);
        return (
          nomNorm.includes(q) ||
          dciNorm.includes(q) ||
          tags.some((t) => t.includes(q) || q.includes(t))
        );
      }) || null
    );
  },

  async rechercher({ requete, pharmacies = [], position = null, gardeSeulement = false }) {
    const pos = position || (await this.getPositionUtilisateur());
    const medicament = this.trouverMedicament(requete);

    const listeEnrichie = pharmacies.map((p) => {
      const hasCoords = typeof p.lat === "number" && typeof p.lng === "number";
      const distKm = hasCoords
        ? calculerDistanceKm(pos.lat, pos.lng, p.lat, p.lng)
        : null;

      const stockMap = STOCK_ECOLE[p.id] || {};
      const statutStock = medicament ? stockMap[medicament.id] || "rupture" : "non_interroge";

      return {
        ...p,
        distKm,
        distanceLabel: formaterDistance(distKm),
        statutStock,
        whatsappUrl: construireLienWhatsApp(
          p.telephone || p.whatsapp,
          p.nom,
          medicament ? medicament.nom : requete
        ),
        mapsUrl: construireLienMaps(p)
      };
    });

    const filtreGarde = (item) => (!gardeSeulement ? true : Boolean(item.estDeGarde));

    // Pharmacies les plus proches de la position de l'utilisateur
    const pharmaciesProches = listeEnrichie
      .filter(filtreGarde)
      .sort((a, b) => (a.distKm ?? 9999) - (b.distKm ?? 9999));

    // Pharmacies qui ont le médicament (disponible ou stock faible), triées par proximité
    const pharmaciesAyantMedicament = medicament
      ? listeEnrichie
          .filter(
            (p) =>
              filtreGarde(p) &&
              (p.statutStock === "disponible" || p.statutStock === "stock_faible")
          )
          .sort((a, b) => {
            // Priorité légère à "disponible" avant "stock_faible" à distance comparable, puis distance
            const distDiff = (a.distKm ?? 9999) - (b.distKm ?? 9999);
            if (Math.abs(distDiff) > 0.35) return distDiff;
            if (a.statutStock === b.statutStock) return 0;
            return a.statutStock === "disponible" ? -1 : 1;
          })
      : [];

    return {
      requete: (requete || "").trim(),
      position: pos,
      medicament,
      disponible: pharmaciesAyantMedicament.length > 0,
      totalPharmaciesAvecStock: pharmaciesAyantMedicament.length,
      pharmaciesAyantMedicament,
      pharmaciesProches,
      miseAJourBaseEcole: "Base école (données de démonstration)"
    };
  }
};