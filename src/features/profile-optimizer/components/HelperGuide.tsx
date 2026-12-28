/**
 * How to run the Windows helper (backend task 030). A web page cannot start a program on the
 * user's PC, so it shows the command for this API.
 */
import { CopyButton } from "@/features/profile-optimizer/components/CopyButton";
import { config } from "@/lib/config";

export function HelperGuide() {
  const command = `uv run --group helper python -m helper --api-url ${new URL(config.apiBaseUrl).origin}`;
  return (
    <div className="mb-3 flex flex-col gap-2 rounded-md bg-info-muted p-3 text-sm">
      <p>To apply an update, run the helper on your Windows PC from the API project folder:</p>
      <code className="break-all rounded bg-surface px-2 py-1">{command}</code>
      <div>
        <CopyButton text={command} label="Copy command" />
      </div>
      <p className="text-muted-foreground">
        It types a headline for you after you click the pencil on Naukri; key skills you type
        yourself. You click Save on Naukri, then type <code>saved</code> in the terminal.
      </p>
    </div>
  );
}
