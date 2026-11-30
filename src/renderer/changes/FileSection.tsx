import type { ReactNode } from "react";
import { Icon } from "../icons";

export interface FileSectionProps {
  title: string;
  count: number;
  collapsed: boolean;
  onToggle(): void;
  /** Botão de ação em lote ao lado do título (aparece quando a seção tem arquivos). */
  bulk?: { label: string; variant: "stage" | "unstage" | "ai"; disabled: boolean; title?: string; onClick(): void };
  /** "alert" destaca a seção (conflitos). */
  tone?: "alert";
  children: ReactNode;
}

/** Seção recolhível ("Arquivos não staged (N)" / "Arquivos staged (N)") com o botão de ação em lote. */
export function FileSection({ title, count, collapsed, onToggle, bulk, tone, children }: FileSectionProps) {
  return (
    <section className={tone ? `fsec fsec-${tone}` : "fsec"} aria-label={title}>
      <div className="fsec-head">
        <button className={collapsed ? "fsec-title collapsed" : "fsec-title"} aria-expanded={!collapsed} onClick={onToggle}>
          <Icon name="chevron" size={14} />
          {`${title} (${count})`}
        </button>
        {bulk && count > 0 && (
          // O span recebe o tooltip: botão desabilitado não dispara hover em todos os navegadores.
          <span className="fsec-bulk-wrap" title={bulk.title}>
            <button className={`fsec-bulk bulk-${bulk.variant}`} disabled={bulk.disabled} onClick={bulk.onClick}>
              {bulk.label}
            </button>
          </span>
        )}
      </div>
      {!collapsed && children}
    </section>
  );
}
