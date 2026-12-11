import { useCallback, useEffect, useState, type FC } from "react";
import { toast } from "sonner";
import { Link2Off, PlugZap } from "lucide-react";
import { oauthApi, type OAuthConnectionDto } from "../services/api";
import { errorMessage } from "../services/gatewayError";
import { CollapsibleSection } from "./CollapsibleSection";
import { Button } from "./ui/button";

interface Props {
  isOpen?: boolean;
  onToggle?: () => void;
}

/** Lista os apps (ex.: conector do Claude) autorizados via OAuth e permite revogar o acesso. */
const ConnectedAppsManager: FC<Props> = ({ isOpen = true, onToggle = () => {} }) => {
  const [apps, setApps] = useState<OAuthConnectionDto[]>([]);

  const load = useCallback(async () => {
    try {
      setApps(await oauthApi.connections());
    } catch (err: unknown) {
      toast.error(errorMessage(err, "Erro ao carregar apps conectados"));
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const revoke = async (app: OAuthConnectionDto) => {
    try {
      await oauthApi.revokeConnection(app.clientId);
      toast.success(`Acesso de ${app.clientName} revogado`);
      await load();
    } catch (err: unknown) {
      toast.error(errorMessage(err, "Erro ao revogar acesso"));
    }
  };

  return (
    <CollapsibleSection
      title="Apps conectados"
      description="Aplicativos autorizados a acessar o Klip em seu nome (ex.: conector do Claude)."
      icon={<PlugZap size={18} />}
      isOpen={isOpen}
      onToggle={onToggle}
    >
      {apps.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)]">
          Nenhum app conectado. No Claude, adicione um conector personalizado com a URL do servidor MCP do Klip.
        </p>
      ) : (
        <ul className="divide-y divide-[var(--border-subtle)]">
          {apps.map((app) => (
            <li key={app.clientId} className="flex items-center justify-between py-3">
              <span className="text-sm text-[var(--text-primary)]">{app.clientName}</span>
              <Button variant="outline" size="sm" onClick={() => void revoke(app)}>
                <Link2Off size={14} /> Revogar
              </Button>
            </li>
          ))}
        </ul>
      )}
    </CollapsibleSection>
  );
};

export default ConnectedAppsManager;
