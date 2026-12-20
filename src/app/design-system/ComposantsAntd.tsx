"use client";

import { Alert, Button, Checkbox, ConfigProvider, Input, InputNumber, Modal, Radio, Select, Switch, Table, Tabs, Tag } from "antd";
import { useEffect, useState } from "react";
import { antdThemes } from "@/lib/ds/antd-theme";

// Les composants Ant Design réels du site, habillés par le thème du design system (src/lib/ds/antd-theme.ts).
// Ce fichier n'est chargé qu'au défilement (ChargerAuDefilement) : Ant Design ne pèse pas sur le premier affichage de la page.
const donnees = [
  { key: "1", filiere: "Tomate de saison sèche", surface: "1,5 ha", marge: "865 000 FCFA", statut: "Rentable" },
  { key: "2", filiere: "Piment", surface: "0,8 ha", marge: "410 000 FCFA", statut: "À surveiller" },
  { key: "3", filiere: "Maïs", surface: "2 ha", marge: "320 000 FCFA", statut: "Rentable" },
];

export default function ComposantsAntd() {
  const [mode, setMode] = useState<"light" | "dark">("light");
  const [ouvert, setOuvert] = useState(false);
  useEffect(() => {
    const lire = () => setMode(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
    lire();
    const obs = new MutationObserver(lire);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);

  return (
    <ConfigProvider theme={antdThemes[mode]}>
      <div className="ds-grille ds-grille-2">
        <div className="ds-banc">
          <h3>Boutons</h3>
          <div className="ds-rang">
            <Button type="primary">Enregistrer le budget</Button>
            <Button>Annuler</Button>
            <Button type="text">Voir le détail</Button>
            <Button danger>Supprimer</Button>
            <Button type="primary" loading>Chargement</Button>
            <Button disabled>Indisponible</Button>
          </div>
        </div>
        <div className="ds-banc">
          <h3>Champs</h3>
          <div className="ds-pile" style={{ gap: 12 }}>
            <Input placeholder="Nom de l’exploitation" aria-label="Nom de l’exploitation" />
            <InputNumber addonAfter="ha" defaultValue={1.5} decimalSeparator="," style={{ width: "100%" }} aria-label="Surface" />
            <Select aria-label="Filière" defaultValue="tomate" style={{ width: "100%" }} options={[{ value: "tomate", label: "Tomate" }, { value: "piment", label: "Piment" }, { value: "mais", label: "Maïs" }]} />
            <Input status="error" defaultValue="0" aria-label="Surface invalide" />
          </div>
        </div>
        <div className="ds-banc">
          <h3>Choix</h3>
          <div className="ds-pile" style={{ gap: 12 }}>
            <Checkbox defaultChecked>Recevoir les alertes de prix</Checkbox>
            <Radio.Group defaultValue="a" options={[{ value: "a", label: "Guidé" }, { value: "b", label: "Assisté" }, { value: "c", label: "Autonome" }]} />
            <Switch defaultChecked aria-label="Mode hors ligne" />
          </div>
        </div>
        <div className="ds-banc">
          <h3>Messages et étiquettes</h3>
          <div className="ds-pile" style={{ gap: 12 }}>
            <Alert type="success" showIcon message="Budget enregistré" />
            <Alert type="warning" showIcon message="L’échéance approche" />
            <Alert type="error" showIcon message="Indiquez une surface supérieure à 0 ha." />
            <div className="ds-rang"><Tag>Brouillon</Tag><Tag color="success">Rentable</Tag><Tag color="warning">À surveiller</Tag></div>
          </div>
        </div>
      </div>
      <div className="ds-banc" style={{ marginTop: 16 }}>
        <h3>Tableau et onglets</h3>
        <Tabs defaultActiveKey="1" items={[{ key: "1", label: "Filières" }, { key: "2", label: "Calendrier" }, { key: "3", label: "Budget" }]} />
        <Table size="middle" pagination={false} dataSource={donnees} scroll={{ x: 520 }} columns={[
          { title: "Filière", dataIndex: "filiere" },
          { title: "Surface", dataIndex: "surface", align: "right" },
          { title: "Marge", dataIndex: "marge", align: "right" },
          { title: "Statut", dataIndex: "statut", render: (v: string) => <Tag color={v === "Rentable" ? "success" : "warning"}>{v}</Tag> },
        ]} />
        <div className="ds-rang" style={{ marginTop: 16 }}>
          <Button onClick={() => setOuvert(true)}>Ouvrir une fenêtre</Button>
        </div>
        <Modal title="Supprimer ce budget ?" open={ouvert} onCancel={() => setOuvert(false)} onOk={() => setOuvert(false)} okText="Supprimer" cancelText="Annuler" okButtonProps={{ danger: true }}>
          Cette action est définitive : les dépenses saisies seront perdues.
        </Modal>
      </div>
    </ConfigProvider>
  );
}
