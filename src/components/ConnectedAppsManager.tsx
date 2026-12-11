import { useCallback, useEffect, useState, type FC } from "react";
import { toast } from "sonner";
import { ChevronDown, ChevronUp, Copy, Link2Off, PlugZap } from "lucide-react";
import { oauthApi, type OAuthConnectionDto } from "../services/api";
import { errorMessage } from "../services/gatewayError";
import { CollapsibleSection } from "./CollapsibleSection";
import { Button } from "./ui/button";

const MCP_URL = "https://api.klip.app.br/mcp";

interface Props {
  isOpen?: boolean;
  onToggle?: () => void;
}

/** Lista os apps (ex.: conector do Claude) autorizados via OAuth e permite revogar o acesso. */
const ConnectedAppsManager: FC<Props> = ({ isOpen = false, onToggle = () => {} }) => {
  const [showInstructions, setShowInstructions] = useState(false);
  const [apps, setApps] = useState<OAuthConnectionDto[]>([]);

  const load = useCallback(async () => {
    try {
      setApps(await oauthApi.connections());
    } catch (err: unknown) {
      toast.error(errorMessage(err, "Erro ao carregar apps conectados"));
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(MCP_URL);
      toast.success("URL copiada");
    } catch {
      toast.error("Não foi possível copiar a URL");
    }
  };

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
          Nenhum app conectado. Você pode conectar o Klip pelo Claude ou pelo ChatGPT, seguindo as instruções abaixo.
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

      <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
        <button
          type="button"
          onClick={() => setShowInstructions((prev) => !prev)}
          aria-expanded={showInstructions}
          className="flex w-full items-center justify-between text-left text-sm font-medium text-[var(--text-primary)]"
        >
          Como conectar o Klip ao Claude ou ao ChatGPT
          {showInstructions ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>
      {showInstructions && (
      <div className="mt-4 space-y-4 text-sm text-[var(--text-muted)]">
        <div>
          <p className="font-medium text-[var(--text-primary)]">URL do servidor MCP</p>
          <div className="mt-1 flex items-center gap-2">
            <code className="rounded bg-[var(--bg-subtle,transparent)] px-2 py-1 text-xs text-[var(--text-primary)]">{MCP_URL}</code>
            <Button variant="outline" size="sm" onClick={() => void copyUrl()}>
              <Copy size={14} /> Copiar
            </Button>
          </div>
        </div>
        <div>
          <p className="font-medium text-[var(--text-primary)]">No Claude</p>
          <ol className="mt-1 list-decimal space-y-1 pl-5">
            <li>Abra <strong>Configurações → Conectores → Adicionar conector personalizado</strong>.</li>
            <li>Informe um nome (ex.: Klip) e a URL acima.</li>
            <li>Em <em>Configurações avançadas</em>, deixe <strong>ID e segredo do cliente OAuth em branco</strong>: o Klip registra o cliente automaticamente.</li>
            <li>Clique em <strong>Adicionar</strong> e depois em <strong>Conectar</strong>. Você será levado ao Klip para permitir o acesso.</li>
          </ol>
        </div>
        <div>
          <p className="font-medium text-[var(--text-primary)]">No ChatGPT</p>
          <ol className="mt-1 list-decimal space-y-1 pl-5">
            <li>Abra <strong>Configurações → Apps e conectores → Avançado</strong> e ative o <strong>Modo desenvolvedor</strong> (o nome exato varia conforme o plano).</li>
            <li>Crie um novo app/conector, informe um nome e a URL acima.</li>
            <li>Em <strong>Autenticação</strong>, escolha <strong>OAuth</strong>. Se pedir ID/segredo do cliente, deixe em branco para usar o registro automático.</li>
            <li>Marque a confirmação de que confia no aplicativo, salve e conecte. Autorize o acesso no Klip.</li>
          </ol>
        </div>
        <p className="text-xs">
          O acesso pode ser revogado a qualquer momento nesta seção. As opções exatas podem mudar nos aplicativos; se algo não aparecer, procure por &quot;conector personalizado&quot; ou &quot;MCP&quot;.
        </p>
      </div>
      )}
    </CollapsibleSection>
  );
};

export default ConnectedAppsManager;
