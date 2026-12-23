import { createElement } from "react";
import { Link } from "react-router-dom";
import StatusBadge from "../components/common/StatusBadge";
import TireAssignment from "../components/common/TireAssignment";
import { apiRequest } from "../services/api";

function getPersonName(person) {
  return [person.prenom, person.nom].filter(Boolean).join(" ") || person.email;
}

const statusOptions = ["DISPONIBLE", "EN_TRAJET", "EN_MAINTENANCE"];

function TruckTiresAction({ item }) {
  return createElement(Link, { className: "button button-secondary form-submit", to: `/admin/camions/${item._id}/pneus` }, "Gérer les pneus de ce camion");
}

export const driverConfig = {
  title: "Utilisateurs",
  description: "Consultez et gérez les comptes chauffeur retournés par le backend.",
  listTitle: "Tous les utilisateurs",
  createLabel: "Nouveau chauffeur",
  endpoint: "/chauffeurs",
  collectionName: "chauffeurs",
  searchFields: ["nom", "prenom", "email", "telephone"],
  columns: [
    { label: "Utilisateur", key: "nom", render: getPersonName },
    { label: "Rôle", key: "role" },
    { label: "Email", key: "email" },
    { label: "État", key: "isSuspended", render: (item) => createElement(StatusBadge, { value: item.isSuspended ? "SUSPENDU" : "ACTIF" }) },
  ],
  detailTitle: getPersonName,
  detailFields: [
    { label: "Identifiant", key: "_id" },
    { label: "Nom", key: "nom" },
    { label: "Prénom", key: "prenom" },
    { label: "Email", key: "email" },
    { label: "Téléphone", key: "telephone" },
    { label: "État", render: (item) => item.isSuspended ? "Suspendu" : "Actif" },
  ],
  fields: [
    { label: "Nom", name: "nom", required: true },
    { label: "Prénom", name: "prenom", required: true },
    { label: "Email", name: "email", type: "email", required: true, autoComplete: "email" },
    { label: "Téléphone", name: "telephone", type: "tel" },
  ],
  formNote: "Le backend génère le mot de passe temporaire et envoie les identifiants par email.",
  actions: [
    {
      label: (item) => item.isSuspended ? "Réactiver" : "Suspendre",
      run: async (item, token, onUnauthorized) => {
        await apiRequest(`/chauffeurs/${item._id}/suspendre`, {
          method: "PATCH",
          token,
          onUnauthorized,
        });
        return item.isSuspended
          ? "La demande de réactivation a été enregistrée."
          : "La demande de suspension a été enregistrée.";
      },
    },
  ],
  archive: true,
  archiveLabel: "Archiver",
  archiveConfirmation: "Archiver ce compte chauffeur ?",
  archiveSuccess: "Le compte chauffeur a été archivé.",
};

export const truckConfig = {
  title: "Camions",
  description: "Gérez les véhicules actifs de la flotte.",
  listTitle: "Flotte de camions",
  createLabel: "Nouveau camion",
  endpoint: "/camions",
  collectionName: "camions",
  visibleWhen: (truck) => !truck.estArchive,
  searchFields: ["immatriculation", "marque", "modele"],
  statusField: "statut",
  statusOptions,
  columns: [
    { label: "Immatriculation", key: "immatriculation" },
    { label: "Marque / modèle", key: "marque", render: (item) => `${item.marque} ${item.modele}` },
    { label: "Kilométrage", key: "kilometrageActuel", render: (item) => `${item.kilometrageActuel ?? 0} km` },
    { label: "Statut", key: "statut", render: (item) => createElement(StatusBadge, { value: item.statut }) },
  ],
  detailTitle: (item) => item.immatriculation,
  detailFields: [
    { label: "Immatriculation", key: "immatriculation" },
    { label: "Marque", key: "marque" },
    { label: "Modèle", key: "modele" },
    { label: "Kilométrage", render: (item) => `${item.kilometrageActuel ?? 0} km` },
    { label: "Statut", key: "statut" },
    { label: "Alerte maintenance", key: "alerteMaintenance" },
  ],
  DetailComponent: TruckTiresAction,
  fields: [
    { label: "Immatriculation", name: "immatriculation", required: true },
    { label: "Marque", name: "marque", required: true },
    { label: "Modèle", name: "modele", required: true },
    { label: "Kilométrage actuel", name: "kilometrageActuel", type: "number", min: "0", step: "1" },
    { label: "Statut", name: "statut", type: "select", options: statusOptions.map((value) => ({ value, label: value.replaceAll("_", " ") })) },
  ],
  archive: true,
  archiveLabel: "Archiver",
  archiveConfirmation: "Archiver ce camion ? Il ne sera plus considéré comme actif.",
  archiveSuccess: "Le camion a été archivé.",
};

export const trailerConfig = {
  title: "Remorques",
  description: "Consultez le parc de remorques et modifiez ses informations.",
  listTitle: "Parc de remorques",
  createLabel: "Nouvelle remorque",
  endpoint: "/remorques",
  collectionName: "remorques",
  searchFields: ["immatriculation", "type"],
  statusField: "statut",
  statusOptions,
  columns: [
    { label: "Immatriculation", key: "immatriculation" },
    { label: "Type", key: "type" },
    { label: "Capacité", key: "capaciteMaxKg", render: (item) => `${item.capaciteMaxKg} kg` },
    { label: "Statut", key: "statut", render: (item) => createElement(StatusBadge, { value: item.statut }) },
  ],
  detailTitle: (item) => item.immatriculation,
  detailFields: [
    { label: "Immatriculation", key: "immatriculation" },
    { label: "Type", key: "type" },
    { label: "Capacité maximale", render: (item) => `${item.capaciteMaxKg} kg` },
    { label: "Statut", key: "statut" },
    { label: "Alerte maintenance", key: "alerteMaintenance" },
  ],
  fields: [
    { label: "Immatriculation", name: "immatriculation", required: true },
    { label: "Type", name: "type", required: true },
    { label: "Capacité maximale (kg)", name: "capaciteMaxKg", type: "number", min: "0", step: "1", required: true },
    { label: "Statut", name: "statut", type: "select", options: statusOptions.map((value) => ({ value, label: value.replaceAll("_", " ") })) },
  ],
  archive: true,
  archiveLabel: "Archiver",
  archiveConfirmation: "Archiver cette remorque ?",
  archiveSuccess: "La remorque a été archivée.",
};

export const tireConfig = {
  title: "Pneus",
  description: "Suivez les pneus, leur usure et leur affectation à un camion.",
  listTitle: "Parc de pneus",
  createLabel: "Nouveau pneu",
  endpoint: "/pneus",
  collectionName: "pneus",
  searchFields: ["numeroSerie", "position", "camion"],
  columns: [
    { label: "Numéro de série", key: "numeroSerie" },
    { label: "Camion", key: "camion", render: (item) => item.camion?.immatriculation || "Non affecté" },
    { label: "Position", key: "position" },
    { label: "Kilométrage", key: "kilometrageActuel", render: (item) => `${item.kilometrageActuel ?? 0} km` },
    { label: "Alerte", key: "alerteRemplacement", render: (item) => createElement(StatusBadge, { value: item.alerteRemplacement ? "A_REMPLACER" : "OK" }) },
  ],
  detailTitle: (item) => item.numeroSerie,
  detailFields: [
    { label: "Numéro de série", key: "numeroSerie" },
    { label: "Camion", render: (item) => item.camion?.immatriculation || "Non affecté" },
    { label: "Position", key: "position" },
    { label: "Kilométrage actuel", render: (item) => `${item.kilometrageActuel ?? 0} km` },
    { label: "Seuil d'usure", render: (item) => `${item.seuilUsureKm} km` },
    { label: "Alerte remplacement", key: "alerteRemplacement" },
  ],
  fields: [
    { label: "Numéro de série", name: "numeroSerie", required: true },
    { label: "Seuil d'usure (km)", name: "seuilUsureKm", type: "number", min: "0", step: "1", required: true },
    { label: "Kilométrage actuel (km)", name: "kilometrageActuel", type: "number", min: "0", step: "1" },
    { label: "Alerte de remplacement", name: "alerteRemplacement", type: "select", valueType: "boolean", options: [{ value: "false", label: "Non" }, { value: "true", label: "Oui" }] },
  ],
  DetailComponent: TireAssignment,
  archive: true,
  archiveLabel: "Archiver",
  archiveConfirmation: "Archiver ce pneu ? Cette action retire aussi son affectation.",
  archiveSuccess: "Le pneu a été archivé.",
};
