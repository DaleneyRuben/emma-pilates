import type { ReactNode } from "react";
import { PageHeader } from "../components/page/page-header";
import { Button } from "../components/ui/button";
import { Plus, type Icon } from "../components/ui/icons";

export type PanelAction = {
  label: string;
  /** Which record it acts on, so another one's starts over. */
  recordId?: string;
  /** A small button with its glyph, beside the primary action. */
  icon?: Icon;
  render: (done: (notice?: string) => void) => ReactNode;
};

/** A list page's title, its line and its actions, the primary one last. */
export function CatalogHeader({
  title,
  subtitle,
  createLabel,
  creating,
  panelActions,
  links,
  actions,
  onCreate,
  onAction,
}: {
  title: string;
  subtitle?: ReactNode;
  createLabel?: string;
  /** A record is open beside the list, so its action leads, not this one. */
  creating: boolean;
  panelActions: readonly PanelAction[];
  links?: ReactNode;
  actions?: ReactNode;
  onCreate: () => void;
  onAction: (action: PanelAction) => void;
}) {
  const none =
    createLabel === undefined &&
    panelActions.length === 0 &&
    links === undefined &&
    actions === undefined;
  return (
    <PageHeader
      title={title}
      subtitle={subtitle}
      actions={
        none ? undefined : (
          <>
            {actions}
            {panelActions.map((action) => (
              <Button
                key={action.label}
                variant={action.icon === undefined ? "secondary" : "neutral"}
                size={action.icon === undefined ? "md" : "sm"}
                onClick={() => onAction(action)}
              >
                {action.icon === undefined ? null : (
                  <action.icon size={16} aria-hidden="true" />
                )}
                {action.label}
              </Button>
            ))}
            {links}
            {/* Follow-up 233: the one primary action sits last, on the right. */}
            {createLabel === undefined ? null : (
              <Button
                variant={creating ? "secondary" : "primary"}
                onClick={onCreate}
              >
                <Plus size={16} aria-hidden="true" />
                {createLabel}
              </Button>
            )}
          </>
        )
      }
    />
  );
}
