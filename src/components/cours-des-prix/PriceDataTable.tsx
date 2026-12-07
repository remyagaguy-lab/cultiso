"use client";

import { Button, Empty, Table } from "antd";
import type { ColumnsType } from "antd/es/table";
import { PriceRecord } from "@/types/prices";

interface PriceDataTableProps {
  data: PriceRecord[];
  loading: boolean;
  onReset?: () => void;
}

function classeCategorie(category: string): string {
  const upper = category.toUpperCase();
  if (upper === "CEREALE") return "cul-teinte-orange";
  if (upper === "TUBERCULE") return "cul-teinte-ajustee";
  return "cul-teinte-reference";
}

export default function PriceDataTable({ data, loading, onReset }: PriceDataTableProps) {
  const columns: ColumnsType<PriceRecord> = [
    {
      title: "Produit",
      dataIndex: ["product", "name"],
      key: "product_name",
      render: (text: string) => <span className="font-semibold text-foreground">{text || "Inconnu"}</span>,
    },
    {
      title: "Catégorie",
      dataIndex: ["product", "category"],
      key: "category",
      responsive: ["sm"],
      render: (category: string) => {
        if (!category) return null;
        const label = category.toUpperCase() === "CEREALE" ? "CÉRÉALE" : category.toUpperCase();
        return <span className={`cul-pastille ${classeCategorie(category)}`}>{label}</span>;
      },
    },
    {
      title: "Prix relevé",
      key: "price",
      align: "right",
      render: (_, record) => (
        <span className="font-semibold font-mono-numbers tabular-nums text-t-brand whitespace-nowrap">
          {record.price.toLocaleString("fr-FR")} FCFA{" "}
          <span className="text-[12.5px] font-normal text-muted font-sans">
            / {record.product?.default_unit || "unité"}
          </span>
        </span>
      ),
    },
    {
      title: "Lieu / Marché",
      key: "location",
      render: (_, record) => <span className="text-muted">{record.location || "Non spécifié"}</span>,
    },
    {
      title: "Date",
      key: "record_date",
      responsive: ["md"],
      align: "right",
      render: (_, record) => {
        if (!record.record_date) return <span className="text-muted">—</span>;
        const date = new Date(record.record_date);
        return (
          <span className="text-muted font-mono-numbers tabular-nums">
            {date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" })}
          </span>
        );
      },
    },
  ];

  if (!loading && data.length === 0) {
    return (
      <div className="bg-surface p-8 rounded-[var(--ork-use-radius-card)] border border-border flex flex-col items-center justify-center gap-3">
        <Empty description={<span className="text-muted">Aucun relevé de prix ne correspond à vos filtres.</span>} />
        {onReset && (
          <Button size="middle" onClick={onReset}>
            Réinitialiser les filtres
          </Button>
        )}
      </div>
    );
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Tableau des cours des prix agricoles"
      className="cul-antd-table-amber bg-surface rounded-[var(--ork-use-radius-card)] border border-border overflow-x-auto max-w-full"
    >
      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={loading}
        size="small"
        pagination={{
          defaultPageSize: 15,
          showSizeChanger: true,
          pageSizeOptions: ["15", "30", "50"],
        }}
        scroll={{ x: "max-content" }}
      />
    </div>
  );
}
