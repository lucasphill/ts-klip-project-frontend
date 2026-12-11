import { useEffect, useMemo, useState, type FC } from "react";
import { useSearchParams } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { oauthApi, type OAuthAuthorizeParams, type OAuthPreviewDto } from "../services/api";
import { errorMessage } from "../services/gatewayError";
import { Button } from "../components/ui/button";

/** Tela de consentimento do conector MCP (destino do /oauth/authorize do backend). */
const OAuthConsentPage: FC = () => {
  const [searchParams] = useSearchParams();
  const [preview, setPreview] = useState<OAuthPreviewDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const params = useMemo<OAuthAuthorizeParams>(() => ({
    responseType: searchParams.get("response_type"),
    clientId: searchParams.get("client_id"),
    redirectUri: searchParams.get("redirect_uri"),
    codeChallenge: searchParams.get("code_challenge"),
    codeChallengeMethod: searchParams.get("code_challenge_method"),
    state: searchParams.get("state"),
    scope: searchParams.get("scope"),
    resource: searchParams.get("resource"),
  }), [searchParams]);

  useEffect(() => {
    oauthApi.preview(params).then(setPreview).catch((err: unknown) => setError(errorMessage(err, "Solicitação de autorização inválida.")));
  }, [params]);

  const decide = async (approve: boolean) => {
    setSubmitting(true);
    try {
      const { redirectUrl } = await oauthApi.decide(params, approve);
      window.location.assign(redirectUrl);
    } catch (err: unknown) {
      setError(errorMessage(err, "Não foi possível concluir a autorização."));
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="surface-panel w-full max-w-md rounded-2xl bg-[var(--bg-panel)] p-8">
        <div className="flex items-center gap-2 text-[var(--brand)]">
          <ShieldCheck size={20} />
          <h1 className="text-lg font-semibold text-[var(--text-primary)]">Autorizar acesso ao Klip</h1>
        </div>
        {error && <p className="mt-4 text-sm text-red-500">{error}</p>}
        {!error && !preview && <p className="mt-4 text-sm text-[var(--text-muted)]">Carregando…</p>}
        {preview && !error && (
          <>
            {/* O nome do app é informado por quem o registrou: exibido como texto, junto do domínio de retorno. */}
            <p className="mt-4 text-sm text-[var(--text-primary)]">
              O aplicativo <strong>{preview.clientName}</strong> quer acessar seus projetos, tarefas e campos
              personalizados no Klip.
            </p>
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              Você voltará para <strong>{preview.redirectHost}</strong>. Só autorize se reconhece este aplicativo.
              Você pode revogar o acesso a qualquer momento em Configurações → Integrações.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline" disabled={submitting} onClick={() => void decide(false)}>Negar</Button>
              <Button disabled={submitting} onClick={() => void decide(true)}>Permitir</Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default OAuthConsentPage;
