import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest, getApiErrorMessage } from "../../services/api";
import { getCollection } from "../../services/fleetService";
import { queryKeys } from "../../app/queryKeys";
import { useRetryAfter } from "../../shared/useRetryAfter";
import { useLanguage } from "../../app/LanguageContext";

function createEmptyForm(fields) {
  return Object.fromEntries(fields.map((field) => [field.name, ""]));
}

const EMPTY_ITEMS = [];

function getItemId(item) {
  return item?._id || item?.id;
}

function displayValue(value) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  if (typeof value === "boolean") {
    return value ? "Oui" : "Non";
  }

  if (typeof value === "object") {
    return value.immatriculation || value.email || value._id || "—";
  }

  return value;
}

export default function CollectionManager({ config, token, scope, onSessionExpired }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const collectionQuery = useQuery({
    queryKey: [...queryKeys.privateRoot(scope), "resources", config.collectionName],
    queryFn: ({ signal }) => getCollection(config.endpoint, token, config.collectionName, onSessionExpired, signal),
    enabled: Boolean(token && scope),
    select: (collection) => config.visibleWhen ? collection.filter(config.visibleWhen) : collection,
  });
  const items = collectionQuery.data || EMPTY_ITEMS;
  const loaded = collectionQuery.isFetched;
  const [selectedItemId, setSelectedItemId] = useState(null);
  const selectedItem = items.find((item) => getItemId(item) === selectedItemId) || null;
  const [editing, setEditing] = useState(false);
  const [showForm, setShowForm] = useState(true);
  const [form, setForm] = useState(() => createEmptyForm(config.fields));
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Tous les statuts");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const loading = collectionQuery.isFetching;
  const { remainingSeconds } = useRetryAfter(collectionQuery);
  const errorMessage = error || (collectionQuery.error ? getApiErrorMessage(collectionQuery.error) : "");

  const writeMutation = useMutation({
    mutationFn: async ({ type, itemId, payload, action, item }) => {
      if (type === "action") return action.run(item, token, onSessionExpired);
      if (type === "archive") return apiRequest(`${config.endpoint}/${itemId}`, { method: "DELETE", token, onUnauthorized: onSessionExpired });
      const path = type === "update" ? `${config.endpoint}/${itemId}` : config.endpoint;
      const method = type === "update" ? (config.updateMethod || "PUT") : "POST";
      return apiRequest(path, { method, token, onUnauthorized: onSessionExpired, body: JSON.stringify(payload) });
    },
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: [...queryKeys.privateRoot(scope), "resources", config.collectionName] }),
  });
  const saving = writeMutation.isPending;
  const { remainingSeconds: mutationRetrySeconds } = useRetryAfter(writeMutation);

  async function loadItems() {
    setError("");
    const result = await collectionQuery.refetch();
    if (result.error) setError(getApiErrorMessage(result.error));
  }

  function startCreate() {
    setSelectedItemId(null);
    setEditing(false);
    setShowForm(true);
    setForm(createEmptyForm(config.fields));
    setError("");
    setSuccess("");
  }

  function startEdit(item) {
    const initialForm = createEmptyForm(config.fields);

    config.fields.forEach((field) => {
      const value = item[field.name];
      initialForm[field.name] = value === null || value === undefined
        ? ""
        : String(value);
    });

    setSelectedItemId(getItemId(item));
    setEditing(true);
    setShowForm(true);
    setForm(initialForm);
    setError("");
    setSuccess("");
  }

  function handleFieldChange(event) {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
  }

  function getFormData() {
    const formData = { ...form };

    config.fields.forEach((field) => {
      if (field.valueType === "boolean" && formData[field.name] !== "") {
        formData[field.name] = formData[field.name] === "true";
      }

      if (field.type === "number" && formData[field.name] !== "") {
        formData[field.name] = Number(formData[field.name]);
      }

      if (!field.required && formData[field.name] === "") {
        delete formData[field.name];
      }
    });

    return formData;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    try {
      await writeMutation.mutateAsync({ type: editing ? "update" : "create", itemId: getItemId(selectedItem), payload: getFormData() });

      setSuccess(t(editing ? "Les modifications ont été enregistrées." : "La création a été confirmée par le serveur."));
      setSelectedItemId(null);
      setEditing(false);
      setShowForm(false);
      setForm(createEmptyForm(config.fields));
    } catch (saveError) {
      setError(getApiErrorMessage(saveError));
    }
  }

  async function handleArchive(item) {
    const itemId = getItemId(item);
    const confirmed = window.confirm(t(config.archiveConfirmation));

    if (!confirmed) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      await writeMutation.mutateAsync({ type: "archive", itemId });
      setSuccess(t(config.archiveSuccess));
      setSelectedItemId(null);
      setShowForm(false);
    } catch (archiveError) {
      setError(getApiErrorMessage(archiveError));
    }
  }

  async function runAction(action, item) {
    setError("");
    setSuccess("");

    try {
      const message = await writeMutation.mutateAsync({ type: "action", action, item });
      setSuccess(t(message || "Action confirmée par le serveur."));
    } catch (actionError) {
      setError(getApiErrorMessage(actionError));
    }
  }

  const visibleItems = useMemo(() => items.filter((item) => {
    const searchText = config.searchFields
      .map((field) => displayValue(item[field]))
      .join(" ")
      .toLowerCase();
    const matchesSearch = searchText.includes(search.trim().toLowerCase());
    const matchesStatus = statusFilter === "Tous les statuts"
      || item[config.statusField] === statusFilter;

    return matchesSearch && matchesStatus;
  }), [config.searchFields, config.statusField, items, search, statusFilter]);

  return (
    <>
      <div className="page-heading page-heading-row">
        <div>
          <span className="page-kicker">{t("ADMINISTRATION")}</span>
          <h1>{t(config.title)}</h1>
          <p className="page-description">{t(config.description)}</p>
        </div>
        <button className="button button-primary" onClick={startCreate} type="button">
          + {t(config.createLabel)}
        </button>
      </div>

      {errorMessage && <div className="feedback feedback-error" role="alert">{errorMessage}</div>}
      {success && <div className="feedback feedback-success" role="status">{success}</div>}

      <div className="manager-layout">
        <section className="panel collection-panel">
          <div className="panel-heading">
            <div>
              <h2>{t(config.listTitle)}</h2>
              <p>{loaded ? `${visibleItems.length} ${t("résultat(s)")}` : t("Données du backend")}</p>
            </div>
            <button className="button button-secondary" onClick={loadItems} disabled={loading || remainingSeconds > 0} type="button">
              {loading ? t("Chargement…") : remainingSeconds > 0 ? `${t("Réessayer dans")} ${remainingSeconds}s` : loaded ? t("Actualiser") : t("Charger les données")}
            </button>
          </div>

          {loaded && (
            <div className="list-tools">
              <label className="search-control">
                <span className="visually-hidden">{t("Rechercher")} {t(config.title.toLowerCase())}</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t("Rechercher…")}
                />
              </label>
              {config.statusOptions && (
                <label className="filter-control">
                  <span className="visually-hidden">{t("Filtrer par statut")}</span>
                  <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                    <option value="Tous les statuts">{t("Tous les statuts")}</option>
                    {config.statusOptions.map((status) => (
                      <option value={status} key={status}>{status.replaceAll("_", " ")}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}

          {collectionQuery.isLoading && <p className="empty-state" role="status">{t("Chargement des données…")}</p>}
          {!loaded && !collectionQuery.isLoading && !errorMessage && <p className="empty-state">{t("Charge les données pour afficher la liste réelle.")}</p>}
          {loaded && !collectionQuery.isError && visibleItems.length === 0 && (
            <p className="empty-state">{t("Aucun résultat ne correspond aux filtres.")}</p>
          )}

          {visibleItems.length > 0 && (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    {config.columns.map((column) => <th key={column.key}>{t(column.label)}</th>)}
                    <th>{t("Actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleItems.map((item) => (
                    <tr key={getItemId(item)} className={selectedItem && getItemId(selectedItem) === getItemId(item) ? "selected-row" : ""}>
                      {config.columns.map((column) => (
                        <td key={column.key}>
                          {column.render ? column.render(item) : displayValue(item[column.key])}
                        </td>
                      ))}
                      <td>
                        <div className="row-actions">
                          <button className="button button-small button-secondary" onClick={() => {
                            setSelectedItemId(getItemId(item));
                            setShowForm(false);
                          }} type="button">
                            {t("Détail")}
                          </button>
                          <button className="button button-small button-secondary" onClick={() => startEdit(item)} type="button">
                            {t("Modifier")}
                          </button>
                          {config.actions?.map((action) => (
                            <button
                              className="button button-small button-secondary"
                              key={action.label(item)}
                              onClick={() => runAction(action, item)}
                              disabled={saving || mutationRetrySeconds > 0}
                              type="button"
                            >
                              {t(action.label(item))}
                            </button>
                          ))}
                          {config.archive && (
                            <button className="button button-small button-danger" onClick={() => handleArchive(item)} disabled={saving || mutationRetrySeconds > 0} type="button">
                              {t(config.archiveLabel)}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="panel detail-panel">
          {showForm ? (
            <form className="resource-form" onSubmit={handleSubmit}>
              <div className="panel-heading compact-heading">
                <div>
                  <h2>{t(editing ? "Modifier" : config.createLabel)}</h2>
                  <p>{t(editing ? "Mettre à jour les informations" : "Saisir les informations demandées")}</p>
                </div>
                {editing && <button className="text-button" onClick={startCreate} type="button">{t("Annuler")}</button>}
              </div>

              {config.fields.map((field) => (
                <label className="form-field" key={field.name}>
                  {t(field.label)}
                  {field.type === "select" ? (
                    <select
                      name={field.name}
                      value={form[field.name]}
                      onChange={handleFieldChange}
                      required={field.required}
                    >
                      <option value="">{t("Choisir…")}</option>
                      {field.options.map((option) => (
                        <option value={option.value} key={option.value}>{t(option.label)}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      name={field.name}
                      type={field.type || "text"}
                      value={form[field.name]}
                      onChange={handleFieldChange}
                      required={field.required}
                      min={field.min}
                      step={field.step}
                      autoComplete={field.autoComplete}
                    />
                  )}
                </label>
              ))}

              {config.formNote && <p className="form-note">{t(config.formNote)}</p>}
              <button className="button button-primary form-submit" type="submit" disabled={saving || mutationRetrySeconds > 0}>
                {saving ? t("Enregistrement…") : mutationRetrySeconds > 0 ? `${t("Réessayer dans")} ${mutationRetrySeconds}s` : t("Enregistrer")}
              </button>
            </form>
          ) : selectedItem ? (
            <div className="record-details">
              <div className="panel-heading compact-heading">
                <div>
                  <h2>{t("Détail")}</h2>
                  <p>{config.detailTitle(selectedItem)}</p>
                </div>
                <button className="text-button" onClick={() => setSelectedItemId(null)} type="button">{t("Fermer")}</button>
              </div>
              {config.detailFields.map((field) => (
                <div className="detail-row" key={field.label}>
                  <span>{t(field.label)}</span>
                  <strong>{field.render ? field.render(selectedItem) : displayValue(selectedItem[field.key])}</strong>
                </div>
              ))}
              {config.DetailComponent && <config.DetailComponent item={selectedItem} token={token} scope={scope} onSuccess={loadItems} onSessionExpired={onSessionExpired} />}
            </div>
          ) : (
            <div className="empty-detail">
              <h2>{t("Détail du compte")}</h2>
              <p>{t("Sélectionnez une ligne pour consulter ses informations, ou démarrez une nouvelle saisie.")}</p>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
