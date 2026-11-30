import { useState } from "react";
import { Button } from "../ui/Button";
import { TextField } from "../ui/Fields";
import { Modal } from "../ui/Modal";
import { getFigmaToken, saveFigmaToken } from "../../services/linkReader";
import { AI_PROXY, DEFAULT_MODEL, clearAiToken, getAiSettings, saveAiSettings, testConnection } from "../../services/aiService";

/*
  AI settings (Guidelines.md section 6) | opened from the avatar menu in the Main Sidebar
  The user pastes their own Hugging Face token: Casespace's AI answers come only from a live model reading their files
  The token stays in this browser's localStorage and is sent only to Hugging Face
  Built from the shared Modal and Text Field | no Figma frame yet
*/
export function AiSettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return open ? <AiSettingsForm onClose={onClose} /> : null;
}

function AiSettingsForm({ onClose }: { onClose: () => void }) {
  const initial = getAiSettings();
  const [token, setToken] = useState(initial.token);
  const [model, setModel] = useState(initial.model);
  const [figma, setFigma] = useState(getFigmaToken);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const hasToken = token.trim().length > 0;

  const test = async () => {
    setTesting(true);
    const r = await testConnection(token, model);
    setStatus(r.ok ? { ok: true, message: r.text } : { ok: false, message: r.message });
    setTesting(false);
  };

  const save = () => {
    saveAiSettings({ token, model: model || DEFAULT_MODEL });
    saveFigmaToken(figma);
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="AI settings"
      subtitle={AI_PROXY ? "AI is on for your account | Add your own tokens only if you want to use them instead" : "Casespace answers from your own files using your Hugging Face token"}
      width={480}
      actions={
        <>
          <Button variant="danger" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save}>
            Save settings
          </Button>
        </>
      }
    >
      <div className="flex w-full flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <TextField
            label={AI_PROXY ? "Your own Hugging Face token (optional)" : "Hugging Face token"}
            type="password"
            autoComplete="off"
            spellCheck={false}
            icon={false}
            placeholder="hf_ followed by your token"
            value={token}
            onChange={(e) => {
              setToken(e.target.value);
              setStatus(null);
            }}
            containerClassName="w-full"
          />
          <span className="text-label-xs text-grey-400">
            Make one at huggingface.co/settings/tokens with inference permission | Saved in this browser only, never in the code
          </span>
        </div>
        <TextField
          label="Model"
          icon={false}
          spellCheck={false}
          placeholder={DEFAULT_MODEL}
          value={model}
          onChange={(e) => {
            setModel(e.target.value);
            setStatus(null);
          }}
          containerClassName="w-full"
        />
        <div className="flex flex-col gap-1.5">
          <TextField
            label={AI_PROXY ? "Your own Figma token (optional)" : "Figma token"}
            type="password"
            autoComplete="off"
            spellCheck={false}
            icon={false}
            placeholder="figd_ followed by your token"
            value={figma}
            onChange={(e) => setFigma(e.target.value)}
            containerClassName="w-full"
          />
          <span className="text-label-xs text-grey-400">
            Lets the AI read Figma links you paste | Figma settings | Security | Personal access tokens, with File content read access
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="neutral" onClick={test} disabled={!hasToken || testing}>
            {testing ? "Testing" : "Test connection"}
          </Button>
          {initial.token && (
            <Button
              variant="quiet"
              onClick={() => {
                clearAiToken();
                setToken("");
                setStatus(null);
              }}
            >
              Remove token
            </Button>
          )}
          {status && (
            <span role="status" className={status.ok ? "text-label-s text-green-300" : "text-label-s text-yellow-400"}>
              {status.message}
            </span>
          )}
        </div>
      </div>
    </Modal>
  );
}
