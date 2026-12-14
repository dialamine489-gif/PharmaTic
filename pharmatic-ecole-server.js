const POSITION_DEFAUT_KEUR_MASSAR = {
  lat: 14.7785,
  lng: -17.3035,
  label: "Keur Massar",
  estApproximative: true
};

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

function normaliserTexte(str) {
  return String(str || "")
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
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formaterDistance(distKm) {
  if (typeof distKm !== "number" || isNaN(distKm)) return "Distance non disponible";
  if (distKm < 1) return Math.round(distKm * 1000) + " m";
  return distKm.toFixed(1) + " km";
}

function construireLienMaps(p) {
  if (p.mapsUrl) return p.mapsUrl;
  if (typeof p.lat === "number" && typeof p.lng === "number") {
    return "https://www.google.com/maps/search/?api=1&query=" + p.lat + "," + p.lng;
  }
  return (
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent((p.nom || "") + " " + (p.adresse || p.quartier || "") + " Keur Massar")
  );
}

const PharmaTicServer = {
  getPositionUtilisateur: function () {
    return new Promise(function (resolve) {
      if (!navigator.geolocation) {
        resolve(Object.assign({}, POSITION_DEFAUT_KEUR_MASSAR));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        function (pos) {
          resolve({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            label: "Votre position GPS",
            estApproximative: false
          });
        },
        function () {
          resolve(Object.assign({}, POSITION_DEFAUT_KEUR_MASSAR));
        },
        { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 }
      );
    });
  },

  trouverMedicament: function (requete) {
    const q = normaliserTexte(requete);
    if (!q) return null;

    for (let i = 0; i < MEDICAMENTS_ECOLE.length; i++) {
      const m = MEDICAMENTS_ECOLE[i];
      const nomNorm = normaliserTexte(m.nom);
      const dciNorm = normaliserTexte(m.dci);
      const tags = (m.motsCles || []).map(normaliserTexte);

      if (nomNorm.indexOf(q) !== -1 || dciNorm.indexOf(q) !== -1) {
        return m;
      }
      for (let j = 0; j < tags.length; j++) {
        if (tags[j].indexOf(q) !== -1 || q.indexOf(tags[j]) !== -1) {
          return m;
        }
      }
    }
    return null;
  },

  rechercher: async function (opts) {
    const requete = (opts && opts.requete) || "";
    const pharmacies = (opts && opts.pharmacies) || [];
    const gardeSeulement = Boolean(opts && opts.gardeSeulement);
    const pos = (opts && opts.position) || (await this.getPositionUtilisateur());
    const medicament = this.trouverMedicament(requete);

    const listeEnrichie = pharmacies.map(function (p, idx) {
      const idCle = p.id || "pharma-" + String(idx + 1).padStart(2, "0");
      const hasCoords = typeof p.lat === "number" && typeof p.lng === "number";
      const distKm = hasCoords
        ? calculerDistanceKm(pos.lat, pos.lng, p.lat, p.lng)
        : null;

      const stockParPharma = STOCK_ECOLE[p.id] || STOCK_ECOLE[idCle] || {};
      const statutStock = medicament
        ? stockParPharma[medicament.id] || "rupture"
        : "non_interroge";

      return Object.assign({}, p, {
        distKm: distKm,
        distanceLabel: formaterDistance(distKm),
        statutStock: statutStock,
        mapsUrl: construireLienMaps(p)
      });
    });

    const filtreGarde = function (item) {
      return !gardeSeulement ? true : Boolean(item.estDeGarde || item.nuit || item.dimanche);
    };

    const pharmaciesProches = listeEnrichie
      .filter(filtreGarde)
      .slice()
      .sort(function (a, b) {
        return (typeof a.distKm === "number" ? a.distKm : 9999) -
          (typeof b.distKm === "number" ? b.distKm : 9999);
      });

    const pharmaciesAyantMedicament = medicament
      ? listeEnrichie
          .filter(function (p) {
            return (
              filtreGarde(p) &&
              (p.statutStock === "disponible" || p.statutStock === "stock_faible")
            );
          })
          .sort(function (a, b) {
            const dA = typeof a.distKm === "number" ? a.distKm : 9999;
            const dB = typeof b.distKm === "number" ? b.distKm : 9999;
            if (Math.abs(dA - dB) > 0.35) return dA - dB;
            if (a.statutStock === b.statutStock) return 0;
            return a.statutStock === "disponible" ? -1 : 1;
          })
      : [];

    return {
      requete: requete.trim(),
      position: pos,
      medicament: medicament,
      disponible: pharmaciesAyantMedicament.length > 0,
      totalPharmaciesAvecStock: pharmaciesAyantMedicament.length,
      pharmaciesAyantMedicament: pharmaciesAyantMedicament,
      pharmaciesProches: pharmaciesProches
    };
  }
};